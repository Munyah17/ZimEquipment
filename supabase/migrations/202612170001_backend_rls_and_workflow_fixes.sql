-- Fix customer maintenance self-service RLS (required by MaintenanceDesk customer mode)
-- and make handle_new_user idempotent + add operational indexes for orders, quotes & maintenance.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, phone, company_name)
  values(
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'company_name'
  )
  on conflict (id) do nothing;

  insert into public.user_roles(user_id, role)
  values(new.id, 'customer')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

-- Allow customers to create and update their own maintenance plans
drop policy if exists "customer create own maintenance plans" on public.maintenance_plans;
create policy "customer create own maintenance plans"
on public.maintenance_plans for insert
with check (
  customer_id = auth.uid()
  and (
    project_id is null
    or exists (
      select 1 from public.factory_projects p
      where p.id = project_id and p.customer_id = auth.uid()
    )
  )
);

drop policy if exists "customer update own maintenance plans" on public.maintenance_plans;
create policy "customer update own maintenance plans"
on public.maintenance_plans for update
using (customer_id = auth.uid())
with check (customer_id = auth.uid());

-- Allow customers to create and update tasks on their own maintenance plans
drop policy if exists "customer create own maintenance tasks" on public.maintenance_tasks;
create policy "customer create own maintenance tasks"
on public.maintenance_tasks for insert
with check (
  exists (
    select 1 from public.maintenance_plans m
    where m.id = plan_id and m.customer_id = auth.uid()
  )
);

drop policy if exists "customer update own maintenance tasks" on public.maintenance_tasks;
create policy "customer update own maintenance tasks"
on public.maintenance_tasks for update
using (
  exists (
    select 1 from public.maintenance_plans m
    where m.id = plan_id and m.customer_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.maintenance_plans m
    where m.id = plan_id and m.customer_id = auth.uid()
  )
);

-- Allow customers to mark their own notifications as read
drop policy if exists "customer mark own notifications read" on public.notifications;
create policy "customer mark own notifications read"
on public.notifications for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Allow PDF technical manuals in zimequip-public (used by Support.tsx public document library)
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
where id = 'zimequip-public';

-- Fix ambiguous column reference in engineering deliverable storage policy:
-- factory_projects also has a "name" column, so unqualified "name" resolved to p.name instead of storage.objects.name
drop policy if exists "customer read published engineering deliverable files" on storage.objects;
create policy "customer read published engineering deliverable files"
on storage.objects for select
using (
  bucket_id = 'zimequip-private'
  and exists (
    select 1
    from public.engineering_deliverables d
    join public.factory_projects p on p.id = d.project_id
    where d.storage_path = storage.objects.name
      and d.status = 'published'
      and p.customer_id = auth.uid()
  )
);

-- Operational indexes for orders, quotations, support tickets & maintenance
create index if not exists quotations_customer_created_idx on public.quotations(customer_id, created_at desc);
create index if not exists orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index if not exists order_events_order_created_idx on public.order_events(order_id, created_at desc);
create index if not exists support_tickets_customer_created_idx on public.support_tickets(customer_id, created_at desc);
create index if not exists maintenance_plans_customer_date_idx on public.maintenance_plans(customer_id, next_service_date);
create index if not exists maintenance_tasks_plan_due_idx on public.maintenance_tasks(plan_id, due_date);
