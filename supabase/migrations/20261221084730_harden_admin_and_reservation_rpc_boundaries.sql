create or replace function private.is_global_admin()
returns boolean language sql stable security definer set search_path='pg_catalog'
as $$ select exists(select 1 from private.global_admins ga where ga.user_id=(select auth.uid())); $$;
revoke all on function private.is_global_admin() from public,anon;
grant execute on function private.is_global_admin() to authenticated;
create or replace function public.is_global_admin()
returns boolean language sql stable security invoker set search_path=''
as $$ select private.is_global_admin(); $$;
revoke all on function public.is_global_admin() from public,anon;
grant execute on function public.is_global_admin() to authenticated;
create or replace function public.create_reservation(p_business_id uuid,p_vehicle_id uuid,p_customer_id uuid,p_start_at timestamptz,p_end_at timestamptz,p_notes text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_reservation(p_business_id,p_vehicle_id,p_customer_id,p_start_at,p_end_at,p_notes); $$;
revoke all on function public.create_reservation(uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon;
grant execute on function public.create_reservation(uuid,uuid,uuid,timestamptz,timestamptz,text) to authenticated;