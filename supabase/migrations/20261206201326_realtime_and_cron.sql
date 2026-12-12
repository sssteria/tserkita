-- Migration 20261206201326_realtime_and_cron (exported from the live "tserkita" project)

alter publication supabase_realtime
  add table public.room_occupancy, public.room_reservations, public.schedule_releases, public.notifications;

create extension if not exists pg_cron;
grant usage on schema cron to postgres;

select cron.schedule('tserkita-maintenance', '* * * * *', $$select public.run_maintenance()$$);
