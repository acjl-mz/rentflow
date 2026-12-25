-- M4 hardening: scope financial reads to finance-capable business roles
-- and fix the token-scoped customer payment query for aggregate results.
-- Versioned only; do not apply to the remote Supabase project without separate approval.

drop policy if exists rental_charges_member_select on public.rental_charges;
create policy rental_charges_finance_select on public.rental_charges
  for select to authenticated
  using (private.has_business_role(business_id,array['owner','admin','manager','finance']));

drop policy if exists rental_payment_transactions_member_select on public.rental_payment_transactions;
create policy rental_payment_transactions_finance_select on public.rental_payment_transactions
  for select to authenticated
  using (private.has_business_role(business_id,array['owner','admin','manager','finance']));

drop policy if exists rental_distribution_rules_finance_select on public.rental_distribution_rules;
create policy rental_distribution_rules_admin_finance_select on public.rental_distribution_rules
  for select to authenticated
  using (private.has_business_role(business_id,array['owner','admin','finance']));

drop policy if exists rental_payment_distributions_finance_select on public.rental_payment_distributions;
create policy rental_payment_distributions_finance_select on public.rental_payment_distributions
  for select to authenticated
  using (private.has_business_role(business_id,array['owner','admin','manager','finance']));

create or replace function private.get_rental_customer_payments(p_token text)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_link public.rental_customer_access_links%rowtype;
  v_result jsonb;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select * into v_link
  from public.rental_customer_access_links
  where token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
    and revoked_at is null and expires_at>now();

  if not found then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select jsonb_build_object(
    'business_id',v_link.business_id,
    'contract_id',v_link.contract_id,
    'contract_number',c.contract_number,
    'charges',coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id',ch.id,
          'charge_type',ch.charge_type,
          'description',ch.description,
          'amount',ch.amount,
          'currency_code',ch.currency_code,
          'due_at',ch.due_at,
          'status',ch.status,
          'payments',coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'id',pt.id,
                'method',pt.method,
                'status',pt.status,
                'amount',pt.amount,
                'currency_code',pt.currency_code,
                'created_at',pt.created_at,
                'provider_reference',pt.provider_reference
              ) order by pt.created_at desc
            )
            from public.rental_payment_transactions pt
            where pt.charge_id=ch.id and pt.business_id=ch.business_id
          ),'[]'::jsonb)
        ) order by ch.created_at desc
      ) filter (where ch.id is not null),
      '[]'::jsonb
    )
  )
  into v_result
  from public.rental_contracts c
  left join public.rental_charges ch
    on ch.contract_id=c.id and ch.business_id=c.business_id
  where c.id=v_link.contract_id
    and c.business_id=v_link.business_id
    and c.status='issued'
  group by c.contract_number;

  update public.rental_customer_access_links
  set last_used_at=now()
  where id=v_link.id;

  return coalesce(v_result,jsonb_build_object('charges','[]'::jsonb));
end
$$;

revoke all on function private.get_rental_customer_payments(text) from public,anon,authenticated;
