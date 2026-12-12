-- Migration 20261212005620_instructor_photos_bucket (exported from the live "tserkita" project)

-- Public bucket for instructor profile photos. Files live under "<instructor_id>/...".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('instructor-photos', 'instructor-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "instructor photos: owner or admin can upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'instructor-photos'
    and ((storage.foldername(name))[1] = public.current_instructor_id()::text or public.is_admin())
  );

create policy "instructor photos: owner or admin can update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'instructor-photos'
    and ((storage.foldername(name))[1] = public.current_instructor_id()::text or public.is_admin())
  );

create policy "instructor photos: owner or admin can delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'instructor-photos'
    and ((storage.foldername(name))[1] = public.current_instructor_id()::text or public.is_admin())
  );
