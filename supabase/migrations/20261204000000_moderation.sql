-- 악성 글·사진 대비 ---------------------------------------------------------
-- 1) 접속 기록: 방명록·게스트스냅·참석여부를 남길 때 IP·기기 정보를 따로 저장
--    (글을 지워도 기록은 남음 → 수사기관 요청 시 제출용). 관리자만 조회.
-- 2) 금지어: 방명록 이름·내용에 금지어가 있으면 저장 거부
-- 3) 방명록 관리자 삭제

-- 1) 접속 기록 ---------------------------------------------------------------
create table if not exists public.submission_log (
  id          bigint generated always as identity primary key,
  target      text not null,          -- 'guestbook' | 'guest_snap' | 'rsvp'
  row_id      uuid not null,
  ip          text,
  user_agent  text,
  content     jsonb,                  -- 작성 당시 내용 (원글을 지워도 증거로 남김)
  created_at  timestamptz not null default now()
);
create index if not exists submission_log_row on public.submission_log (target, row_id);
alter table public.submission_log enable row level security;

drop policy if exists "submission_log: admin can read" on public.submission_log;
create policy "submission_log: admin can read"
  on public.submission_log for select to authenticated using (public.is_admin());
drop policy if exists "submission_log: admin can delete" on public.submission_log;
create policy "submission_log: admin can delete"
  on public.submission_log for delete to authenticated using (public.is_admin());

-- PostgREST 가 넘겨주는 요청 헤더에서 접속 IP 를 꺼내 기록
create or replace function public.log_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  h json := nullif(current_setting('request.headers', true), '')::json;
begin
  insert into public.submission_log (target, row_id, ip, user_agent, content)
  values (
    tg_table_name,
    new.id,
    coalesce(
      h ->> 'cf-connecting-ip',
      nullif(trim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''),
      h ->> 'x-real-ip'
    ),
    left(h ->> 'user-agent', 300),
    to_jsonb(new) - 'id'
  );
  return new;
end
$$;

drop trigger if exists log_submission on public.guestbook;
create trigger log_submission after insert on public.guestbook
  for each row execute function public.log_submission();
drop trigger if exists log_submission on public.guest_snap;
create trigger log_submission after insert on public.guest_snap
  for each row execute function public.log_submission();
drop trigger if exists log_submission on public.rsvp;
create trigger log_submission after insert on public.rsvp
  for each row execute function public.log_submission();

-- 2) 금지어 ------------------------------------------------------------------
-- 공백·기호를 뺀 뒤 포함 여부로 검사 (예: '씨 발', '씨.발' 도 걸림)
-- 단어 추가/삭제: Table Editor → banned_words
create table if not exists public.banned_words (
  word text primary key check (word = lower(word) and word !~ '[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]')
);
alter table public.banned_words enable row level security; -- 정책 없음: 대시보드에서만 관리

insert into public.banned_words (word) values
  ('씨발'), ('시발'), ('씨빨'), ('씌발'), ('쓰발'), ('ㅆㅂ'), ('ㅅㅂ'), ('씨바ㄹ'),
  ('병신'), ('븅신'), ('빙신'), ('ㅂㅅ'), ('좆'), ('ㅈ같'), ('존나'), ('졸라'),
  ('개새끼'), ('개새기'), ('개색기'), ('개색히'), ('개쉐이'), ('개같은'), ('개년'), ('개놈'),
  ('미친년'), ('미친놈'), ('미친새끼'), ('또라이'), ('꺼져'), ('닥쳐'), ('엿먹어'),
  ('니미'), ('느금'), ('니애미'), ('니어미'), ('엠창'), ('애미'), ('애비'),
  -- '보지·자지' 는 '직접 보지 못해', '늦게 자지 말고' 같은 평범한 문장을 막아서 제외
  ('썅'), ('씹'), ('창녀'), ('걸레'), ('섹스'), ('야동'),
  ('이혼해'), ('헤어져'), ('파혼'), ('불륜'), ('바람핀'),
  ('fuck'), ('shit'), ('bitch'), ('asshole')
on conflict do nothing;

create or replace function public.reject_banned_words()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text := lower(regexp_replace(
    coalesce(to_jsonb(new) ->> 'name', '') || ' ' || coalesce(to_jsonb(new) ->> 'message', ''),
    '[^0-9a-zA-Z가-힣ㄱ-ㅎㅏ-ㅣ]', '', 'g'
  ));
begin
  if exists (select 1 from public.banned_words b where position(b.word in t) > 0) then
    raise exception 'banned_word' using errcode = 'P0001';
  end if;
  return new;
end
$$;

drop trigger if exists reject_banned_words on public.guestbook;
create trigger reject_banned_words before insert on public.guestbook
  for each row execute function public.reject_banned_words();

-- 3) 방명록 관리자 삭제 ------------------------------------------------------
drop policy if exists "guestbook: admin can delete" on public.guestbook;
create policy "guestbook: admin can delete"
  on public.guestbook for delete to authenticated using (public.is_admin());
