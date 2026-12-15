-- Tighten customer/staff write boundaries for project operations.
drop policy if exists "project owner or staff update" on public.factory_projects;
create policy "staff update factory project stages" on public.factory_projects for update using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "project documents owner or staff" on public.factory_project_documents;
create policy "project documents owner or staff read" on public.factory_project_documents for select using(public.has_staff_role() or exists(select 1 from public.factory_projects p where p.id=project_id and p.customer_id=auth.uid()));
create policy "customer upload project documents" on public.factory_project_documents for insert with check(uploaded_by=auth.uid() and exists(select 1 from public.factory_projects p where p.id=project_id and p.customer_id=auth.uid()));
create policy "staff manage project documents" on public.factory_project_documents for all using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "engineering request owner or staff" on public.engineering_requests;
create policy "engineering requests owner or staff read" on public.engineering_requests for select using(customer_id=auth.uid() or public.has_staff_role());
create policy "customer submit engineering request" on public.engineering_requests for insert with check(customer_id=auth.uid() and (project_id is null or exists(select 1 from public.factory_projects p where p.id=project_id and p.customer_id=auth.uid())));
create policy "staff manage engineering requests" on public.engineering_requests for all using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "floor plan owner or staff" on public.floor_plan_uploads;
create policy "floor plan owner or staff read" on public.floor_plan_uploads for select using(public.has_staff_role() or (customer_id=auth.uid() and exists(select 1 from public.factory_projects p where p.id=project_id and p.customer_id=auth.uid())));
create policy "customer upload own project floor plans" on public.floor_plan_uploads for insert with check(customer_id=auth.uid() and exists(select 1 from public.factory_projects p where p.id=project_id and p.customer_id=auth.uid()));
create policy "staff manage floor plan records" on public.floor_plan_uploads for all using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "support ticket owner or staff" on public.support_tickets;
create policy "support tickets owner or staff read" on public.support_tickets for select using(customer_id=auth.uid() or public.has_staff_role());
create policy "customer submit support ticket" on public.support_tickets for insert with check(customer_id=auth.uid() and (project_id is null or exists(select 1 from public.factory_projects p where p.id=project_id and p.customer_id=auth.uid())));
create policy "staff manage support tickets" on public.support_tickets for all using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "maintenance owner or staff" on public.maintenance_plans;
create policy "maintenance plans owner or staff read" on public.maintenance_plans for select using(customer_id=auth.uid() or public.has_staff_role());
create policy "staff manage maintenance plans" on public.maintenance_plans for all using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "maintenance task owner or staff" on public.maintenance_tasks;
create policy "maintenance tasks owner or staff read" on public.maintenance_tasks for select using(public.has_staff_role() or exists(select 1 from public.maintenance_plans m where m.id=plan_id and m.customer_id=auth.uid()));
create policy "staff manage maintenance tasks" on public.maintenance_tasks for all using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "service record owner or staff" on public.service_records;
create policy "service records owner or staff read" on public.service_records for select using(customer_id=auth.uid() or public.has_staff_role());
create policy "staff manage service records" on public.service_records for all using(public.has_staff_role()) with check(public.has_staff_role());

drop policy if exists "notification owner or staff" on public.notifications;
create policy "notification owner or staff read" on public.notifications for select using(user_id=auth.uid() or public.has_staff_role());
create policy "staff manage notifications" on public.notifications for all using(public.has_staff_role()) with check(public.has_staff_role());
