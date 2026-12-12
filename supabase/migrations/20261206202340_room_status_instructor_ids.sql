-- Migration 20261206202340_room_status_instructor_ids (exported from the live "tserkita" project)

drop function if exists public.get_room_statuses();

create function public.get_room_statuses()
returns table (
  room_id uuid, room_name text, room_code text, floor_level smallint, floor_name text, sort_order integer,
  room_is_active boolean, status text,
  occupancy_id uuid, occupant_instructor_id uuid, occupant_name text,
  occupied_since timestamptz, expected_end_at timestamptz, is_overdue boolean,
  hold_kind text, hold_label text, hold_instructor_name text,
  hold_starts_at timestamptz, hold_ends_at timestamptz, hold_no_show boolean,
  next_kind text, next_label text, next_instructor_name text,
  next_starts_at timestamptz, next_ends_at timestamptz,
  hold_instructor_id uuid, next_instructor_id uuid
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
         nxt.instructor_name, nxt.starts_at, nxt.ends_at,
         cur.instructor_id, nxt.instructor_id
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

revoke execute on function public.get_room_statuses() from public, anon;
grant execute on function public.get_room_statuses() to authenticated;
