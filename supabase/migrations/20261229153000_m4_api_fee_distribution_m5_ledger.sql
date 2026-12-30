-- Keep the contractual 80/20 split intact and post the integrated API fee as a
-- separate platform beneficiary line. For lessor-deducted fees, reduce only the
-- lessor's 80% proceeds; for tenant-added fees, collect the fee above principal.
alter table public.rental_payment_distributions
  drop constraint if exists rental_payment_distributions_beneficiary_type_check;
alter table public.rental_payment_distributions
  add constraint rental_payment_distributions_beneficiary_type_check
  check (beneficiary_type in ('lessor','platform','platform_api_fee'));

alter table public.rental_financial_beneficiaries
  drop constraint if exists rental_financial_beneficiaries_beneficiary_type_check;
alter table public.rental_financial_beneficiaries
  add constraint rental_financial_beneficiaries_beneficiary_type_check
  check (beneficiary_type in ('lessor','platform'));

create or replace function private.calculate_rental_payment_distribution(p_payment_id uuid)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $function$
declare
  v_user uuid := (select auth.uid());
  v_payment public.rental_payment_transactions%rowtype;
  v_rule public.rental_platform_distribution_rules%rowtype;
  v_lessor numeric(14,2);
  v_platform numeric(14,2);
  v_api_fee numeric(14,2) := 0;
  v_expected_count integer := 2;
  v_existing integer;
  v_result jsonb;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_payment.status<>'confirmed' then raise exception 'Only confirmed receipts can be distributed' using errcode='22023'; end if;

  if v_payment.payment_route='rentflow_mpesa_api' then
    v_api_fee:=v_payment.api_fee_amount;
    if v_api_fee<0 or v_payment.api_fee_rate_bps not in (1000,1200) or v_payment.api_fee_payer not in ('lessor_deducted','tenant_added') then
      raise exception 'Integrated API fee snapshot is incomplete' using errcode='23514';
    end if;
    -- Currency rounding may legitimately produce a zero fee for a very small
    -- principal. In that case the API route still uses the normal 80/20 pair;
    -- never require or create a zero-value third distribution line.
    v_expected_count:=case when v_api_fee>0 then 3 else 2 end;
  end if;

  select count(*) into v_existing from public.rental_payment_distributions
    where payment_transaction_id=p_payment_id and business_id=v_payment.business_id;
  if v_existing=v_expected_count then
    select jsonb_agg(jsonb_build_object('beneficiary_type',d.beneficiary_type,'amount',d.amount,'currency_code',d.currency_code) order by d.beneficiary_type)
      into v_result from public.rental_payment_distributions d
      where d.payment_transaction_id=p_payment_id and d.business_id=v_payment.business_id;
    return coalesce(v_result,'[]'::jsonb);
  end if;
  if v_existing<>0 then raise exception 'Distribution ledger is inconsistent' using errcode='23514'; end if;

  select * into v_rule from public.rental_platform_distribution_rules r
    where r.currency_code=v_payment.currency_code
      and r.valid_from<=v_payment.confirmed_at and (r.valid_until is null or r.valid_until>v_payment.confirmed_at)
    order by r.valid_from desc limit 1;
  if not found then raise exception 'No active RentFlow platform distribution policy is configured for this currency' using errcode='22023'; end if;

  -- 80/20 applies to the original rental principal. The API fee is a separate
  -- line and never changes the configured lessor/platform distribution rates.
  v_lessor:=round(v_payment.amount*v_rule.lessor_share_bps/10000.0,2);
  v_platform:=v_payment.amount-v_lessor;
  if v_api_fee>0 and v_payment.api_fee_payer='lessor_deducted' then
    if v_api_fee>v_lessor then raise exception 'API fee exceeds lessor proceeds' using errcode='23514'; end if;
    v_lessor:=v_lessor-v_api_fee;
  end if;

  insert into public.rental_payment_distributions
    (business_id,charge_id,payment_transaction_id,platform_rule_id,beneficiary_type,amount,currency_code)
  values
    (v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'lessor',v_lessor,v_payment.currency_code),
    (v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'platform',v_platform,v_payment.currency_code);
  if v_api_fee>0 then
    insert into public.rental_payment_distributions
      (business_id,charge_id,payment_transaction_id,platform_rule_id,beneficiary_type,amount,currency_code)
    values(v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'platform_api_fee',v_api_fee,v_payment.currency_code);
  end if;

  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_payment.business_id,v_user,'payment.distribution.calculated','rental_payment_transaction',p_payment_id::text,
    jsonb_build_object('lessor_amount',v_lessor,'platform_commission_amount',v_platform,
      'platform_api_fee_amount',v_api_fee,'api_fee_payer',v_payment.api_fee_payer,
      'currency_code',v_payment.currency_code,'rule_id',v_rule.id),
    jsonb_build_object('source','m4_rpc','funds_moved',false,'api_fee_separate_from_distribution',true));

  return (select jsonb_agg(jsonb_build_object('beneficiary_type',d.beneficiary_type,'amount',d.amount,'currency_code',d.currency_code) order by d.beneficiary_type)
    from public.rental_payment_distributions d where d.payment_transaction_id=p_payment_id and d.business_id=v_payment.business_id);
end $function$;
revoke all on function private.calculate_rental_payment_distribution(uuid) from public,anon,authenticated;
grant execute on function private.calculate_rental_payment_distribution(uuid) to authenticated;

create or replace function private.post_rental_payment_to_ledger(p_payment_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare
 v_user uuid:=(select auth.uid());
 v_payment public.rental_payment_transactions%rowtype;
 v_dist public.rental_payment_distributions%rowtype;
 v_beneficiary_id uuid;
 v_settlement_id uuid;
 v_count integer;
 v_expected_count integer;
 v_total numeric(14,2);
 v_expected_total numeric(14,2);
 v_beneficiary_type text;
 v_result jsonb:='[]'::jsonb;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
 if not found then raise exception 'Payment not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if v_payment.status<>'confirmed' then raise exception 'Only confirmed direct receipts can be posted' using errcode='22023'; end if;
 v_expected_count:=case when v_payment.payment_route='rentflow_mpesa_api' and v_payment.api_fee_amount>0 then 3 else 2 end;
 v_expected_total:=case when v_payment.payment_route='rentflow_mpesa_api' and v_payment.api_fee_payer='tenant_added'
   then v_payment.tenant_total_amount else v_payment.amount end;
 select count(*),coalesce(sum(amount),0) into v_count,v_total
   from public.rental_payment_distributions where payment_transaction_id=p_payment_id and business_id=v_payment.business_id;
 if v_count<>v_expected_count or round(v_total,2)<>round(v_expected_total,2) then
   raise exception 'Payment distribution is incomplete or unbalanced against the captured amount' using errcode='23514';
 end if;
 for v_dist in select * from public.rental_payment_distributions
   where payment_transaction_id=p_payment_id and business_id=v_payment.business_id order by beneficiary_type
 loop
   v_beneficiary_type:=case when v_dist.beneficiary_type='platform_api_fee' then 'platform' else v_dist.beneficiary_type end;
   insert into public.rental_financial_beneficiaries(business_id,beneficiary_type)
   values(v_dist.business_id,v_beneficiary_type)
   on conflict (business_id,beneficiary_type) do update set updated_at=now()
   returning id into v_beneficiary_id;
   insert into public.rental_settlements(business_id,beneficiary_id,distribution_id,amount,currency_code,idempotency_key)
   values(v_dist.business_id,v_beneficiary_id,v_dist.id,v_dist.amount,v_dist.currency_code,'m5:distribution:'||v_dist.id::text)
   on conflict (business_id,idempotency_key) do nothing;
   select id into v_settlement_id from public.rental_settlements
     where business_id=v_dist.business_id and idempotency_key='m5:distribution:'||v_dist.id::text;
   insert into public.rental_accounting_ledger_entries(
     business_id,settlement_id,distribution_id,source_type,source_id,line_number,account_code,entry_side,amount,currency_code,idempotency_key,metadata
   ) values
   (v_dist.business_id,v_settlement_id,v_dist.id,'payment_distribution',v_dist.id,1,'direct_receipt_control','debit',v_dist.amount,v_dist.currency_code,'m5:distribution:'||v_dist.id::text||':debit',
    jsonb_build_object('funds_moved',false,'receipt_channel',case when v_payment.payment_route='rentflow_mpesa_api' then 'rentflow_mpesa_api' else 'direct_to_lessor' end,'payment_id',p_payment_id)),
   (v_dist.business_id,v_settlement_id,v_dist.id,'payment_distribution',v_dist.id,2,'beneficiary_payable','credit',v_dist.amount,v_dist.currency_code,'m5:distribution:'||v_dist.id::text||':credit',
    jsonb_build_object('funds_moved',false,'beneficiary_type',v_dist.beneficiary_type,'beneficiary_account_type',v_beneficiary_type,'payment_id',p_payment_id))
   on conflict (business_id,idempotency_key) do nothing;
   v_result:=v_result||jsonb_build_array(jsonb_build_object('settlement_id',v_settlement_id,'beneficiary_type',v_dist.beneficiary_type,'amount',v_dist.amount,'currency_code',v_dist.currency_code,'execution_mode','sandbox'));
 end loop;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
 values(v_payment.business_id,v_user,'finance.ledger.posted','rental_payment_transaction',p_payment_id::text,
   jsonb_build_object('principal_amount',v_payment.amount,'tenant_total_amount',v_payment.tenant_total_amount,
     'api_fee_amount',v_payment.api_fee_amount,'currency_code',v_payment.currency_code,'settlements',v_result),
   jsonb_build_object('source','m5_rpc','funds_moved',false,'api_fee_separate_from_80_20',true));
 return jsonb_build_object('payment_id',p_payment_id,'entries_posted',v_count*2,'settlements',v_result,'funds_moved',false);
end $function$;
revoke all on function private.post_rental_payment_to_ledger(uuid) from public,anon,authenticated;
grant execute on function private.post_rental_payment_to_ledger(uuid) to authenticated;
