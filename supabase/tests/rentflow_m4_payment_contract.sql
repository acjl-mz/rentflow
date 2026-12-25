-- M4 database contract. Run only after the M4 migration in an isolated local Supabase database.
do $$
declare
  v_table text;
  v_rls boolean;
  v_force boolean;
  v_policy text;
  v_fn regprocedure;
begin
  foreach v_table in array array[
    'rental_charges','rental_payment_transactions','rental_payment_proofs',
    'rental_distribution_rules','rental_payment_distributions'
  ] loop
    select c.relrowsecurity,c.relforcerowsecurity into v_rls,v_force
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname=v_table;
    if not coalesce(v_rls,false) or not coalesce(v_force,false) then
      raise exception 'M4 RLS is not enabled and forced for %',v_table;
    end if;
    if has_table_privilege('anon','public.'||v_table,'select')
      or has_table_privilege('anon','public.'||v_table,'insert')
      or has_table_privilege('authenticated','public.'||v_table,'insert')
      or has_table_privilege('authenticated','public.'||v_table,'update')
      or has_table_privilege('authenticated','public.'||v_table,'delete') then
      raise exception 'Unexpected direct table privilege on %',v_table;
    end if;
  end loop;

  foreach v_table in array array[
    'rental_charges','rental_payment_transactions','rental_payment_proofs',
    'rental_distribution_rules','rental_payment_distributions'
  ] loop
    select qual into v_policy from pg_policies
      where schemaname='public' and tablename=v_table and cmd='SELECT';
    if v_policy is null or position('has_business_role' in v_policy)=0
      or position('owner' in v_policy)=0 or position('admin' in v_policy)=0
      or position('manager' in v_policy)=0 or position('finance' in v_policy)=0 then
      raise exception 'Finance SELECT policy is incomplete for %',v_table;
    end if;
  end loop;

  if not exists(select 1 from storage.buckets where id='rentflow-payment-proofs' and public=false and file_size_limit=8388608) then
    raise exception 'Private payment proof bucket missing or misconfigured';
  end if;
  if not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects'
    and policyname='m4_payment_proofs_finance_read' and cmd='SELECT'
    and qual like '%has_business_role%' and qual ~* 'else[[:space:]]+false') then
    raise exception 'Private proof storage policy missing or incomplete';
  end if;

  if has_function_privilege('anon','public.get_rental_customer_payments(text)','execute')
    or not has_function_privilege('service_role','public.get_rental_customer_payments(text)','execute')
    or has_function_privilege('authenticated','public.get_rental_customer_payments(text)','execute') then
    raise exception 'Customer payment lookup RPC grants are incorrect';
  end if;
  if has_function_privilege('anon','public.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text)','execute')
    or not has_function_privilege('service_role','public.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text)','execute') then
    raise exception 'Customer proof registration RPC grants are incorrect';
  end if;

  foreach v_fn in array array[
    'public.create_rental_charge(uuid,uuid,text,text,numeric,timestamp with time zone)'::regprocedure,
    'public.review_rental_payment(uuid,text,text)'::regprocedure,
    'public.create_rental_distribution_rule(uuid,text,integer,integer,timestamp with time zone,timestamp with time zone)'::regprocedure,
    'public.calculate_rental_payment_distribution(uuid)'::regprocedure
  ] loop
    if has_function_privilege('anon',v_fn,'execute')
      or not has_function_privilege('authenticated',v_fn,'execute') then
      raise exception 'Authenticated RPC grants are incorrect for %',v_fn;
    end if;
  end loop;
end $$;

-- Business-model balance contract: customer proofs awaiting review reserve the due amount.
do $$
begin
  if position('status in (''confirmed'',''proof_submitted'',''under_review'')' in
    pg_get_functiondef('private.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text)'::regprocedure))=0 then
    raise exception 'Pending proof amounts are not reserved against charge balance';
  end if;
  if position('outstanding_amount' in
    pg_get_functiondef('private.get_rental_customer_payments(text)'::regprocedure))=0 then
    raise exception 'Customer outstanding balance is missing';
  end if;
  if position('''business_id'',v_link.business_id' in
      pg_get_functiondef('private.get_rental_customer_payments(text)'::regprocedure))=0
    or position('''contract_id'',v_link.contract_id' in
      pg_get_functiondef('private.get_rental_customer_payments(text)'::regprocedure))=0 then
    raise exception 'Trusted server-side payment context is missing tenant or contract identifiers';
  end if;
  if not has_function_privilege('anon','public.get_rental_customer_payments(text)','execute')=false
    or not has_function_privilege('authenticated','public.get_rental_customer_payments(text)','execute')=false then
    raise exception 'Customer payment context RPC must remain service-role only';
  end if;
end $$;

-- The commercial rule is evaluated at receipt confirmation, not at a later manual calculation time.
do $$
declare v_definition text;
begin
  v_definition:=pg_get_functiondef('private.calculate_rental_payment_distribution(uuid)'::regprocedure);
  if position('r.valid_from<=v_payment.confirmed_at' in v_definition)=0
    or position('r.valid_until>v_payment.confirmed_at' in v_definition)=0 then
    raise exception 'Distribution does not preserve the rule effective at receipt confirmation';
  end if;
end $$;

-- Live Auth/RLS contract: iterate only over existing active owner memberships.
-- The transaction is rolled back; no business/member/payment data is created or changed.
begin;
create temporary table rentflow_m4_role_test_members on commit drop as
select user_id,business_id,role
from public.business_memberships
where status='active' and role='owner';
grant select on rentflow_m4_role_test_members to authenticated;
set local role authenticated;
do $$
declare
  v_member record;
  v_visible_businesses integer;
  v_visible_memberships integer;
  v_other_business uuid;
begin
  for v_member in select user_id,business_id from pg_temp.rentflow_m4_role_test_members loop
    perform set_config('request.jwt.claim.sub',v_member.user_id::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object(
      'sub',v_member.user_id::text,'role','authenticated'
    )::text,true);

    if not private.has_business_role(v_member.business_id,array['owner']) then
      raise exception 'Active owner membership was not recognized';
    end if;
    if private.has_business_role(v_member.business_id,array['finance','manager','operations','viewer']) then
      raise exception 'Owner was incorrectly matched to a non-owner role';
    end if;

    select count(*) into v_visible_businesses from public.businesses;
    select count(*) into v_visible_memberships from public.business_memberships;
    if v_visible_businesses<>1 or v_visible_memberships<>1 then
      raise exception 'Tenant isolation failed for active owner session: businesses %, memberships %',
        v_visible_businesses,v_visible_memberships;
    end if;

    select id into v_other_business
    from public.businesses
    where id<>v_member.business_id
    order by id limit 1;
    if v_other_business is not null and private.has_business_role(
      v_other_business,array['owner','admin','manager','finance']
    ) then
      raise exception 'Cross-tenant role membership leak detected';
    end if;
  end loop;
end $$;
rollback;
