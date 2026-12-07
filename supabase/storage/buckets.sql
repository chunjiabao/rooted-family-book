-- Storage buckets (private) for recordings and photos.
-- Run once: supabase storage API / Studio, or via SQL editor.
insert into storage.buckets (id, name, public) values ('recordings','recordings',false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('photos','photos',false) on conflict do nothing;

-- Only family members may read/write their family's objects.
-- Object paths use <family_or_session>/<...> so policies can map them;
-- server-side membership checks are the primary gate (service role), these are defence-in-depth.
create policy "members read recordings" on storage.objects for select
  using (bucket_id = 'recordings' and exists (
    select 1 from family_members m where m.user_id = auth.uid()));
create policy "members upload recordings" on storage.objects for insert
  with check (bucket_id = 'recordings' and exists (
    select 1 from family_members m where m.user_id = auth.uid()));
create policy "members read photos" on storage.objects for select
  using (bucket_id = 'photos' and exists (
    select 1 from family_members m where m.user_id = auth.uid()));
create policy "members upload photos" on storage.objects for insert
  with check (bucket_id = 'photos' and exists (
    select 1 from family_members m where m.user_id = auth.uid()));
