-- Allow authorised staff to publish and maintain private engineering deliverables.
create policy "staff upload private engineering files" on storage.objects for insert with check(bucket_id='zimequip-private' and public.has_staff_role());
create policy "staff update private engineering files" on storage.objects for update using(bucket_id='zimequip-private' and public.has_staff_role()) with check(bucket_id='zimequip-private' and public.has_staff_role());
create policy "staff delete private engineering files" on storage.objects for delete using(bucket_id='zimequip-private' and public.has_staff_role());
-- Permit authorised staff to maintain public catalogue assets.
create policy "staff update public catalogue assets" on storage.objects for update using(bucket_id='zimequip-public' and public.has_staff_role()) with check(bucket_id='zimequip-public' and public.has_staff_role());
create policy "staff delete public catalogue assets" on storage.objects for delete using(bucket_id='zimequip-public' and public.has_staff_role());
