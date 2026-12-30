-- Executed only against the disposable local Supabase stack in CI.
-- Validate effective PostgreSQL EXECUTE privileges after the M7 migration,
-- then exercise the authorization boundary as authenticated non-admin/admin users.
do $$
declare
  item record;
  fn regprocedure;
  actual boolean;
begin
  for item in
    select * from (values
      ('public.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz)', false),
      ('private.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz)', false),
      ('public.issue_rental_contract(uuid)', false),
      ('private.issue_rental_contract(uuid)', false),
      ('public.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz)', true),
      ('private.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz)', true),
      ('public.create_rental_contract_template(uuid,text,text)', true),
      ('private.create_rental_contract_template(uuid,text,text)', true),
      ('public.publish_rental_contract_template(uuid,text,text)', true),
      ('private.publish_rental_contract_template(uuid,text,text)', true),
      ('public.issue_rental_contract_from_template(uuid,uuid)', true),
      ('private.issue_rental_contract_from_template(uuid,uuid)', true),
      ('public.list_platform_configuration_audit(integer)', true),
      ('private.list_platform_configuration_audit(integer)', true)
    ) as checks(signature, authenticated_expected)
  loop
    fn := to_regprocedure(item.signature);
    if fn is null then
      raise exception 'M7 privilege assertion: expected function % to exist', item.signature;
    end if;
    actual := has_function_privilege('authenticated', fn, 'EXECUTE');
    if actual is distinct from item.authenticated_expected then
      raise exception 'M7 privilege assertion failed for authenticated on %: expected %, got %',
        item.signature, item.authenticated_expected, actual;
    end if;
    actual := has_function_privilege('anon', fn, 'EXECUTE');
    if actual then
      raise exception 'M7 privilege assertion failed: anon can execute %', item.signature;
    end if;
  end loop;
end $$;

-- Tenant/anonymous roles have no direct write path to global rules, official
-- templates, immutable template revisions, or the private governance audit.
do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'public.rental_platform_distribution_rules',
    'public.rental_contract_templates',
    'public.rental_contract_template_versions'
  ] loop
    if has_table_privilege('anon',v_table,'INSERT')
       or has_table_privilege('anon',v_table,'UPDATE')
       or has_table_privilege('anon',v_table,'DELETE')
       or has_table_privilege('authenticated',v_table,'INSERT')
       or has_table_privilege('authenticated',v_table,'UPDATE')
       or has_table_privilege('authenticated',v_table,'DELETE') then
      raise exception 'M7 direct-write assertion failed: tenant/anon table mutation privilege on %',v_table;
    end if;
  end loop;
  if has_table_privilege('anon','private.platform_configuration_audit','SELECT')
     or has_table_privilege('authenticated','private.platform_configuration_audit','SELECT') then
    raise exception 'M7 audit privacy assertion failed: tenant/anon can read platform audit';
  end if;
  if has_table_privilege('anon','private.platform_configuration_audit','INSERT')
     or has_table_privilege('authenticated','private.platform_configuration_audit','INSERT')
     or has_table_privilege('service_role','private.platform_configuration_audit','INSERT') then
    raise exception 'M7 audit integrity assertion failed: direct audit INSERT privilege is granted';
  end if;
  if has_table_privilege('anon','public.rental_platform_distribution_rules','SELECT')
     or has_table_privilege('anon','public.rental_contract_templates','SELECT')
     or has_table_privilege('anon','public.rental_contract_template_versions','SELECT') then
    raise exception 'M7 anonymous read assertion failed: anon can read global governance data';
  end if;
end $$;

-- A normal authenticated identity may invoke the guarded RPCs, but must not
-- be able to create platform commission policy or create/publish system templates.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
begin
  begin
    perform public.create_platform_distribution_rule('XTS', 7000, 3000, now() + interval '100 years', null);
    raise exception 'M7 authorization assertion failed: non-admin created platform distribution rule';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.create_rental_contract_template(null, 'CI non-admin template', 'Must be rejected');
    raise exception 'M7 authorization assertion failed: non-admin created system template';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.publish_rental_contract_template(gen_random_uuid(), 'CI non-admin publish', 'Must be rejected');
    raise exception 'M7 authorization assertion failed: non-admin published system template';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.list_platform_configuration_audit(100);
    raise exception 'M7 authorization assertion failed: non-admin read platform audit';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- The separately seeded, isolated global-admin identity must be able to
-- create a policy and create/publish an official system template.
select set_config('request.jwt.claim.sub', :'admin_user_id', true);
do $$
declare
  v_template_id uuid;
  v_policy_id uuid;
  v_valid_from timestamptz := now() + interval '100 years';
  v_valid_until timestamptz := now() + interval '101 years';
  v_lessor integer;
  v_platform integer;
  v_read_from timestamptz;
  v_read_until timestamptz;
  v_version_one uuid;
  v_version_two uuid;
  v_version_count integer;
  v_hash_count integer;
begin
  v_policy_id := public.create_platform_distribution_rule('XTS', 8000, 2000, v_valid_from, v_valid_until);
  select lessor_share_bps, platform_share_bps, valid_from, valid_until
    into v_lessor, v_platform, v_read_from, v_read_until
    from public.rental_platform_distribution_rules where id=v_policy_id;
  if v_lessor <> 8000 or v_platform <> 2000 or v_read_from <> v_valid_from or v_read_until <> v_valid_until then
    raise exception 'M7 persistence assertion failed: policy read-back does not match submitted values and period';
  end if;

  -- A second rule for the same currency may not overlap the first rule's
  -- effective period, and the rejected attempt must not mutate the first row.
  begin
    perform public.create_platform_distribution_rule(
      'XTS', 7000, 3000, v_valid_from + interval '1 day', v_valid_until
    );
    raise exception 'M7 overlap assertion failed: overlapping policy was accepted';
  exception when exclusion_violation then
    null;
  end;
  if (select count(*) from public.rental_platform_distribution_rules where currency_code='XTS') <> 1 then
    raise exception 'M7 overlap assertion failed: rejected policy changed the persisted rule set';
  end if;

  v_template_id := public.create_rental_contract_template(null, 'CI M7 ' || gen_random_uuid()::text, 'Isolated acceptance template');
  v_version_one := public.publish_rental_contract_template(v_template_id, 'CI M7 published v1', 'Official template body version one');
  v_version_two := public.publish_rental_contract_template(v_template_id, 'CI M7 published v2', 'Official template body version two');
  if v_template_id is null or v_version_one is null or v_version_two is null then
    raise exception 'M7 authorization assertion failed: global admin could not publish an official template';
  end if;
  select count(*) into v_version_count from public.rental_contract_template_versions
    where template_id=v_template_id and business_id is null;
  select count(distinct content_hash) into v_hash_count from public.rental_contract_template_versions
    where template_id=v_template_id and business_id is null;
  if v_version_count <> 2 or v_hash_count <> 2 or
     (select current_version from public.rental_contract_templates where id=v_template_id) <> 2 then
    raise exception 'M7 versioning assertion failed: publication did not preserve two immutable distinct versions';
  end if;
end $$;

-- Audit records are deliberately private; inspect them only after leaving
-- the authenticated role, preserving the isolated admin JWT claim.
reset role;
do $$
declare
  v_actor uuid := current_setting('request.jwt.claim.sub')::uuid;
  v_template_id uuid;
begin
  if (
    select count(*)
      from private.platform_configuration_audit a
      join public.rental_platform_distribution_rules r on r.id=a.entity_id
     where a.actor_user_id=v_actor
       and a.action='platform.distribution_rule.created'
       and r.currency_code='XTS'
       and r.lessor_share_bps=8000
       and r.platform_share_bps=2000
  ) <> 1 then
    raise exception 'M7 audit assertion failed: exact platform distribution policy audit missing or duplicated';
  end if;
  select entity_id into v_template_id
    from private.platform_configuration_audit
   where actor_user_id=v_actor and action='platform.rental_contract_templates.insert'
   order by id desc limit 1;
  if v_template_id is null then
    raise exception 'M7 audit assertion failed: system template creation was not audited';
  end if;
  if (select count(*) from private.platform_configuration_audit
      where actor_user_id=v_actor and entity_id=v_template_id
        and action='platform.contract_template.published') <> 2 then
    raise exception 'M7 audit assertion failed: template publication history incomplete';
  end if;

  if (select count(*) from private.platform_configuration_audit
      where actor_user_id=v_actor
        and entity_type='rental_contract_template_versions'
        and action='platform.rental_contract_template_versions.insert'
        and after_data->>'template_id'=v_template_id::text) <> 2 then
    raise exception 'M7 audit assertion failed: template revision insert history incomplete';
  end if;
  if (select count(*) from public.list_platform_configuration_audit(200)
      where actor_user_id=v_actor and entity_id=v_template_id) < 3 then
    raise exception 'M7 audit access assertion failed: Super Admin cannot read template audit history through guarded RPC';
  end if;
end $$;

-- Exercise the actual M7 distribution RPC against a confirmed MZN payment
-- with no active platform policy. The fixture and ledger assertions are
-- contained in this transaction and are rolled back at the end of this file.
do $m7test$
declare
  v_user uuid := auth.uid();
  v_business uuid := gen_random_uuid();
  v_vehicle uuid := gen_random_uuid();
  v_reservation uuid := gen_random_uuid();
  v_contract uuid := gen_random_uuid();
  v_charge uuid := gen_random_uuid();
  v_payment uuid := gen_random_uuid();
begin
  if v_user is null then
    raise exception 'M7 fail-closed test requires the isolated authenticated admin identity';
  end if;

  insert into public.businesses(id,name,created_by)
  values(v_business,'M7 fail-closed E2E ' || v_business::text,v_user);
  insert into public.business_memberships(business_id,user_id,role,status,joined_at)
  values(v_business,v_user,'finance','active',now())
  on conflict (business_id,user_id) do update set role='finance',status='active',joined_at=now();
  insert into public.vehicles(id,business_id,registration_number,make,model,daily_rate)
  values(v_vehicle,v_business,'M7-' || left(replace(v_vehicle::text,'-',''),10),'Test','Vehicle',1000);
  insert into public.reservations(
    id,business_id,vehicle_id,start_at,end_at,status,daily_rate_snapshot,billable_days,total_amount,currency_code,created_by
  ) values(
    v_reservation,v_business,v_vehicle,now()-interval '3 days',now()-interval '2 days',
    'completed',1000,1,1000,'MZN',v_user
  );
  insert into public.rental_contracts(
    id,business_id,reservation_id,status,contract_number,snapshot,issued_at,current_version,created_by
  ) values(
    v_contract,v_business,v_reservation,'issued','M7-' || left(replace(v_contract::text,'-',''),12),
    jsonb_build_object('fixture','M7 no-policy distribution test'),now(),1,v_user
  );
  insert into public.rental_charges(
    id,business_id,contract_id,charge_type,description,amount,currency_code,status,created_by
  ) values(v_charge,v_business,v_contract,'rental','M7 fail-closed test charge',1000,'MZN','paid',v_user);
  insert into public.rental_payment_transactions(
    id,business_id,charge_id,method,status,amount,currency_code,idempotency_key,created_by,confirmed_by,confirmed_at
  ) values(
    v_payment,v_business,v_charge,'bank_transfer','confirmed',1000,'MZN',
    'm7-no-policy-' || v_payment::text,v_user,v_user,now()
  );

  if exists(
    select 1 from public.rental_platform_distribution_rules r
    where r.currency_code='MZN' and r.valid_from<=now()
      and (r.valid_until is null or r.valid_until>now())
  ) then
    raise exception 'M7 fail-closed fixture invalid: an active MZN platform rule exists';
  end if;

  perform set_config('rentflow.m7_no_policy_payment_id',v_payment::text,true);
end $m7test$;

set local role authenticated;
do $m7test$
declare
  v_payment uuid := current_setting('rentflow.m7_no_policy_payment_id')::uuid;
  v_error_seen boolean := false;
begin
  begin
    perform public.calculate_rental_payment_distribution(v_payment);
  exception when sqlstate '22023' then
    if sqlerrm not like 'No active RentFlow platform distribution policy is configured for this currency%' then
      raise;
    end if;
    v_error_seen := true;
  end;

  if not v_error_seen then
    raise exception 'M7 fail-closed assertion failed: MZN distribution succeeded without an active platform policy';
  end if;

  if exists(
    select 1 from public.rental_payment_distributions
    where payment_transaction_id=v_payment
  ) then
    raise exception 'M7 fail-closed assertion failed: distribution ledger rows were written without an active platform policy';
  end if;
end $m7test$;
reset role;


-- Published governance state and its audit trail are append-only even for
-- privileged database sessions. These failures must leave the original rows intact.
do $$
declare
  v_rule_id uuid;
  v_template_id uuid;
  v_version_id uuid;
  v_audit_id bigint;
  v_blocked boolean;
begin
  select id into v_rule_id from public.rental_platform_distribution_rules where currency_code='XTS';
  select id into v_template_id from public.rental_contract_templates
   where business_id is null and name like 'CI M7 %' order by created_at desc limit 1;
  select id into v_version_id from public.rental_contract_template_versions
   where template_id=v_template_id and business_id is null order by version_number limit 1;
  select id into v_audit_id from private.platform_configuration_audit
   where entity_id=v_rule_id and action='platform.distribution_rule.created' limit 1;

  if v_rule_id is null or v_template_id is null or v_version_id is null or v_audit_id is null then
    raise exception 'M7 immutability fixture incomplete';
  end if;

  v_blocked := false;
  begin
    update public.rental_platform_distribution_rules set platform_share_bps=1900 where id=v_rule_id;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: platform policy UPDATE was accepted'; end if;

  v_blocked := false;
  begin
    delete from public.rental_platform_distribution_rules where id=v_rule_id;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: platform policy DELETE was accepted'; end if;

  v_blocked := false;
  begin
    update public.rental_contract_template_versions set title='tampered' where id=v_version_id;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: published template version UPDATE was accepted'; end if;

  v_blocked := false;
  begin
    delete from private.platform_configuration_audit where id=v_audit_id;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: governance audit DELETE was accepted'; end if;

  v_blocked := false;
  begin
    truncate table public.rental_platform_distribution_rules cascade;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: platform policy TRUNCATE was accepted'; end if;

  v_blocked := false;
  begin
    truncate table public.rental_contract_template_versions cascade;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: template version TRUNCATE was accepted'; end if;

  v_blocked := false;
  begin
    truncate table public.rental_contract_templates cascade;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: official template catalogue TRUNCATE was accepted'; end if;

  v_blocked := false;
  begin
    truncate table private.platform_configuration_audit;
  exception when sqlstate '55000' then v_blocked := true;
  end;
  if not v_blocked then raise exception 'M7 immutability assertion failed: governance audit TRUNCATE was accepted'; end if;

  if (select platform_share_bps from public.rental_platform_distribution_rules where id=v_rule_id) <> 2000
     or (select title from public.rental_contract_template_versions where id=v_version_id)='tampered'
     or not exists(select 1 from private.platform_configuration_audit where id=v_audit_id) then
    raise exception 'M7 immutability assertion failed: protected evidence changed after rejected mutation';
  end if;
end $$;


rollback;
