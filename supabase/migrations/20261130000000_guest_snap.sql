-- 게스트스냅 ------------------------------------------------------------
-- 하객이 올린 사진 + 연락처. 개인정보라 select 정책 없음 → 하객은 쓰기만,
-- 조회/다운로드는 신랑·신부가 대시보드(Table Editor / Storage)에서만.
create table if not exists public.guest_snap (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 20),
  phone       text not null check (phone ~ '^01[0-9]{8,9}$'),
  -- storage 'guest-snaps' 버킷 안의 파일 경로들
  paths       text[] not null check (cardinality(paths) between 1 and 30),
  agreed      boolean not null check (agreed),
  created_at  timestamptz not null default now()
);

alter table public.guest_snap enable row level security;

drop policy if exists "guest_snap: anyone can submit" on public.guest_snap;
create policy "guest_snap: anyone can submit"
  on public.guest_snap for insert
  to anon, authenticated
  with check (true);

-- 사진 저장소 (비공개 버킷, 장당 최대 15MB, 이미지 형식만)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'guest-snaps', 'guest-snaps', false, 15728640,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do nothing;

-- 업로드만 허용 (조회·덮어쓰기·삭제 불가)
drop policy if exists "guest-snaps: anyone can upload" on storage.objects;
create policy "guest-snaps: anyone can upload"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'guest-snaps');
