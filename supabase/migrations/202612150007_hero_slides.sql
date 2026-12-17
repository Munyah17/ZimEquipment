create table public.hero_slides(id uuid primary key default gen_random_uuid(),eyebrow text,title text not null,highlight text,description text,cta_label text,cta_url text,image_url text,sort_order int default 0,active boolean default false,created_at timestamptz default now());
alter table public.hero_slides enable row level security;
create policy "active hero slides public read" on public.hero_slides for select using(active=true);
create policy "staff manage hero slides" on public.hero_slides for all using(public.has_staff_role()) with check(public.has_staff_role());
