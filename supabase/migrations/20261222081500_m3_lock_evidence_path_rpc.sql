-- Prevent anonymous/authenticated callers from retrieving internal Storage paths via RPC.
-- Only the server-side service role may resolve an evidence path after token validation.
revoke all on function public.get_rental_customer_evidence_path(text,uuid) from public,anon,authenticated;
grant execute on function public.get_rental_customer_evidence_path(text,uuid) to service_role;
revoke all on function private.get_rental_customer_evidence_path(text,uuid) from public,anon,authenticated;
grant execute on function private.get_rental_customer_evidence_path(text,uuid) to service_role;
