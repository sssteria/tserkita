-- Migration 20261206203101_invite_links_by_email (exported from the live "tserkita" project)

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_invited boolean := new.invited_at is not null or new.raw_app_meta_data->>'role' = 'instructor';
  v_role    user_role;
  v_name    text := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_domain  text;
  v_instr   uuid;
begin
  if v_invited then
    -- Only the server (secret key) can invite or set app_metadata, so this path is admin-controlled.
    v_instr := nullif(new.raw_app_meta_data->>'instructor_id', '')::uuid;
    if v_instr is null then
      select id into v_instr from instructors
       where lower(email) = lower(new.email) and profile_id is null and is_active
       limit 1;
    end if;
    select full_name into v_name from instructors where id = v_instr and profile_id is null;
    if v_name is null then
      raise exception 'Invalid instructor invitation.';
    end if;
    v_role := 'instructor';
  else
    v_role := 'student';
    select student_email_domain into v_domain from system_settings where id;
    if lower(split_part(new.email, '@', 2)) <> lower(v_domain) then
      raise exception 'Please sign up with your @% email address.', v_domain;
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
