-- ZimEquip operational additions. Safe to apply after the initial schema.
alter table public.factory_projects add column if not exists budget_range text;
create index if not exists engineering_requests_customer_created_idx on public.engineering_requests(customer_id,created_at desc);
create index if not exists floor_plan_uploads_project_created_idx on public.floor_plan_uploads(project_id,created_at desc);
create index if not exists products_slug_published_idx on public.products(slug,published);
