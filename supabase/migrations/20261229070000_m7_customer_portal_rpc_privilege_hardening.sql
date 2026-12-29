-- M7 post-deployment hardening: customer access is intentionally token-based.
-- Keep anonymous RPC execution for unguessable, expiring customer tokens, but
-- remove the redundant authenticated-role path. The private implementations
-- continue to validate token hash, expiry, revocation and contract ownership.
revoke execute on function public.get_rental_customer_portal(text) from authenticated;
revoke execute on function public.request_rental_inspection_review(uuid, text, text) from authenticated;

-- Private implementations are not exposed through PostgREST; authenticated
-- users do not need direct execution privileges on these token-only functions.
revoke execute on function private.get_rental_customer_portal(text) from authenticated;
revoke execute on function private.request_rental_inspection_review(uuid, text, text) from authenticated;
