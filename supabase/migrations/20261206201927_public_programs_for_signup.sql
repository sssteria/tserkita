-- Migration 20261206201927_public_programs_for_signup (exported from the live "tserkita" project)

grant select (id, code, name) on public.programs to anon;
create policy "visitors can read programs for sign-up" on public.programs
  for select to anon using (true);
