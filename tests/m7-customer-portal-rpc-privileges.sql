-- M7 customer portal RPC privilege regression checks.
do $$
begin
  if not has_function_privilege('anon', 'public.get_rental_customer_portal(text)', 'EXECUTE') then
    raise exception 'anon must retain token-based customer portal read access';
  end if;
  if not has_function_privilege('anon', 'public.request_rental_inspection_review(uuid,text,text)', 'EXECUTE') then
    raise exception 'anon must retain token-based inspection review access';
  end if;
  if has_function_privilege('authenticated', 'public.get_rental_customer_portal(text)', 'EXECUTE') then
    raise exception 'authenticated must not execute the anonymous customer portal RPC';
  end if;
  if has_function_privilege('authenticated', 'public.request_rental_inspection_review(uuid,text,text)', 'EXECUTE') then
    raise exception 'authenticated must not execute the anonymous inspection review RPC';
  end if;
  if has_function_privilege('authenticated', 'private.get_rental_customer_portal(text)', 'EXECUTE') then
    raise exception 'authenticated must not execute the private token portal implementation';
  end if;
  if has_function_privilege('authenticated', 'private.request_rental_inspection_review(uuid,text,text)', 'EXECUTE') then
    raise exception 'authenticated must not execute the private token review implementation';
  end if;
end $$;
