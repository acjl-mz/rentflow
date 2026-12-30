-- RentFlow M2 database contract. Read-only catalogue assertions; safe to run against the
-- configured integration database. No fixture rows or schema mutations are created.
begin;

do $$
declare
  v_definition text;
  v_bucket record;
begin
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='vehicle_documents'
      and c.relrowsecurity and c.relforcerowsecurity
  ) then raise exception 'vehicle_documents must exist with enabled and forced RLS'; end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='reservation_extensions'
      and c.relrowsecurity and c.relforcerowsecurity
  ) then raise exception 'reservation_extensions must exist with enabled and forced RLS'; end if;

  select * into v_bucket from storage.buckets where id='rentflow-vehicle-documents';
  if not found or v_bucket.public is distinct from false
     or v_bucket.file_size_limit <> 10485760
     or v_bucket.allowed_mime_types <> array['application/pdf','image/jpeg','image/png']::text[] then
    raise exception 'private vehicle document bucket configuration is incorrect';
  end if;

  if (select count(*) from pg_policies where schemaname='storage' and tablename='objects'
      and policyname in ('rentflow_vehicle_documents_select','rentflow_vehicle_documents_insert','rentflow_vehicle_documents_delete')) <> 3 then
    raise exception 'vehicle document Storage policies are incomplete';
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='vehicle_documents' and policyname='vehicle_documents_member_select')
     or not exists (select 1 from pg_policies where schemaname='public' and tablename='vehicle_documents' and policyname='vehicle_documents_operator_insert')
     or not exists (select 1 from pg_policies where schemaname='public' and tablename='vehicle_documents' and policyname='vehicle_documents_admin_delete')
     or not exists (select 1 from pg_policies where schemaname='public' and tablename='reservation_extensions' and policyname='reservation_extensions_member_select')
     or not exists (select 1 from pg_policies where schemaname='public' and tablename='reservation_extensions' and policyname='reservation_extensions_operator_insert') then
    raise exception 'M2 tenant or role policies are incomplete';
  end if;

  -- Public operational tables must never be directly accessible to anon.
  foreach v_definition in array array['vehicles','customers','reservations','vehicle_documents','reservation_extensions'] loop
    if has_table_privilege('anon',format('public.%I',v_definition),'SELECT')
       or has_table_privilege('anon',format('public.%I',v_definition),'INSERT')
       or has_table_privilege('anon',format('public.%I',v_definition),'UPDATE')
       or has_table_privilege('anon',format('public.%I',v_definition),'DELETE')
       or has_table_privilege('anon',format('public.%I',v_definition),'TRUNCATE')
       or has_table_privilege('anon',format('public.%I',v_definition),'REFERENCES')
       or has_table_privilege('anon',format('public.%I',v_definition),'TRIGGER') then
      raise exception 'anon has an unexpected direct privilege on public.%',v_definition;
    end if;
    if has_table_privilege('authenticated',format('public.%I',v_definition),'TRUNCATE')
       or has_table_privilege('authenticated',format('public.%I',v_definition),'REFERENCES')
       or has_table_privilege('authenticated',format('public.%I',v_definition),'TRIGGER') then
      raise exception 'authenticated has an unexpected structural privilege on public.%',v_definition;
    end if;
  end loop;

  if not has_table_privilege('authenticated','public.vehicles','SELECT')
     or not has_table_privilege('authenticated','public.vehicles','INSERT')
     or not has_table_privilege('authenticated','public.vehicles','UPDATE')
     or not has_table_privilege('authenticated','public.vehicles','DELETE')
     or not has_table_privilege('authenticated','public.customers','SELECT')
     or not has_table_privilege('authenticated','public.customers','INSERT')
     or not has_table_privilege('authenticated','public.customers','UPDATE')
     or not has_table_privilege('authenticated','public.customers','DELETE')
     or not has_table_privilege('authenticated','public.reservations','SELECT')
     or not has_table_privilege('authenticated','public.reservations','UPDATE')
     or not has_table_privilege('authenticated','public.vehicle_documents','SELECT')
     or not has_table_privilege('authenticated','public.vehicle_documents','INSERT')
     or not has_table_privilege('authenticated','public.vehicle_documents','DELETE')
     or not has_table_privilege('authenticated','public.reservation_extensions','SELECT')
     or not has_table_privilege('authenticated','public.reservation_extensions','INSERT')
     or has_table_privilege('authenticated','public.reservation_extensions','UPDATE')
     or has_table_privilege('authenticated','public.reservation_extensions','DELETE') then
    raise exception 'M2 authenticated table grants do not match the least-privilege operational contract';
  end if;

  if not has_function_privilege('authenticated','public.update_pending_reservation(uuid,uuid,uuid,uuid,timestamp with time zone,timestamp with time zone)','EXECUTE')
     or has_function_privilege('anon','public.update_pending_reservation(uuid,uuid,uuid,uuid,timestamp with time zone,timestamp with time zone)','EXECUTE')
     or not has_function_privilege('authenticated','public.decide_reservation_extension(uuid,text,text)','EXECUTE')
     or has_function_privilege('anon','public.decide_reservation_extension(uuid,text,text)','EXECUTE') then
    raise exception 'M2 RPC execution grants are incorrect';
  end if;

  if (select prosecdef from pg_proc where oid='private.update_pending_reservation(uuid,uuid,uuid,uuid,timestamp with time zone,timestamp with time zone)'::regprocedure) is not true
     or (select prosecdef from pg_proc where oid='public.update_pending_reservation(uuid,uuid,uuid,uuid,timestamp with time zone,timestamp with time zone)'::regprocedure) is not false
     or (select prosecdef from pg_proc where oid='private.decide_reservation_extension(uuid,text,text)'::regprocedure) is not true
     or (select prosecdef from pg_proc where oid='public.decide_reservation_extension(uuid,text,text)'::regprocedure) is not false then
    raise exception 'M2 RPC wrappers and private implementations have incorrect security modes';
  end if;

  if not exists (select 1 from pg_indexes where schemaname='public' and indexname='reservation_extensions_one_pending_per_reservation_uidx') then
    raise exception 'one-pending-extension unique index is missing';
  end if;
  if not exists (
    select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='reservations' and t.tgname='reservations_audit' and not t.tgisinternal
  ) then raise exception 'reservation audit trigger is missing'; end if;

  if not exists (
    select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='vehicle_documents' and t.tgname='vehicle_documents_audit' and not t.tgisinternal
  ) or not exists (
    select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='reservation_extensions' and t.tgname='reservation_extensions_audit' and not t.tgisinternal
  ) then raise exception 'M2 document and extension audit triggers are missing'; end if;

  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='private' and p.proname='audit_operational_record' and p.prosecdef
  ) then raise exception 'private operational audit function is missing or not SECURITY DEFINER'; end if;

  if exists (
    select 1 from pg_policies
    where schemaname='storage' and tablename='objects'
      and policyname='rentflow_vehicle_documents_select'
      and (qual not ilike '%private.is_business_member%' or qual not ilike '%bucket_id%')
  ) then raise exception 'Storage read policy does not enforce business membership'; end if;
  if exists (
    select 1 from pg_policies
    where schemaname='storage' and tablename='objects'
      and policyname='rentflow_vehicle_documents_insert'
      and (with_check not ilike '%private.has_business_role%' or with_check not ilike '%bucket_id%')
  ) then raise exception 'Storage upload policy does not enforce operational role'; end if;
  if exists (
    select 1 from pg_policies
    where schemaname='storage' and tablename='objects'
      and policyname='rentflow_vehicle_documents_delete'
      and (qual not ilike '%private.has_business_role%' or qual not ilike '%bucket_id%')
  ) then raise exception 'Storage delete policy does not enforce administrative role'; end if;


  select pg_get_functiondef('private.audit_reservation_change()'::regprocedure) into v_definition;
  if position('before_data' in v_definition)=0 or position('after_data' in v_definition)=0
     or position('daily_rate_snapshot' in v_definition)=0 or position('total_amount' in v_definition)=0
     or position('reservation.updated' in v_definition)=0
     or position('notes' in v_definition)=0 then
    raise exception 'reservation audit function does not preserve complete operational snapshots';
  end if;
end;
$$;

rollback;
