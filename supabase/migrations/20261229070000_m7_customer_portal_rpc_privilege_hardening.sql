-- M7 customer portal RPC hardening.
-- Public PostgREST wrappers run as INVOKER. They delegate only to the
-- token-validating SECURITY DEFINER implementations in the non-exposed
-- private schema. Grant anon the minimum schema/function privileges required
-- for that delegation; keep authenticated out of this token-only flow.
alter function public.get_rental_customer_portal(text) security invoker;
alter function public.request_rental_inspection_review(uuid, text, text) security invoker;

grant usage on schema private to anon;
grant execute on function private.get_rental_customer_portal(text) to anon;
grant execute on function private.request_rental_inspection_review(uuid, text, text) to anon;

revoke execute on function public.get_rental_customer_portal(text) from authenticated;
revoke execute on function public.request_rental_inspection_review(uuid, text, text) from authenticated;
revoke execute on function private.get_rental_customer_portal(text) from authenticated;
revoke execute on function private.request_rental_inspection_review(uuid, text, text) from authenticated;
