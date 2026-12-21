-- RentFlow M1 database security contract.
-- Run with psql against a local or hosted test database after migrations.
begin;

do $$
declare
  v_missing text;
begin
  select string_agg(c.relname, ', ' order by c.relname)
    into v_missing
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and c.relname = any(array[
      'profiles', 'businesses', 'business_memberships',
      'business_settings', 'audit_events'
    ])
    and (not c.relrowsecurity or not c.relforcerowsecurity);

  if v_missing is not null then
    raise exception 'RLS is not enabled and forced on: %', v_missing;
  end if;

  if exists (
    select 1 from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
      and table_name = any(array[
        'profiles', 'businesses', 'business_memberships',
        'business_settings', 'audit_events'
      ])
  ) then
    raise exception 'anon has direct privileges on RentFlow core tables';
  end if;

  if has_table_privilege('authenticated', 'public.businesses', 'INSERT')
     or has_table_privilege('authenticated', 'public.businesses', 'UPDATE')
     or has_table_privilege('authenticated', 'public.businesses', 'DELETE') then
    raise exception 'authenticated has direct write privileges on tenant root rows';
  end if;

  if has_table_privilege('authenticated', 'public.business_memberships', 'INSERT')
     or has_table_privilege('authenticated', 'public.business_memberships', 'UPDATE')
     or has_table_privilege('authenticated', 'public.business_memberships', 'DELETE') then
    raise exception 'authenticated can mutate memberships directly';
  end if;

  if has_table_privilege('authenticated', 'public.audit_events', 'INSERT')
     or has_table_privilege('authenticated', 'public.audit_events', 'UPDATE')
     or has_table_privilege('authenticated', 'public.audit_events', 'DELETE') then
    raise exception 'authenticated can mutate append-only audit events';
  end if;

  if has_table_privilege('authenticated', 'public.profiles', 'INSERT')
     or has_column_privilege('authenticated', 'public.profiles', 'id', 'UPDATE') then
    raise exception 'profile creation or ownership mutation is exposed';
  end if;

  if not has_column_privilege('authenticated', 'public.profiles', 'full_name', 'UPDATE')
     or not has_column_privilege('authenticated', 'public.profiles', 'phone', 'UPDATE') then
    raise exception 'profile self-service fields are not writable';
  end if;

  if not has_function_privilege('authenticated', 'public.create_business(text,text,text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.create_business(text,text,text)', 'EXECUTE') then
    raise exception 'create_business execution grants are incorrect';
  end if;

  if not has_function_privilege('authenticated', 'private.create_business(text,text,text)', 'EXECUTE')
     or has_function_privilege('anon', 'private.create_business(text,text,text)', 'EXECUTE') then
    raise exception 'private create_business execution grants are incorrect';
  end if;

  if (select prosecdef from pg_proc where oid = 'private.create_business(text,text,text)'::regprocedure) is not true
     or (select prosecdef from pg_proc where oid = 'public.create_business(text,text,text)'::regprocedure) is not false then
    raise exception 'create_business must use a private SECURITY DEFINER implementation and a public SECURITY INVOKER wrapper';
  end if;

  if has_schema_privilege('anon', 'private', 'USAGE')
     or not has_schema_privilege('authenticated', 'private', 'USAGE') then
    raise exception 'private schema usage grants are incorrect';
  end if;

  if not has_function_privilege('authenticated', 'private.create_reservation(uuid,uuid,uuid,timestamp with time zone,timestamp with time zone,text)', 'EXECUTE')
     or has_function_privilege('anon', 'private.create_reservation(uuid,uuid,uuid,timestamp with time zone,timestamp with time zone,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.create_reservation(uuid,uuid,uuid,timestamp with time zone,timestamp with time zone,text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.create_reservation(uuid,uuid,uuid,timestamp with time zone,timestamp with time zone,text)', 'EXECUTE') then
    raise exception 'create_reservation execution grants are incorrect';
  end if;

  if (select prosecdef from pg_proc where oid = 'private.create_reservation(uuid,uuid,uuid,timestamp with time zone,timestamp with time zone,text)'::regprocedure) is not true
     or (select prosecdef from pg_proc where oid = 'public.create_reservation(uuid,uuid,uuid,timestamp with time zone,timestamp with time zone,text)'::regprocedure) is not false then
    raise exception 'create_reservation must use a private SECURITY DEFINER implementation and a public SECURITY INVOKER wrapper';
  end if;

  if not has_function_privilege('authenticated', 'private.is_global_admin()', 'EXECUTE')
     or has_function_privilege('anon', 'private.is_global_admin()', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.is_global_admin()', 'EXECUTE')
     or has_function_privilege('anon', 'public.is_global_admin()', 'EXECUTE') then
    raise exception 'global admin RPC execution grants are incorrect';
  end if;

  if (select prosecdef from pg_proc where oid = 'private.is_global_admin()'::regprocedure) is not true
     or (select prosecdef from pg_proc where oid = 'public.is_global_admin()'::regprocedure) is not false then
    raise exception 'global admin must use a private SECURITY DEFINER implementation and a public SECURITY INVOKER wrapper';
  end if;

  if has_table_privilege('authenticated', 'private.global_admins', 'SELECT')
     or has_table_privilege('authenticated', 'private.global_admins', 'INSERT')
     or has_table_privilege('authenticated', 'private.global_admin_audit', 'SELECT') then
    raise exception 'global admin authority or audit tables are directly accessible';
  end if;

  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'business_memberships'
      and t.tgname = 'memberships_audit_change'
      and not t.tgisinternal
  ) then
    raise exception 'membership audit trigger is missing';
  end if;

  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = any(array[
        'audit_membership_change', 'audit_business_update',
        'audit_business_settings_update', 'bootstrap_business',
        'handle_new_auth_user', 'is_business_member', 'has_business_role'
      ])
      and p.prosecdef
      and not ('search_path=pg_catalog' = any(coalesce(p.proconfig, array[]::text[])))
  ) then
    raise exception 'SECURITY DEFINER function has unsafe search_path';
  end if;
end;
$$;

rollback;
