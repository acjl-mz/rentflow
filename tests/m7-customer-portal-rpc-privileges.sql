-- M7 customer portal RPC privilege and SECURITY INVOKER regression checks.
do $$
declare
  v_portal_definer boolean;
  v_review_definer boolean;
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
  if not has_function_privilege('anon','private.get_rental_customer_portal(text)','EXECUTE') then
    raise exception 'anon must execute the private token portal implementation';
  end if;
  if not has_function_privilege('anon','private.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'anon must execute the private token review implementation';
  end if;
  if not has_function_privilege('anon','public.get_rental_customer_portal(text)','EXECUTE') then
    raise exception 'anon must retain token-based customer portal read access';
  end if;
  if not has_function_privilege('anon','public.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'anon must retain token-based inspection review access';
  end if;
  if has_function_privilege('authenticated','public.get_rental_customer_portal(text)','EXECUTE')
    or has_function_privilege('authenticated','public.request_rental_inspection_review(uuid,text,text)','EXECUTE')
    or has_function_privilege('authenticated','private.get_rental_customer_portal(text)','EXECUTE')
    or has_function_privilege('authenticated','private.request_rental_inspection_review(uuid,text,text)','EXECUTE') then
    raise exception 'authenticated must not execute the token-only customer portal RPCs';
  end if;
end $$;
