-- حضور QR. نفّذه بعد supabase_attendance.sql
-- غيّر الرمز السري في السطر المشار إليه قبل التشغيل (8 خانات على الأقل)
create table if not exists public.edu_att_config (
  id int primary key default 1 check (id = 1),
  pin text not null, secret text not null default gen_random_uuid()::text,
  late_after time not null default '08:30'
);
insert into public.edu_att_config (pin) values ('CHANGE-ME-123')   -- <== غيّر هذا
on conflict (id) do nothing;
create table if not exists public.edu_att_devices (user_id text primary key, device text not null unique);
alter table public.edu_att_config enable row level security;
alter table public.edu_att_devices enable row level security;
revoke all on public.edu_att_config, public.edu_att_devices from anon, authenticated;
-- لا كتابة مباشرة على السجل، بل عبر الدوال فقط
revoke insert, update, delete on public.edu_attendance from anon, authenticated;

create or replace function public.att_check_pin(p_pin text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from edu_att_config where pin = p_pin) then
    raise exception 'BAD_PIN';
  end if;
end $$;

create or replace function public.att_code(p_pin text) returns text
language plpgsql security definer set search_path = public as $$
begin
  perform att_check_pin(p_pin);
  return (select md5(secret || floor(extract(epoch from now()) / 30)::text) from edu_att_config);
end $$;

create or replace function public.att_checkin(p_code text, p_user text, p_name text, p_device text) returns text
language plpgsql security definer set search_path = public as $$
declare c edu_att_config; w bigint := floor(extract(epoch from now()) / 30);
  local_now timestamp := now() at time zone 'Asia/Baghdad'; s text;
begin
  select * into c from edu_att_config;
  if p_code is null or p_code not in (md5(c.secret || w::text), md5(c.secret || (w - 1)::text)) then
    raise exception 'EXPIRED';
  end if;
  insert into edu_att_devices values (p_user, p_device) on conflict do nothing;
  if not exists (select 1 from edu_att_devices where user_id = p_user and device = p_device) then
    raise exception 'DEVICE';
  end if;
  s := case when local_now::time > c.late_after then 'late' else 'present' end;
  insert into edu_attendance values (local_now::date, p_user, p_name, s, 'QR ' || to_char(local_now, 'HH24:MI'), p_name)
  on conflict (day, user_id) do nothing;
  if not found then return 'exists'; end if;
  return s;
end $$;

create or replace function public.att_save(p_pin text, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform att_check_pin(p_pin);
  insert into edu_attendance
  select * from jsonb_populate_recordset(null::edu_attendance, p_rows)
  on conflict (day, user_id) do update
    set name = excluded.name, status = excluded.status, note = excluded.note, recorded_by = excluded.recorded_by;
end $$;

create or replace function public.att_reset_device(p_pin text, p_user text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform att_check_pin(p_pin);
  delete from edu_att_devices where user_id = p_user;
end $$;
