-- New staff roles: operations, logistics, transport & delivery, read-only director (investor portal)
alter type public.app_role add value if not exists 'operations_manager';
alter type public.app_role add value if not exists 'logistics_manager';
alter type public.app_role add value if not exists 'logistics_personnel';
alter type public.app_role add value if not exists 'transport_manager';
alter type public.app_role add value if not exists 'transport_personnel';
alter type public.app_role add value if not exists 'director';
