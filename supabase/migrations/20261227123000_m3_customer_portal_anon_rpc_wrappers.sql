-- M7.2: anonymous customer portal wrappers must execute the private,
-- token-validated implementation without granting anon broad private-schema usage.
-- The implementation functions still validate the bearer token, expiry,
-- revocation, contract/inspection relationship and review payload.
create or replace function public.get_rental_customer_portal(p_token text)
returns jsonb
language sql
security definer
set search_path = ''
as $$ select private.get_rental_customer_portal($1); $$;

revoke all on function public.get_rental_customer_portal(text) from public;
grant execute on function public.get_rental_customer_portal(text) to anon, authenticated;

create or replace function public.request_rental_inspection_review(
  p_inspection_id uuid,
  p_token text,
  p_reason text
)
returns uuid
language sql
security definer
set search_path = ''
as $$ select private.request_rental_inspection_review($1, $2, $3); $$;

revoke all on function public.request_rental_inspection_review(uuid, text, text) from public;
grant execute on function public.request_rental_inspection_review(uuid, text, text) to anon, authenticated;
