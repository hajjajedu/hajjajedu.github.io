-- سجل الحضور: نفّذه مرة واحدة من Supabase > SQL Editor
create table if not exists public.edu_attendance (
  day date not null, user_id text not null, name text not null,
  status text not null check (status in ('present','late','leave','absent')),
  note text, recorded_by text, primary key (day, user_id)
);
-- تنبيه: للتجربة ببيانات وهمية. من يملك المفتاح العام يستطيع قراءة السجل وتعديله.
alter table public.edu_attendance disable row level security;
grant usage on schema public to anon;
grant select, insert, update on public.edu_attendance to anon;
