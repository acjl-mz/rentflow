-- M7 customer portal RPC privilege and SECURITY INVOKER regression checks.
do $$
declare
  v_portal_definer boolean;
  v_review_definer boolean;
  v_private_anon_tables integer;
  v_public_exec_grants integer;
  v_wrapper_public_exec integer;
begin
  select prosecdef into v_portal_definer
  from pg_proc where oid='public.get_rental_customer_portal(text)'::regprocedure;
  select prosecdef into v_review_definer
  from pg_proc where oid='public.request_rental_inspection_review(uuid,text,text)'::regprocedure;

  if v_portal_definer is distinct from false or v_review_definer is distinct from false then
    raise exception 'public customer portal wrappers must be SECURITY INVOKER';
  end if;
  if not has_schema_privilege('anon','private','USAGE') then
    raise exception 'anon requires private schema usage for restricted wrapper delegation';
  end if;
  if not has_function_privilege('anon','private.get_rental_customer_portal(text)','EXECUTE')
    or not has_function_privilege('anon','private.request_rental_inspection_review(uuid,text,text)','EXECUTE')
    or not has_function_privilege('anon','public.get_rental_customer_portal(text)','EXECUTE')
    or not has_function_privilege('anon','public.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'anon must execute the two public wrappers and two private token implementations';
  end if;
  if has_function_privilege('authenticated','private.get_rental_customer_portal(text)','EXECUTE')
    or has_function_privilege('authenticated','private.request_rental_inspection_review(uuid,text,text)','EXECUTE')
    or has_function_privilege('authenticated','public.get_rental_customer_portal(text)','EXECUTE')
    or has_function_privilege('authenticated','public.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'authenticated must not execute the token-only customer portal RPC path';
  end if;

  select count(*) into v_public_exec_grants
  from pg_proc p
  cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
  where p.oid in (
    'private.get_rental_customer_portal(text)'::regprocedure,
    'private.request_rental_inspection_review(uuid,text,text)'::regprocedure
  )
  and acl.grantee = 0 and acl.privilege_type = 'EXECUTE';
  if v_public_exec_grants <> 0 then
    raise exception 'PUBLIC must not retain EXECUTE on private token implementations';
  end if;

  select count(*) into v_wrapper_public_exec
  from pg_proc p
  cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
  where p.oid in (
    'public.get_rental_customer_portal(text)'::regprocedure,
    'public.request_rental_inspection_review(uuid,text,text)'::regprocedure
  )
  and acl.grantee = 0 and acl.privilege_type = 'EXECUTE';
  if v_wrapper_public_exec <> 0 then
    raise exception 'PUBLIC must not retain EXECUTE on public token wrappers';
  end if;

  select count(*) into v_private_anon_tables
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='private' and c.relkind in ('r','v','m','f')
    and (has_table_privilege('anon',c.oid,'SELECT')
      or has_table_privilege('anon',c.oid,'INSERT')
      or has_table_privilege('anon',c.oid,'UPDATE')
      or has_table_privilege('anon',c.oid,'DELETE'));
  if v_private_anon_tables <> 0 then
    raise exception 'anon must not have direct table privileges in private schema';
  end if;
end $$;
