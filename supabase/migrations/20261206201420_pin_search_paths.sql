-- Migration 20261206201420_pin_search_paths (exported from the live "tserkita" project)

alter function public.set_updated_at() set search_path = public;
alter function public.guard_profile_role() set search_path = public;
alter function public.time_to_minutes(time) set search_path = public;
