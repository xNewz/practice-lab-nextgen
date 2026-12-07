-- ============================================================
-- Practice-Lab Supabase PostgreSQL Schema, Triggers, RLS & Realtime
-- Designed for Supabase Free Tier with hardened RLS & private schema
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Private Schema (not exposed via Data API)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- 2. Custom Enums
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('LEARNER', 'TEACHER', 'ADMIN');
  end if;
end $$;

-- 3. Utility trigger function for updated_at
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 4. Tables
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  image text,
  email_verified timestamptz,
  role public.user_role not null default 'LEARNER',
  terms_accepted_at timestamptz,
  privacy_accepted_at timestamptz,
  email_consent boolean not null default false,
  email_consent_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_active timestamptz not null default now()
);

create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  teacher_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  exp integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, classroom_id)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  band_type text not null,
  assignment_type text not null default 'RESISTOR',
  question_count integer not null,
  due_date timestamptz,
  allow_late boolean not null default true,
  is_exam boolean not null default false,
  time_limit integer,
  allow_mobile boolean not null default true,
  show_solutions boolean not null default false,
  question_mode text not null default 'INPUT',
  multimeter_mode text not null default 'ALL',
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.users(id) on delete cascade,
  score integer not null,
  answers jsonb not null default '[]'::jsonb,
  violation_count integer not null default 0,
  is_auto_submitted boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz not null default now()
);

create table if not exists public.exam_violations (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  details text,
  created_at timestamptz not null default now()
);

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  badge_id text not null,
  earned_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

create table if not exists public.system_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  status text not null,
  details text not null,
  user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.system_settings (
  id text primary key default 'global',
  maintenance_mode boolean not null default false,
  announcement_text text,
  announcement_enabled boolean not null default false,
  announcement_type text not null default 'INFO',
  updated_at timestamptz not null default now()
);

create table if not exists public.banned_ips (
  ip text primary key,
  reason text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  banned_by_id uuid references public.users(id) on delete set null
);

create table if not exists public.consent_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  consent_type text not null,
  granted boolean not null,
  details jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.pdpa_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  requester_email text not null,
  requester_name text not null,
  request_type text not null,
  details text,
  status text not null default 'PENDING',
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- Seed default global system setting
insert into public.system_settings (id)
values ('global')
on conflict (id) do nothing;

-- 5. Indexes
create index if not exists idx_users_role on public.users(role);
create index if not exists idx_users_last_active on public.users(last_active desc);
create index if not exists idx_classrooms_teacher_id on public.classrooms(teacher_id);
create index if not exists idx_enrollments_classroom_id on public.enrollments(classroom_id);
create index if not exists idx_enrollments_user_id on public.enrollments(user_id);
create index if not exists idx_assignments_classroom_id on public.assignments(classroom_id);
create index if not exists idx_submissions_assignment_id on public.submissions(assignment_id);
create index if not exists idx_submissions_student_id on public.submissions(student_id);
create index if not exists idx_exam_violations_assignment_id on public.exam_violations(assignment_id);
create index if not exists idx_exam_violations_student_id on public.exam_violations(student_id);
create index if not exists idx_system_logs_created_at on public.system_logs(created_at desc);
create index if not exists idx_system_logs_status on public.system_logs(status);
create index if not exists idx_system_logs_user_id on public.system_logs(user_id);
create index if not exists idx_banned_ips_banned_by_id on public.banned_ips(banned_by_id);
create index if not exists idx_consent_logs_user_created on public.consent_logs(user_id, created_at desc);
create index if not exists idx_pdpa_requests_user_created on public.pdpa_requests(user_id, created_at desc);
create index if not exists idx_pdpa_requests_status_created on public.pdpa_requests(status, created_at desc);

-- 6. updated_at Triggers
drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function private.set_updated_at();

drop trigger if exists trg_classrooms_updated_at on public.classrooms;
create trigger trg_classrooms_updated_at
  before update on public.classrooms
  for each row execute function private.set_updated_at();

drop trigger if exists trg_assignments_updated_at on public.assignments;
create trigger trg_assignments_updated_at
  before update on public.assignments
  for each row execute function private.set_updated_at();

drop trigger if exists trg_system_settings_updated_at on public.system_settings;
create trigger trg_system_settings_updated_at
  before update on public.system_settings
  for each row execute function private.set_updated_at();

-- 7. Sync auth.users -> public.users automatically (stored in private schema)
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name text;
  avatar_url text;
begin
  display_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'User'
  );
  avatar_url := coalesce(
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'picture'
  );

  insert into public.users (id, email, name, image, email_verified, role)
  values (
    new.id,
    new.email,
    display_name,
    avatar_url,
    new.email_confirmed_at,
    'LEARNER'
  )
  on conflict (id) do update
  set
    email = excluded.email,
    image = coalesce(excluded.image, public.users.image),
    email_verified = coalesce(excluded.email_verified, public.users.email_verified);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create or replace function private.handle_updated_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.users
  set
    email = new.email,
    email_verified = coalesce(new.email_confirmed_at, public.users.email_verified),
    image = coalesce(
      new.raw_user_meta_data->>'avatar_url',
      new.raw_user_meta_data->>'picture',
      public.users.image
    )
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email, email_confirmed_at, raw_user_meta_data on auth.users
  for each row execute function private.handle_updated_auth_user();

-- 8. Atomic EXP increment RPC (restricted exclusively to service_role)
create or replace function public.increment_enrollment_exp(
  p_user_id uuid,
  p_classroom_id uuid,
  p_amount integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.enrollments
  set exp = exp + p_amount
  where user_id = p_user_id and classroom_id = p_classroom_id;
end;
$$;

revoke all on function public.increment_enrollment_exp(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.increment_enrollment_exp(uuid, uuid, integer) to service_role;

-- 9. RLS Admin Helper in private schema (not exposed via Data API)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1 from public.users
      where id = (select auth.uid()) and role = 'ADMIN'
    );
$$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated, service_role;

-- Clean up old public helper functions if re-running this script
drop function if exists public.is_admin();
drop function if exists public.handle_new_auth_user();
drop function if exists public.handle_updated_auth_user();
drop function if exists public.set_updated_at();

-- 10. Enable Row Level Security (RLS) on all tables
alter table public.users enable row level security;
alter table public.classrooms enable row level security;
alter table public.enrollments enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.exam_violations enable row level security;
alter table public.user_badges enable row level security;
alter table public.system_logs enable row level security;
alter table public.system_settings enable row level security;
alter table public.banned_ips enable row level security;
alter table public.consent_logs enable row level security;
alter table public.pdpa_requests enable row level security;

-- Policies: users (authenticated users read own row, admins read all)
drop policy if exists "Users can view own profile" on public.users;
create policy "Users can view own profile"
  on public.users for select
  to authenticated
  using ((select auth.uid()) = id or private.is_admin());

-- Policies: system_settings (public read for maintenance/announcement banner)
drop policy if exists "Anyone can read system settings" on public.system_settings;
create policy "Anyone can read system settings"
  on public.system_settings for select
  to anon, authenticated
  using (true);

-- Policies: exam_violations (needed for Supabase Realtime in ExamQuiz & LiveMonitor)
drop policy if exists "Students read own warnings and teachers read class violations" on public.exam_violations;
create policy "Students read own warnings and teachers read class violations"
  on public.exam_violations for select
  to authenticated
  using (
    student_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1
      from public.assignments a
      join public.classrooms c on c.id = a.classroom_id
      where a.id = exam_violations.assignment_id
        and c.teacher_id = (select auth.uid())
    )
  );

-- Policies: submissions (needed for Supabase Realtime in LiveMonitor)
drop policy if exists "Students read own submissions and teachers read class submissions" on public.submissions;
create policy "Students read own submissions and teachers read class submissions"
  on public.submissions for select
  to authenticated
  using (
    student_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1
      from public.assignments a
      join public.classrooms c on c.id = a.classroom_id
      where a.id = submissions.assignment_id
        and c.teacher_id = (select auth.uid())
    )
  );

-- Policies: classrooms, enrollments, assignments, user_badges, system_logs, banned_ips
drop policy if exists "Teachers and enrolled students can view classrooms" on public.classrooms;
create policy "Teachers and enrolled students can view classrooms"
  on public.classrooms for select
  to authenticated
  using (
    teacher_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1 from public.enrollments e
      where e.classroom_id = classrooms.id
        and e.user_id = (select auth.uid())
    )
  );

drop policy if exists "Students view own enrollments and teachers view class enrollments" on public.enrollments;
create policy "Students view own enrollments and teachers view class enrollments"
  on public.enrollments for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1 from public.classrooms c
      where c.id = enrollments.classroom_id
        and c.teacher_id = (select auth.uid())
    )
  );

drop policy if exists "Teachers and enrolled students can view assignments" on public.assignments;
create policy "Teachers and enrolled students can view assignments"
  on public.assignments for select
  to authenticated
  using (
    private.is_admin()
    or exists (
      select 1 from public.classrooms c
      where c.id = assignments.classroom_id
        and (
          c.teacher_id = (select auth.uid())
          or exists (
            select 1 from public.enrollments e
            where e.classroom_id = c.id
              and e.user_id = (select auth.uid())
          )
        )
    )
  );

drop policy if exists "Users view own badges and admins view all" on public.user_badges;
create policy "Users view own badges and admins view all"
  on public.user_badges for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

drop policy if exists "Admins view system logs" on public.system_logs;
create policy "Admins view system logs"
  on public.system_logs for select
  to authenticated
  using (private.is_admin());

drop policy if exists "Admins view banned ips" on public.banned_ips;
create policy "Admins view banned ips"
  on public.banned_ips for select
  to authenticated
  using (private.is_admin());

drop policy if exists "Users view own consent logs and admins view all" on public.consent_logs;
create policy "Users view own consent logs and admins view all"
  on public.consent_logs for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

drop policy if exists "Users view own pdpa requests and admins view all" on public.pdpa_requests;
create policy "Users view own pdpa requests and admins view all"
  on public.pdpa_requests for select
  to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

-- Explicit Data API table grants (paired with RLS above)
grant select on public.users, public.exam_violations, public.submissions, public.consent_logs, public.pdpa_requests to authenticated;
grant select on public.system_settings to anon, authenticated;

-- 11. Enable Supabase Realtime for exam_violations and submissions
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'exam_violations'
  ) then
    alter publication supabase_realtime add table public.exam_violations;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'submissions'
  ) then
    alter publication supabase_realtime add table public.submissions;
  end if;
end $$;
