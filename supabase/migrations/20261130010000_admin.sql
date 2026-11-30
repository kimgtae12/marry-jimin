-- 관리자(신랑·신부 측) 조회 권한 ----------------------------------------
-- /darkroom/ (게스트스냅), /guestlist/ (참석여부) 페이지에서 로그인한 관리자만 조회·삭제.
-- 관리자 = Supabase Auth 사용자 중 admins 표에 등록된 사람.
-- (회원가입이 열려 있어도 admins 에 없으면 아무것도 못 봄)

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security; -- 정책 없음: 아무도 직접 조회 불가

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 게스트스냅: 조회·삭제
drop policy if exists "guest_snap: admin can read" on public.guest_snap;
create policy "guest_snap: admin can read"
  on public.guest_snap for select to authenticated using (public.is_admin());
drop policy if exists "guest_snap: admin can delete" on public.guest_snap;
create policy "guest_snap: admin can delete"
  on public.guest_snap for delete to authenticated using (public.is_admin());

-- 참석여부: 조회·삭제
drop policy if exists "rsvp: admin can read" on public.rsvp;
create policy "rsvp: admin can read"
  on public.rsvp for select to authenticated using (public.is_admin());
drop policy if exists "rsvp: admin can delete" on public.rsvp;
create policy "rsvp: admin can delete"
  on public.rsvp for delete to authenticated using (public.is_admin());

-- 사진 저장소: 조회(다운로드)·삭제
drop policy if exists "guest-snaps: admin can read" on storage.objects;
create policy "guest-snaps: admin can read"
  on storage.objects for select to authenticated
  using (bucket_id = 'guest-snaps' and public.is_admin());
drop policy if exists "guest-snaps: admin can delete" on storage.objects;
create policy "guest-snaps: admin can delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'guest-snaps' and public.is_admin());

-- 관리자 등록: Authentication → Users 에서 만든 계정의 이메일
-- (로그인 아이디 X → 이메일 'X.marry-jimin@example.com' 으로 변환됨, src/features/admin-auth 참고)
insert into public.admins (user_id)
select id from auth.users where email = 'test.marry-jimin@example.com'
on conflict do nothing;
