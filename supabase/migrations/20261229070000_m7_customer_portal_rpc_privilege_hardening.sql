-- M7 customer portal RPC hardening.
-- Exposed PostgREST wrappers are callable only by anon for the token-only
-- customer flow and execute as INVOKER. They delegate to private,
-- token-validating SECURITY DEFINER implementations.
alter function public.get_rental_customer_portal(text) security invoker;
alter function public.request_rental_inspection_review(uuid, text, text) security invoker;

grant usage on schema private to anon;

revoke execute on function private.get_rental_customer_portal(text) from public, authenticated;
revoke execute on function private.request_rental_inspection_review(uuid, text, text) from public, authenticated;
grant execute on function private.get_rental_customer_portal(text) to anon;
grant execute on function private.request_rental_inspection_review(uuid, text, text) to anon;

revoke execute on function public.get_rental_customer_portal(text) from public, authenticated;
revoke execute on function public.request_rental_inspection_review(uuid, text, text) from public, authenticated;
grant execute on function public.get_rental_customer_portal(text) to anon;
grant execute on function public.request_rental_inspection_review(uuid, text, text) to anon;
