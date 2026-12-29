-- M7 customer portal RPC privilege and SECURITY INVOKER regression checks.
do $$
declare
  v_portal_definer boolean;
  v_review_definer boolean;
  v_private_anon_functions integer;
  v_private_anon_tables integer;
begin
  select prosecdef into v_portal_definer
  from pg_proc where oid='public.get_rental_customer_portal(text)'::regprocedure;
  select prosecdef into v_review_definer
  from pg_proc where oid='public.request_rental_inspection_review(uuid,text,text)'::regprocedure;

  if v_portal_definer is distinct from false then
    raise exception 'public customer portal wrapper must be SECURITY INVOKER';
  end if;
  if v_review_definer is distinct from false then
    raise exception 'public inspection review wrapper must be SECURITY INVOKER';
  end if;
  if not has_schema_privilege('anon','private','USAGE') then
    raise exception 'anon requires private schema usage for the restricted wrapper delegation';
  end if;
  if not has_function_privilege('anon','private.get_rental_customer_portal(text)','EXECUTE')
    or not has_function_privilege('anon','private.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'anon must execute the two private token implementations';
  end if;
  if not has_function_privilege('anon','public.get_rental_customer_portal(text)','EXECUTE')
    or not has_function_privilege('anon','public.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'anon must retain the public token-based portal RPCs';
  end if;
  if has_function_privilege('authenticated','public.get_rental_customer_portal(text)','EXECUTE')
    or has_function_privilege('authenticated','public.request_rental_inspection_review(uuid,text,text)','EXECUTE')
    or has_function_privilege('authenticated','private.get_rental_customer_portal(text)','EXECUTE')
    or has_function_privilege('authenticated','private.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'authenticated must not execute the token-only customer portal RPCs';
  end if;

  select count(*) into v_private_anon_functions
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and has_function_privilege('anon',p.oid,'EXECUTE');
  if v_private_anon_functions <> 2 then
    raise exception 'anon must have execute on exactly the two approved private token functions; found %', v_private_anon_functions;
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
