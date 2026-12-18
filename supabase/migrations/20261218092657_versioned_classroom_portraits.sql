-- Give each replacement portrait a new URL so a cached image cannot outlive
-- the profile update. Keep the original filenames and owner restriction valid.
alter table public.ocean_profiles
  drop constraint demo_portrait_in_own_folder,
  add constraint demo_portrait_in_own_folder check (
    demo_avatar_path is null or
    demo_avatar_path ~ ('^' || id::text || '/demo/avatar(-[0-9a-f]{12})?[.]jpg$')
  );
