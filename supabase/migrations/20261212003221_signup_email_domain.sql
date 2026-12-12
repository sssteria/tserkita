-- Migration 20261212003221_signup_email_domain (exported from the live "tserkita" project)

-- Lets the public sign-up page show and pre-check the required student email domain.
create or replace function public.signup_email_domain()
returns text
language sql
stable
security definer
set search_path = public
as $$ select student_email_domain from system_settings where id $$;

revoke all on function public.signup_email_domain() from public;
grant execute on function public.signup_email_domain() to anon, authenticated;
