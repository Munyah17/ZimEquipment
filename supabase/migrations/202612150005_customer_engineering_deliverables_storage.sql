-- Allow customers to retrieve only published engineering deliverables linked to their own factory project.
drop policy if exists "customer read published engineering deliverable files" on storage.objects;
create policy "customer read published engineering deliverable files"
on storage.objects for select
using (
  bucket_id='zimequip-private'
  and exists (
    select 1
    from public.engineering_deliverables d
    join public.factory_projects p on p.id=d.project_id
    where d.storage_path=name
      and d.status='published'
      and p.customer_id=auth.uid()
  )
);
