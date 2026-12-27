-- Restore trusted server-side upload context for customer proof storage paths.
-- The public HTTP GET route strips business_id and contract_id before responding.
begin;
create or replace function private.get_rental_customer_payments(p_token text)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_link public.rental_customer_access_links%rowtype;v_result jsonb;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select * into v_link from public.rental_customer_access_links
    where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and revoked_at is null and expires_at>now();
  if not found then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select jsonb_build_object('business_id',v_link.business_id,'contract_id',v_link.contract_id,'contract_number',c.contract_number,'charges',coalesce(jsonb_agg(jsonb_build_object(
    'id',ch.id,'charge_type',ch.charge_type,'description',ch.description,'amount',ch.amount,'currency_code',ch.currency_code,
    'due_at',ch.due_at,'status',ch.status,
    'paid_amount',coalesce((select sum(pt.amount) from public.rental_payment_transactions pt
      where pt.charge_id=ch.id and pt.business_id=ch.business_id and pt.status='confirmed'),0),
    'pending_amount',coalesce((select sum(pt.amount) from public.rental_payment_transactions pt
      where pt.charge_id=ch.id and pt.business_id=ch.business_id and pt.status in ('proof_submitted','under_review')),0),
    'outstanding_amount',greatest(ch.amount-coalesce((select sum(pt.amount) from public.rental_payment_transactions pt
      where pt.charge_id=ch.id and pt.business_id=ch.business_id and pt.status in ('confirmed','proof_submitted','under_review')),0),0),
    'payments',coalesce((select jsonb_agg(jsonb_build_object(
      'id',pt.id,'method',pt.method,'status',pt.status,'amount',pt.amount,'currency_code',pt.currency_code,'created_at',pt.created_at,
      'provider_reference',pt.provider_reference,'rejection_reason',case when pt.status='rejected' then pt.rejection_reason else null end) order by pt.created_at desc)
      from public.rental_payment_transactions pt where pt.charge_id=ch.id and pt.business_id=ch.business_id),'[]'::jsonb)
  ) order by ch.created_at desc) filter (where ch.id is not null),'[]'::jsonb))
  into v_result
  from public.rental_contracts c left join public.rental_charges ch on ch.contract_id=c.id and ch.business_id=c.business_id
  where c.id=v_link.contract_id and c.business_id=v_link.business_id and c.status='issued'
  group by c.contract_number;
  update public.rental_customer_access_links set last_used_at=now() where id=v_link.id;
  return coalesce(v_result,jsonb_build_object('charges','[]'::jsonb));
end $$;
revoke all on function private.get_rental_customer_payments(text) from public,anon,authenticated;
create or replace function public.get_rental_customer_payments(p_token text)
returns jsonb language sql security definer set search_path=''
as $$ select private.get_rental_customer_payments($1); $$;
revoke all on function public.get_rental_customer_payments(text) from public,anon,authenticated;
grant execute on function public.get_rental_customer_payments(text) to service_role;
commit;
