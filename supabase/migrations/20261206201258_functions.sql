-- Migration 20261206201258_functions (exported from the live "tserkita" project)

create or replace function public.app_tz()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select timezone from system_settings where id), 'Asia/Manila')
$$;

create or replace function public.fmt_time(ts timestamptz)
returns text language sql stable security definer set search_path = public as $$
  select to_char(ts at time zone public.app_tz(), 'FMHH12:MI AM')
$$;

create or replace function public.current_user_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and is_active
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() = 'admin', false)
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() in ('instructor', 'admin'), false)
$$;

create or replace function public.current_instructor_id()
returns uuid language sql stable security definer set search_path = public as $$
  select i.id
  from instructors i
  join profiles p on p.id = i.profile_id
  where p.id = auth.uid() and p.is_active and i.is_active and p.role = 'instructor'
$$;

create or replace function public.log_activity(
  p_action text, p_entity_type text, p_entity_id text, p_details jsonb default '{}'::jsonb
) returns void language sql security definer set search_path = public as $$
  insert into activity_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_details, '{}'::jsonb))
$$;

create or replace function public.notify_user(
  p_user uuid, p_title text, p_body text, p_link text default null, p_dedupe text default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_user is null then return; end if;
  insert into notifications (user_id, title, body, link, dedupe_key)
  values (p_user, p_title, p_body, p_link, p_dedupe)
  on conflict (user_id, dedupe_key) do nothing;
end $$;

create or replace function public.assert_operating_window(p_start timestamptz, p_end timestamptz)
returns void language plpgsql stable security definer set search_path = public as $$
declare
  s  system_settings;
  ls timestamp;
  le timestamp;
begin
  select * into s from system_settings where id;
  ls := p_start at time zone s.timezone;
  le := p_end   at time zone s.timezone;
  if le::date <> ls::date then
    raise exception 'The time range must be within a single day.';
  end if;
  if not (extract(isodow from ls)::smallint = any (s.operating_days)) then
    raise exception 'The IT Building is closed on that day.';
  end if;
  if ls::time < s.open_time or le::time > s.close_time then
    raise exception 'Please choose a time within operating hours (% – %).',
      to_char(s.open_time, 'FMHH12:MI AM'), to_char(s.close_time, 'FMHH12:MI AM');
  end if;
end $$;

create or replace function public.room_holds(p_from timestamptz, p_to timestamptz, p_room uuid default null)
returns table (
  kind text, ref_id uuid, room_id uuid, instructor_id uuid, instructor_name text,
  label text, starts_at timestamptz, ends_at timestamptz, checked_in boolean, no_show boolean
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  s system_settings;
begin
  select * into s from system_settings where id;

  return query
  with days as (
    select gs::date as d
    from generate_series((p_from at time zone s.timezone)::date,
                         (p_to   at time zone s.timezone)::date,
                         interval '1 day') gs
  ),
  classes as (
    select 'class'::text as kind, sc.id as ref_id, sc.room_id, sc.instructor_id,
           ((days.d + sc.start_time) at time zone s.timezone) as st,
           ((days.d + sc.end_time)   at time zone s.timezone) as en,
           (c.code || ' · ' || sec.name) as label
    from days
    join academic_schedules sc on sc.day_of_week = extract(isodow from days.d)
    join semesters sem on sem.id = sc.semester_id and days.d between sem.start_date and sem.end_date
    join courses  c   on c.id   = sc.course_id
    join sections sec on sec.id = sc.section_id
    where (p_room is null or sc.room_id = p_room)
      and not exists (
        select 1 from schedule_releases rl
        where rl.schedule_id = sc.id and rl.occurrence_date = days.d and rl.status = 'released'
      )
  ),
  res as (
    select 'reservation'::text, r.id, r.room_id, r.instructor_id, r.starts_at, r.ends_at,
           initcap(replace(r.purpose::text, '_', ' '))
    from room_reservations r
    where r.status = 'approved'
      and r.period && tstzrange(p_from, p_to, '[)')
      and (p_room is null or r.room_id = p_room)
  ),
  all_holds as (
    select * from classes
    union all
    select * from res
  )
  select h.kind, h.ref_id, h.room_id, h.instructor_id, i.full_name, h.label, h.st, h.en,
         ci.checked,
         (not ci.checked and now() >= h.st + make_interval(mins => s.grace_minutes))
  from all_holds h
  join instructors i on i.id = h.instructor_id
  cross join lateral (
    select exists (
      select 1 from room_occupancy o
      where o.room_id = h.room_id
        and o.instructor_id = h.instructor_id
        and o.started_at >= h.st - make_interval(mins => s.early_checkin_minutes)
        and o.started_at <  h.en
    ) as checked
  ) ci
  where h.st < p_to and h.en > p_from;
end $$;

create or replace function public.first_blocking_hold(
  p_room uuid, p_from timestamptz, p_to timestamptz, p_instructor uuid, p_mode text
) returns table (kind text, instructor_name text, label text, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select h.kind, h.instructor_name, h.label, h.starts_at, h.ends_at
  from public.room_holds(p_from, p_to, p_room) h
  cross join (select open_noshow_to_walkins from system_settings where id) s
  where not h.checked_in
    and (p_mode = 'reserve' or h.instructor_id <> p_instructor)
    and not (p_mode = 'occupy' and h.no_show and s.open_noshow_to_walkins)
  order by h.starts_at
  limit 1
$$;

create or replace function public.raise_hold_conflict(
  p_kind text, p_name text, p_starts timestamptz, p_ends timestamptz, p_now timestamptz
) returns void language plpgsql stable security definer set search_path = public as $$
declare
  what text := case p_kind when 'class' then 'a scheduled class' else 'a reservation' end;
begin
  if p_starts <= p_now then
    raise exception 'This room is held by % (%) until %.', p_name, what, public.fmt_time(p_ends);
  else
    raise exception '% has % here from % to %. Please choose a different time.',
      p_name, what, public.fmt_time(p_starts), public.fmt_time(p_ends);
  end if;
end $$;

create or replace function public.get_room_statuses()
returns table (
  room_id uuid, room_name text, room_code text, floor_level smallint, floor_name text, sort_order integer,
  room_is_active boolean, status text,
  occupancy_id uuid, occupant_instructor_id uuid, occupant_name text,
  occupied_since timestamptz, expected_end_at timestamptz, is_overdue boolean,
  hold_kind text, hold_label text, hold_instructor_name text,
  hold_starts_at timestamptz, hold_ends_at timestamptz, hold_no_show boolean,
  next_kind text, next_label text, next_instructor_name text,
  next_starts_at timestamptz, next_ends_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  s system_settings;
  v_now timestamptz := now();
  v_eod timestamptz;
  v_staff boolean := public.is_staff();
begin
  if auth.uid() is null or public.current_user_role() is null then
    raise exception 'Please sign in.';
  end if;
  select * into s from system_settings where id;
  v_eod := (((v_now at time zone s.timezone)::date + 1)::timestamp) at time zone s.timezone;

  return query
  with holds as (select * from public.room_holds(v_now, v_eod))
  select r.id, r.name, r.code, f.level, f.name, r.sort_order, r.is_active,
         case
           when not r.is_active then 'inactive'
           when o.id is not null then 'occupied'
           when cur.kind is not null and not (cur.no_show and s.open_noshow_to_walkins)
             then case cur.kind when 'reservation' then 'reserved' else 'scheduled' end
           else 'available'
         end,
         o.id, o.instructor_id, oi.full_name, o.started_at, o.expected_end_at,
         coalesce(o.expected_end_at < v_now, false),
         cur.kind,
         case when cur.kind = 'reservation' and not v_staff then 'Reservation' else cur.label end,
         cur.instructor_name, cur.starts_at, cur.ends_at, coalesce(cur.no_show, false),
         nxt.kind,
         case when nxt.kind = 'reservation' and not v_staff then 'Reservation' else nxt.label end,
         nxt.instructor_name, nxt.starts_at, nxt.ends_at
  from rooms r
  join floors f on f.id = r.floor_id
  left join room_occupancy o on o.room_id = r.id and o.status = 'active'
  left join instructors oi on oi.id = o.instructor_id
  left join lateral (
    select * from holds h
    where h.room_id = r.id and h.starts_at <= v_now and h.ends_at > v_now and not h.checked_in
    order by h.starts_at limit 1
  ) cur on true
  left join lateral (
    select * from holds h
    where h.room_id = r.id and h.starts_at > v_now
    order by h.starts_at limit 1
  ) nxt on true
  where r.is_active or public.is_admin()
  order by f.level, r.sort_order, r.name;
end $$;

create or replace function public.get_room_day(p_room uuid, p_date date)
returns table (
  kind text, ref_id uuid, label text, instructor_name text,
  starts_at timestamptz, ends_at timestamptz, status text
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  s system_settings;
  v_from timestamptz;
  v_to timestamptz;
  v_staff boolean := public.is_staff();
begin
  if public.current_user_role() is null then
    raise exception 'Please sign in.';
  end if;
  select * into s from system_settings where id;
  v_from := (p_date::timestamp) at time zone s.timezone;
  v_to   := ((p_date + 1)::timestamp) at time zone s.timezone;

  return query
  select h.kind, h.ref_id,
         case when h.kind = 'reservation' and not v_staff then 'Reservation' else h.label end,
         h.instructor_name, h.starts_at, h.ends_at,
         case when h.checked_in then 'checked_in' when h.no_show then 'no_show' else 'upcoming' end
  from public.room_holds(v_from, v_to, p_room) h
  union all
  select 'released', rl.id, c.code || ' · ' || sec.name || ' (released)', i.full_name,
         rl.starts_at, rl.ends_at, 'released'
  from schedule_releases rl
  join academic_schedules sc on sc.id = rl.schedule_id
  join courses c on c.id = sc.course_id
  join sections sec on sec.id = sc.section_id
  join instructors i on i.id = rl.instructor_id
  where rl.room_id = p_room and rl.status = 'released' and rl.starts_at >= v_from and rl.starts_at < v_to
  union all
  select 'pending', r.id, initcap(replace(r.purpose::text, '_', ' ')) || ' (pending)', i.full_name,
         r.starts_at, r.ends_at, 'pending'
  from room_reservations r
  join instructors i on i.id = r.instructor_id
  where v_staff and r.room_id = p_room and r.status = 'pending' and r.period && tstzrange(v_from, v_to, '[)')
  union all
  select 'occupancy', o.id, 'Occupied', i.full_name,
         o.started_at, coalesce(o.ended_at, greatest(o.expected_end_at, now())), o.status::text
  from room_occupancy o
  join instructors i on i.id = o.instructor_id
  where o.room_id = p_room and o.started_at < v_to and coalesce(o.ended_at, 'infinity') > v_from
  order by 5;
end $$;

create or replace function public.occupy_room(p_room uuid, p_expected_end timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  s         system_settings;
  v_now     timestamptz := now();
  v_instr   uuid := public.current_instructor_id();
  v_room    rooms;
  v_conf    record;
  v_own     record;
  v_id      uuid;
begin
  if v_instr is null then
    raise exception 'Only active instructors can occupy rooms.';
  end if;
  select * into s from system_settings where id;

  select * into v_room from rooms where id = p_room for update;
  if not found or not v_room.is_active then
    raise exception 'This room is not available.';
  end if;
  if p_expected_end < v_now + interval '5 minutes' then
    raise exception 'The expected end time must be at least 5 minutes from now.';
  end if;
  perform public.assert_operating_window(v_now, p_expected_end);

  if exists (select 1 from room_occupancy where room_id = p_room and status = 'active') then
    raise exception '% is already occupied.', v_room.name;
  end if;
  if exists (select 1 from room_occupancy where instructor_id = v_instr and status = 'active') then
    raise exception 'You are already occupying another room. Release it first.';
  end if;

  select * into v_conf from public.first_blocking_hold(p_room, v_now, p_expected_end, v_instr, 'occupy');
  if found then
    perform public.raise_hold_conflict(v_conf.kind, v_conf.instructor_name, v_conf.starts_at, v_conf.ends_at, v_now);
  end if;

  select h.kind, h.ref_id into v_own
  from public.room_holds(v_now, v_now + make_interval(mins => s.early_checkin_minutes) + interval '1 second', p_room) h
  where h.instructor_id = v_instr
  order by h.starts_at limit 1;

  insert into room_occupancy (room_id, instructor_id, expected_end_at, schedule_id, reservation_id)
  values (p_room, v_instr, p_expected_end,
          case when v_own.kind = 'class' then v_own.ref_id end,
          case when v_own.kind = 'reservation' then v_own.ref_id end)
  returning id into v_id;

  perform public.log_activity('room.occupy', 'room_occupancy', v_id::text,
    jsonb_build_object('room_id', p_room, 'room_name', v_room.name, 'expected_end_at', p_expected_end));
  return v_id;
exception
  when unique_violation then
    raise exception 'This room was just occupied by someone else, or you already have an active session.';
end $$;

create or replace function public.extend_occupancy(p_occupancy uuid, p_new_end timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_now   timestamptz := now();
  v_instr uuid := public.current_instructor_id();
  v_occ   room_occupancy;
  v_conf  record;
begin
  select * into v_occ from room_occupancy where id = p_occupancy;
  if not found or v_occ.status <> 'active' then
    raise exception 'This session has already ended.';
  end if;
  if v_instr is null or v_occ.instructor_id <> v_instr then
    raise exception 'Only the instructor using the room can extend the session.';
  end if;
  perform 1 from rooms where id = v_occ.room_id for update;
  if p_new_end <= greatest(v_occ.expected_end_at, v_now) then
    raise exception 'Choose a time later than the current expected end.';
  end if;
  perform public.assert_operating_window(v_now, p_new_end);

  select * into v_conf from public.first_blocking_hold(v_occ.room_id, v_now, p_new_end, v_instr, 'occupy');
  if found then
    perform public.raise_hold_conflict(v_conf.kind, v_conf.instructor_name, v_conf.starts_at, v_conf.ends_at, v_now);
  end if;

  update room_occupancy set expected_end_at = p_new_end where id = p_occupancy;
  perform public.log_activity('room.extend', 'room_occupancy', p_occupancy::text,
    jsonb_build_object('from', v_occ.expected_end_at, 'to', p_new_end));
end $$;

create or replace function public.release_room(p_occupancy uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_instr uuid := public.current_instructor_id();
  v_occ   room_occupancy;
  v_room  text;
  v_owner uuid;
begin
  select * into v_occ from room_occupancy where id = p_occupancy for update;
  if not found or v_occ.status <> 'active' then
    raise exception 'This session has already ended.';
  end if;
  select name into v_room from rooms where id = v_occ.room_id;

  if v_instr is not null and v_occ.instructor_id = v_instr then
    update room_occupancy
       set status = 'ended', ended_at = now(), ended_by = auth.uid()
     where id = p_occupancy;
    perform public.log_activity('room.release', 'room_occupancy', p_occupancy::text,
      jsonb_build_object('room_id', v_occ.room_id, 'room_name', v_room));
  elsif public.is_admin() then
    if coalesce(trim(p_reason), '') = '' then
      raise exception 'Please give a reason for force-releasing this room.';
    end if;
    update room_occupancy
       set status = 'force_ended', ended_at = now(), ended_by = auth.uid(), end_reason = trim(p_reason)
     where id = p_occupancy;
    select profile_id into v_owner from instructors where id = v_occ.instructor_id;
    perform public.notify_user(v_owner, 'Room released by admin',
      format('Your session in %s was ended by the administrator. Reason: %s', v_room, trim(p_reason)), '/history');
    perform public.log_activity('room.force_release', 'room_occupancy', p_occupancy::text,
      jsonb_build_object('room_id', v_occ.room_id, 'room_name', v_room, 'reason', trim(p_reason)));
  else
    raise exception 'Only the instructor using the room or the administrator can release it.';
  end if;
end $$;

create or replace function public.create_reservation(
  p_room uuid, p_starts timestamptz, p_ends timestamptz,
  p_purpose public.reservation_purpose, p_notes text default null, p_instructor uuid default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s        system_settings;
  v_now    timestamptz := now();
  v_instr  uuid;
  v_room   rooms;
  v_conf   record;
  v_mins   integer;
  v_status reservation_status;
  v_id     uuid;
  v_name   text;
begin
  if public.is_admin() and p_instructor is not null then
    v_instr := p_instructor;
    if not exists (select 1 from instructors where id = v_instr and is_active) then
      raise exception 'That instructor is not active.';
    end if;
  else
    v_instr := public.current_instructor_id();
  end if;
  if v_instr is null then
    raise exception 'Only active instructors can reserve rooms.';
  end if;
  select * into s from system_settings where id;

  select * into v_room from rooms where id = p_room for update;
  if not found or not v_room.is_active then
    raise exception 'This room is not available.';
  end if;
  if p_starts <= v_now then
    raise exception 'The reservation must start in the future.';
  end if;
  v_mins := extract(epoch from (p_ends - p_starts))::integer / 60;
  if v_mins < s.min_reservation_minutes or v_mins > s.max_reservation_minutes then
    raise exception 'A reservation must be between % minutes and % hours long.',
      s.min_reservation_minutes, round(s.max_reservation_minutes / 60.0, 1);
  end if;
  if (p_starts at time zone s.timezone)::date > (v_now at time zone s.timezone)::date + s.max_advance_days then
    raise exception 'You can reserve at most % days in advance.', s.max_advance_days;
  end if;
  perform public.assert_operating_window(p_starts, p_ends);

  select * into v_conf from public.first_blocking_hold(p_room, p_starts, p_ends, v_instr, 'reserve');
  if found then
    perform public.raise_hold_conflict(v_conf.kind, v_conf.instructor_name, v_conf.starts_at, v_conf.ends_at, v_now);
  end if;
  if exists (select 1 from room_occupancy
             where room_id = p_room and status = 'active' and expected_end_at > p_starts) then
    raise exception '% is currently occupied past your start time. Please choose a later time.', v_room.name;
  end if;

  v_status := case when s.require_reservation_approval then 'pending' else 'approved' end;
  insert into room_reservations (room_id, instructor_id, starts_at, ends_at, purpose, notes, status, created_by,
                                 decided_at)
  values (p_room, v_instr, p_starts, p_ends, p_purpose, nullif(trim(p_notes), ''), v_status, auth.uid(),
          case when v_status = 'approved' then v_now end)
  returning id into v_id;

  select full_name into v_name from instructors where id = v_instr;
  perform public.log_activity('reservation.create', 'room_reservation', v_id::text,
    jsonb_build_object('room_name', v_room.name, 'instructor', v_name, 'starts_at', p_starts,
                       'ends_at', p_ends, 'status', v_status));
  return jsonb_build_object('id', v_id, 'status', v_status);
exception
  when exclusion_violation then
    raise exception 'This room was just taken. Please choose another time.';
end $$;

create or replace function public.decide_reservation(p_reservation uuid, p_approve boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_now   timestamptz := now();
  v_res   room_reservations;
  v_room  text;
  v_conf  record;
  v_owner uuid;
  v_other record;
begin
  if not public.is_admin() then
    raise exception 'Only the administrator can approve or reject reservations.';
  end if;
  select * into v_res from room_reservations where id = p_reservation for update;
  if not found or v_res.status <> 'pending' then
    raise exception 'This request is no longer pending.';
  end if;
  perform 1 from rooms where id = v_res.room_id for update;
  select name into v_room from rooms where id = v_res.room_id;
  select profile_id into v_owner from instructors where id = v_res.instructor_id;

  if p_approve then
    if v_res.starts_at <= v_now then
      raise exception 'This request has already started and can no longer be approved.';
    end if;
    select * into v_conf from public.first_blocking_hold(v_res.room_id, v_res.starts_at, v_res.ends_at,
                                                          v_res.instructor_id, 'reserve');
    if found then
      perform public.raise_hold_conflict(v_conf.kind, v_conf.instructor_name, v_conf.starts_at, v_conf.ends_at, v_now);
    end if;

    update room_reservations
       set status = 'approved', decided_by = auth.uid(), decided_at = v_now, decision_reason = nullif(trim(p_reason), '')
     where id = p_reservation;
    perform public.notify_user(v_owner, 'Reservation approved',
      format('%s on %s, %s – %s', v_room, to_char(v_res.starts_at at time zone public.app_tz(), 'Mon DD'),
             public.fmt_time(v_res.starts_at), public.fmt_time(v_res.ends_at)), '/reservations');

    for v_other in
      select r.id, i.profile_id
      from room_reservations r join instructors i on i.id = r.instructor_id
      where r.room_id = v_res.room_id and r.status = 'pending' and r.id <> p_reservation and r.period && v_res.period
    loop
      update room_reservations
         set status = 'rejected', decided_by = auth.uid(), decided_at = v_now, decision_reason = 'Slot taken'
       where id = v_other.id;
      perform public.notify_user(v_other.profile_id, 'Reservation rejected',
        format('%s: the time slot was given to another request.', v_room), '/reservations');
    end loop;
    perform public.log_activity('reservation.approve', 'room_reservation', p_reservation::text,
      jsonb_build_object('room_name', v_room));
  else
    update room_reservations
       set status = 'rejected', decided_by = auth.uid(), decided_at = v_now, decision_reason = nullif(trim(p_reason), '')
     where id = p_reservation;
    perform public.notify_user(v_owner, 'Reservation rejected',
      format('%s on %s%s', v_room, to_char(v_res.starts_at at time zone public.app_tz(), 'Mon DD'),
             coalesce('. Reason: ' || nullif(trim(p_reason), ''), '')), '/reservations');
    perform public.log_activity('reservation.reject', 'room_reservation', p_reservation::text,
      jsonb_build_object('room_name', v_room, 'reason', p_reason));
  end if;
exception
  when exclusion_violation then
    raise exception 'Another approved reservation already uses this time slot.';
end $$;

create or replace function public.cancel_reservation(p_reservation uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_instr uuid := public.current_instructor_id();
  v_res   room_reservations;
  v_room  text;
  v_owner uuid;
begin
  select * into v_res from room_reservations where id = p_reservation for update;
  if not found or v_res.status not in ('pending', 'approved') then
    raise exception 'This reservation can no longer be cancelled.';
  end if;
  select name into v_room from rooms where id = v_res.room_id;

  if v_instr is not null and v_res.instructor_id = v_instr then
    if v_res.starts_at <= now() then
      raise exception 'A reservation can only be cancelled before it starts.';
    end if;
  elsif public.is_admin() then
    if v_res.ends_at <= now() then
      raise exception 'This reservation has already ended.';
    end if;
    select profile_id into v_owner from instructors where id = v_res.instructor_id;
    perform public.notify_user(v_owner, 'Reservation cancelled by admin',
      format('%s on %s%s', v_room, to_char(v_res.starts_at at time zone public.app_tz(), 'Mon DD'),
             coalesce('. Reason: ' || nullif(trim(p_reason), ''), '')), '/reservations');
  else
    raise exception 'You can only cancel your own reservations.';
  end if;

  update room_reservations
     set status = 'cancelled', cancelled_by = auth.uid(), cancelled_at = now(),
         decision_reason = coalesce(nullif(trim(p_reason), ''), decision_reason)
   where id = p_reservation;
  perform public.log_activity('reservation.cancel', 'room_reservation', p_reservation::text,
    jsonb_build_object('room_name', v_room, 'reason', p_reason));
end $$;

create or replace function public.release_schedule_occurrence(p_schedule uuid, p_date date)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  s       system_settings;
  v_instr uuid := public.current_instructor_id();
  v_sc    academic_schedules;
  v_sem   semesters;
  v_start timestamptz;
  v_end   timestamptz;
  v_id    uuid;
begin
  select * into s from system_settings where id;
  select * into v_sc from academic_schedules where id = p_schedule;
  if not found then
    raise exception 'Class not found.';
  end if;
  if not ((v_instr is not null and v_sc.instructor_id = v_instr) or public.is_admin()) then
    raise exception 'You can only release your own classes.';
  end if;
  if extract(isodow from p_date)::smallint <> v_sc.day_of_week then
    raise exception 'This class does not meet on that date.';
  end if;
  select * into v_sem from semesters where id = v_sc.semester_id;
  if p_date < v_sem.start_date or p_date > v_sem.end_date then
    raise exception 'That date is outside the semester.';
  end if;
  v_start := (p_date + v_sc.start_time) at time zone s.timezone;
  v_end   := (p_date + v_sc.end_time)   at time zone s.timezone;
  if v_end <= now() then
    raise exception 'This class has already ended.';
  end if;

  insert into schedule_releases (schedule_id, occurrence_date, room_id, instructor_id, starts_at, ends_at, released_by)
  values (p_schedule, p_date, v_sc.room_id, v_sc.instructor_id, v_start, v_end, auth.uid())
  returning id into v_id;

  perform public.log_activity('schedule.release_occurrence', 'schedule_release', v_id::text,
    jsonb_build_object('schedule_id', p_schedule, 'date', p_date, 'room_id', v_sc.room_id));
  return v_id;
exception
  when unique_violation then
    raise exception 'This class is already released for that date.';
end $$;

create or replace function public.revoke_schedule_release(p_release uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_instr uuid := public.current_instructor_id();
  v_rel   schedule_releases;
begin
  select * into v_rel from schedule_releases where id = p_release for update;
  if not found or v_rel.status <> 'released' then
    raise exception 'This release is no longer active.';
  end if;
  if not ((v_instr is not null and v_rel.instructor_id = v_instr) or public.is_admin()) then
    raise exception 'You can only undo releases of your own classes.';
  end if;
  if v_rel.ends_at <= now() then
    raise exception 'This class has already ended.';
  end if;
  perform 1 from rooms where id = v_rel.room_id for update;
  if exists (select 1 from room_reservations
             where room_id = v_rel.room_id and status in ('pending', 'approved')
               and period && tstzrange(v_rel.starts_at, v_rel.ends_at, '[)')) then
    raise exception 'Someone has already requested or reserved this slot, so the release cannot be undone.';
  end if;
  if exists (select 1 from room_occupancy
             where room_id = v_rel.room_id and instructor_id <> v_rel.instructor_id
               and started_at < v_rel.ends_at and coalesce(ended_at, expected_end_at) > v_rel.starts_at) then
    raise exception 'Someone has already used this slot, so the release cannot be undone.';
  end if;

  update schedule_releases set status = 'revoked', revoked_at = now() where id = p_release;
  perform public.log_activity('schedule.revoke_release', 'schedule_release', p_release::text, '{}'::jsonb);
end $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role    user_role := case when new.raw_app_meta_data->>'role' = 'instructor' then 'instructor' else 'student' end;
  v_name    text := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_domain  text;
  v_instr   uuid;
begin
  if v_role = 'student' then
    select student_email_domain into v_domain from system_settings where id;
    if lower(split_part(new.email, '@', 2)) <> lower(v_domain) then
      raise exception 'Please sign up with your @% email address.', v_domain;
    end if;
  end if;

  if v_role = 'instructor' then
    v_instr := nullif(new.raw_app_meta_data->>'instructor_id', '')::uuid;
    select full_name into v_name from instructors where id = v_instr and profile_id is null;
    if v_name is null then
      raise exception 'Invalid instructor invitation.';
    end if;
  end if;

  insert into profiles (id, role, full_name, email) values (new.id, v_role, v_name, lower(new.email));

  if v_role = 'student' then
    insert into students (profile_id, program_id)
    values (new.id, (select id from programs where code = new.raw_user_meta_data->>'program_code'));
  else
    update instructors set profile_id = new.id where id = v_instr;
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.promote_to_admin(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from profiles where email = lower(trim(p_email));
  if v_id is null then
    raise exception 'No account with that email. Sign up first, then run this again.';
  end if;
  if exists (select 1 from profiles where role = 'admin' and id <> v_id) then
    raise exception 'An admin account already exists. TSERKITA allows only one.';
  end if;
  delete from students where profile_id = v_id;
  update profiles set role = 'admin', is_active = true where id = v_id;
  insert into activity_logs (actor_id, action, entity_type, entity_id, details)
  values (null, 'account.promote_admin', 'profile', v_id::text, jsonb_build_object('email', p_email));
end $$;

create or replace function public.log_sign_in()
returns void language sql security definer set search_path = public as $$
  select public.log_activity('auth.sign_in', 'profile', auth.uid()::text, '{}'::jsonb)
  where auth.uid() is not null
$$;

create or replace function public.guard_instructor_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    if (new.full_name, new.email, new.program_id, new.is_active, new.profile_id, new.is_sample)
       is distinct from
       (old.full_name, old.email, old.program_id, old.is_active, old.profile_id, old.is_sample) then
      raise exception 'Only the administrator can change these details.';
    end if;
  end if;
  return new;
end $$;
create trigger trg_guard_instructor_update before update on public.instructors
  for each row execute function public.guard_instructor_update();

create or replace function public.on_instructor_deactivated()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.is_active and not new.is_active then
    update room_occupancy
       set status = 'force_ended', ended_at = now(), ended_by = auth.uid(), end_reason = 'Account deactivated'
     where instructor_id = new.id and status = 'active';
  end if;
  return new;
end $$;
create trigger trg_instructor_deactivated after update of is_active on public.instructors
  for each row execute function public.on_instructor_deactivated();

create or replace function public.on_profile_deactivated()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.is_active and not new.is_active then
    update room_occupancy o
       set status = 'force_ended', ended_at = now(), ended_by = auth.uid(), end_reason = 'Account deactivated'
      from instructors i
     where i.id = o.instructor_id and i.profile_id = new.id and o.status = 'active';
  end if;
  if new.role = 'admin' and old.role = 'admin' and not new.is_active then
    raise exception 'The only admin account cannot be deactivated.';
  end if;
  return new;
end $$;
create trigger trg_profile_deactivated after update of is_active on public.profiles
  for each row execute function public.on_profile_deactivated();

create or replace function public.guard_profile_role()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'Roles cannot be changed from the app.';
  end if;
  return new;
end $$;
create trigger trg_guard_profile_role before update of role on public.profiles
  for each row execute function public.guard_profile_role();

create or replace function public.guard_room_deactivation()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if old.is_active and not new.is_active then
    if exists (select 1 from room_occupancy where room_id = new.id and status = 'active') then
      raise exception '% has an active occupancy session. Release it first.', old.name;
    end if;
    select count(*) into v_count from room_reservations
     where room_id = new.id and status in ('pending', 'approved') and ends_at > now();
    if v_count > 0 then
      raise exception '% has % upcoming reservation(s). Cancel or move them first.', old.name, v_count;
    end if;
  end if;
  return new;
end $$;
create trigger trg_guard_room_deactivation before update of is_active on public.rooms
  for each row execute function public.guard_room_deactivation();

create or replace function public.audit_row_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_details jsonb;
begin
  v_details := case tg_op
    when 'UPDATE' then jsonb_build_object('before', to_jsonb(old), 'after', to_jsonb(new))
    else jsonb_build_object('row', v_row)
  end;
  insert into activity_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), tg_table_name || '.' || lower(tg_op), tg_table_name,
          coalesce(v_row->>'id', v_row->>'profile_id'), v_details);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'rooms','floors','buildings','programs','courses','sections','academic_years','semesters',
    'academic_schedules','instructors','students','profiles','system_settings','consultation_hours'
  ] loop
    execute format('create trigger trg_audit_%s after insert or update or delete on public.%I
                    for each row execute function public.audit_row_change()', t, t);
  end loop;
end $$;

create or replace function public.run_maintenance()
returns void language plpgsql security definer set search_path = public as $$
declare v record;
begin
  update room_reservations set status = 'completed' where status = 'approved' and ends_at < now();

  for v in
    select o.id, i.profile_id, r.name
    from room_occupancy o
    join instructors i on i.id = o.instructor_id
    join rooms r on r.id = o.room_id
    where o.status = 'active' and o.expected_end_at < now()
  loop
    perform public.notify_user(v.profile_id, 'Still using ' || v.name || '?',
      'Your expected end time has passed. Release the room or extend your session.', '/', 'overdue:' || v.id);
  end loop;
end $$;

create or replace function public.delete_sample_data()
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Only the administrator can do this.';
  end if;
  delete from room_occupancy  where instructor_id in (select id from instructors where is_sample);
  delete from room_reservations where instructor_id in (select id from instructors where is_sample);
  delete from schedule_releases where schedule_id in (
    select id from academic_schedules
    where is_sample
       or instructor_id in (select id from instructors where is_sample)
       or course_id in (select id from courses where is_sample)
       or section_id in (select id from sections where is_sample)
       or semester_id in (select id from semesters where is_sample));
  delete from academic_schedules
   where is_sample
      or instructor_id in (select id from instructors where is_sample)
      or course_id in (select id from courses where is_sample)
      or section_id in (select id from sections where is_sample)
      or semester_id in (select id from semesters where is_sample);
  delete from instructors where is_sample and profile_id is null;
  delete from courses where is_sample;
  delete from sections where is_sample;
  delete from semesters where is_sample;
  delete from academic_years where is_sample and not exists (
    select 1 from semesters s where s.academic_year_id = academic_years.id);
  perform public.log_activity('admin.delete_sample_data', 'system', null, '{}'::jsonb);
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.app_tz(),
  public.fmt_time(timestamptz),
  public.current_user_role(),
  public.is_admin(),
  public.is_staff(),
  public.current_instructor_id(),
  public.time_to_minutes(time),
  public.get_room_statuses(),
  public.get_room_day(uuid, date),
  public.occupy_room(uuid, timestamptz),
  public.extend_occupancy(uuid, timestamptz),
  public.release_room(uuid, text),
  public.create_reservation(uuid, timestamptz, timestamptz, public.reservation_purpose, text, uuid),
  public.decide_reservation(uuid, boolean, text),
  public.cancel_reservation(uuid, text),
  public.release_schedule_occurrence(uuid, date),
  public.revoke_schedule_release(uuid),
  public.log_sign_in(),
  public.delete_sample_data()
to authenticated;

alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
