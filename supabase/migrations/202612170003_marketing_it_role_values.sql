-- Department roles: marketing analytics desk and virtual IT support branch
alter type public.app_role add value if not exists 'marketing';
alter type public.app_role add value if not exists 'it_support';
