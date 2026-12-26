-- المكتبة التعليمية: نفّذ هذا الملف مرة واحدة من Supabase > SQL Editor
create table if not exists public.edu_library (
  id bigint generated always as identity primary key,
  title text not null, description text, kind text not null check (kind in ('video','file')),
  division text not null, url text not null check (url like 'https://%'),
  publisher_id text not null, created_at timestamptz not null default now()
);
alter table public.edu_library enable row level security;
-- تنبيه: النظام يستخدم المفتاح العام، فهذه السياسات تسمح لمن يملك المفتاح بالقراءة والنشر والحذف.
create policy edu_library_read on public.edu_library for select using (true);
create policy edu_library_add on public.edu_library for insert with check (true);
create policy edu_library_del on public.edu_library for delete using (true);
insert into storage.buckets (id, name, public, file_size_limit) values ('library','library',true,52428800) on conflict (id) do nothing;
create policy library_read on storage.objects for select using (bucket_id = 'library');
create policy library_add on storage.objects for insert with check (bucket_id = 'library');
create policy library_del on storage.objects for delete using (bucket_id = 'library');
