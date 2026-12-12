-- Migration 20261206201108_schema (exported from the live "tserkita" project)

create extension if not exists btree_gist with schema extensions;

create type public.user_role          as enum ('student', 'instructor', 'admin');
create type public.reservation_status as enum ('pending', 'approved', 'rejected', 'cancelled', 'completed');
create type public.reservation_purpose as enum (
  'academic_class', 'laboratory_activity', 'consultation',
  'faculty_meeting', 'academic_event', 'other'
);
create type public.occupancy_status   as enum ('active', 'ended', 'force_ended');
create type public.release_status     as enum ('released', 'revoked');
create type public.semester_term      as enum ('first', 'second', 'summer');

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.system_settings (
  id                           boolean primary key default true check (id),
  timezone                     text     not null default 'Asia/Manila',
  open_time                    time     not null default '07:00',
  close_time                   time     not null default '21:00',
  operating_days               smallint[] not null default '{1,2,3,4,5,6}',
  grace_minutes                integer  not null default 15 check (grace_minutes between 0 and 120),
  early_checkin_minutes        integer  not null default 15 check (early_checkin_minutes between 0 and 120),
  open_noshow_to_walkins       boolean  not null default true,
  require_reservation_approval boolean  not null default false,
  max_advance_days             integer  not null default 30 check (max_advance_days between 1 and 365),
  min_reservation_minutes      integer  not null default 30 check (min_reservation_minutes >= 15),
  max_reservation_minutes      integer  not null default 240,
  student_email_domain         text     not null default 'dorsu.edu.ph',
  updated_at                   timestamptz not null default now(),
  check (close_time > open_time),
  check (max_reservation_minutes >= min_reservation_minutes)
);
create trigger trg_settings_updated before update on public.system_settings
  for each row execute function public.set_updated_at();

create table public.departments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.programs (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  name           text not null,
  department_id  uuid references public.departments(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        public.user_role not null default 'student',
  full_name   text not null,
  email       text not null unique,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index profiles_single_admin on public.profiles ((role)) where role = 'admin';

create table public.instructors (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid unique references public.profiles(id) on delete set null,
  full_name       text not null,
  email           text not null unique,
  program_id      uuid references public.programs(id) on delete set null,
  specialization  text,
  photo_url       text,
  is_active       boolean not null default true,
  is_sample       boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.students (
  profile_id  uuid primary key references public.profiles(id) on delete cascade,
  program_id  uuid references public.programs(id) on delete set null,
  year_level  smallint check (year_level between 1 and 5),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.buildings (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.floors (
  id           uuid primary key default gen_random_uuid(),
  building_id  uuid not null references public.buildings(id) on delete restrict,
  level        smallint not null,
  name         text not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (building_id, level)
);

create table public.rooms (
  id          uuid primary key default gen_random_uuid(),
  floor_id    uuid not null references public.floors(id) on delete restrict,
  name        text not null unique,
  code        text unique,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.courses (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  title       text not null,
  program_id  uuid references public.programs(id) on delete set null,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.instructor_courses (
  instructor_id  uuid not null references public.instructors(id) on delete cascade,
  course_id      uuid not null references public.courses(id) on delete cascade,
  primary key (instructor_id, course_id)
);

create table public.sections (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  program_id  uuid references public.programs(id) on delete set null,
  year_level  smallint check (year_level between 1 and 5),
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.academic_years (
  id          uuid primary key default gen_random_uuid(),
  label       text not null unique check (label ~ '^\d{4}-\d{4}$'),
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.semesters (
  id                uuid primary key default gen_random_uuid(),
  academic_year_id  uuid not null references public.academic_years(id) on delete restrict,
  term              public.semester_term not null,
  start_date        date not null,
  end_date          date not null,
  is_current        boolean not null default false,
  is_sample         boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (academic_year_id, term),
  check (end_date > start_date)
);
create unique index semesters_single_current on public.semesters ((is_current)) where is_current;

create or replace function public.time_to_minutes(t time)
returns integer language sql immutable as $$
  select (extract(hour from t) * 60 + extract(minute from t))::integer
$$;

create table public.academic_schedules (
  id             uuid primary key default gen_random_uuid(),
  semester_id    uuid not null references public.semesters(id) on delete restrict,
  instructor_id  uuid not null references public.instructors(id) on delete restrict,
  course_id      uuid not null references public.courses(id) on delete restrict,
  section_id     uuid not null references public.sections(id) on delete restrict,
  room_id        uuid not null references public.rooms(id) on delete restrict,
  day_of_week    smallint not null check (day_of_week between 1 and 7),
  start_time     time not null,
  end_time       time not null,
  slot           int4range generated always as (
                   int4range(public.time_to_minutes(start_time), public.time_to_minutes(end_time), '[)')
                 ) stored,
  is_sample      boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (end_time > start_time),
  constraint schedules_no_room_overlap
    exclude using gist (room_id with =, semester_id with =, day_of_week with =, slot with &&),
  constraint schedules_no_instructor_overlap
    exclude using gist (instructor_id with =, semester_id with =, day_of_week with =, slot with &&),
  constraint schedules_no_section_overlap
    exclude using gist (section_id with =, semester_id with =, day_of_week with =, slot with &&)
);
create index academic_schedules_instructor_idx on public.academic_schedules (instructor_id);
create index academic_schedules_room_day_idx   on public.academic_schedules (room_id, day_of_week);

create table public.schedule_releases (
  id               uuid primary key default gen_random_uuid(),
  schedule_id      uuid not null references public.academic_schedules(id) on delete cascade,
  occurrence_date  date not null,
  room_id          uuid not null references public.rooms(id) on delete restrict,
  instructor_id    uuid not null references public.instructors(id) on delete restrict,
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  status           public.release_status not null default 'released',
  released_by      uuid references public.profiles(id) on delete set null,
  released_at      timestamptz not null default now(),
  revoked_at       timestamptz,
  created_at       timestamptz not null default now()
);
create unique index schedule_releases_one_active
  on public.schedule_releases (schedule_id, occurrence_date) where status = 'released';
create index schedule_releases_room_idx on public.schedule_releases (room_id, starts_at);

create table public.room_reservations (
  id               uuid primary key default gen_random_uuid(),
  room_id          uuid not null references public.rooms(id) on delete restrict,
  instructor_id    uuid not null references public.instructors(id) on delete restrict,
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  period           tstzrange generated always as (tstzrange(starts_at, ends_at, '[)')) stored,
  purpose          public.reservation_purpose not null,
  notes            text check (char_length(notes) <= 500),
  status           public.reservation_status not null default 'pending',
  created_by       uuid references public.profiles(id) on delete set null,
  decided_by       uuid references public.profiles(id) on delete set null,
  decided_at       timestamptz,
  decision_reason  text,
  cancelled_by     uuid references public.profiles(id) on delete set null,
  cancelled_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ends_at > starts_at),
  constraint reservations_no_approved_overlap
    exclude using gist (room_id with =, period with &&) where (status = 'approved')
);
create index room_reservations_room_time_idx  on public.room_reservations (room_id, starts_at);
create index room_reservations_instructor_idx on public.room_reservations (instructor_id, starts_at desc);
create index room_reservations_status_idx     on public.room_reservations (status);

create table public.room_occupancy (
  id               uuid primary key default gen_random_uuid(),
  room_id          uuid not null references public.rooms(id) on delete restrict,
  instructor_id    uuid not null references public.instructors(id) on delete restrict,
  started_at       timestamptz not null default now(),
  expected_end_at  timestamptz not null,
  ended_at         timestamptz,
  status           public.occupancy_status not null default 'active',
  check_in_method  text not null default 'dashboard' check (check_in_method in ('dashboard')),
  schedule_id      uuid references public.academic_schedules(id) on delete set null,
  reservation_id   uuid references public.room_reservations(id) on delete set null,
  ended_by         uuid references public.profiles(id) on delete set null,
  end_reason       text,
  created_at       timestamptz not null default now(),
  check (expected_end_at > started_at),
  check ((status = 'active') = (ended_at is null))
);
create unique index room_occupancy_one_per_room       on public.room_occupancy (room_id)       where status = 'active';
create unique index room_occupancy_one_per_instructor on public.room_occupancy (instructor_id) where status = 'active';
create index room_occupancy_room_time_idx       on public.room_occupancy (room_id, started_at desc);
create index room_occupancy_instructor_time_idx on public.room_occupancy (instructor_id, started_at desc);

create table public.consultation_hours (
  id             uuid primary key default gen_random_uuid(),
  instructor_id  uuid not null references public.instructors(id) on delete cascade,
  day_of_week    smallint not null check (day_of_week between 1 and 7),
  start_time     time not null,
  end_time       time not null,
  location       text,
  notes          text check (char_length(notes) <= 300),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (end_time > start_time)
);
create index consultation_hours_instructor_idx on public.consultation_hours (instructor_id);

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null,
  body        text,
  link        text,
  dedupe_key  text,
  read_at     timestamptz,
  created_at  timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.activity_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles(id) on delete set null,
  action       text not null,
  entity_type  text not null,
  entity_id    text,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create index activity_logs_entity_idx  on public.activity_logs (entity_type, entity_id);

do $$
declare t text;
begin
  foreach t in array array[
    'departments','programs','profiles','instructors','students','buildings','floors','rooms',
    'courses','sections','academic_years','semesters','academic_schedules','room_reservations',
    'consultation_hours'
  ] loop
    execute format('create trigger trg_%s_updated before update on public.%I
                    for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;
