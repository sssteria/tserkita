-- Migration 20261206201322_rls (exported from the live "tserkita" project)

do $$
declare t text;
begin
  foreach t in array array[
    'system_settings','departments','programs','profiles','instructors','students','buildings','floors',
    'rooms','courses','instructor_courses','sections','academic_years','semesters','academic_schedules',
    'schedule_releases','room_reservations','room_occupancy','consultation_hours','notifications','activity_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon;

do $$
declare t text;
begin
  foreach t in array array[
    'departments','programs','buildings','floors','rooms','courses','instructor_courses',
    'sections','academic_years','semesters','academic_schedules'
  ] loop
    execute format($p$create policy "signed-in users can read" on public.%I
                     for select to authenticated using (public.current_user_role() is not null)$p$, t);
    execute format($p$create policy "admin can insert" on public.%I
                     for insert to authenticated with check (public.is_admin())$p$, t);
    execute format($p$create policy "admin can update" on public.%I
                     for update to authenticated using (public.is_admin()) with check (public.is_admin())$p$, t);
    execute format($p$create policy "admin can delete" on public.%I
                     for delete to authenticated using (public.is_admin())$p$, t);
  end loop;
end $$;

create policy "signed-in users can read" on public.system_settings
  for select to authenticated using (public.current_user_role() is not null);
create policy "admin can update" on public.system_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "read own, staff, or all as admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or role in ('instructor', 'admin') or public.is_admin());
create policy "admin can update" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "read own or as admin" on public.students
  for select to authenticated using (profile_id = auth.uid() or public.is_admin());
create policy "admin can update" on public.students
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "signed-in users can read" on public.instructors
  for select to authenticated using (public.current_user_role() is not null);
create policy "self or admin can update" on public.instructors
  for update to authenticated
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());
create policy "admin can insert" on public.instructors
  for insert to authenticated with check (public.is_admin());
create policy "admin can delete" on public.instructors
  for delete to authenticated using (public.is_admin());

create policy "signed-in users can read" on public.consultation_hours
  for select to authenticated using (public.current_user_role() is not null);
create policy "owner or admin can insert" on public.consultation_hours
  for insert to authenticated
  with check (instructor_id = public.current_instructor_id() or public.is_admin());
create policy "owner or admin can update" on public.consultation_hours
  for update to authenticated
  using (instructor_id = public.current_instructor_id() or public.is_admin())
  with check (instructor_id = public.current_instructor_id() or public.is_admin());
create policy "owner or admin can delete" on public.consultation_hours
  for delete to authenticated
  using (instructor_id = public.current_instructor_id() or public.is_admin());

create policy "signed-in users can read" on public.room_occupancy
  for select to authenticated using (public.current_user_role() is not null);

create policy "signed-in users can read" on public.schedule_releases
  for select to authenticated using (public.current_user_role() is not null);

create policy "staff can read" on public.room_reservations
  for select to authenticated using (public.is_staff());

create policy "read own" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "mark own as read" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own" on public.notifications
  for delete to authenticated using (user_id = auth.uid());
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "admin can read" on public.activity_logs
  for select to authenticated using (public.is_admin());
