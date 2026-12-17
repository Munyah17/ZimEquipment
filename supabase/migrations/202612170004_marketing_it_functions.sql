-- Requires 202612170003 applied first (enum values must commit before use)

-- Staff portal access now includes marketing and IT support
create or replace function public.has_staff_role() returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from public.user_roles where user_id=auth.uid() and role in('super_admin','admin','sales_engineer','engineering_manager','technical_engineer','operations_manager','logistics_manager','logistics_personnel','transport_manager','transport_personnel','director','marketing','it_support'))$$;

-- Manage/write access includes marketing (promos, content) and IT support (accounts, systems)
create or replace function public.has_manage_role() returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from public.user_roles where user_id=auth.uid() and role in('super_admin','admin','sales_engineer','engineering_manager','technical_engineer','operations_manager','logistics_manager','logistics_personnel','transport_manager','transport_personnel','marketing','it_support'))$$;

-- IT support manages user accounts: role policies check has_admin_role
create or replace function public.has_admin_role() returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from public.user_roles where user_id=auth.uid() and role in('super_admin','admin','it_support'))$$;
