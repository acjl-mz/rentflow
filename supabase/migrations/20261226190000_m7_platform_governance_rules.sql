-- M7 governance hardening: platform-owned commission policy and system-owned contract templates.
-- Tenant users may read the active rules/templates but cannot define or publish them.

create table public.rental_platform_distribution_rules (
  id uuid primary key default gen_random_uuid(),
  currency_code char(3) not null check (currency_code ~ '^[A-Z]{3}$'),
  lessor_share_bps integer not null check (lessor_share_bps between 0 and 10000),
  platform_share_bps integer not null check (platform_share_bps between 0 and 10000),
  valid_from timestamptz not null,
  valid_until timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint rental_platform_distribution_total_check check (lessor_share_bps + platform_share_bps = 10000),
  constraint rental_platform_distribution_period_check check (valid_until is null or valid_until > valid_from)
);
create index rental_platform_distribution_lookup_idx
  on public.rental_platform_distribution_rules(currency_code, valid_from desc);
alter table public.rental_platform_distribution_rules enable row level security;
alter table public.rental_platform_distribution_rules force row level security;
create policy rental_platform_distribution_authenticated_read
  on public.rental_platform_distribution_rules for select to authenticated using (true);
revoke all on public.rental_platform_distribution_rules from public, anon, authenticated;
grant select on public.rental_platform_distribution_rules to authenticated;

create table private.platform_configuration_audit (
  id bigint generated always as identity primary key,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  before_data jsonb,
  after_data jsonb not null,
  occurred_at timestamptz not null default now()
);
revoke all on private.platform_configuration_audit from public, anon, authenticated;

-- Global system templates have no business_id. Route their audit trail to
-- the platform-owned audit log rather than tenant audit_events, whose
-- business_id is intentionally NOT NULL.
create or replace function private.audit_operational_record()
returns trigger language plpgsql security definer set search_path='pg_catalog'
as $m7audit$
declare
  v_row jsonb;
  v_before jsonb;
  v_actor uuid;
begin
  if tg_op='DELETE' then
    v_row := to_jsonb(old);
    v_before := v_row;
  else
    v_row := to_jsonb(new);
    if tg_op='UPDATE' then v_before := to_jsonb(old); end if;
  end if;

  v_actor := coalesce((select auth.uid()), nullif(v_row->>'created_by','')::uuid);

  if nullif(v_row->>'business_id','') is null then
    if v_actor is null then
      raise exception 'Platform audit actor is required' using errcode='23502';
    end if;
    insert into private.platform_configuration_audit(
      actor_user_id, action, entity_type, entity_id, before_data, after_data
    ) values (
      v_actor,
      'platform.' || lower(tg_table_name) || '.' || lower(tg_op),
      tg_table_name,
      (v_row->>'id')::uuid,
      v_before,
      v_row
    );
  else
    insert into public.audit_events(
      business_id,actor_user_id,action,entity_type,entity_id,before_data,after_data,metadata
    ) values (
      (v_row->>'business_id')::uuid,
      v_actor,
      lower(tg_table_name)||'.'||lower(tg_op),
      tg_table_name,
      v_row->>'id',
      v_before,
      case when tg_op='DELETE' then null else v_row end,
      jsonb_build_object('source','database_trigger')
    );
  end if;

  if tg_op='DELETE' then return old; else return new; end if;
end;
$m7audit$;
revoke all on function private.audit_operational_record() from public,anon,authenticated;

create or replace function private.create_platform_distribution_rule(
  p_currency_code text,
  p_lessor_share_bps integer,
  p_platform_share_bps integer,
  p_valid_from timestamptz,
  p_valid_until timestamptz default null
) returns uuid
language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.is_global_admin() then raise exception 'Global administrator permission required' using errcode='42501'; end if;
  if p_currency_code !~ '^[A-Z]{3}$'
    or p_lessor_share_bps not between 0 and 10000
    or p_platform_share_bps not between 0 and 10000
    or p_lessor_share_bps + p_platform_share_bps <> 10000
    or p_valid_from is null
    or (p_valid_until is not null and p_valid_until <= p_valid_from) then
    raise exception 'Invalid platform distribution rule' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('rentflow-platform:' || p_currency_code,0));
  if exists (
    select 1 from public.rental_platform_distribution_rules r
    where r.currency_code=p_currency_code
      and tstzrange(r.valid_from,coalesce(r.valid_until,'infinity'::timestamptz),'[)')
        && tstzrange(p_valid_from,coalesce(p_valid_until,'infinity'::timestamptz),'[)')
  ) then raise exception 'Platform rule period overlaps an existing rule' using errcode='23P01'; end if;
  insert into public.rental_platform_distribution_rules(currency_code,lessor_share_bps,platform_share_bps,valid_from,valid_until,created_by)
  values(p_currency_code,p_lessor_share_bps,p_platform_share_bps,p_valid_from,p_valid_until,v_user)
  returning id into v_id;
  insert into private.platform_configuration_audit(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user,'platform.distribution_rule.created','rental_platform_distribution_rule',v_id,
    jsonb_build_object('currency_code',p_currency_code,'lessor_share_bps',p_lessor_share_bps,
      'platform_share_bps',p_platform_share_bps,'valid_from',p_valid_from,'valid_until',p_valid_until));
  return v_id;
end $$;
revoke all on function private.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function private.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz) to authenticated;
create or replace function public.create_platform_distribution_rule(
  p_currency_code text,p_lessor_share_bps integer,p_platform_share_bps integer,p_valid_from timestamptz,p_valid_until timestamptz default null
) returns uuid language sql security invoker set search_path=''
as $$ select private.create_platform_distribution_rule($1,$2,$3,$4,$5); $$;
revoke all on function public.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz) from public,anon;
grant execute on function public.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz) to authenticated;

-- Disable the former tenant-controlled commission configuration entry point.
revoke all on function private.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) from public,anon,authenticated;
revoke all on function public.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) from public,anon,authenticated;

-- The legacy direct issuance RPC must not bypass the official-template requirement.
revoke all on function private.issue_rental_contract(uuid) from public,anon,authenticated;
revoke all on function public.issue_rental_contract(uuid) from public,anon,authenticated;

-- Existing tenant-owned templates are retained for audit/history, but new system templates are global.
alter table public.rental_contract_templates alter column business_id drop not null;
alter table public.rental_contract_template_versions alter column business_id drop not null;
drop policy if exists rental_contract_templates_member_select on public.rental_contract_templates;
drop policy if exists rental_contract_template_versions_member_select on public.rental_contract_template_versions;
create policy rental_contract_templates_member_select on public.rental_contract_templates
  for select to authenticated using (business_id is null or private.is_business_member(business_id));
create policy rental_contract_template_versions_member_select on public.rental_contract_template_versions
  for select to authenticated using (business_id is null or private.is_business_member(business_id));

create unique index if not exists rental_contract_templates_system_name_key
  on public.rental_contract_templates(name) where business_id is null;

create or replace function private.create_rental_contract_template(p_business_id uuid,p_name text,p_description text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.is_global_admin() then
    raise exception 'Only global administrators may create system templates' using errcode='42501';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
    or (p_description is not null and length(p_description)>1000) then
    raise exception 'Invalid template name or description' using errcode='22023';
  end if;
  insert into public.rental_contract_templates(business_id,name,description,created_by)
  values(null,btrim(p_name),nullif(btrim(p_description),''),v_user) returning id into v_id;
  return v_id;
end $$;
revoke all on function private.create_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.create_rental_contract_template(uuid,text,text) to authenticated;
grant execute on function public.create_rental_contract_template(uuid,text,text) to authenticated;

create or replace function private.publish_rental_contract_template(p_template_id uuid,p_title text,p_body text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_template public.rental_contract_templates%rowtype; v_next integer; v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.is_global_admin() then raise exception 'Global administrator permission required' using errcode='42501'; end if;
  select * into v_template from public.rental_contract_templates where id=p_template_id and business_id is null for update;
  if not found then raise exception 'System template not found' using errcode='P0002'; end if;
  if p_title is null or length(btrim(p_title)) not between 2 and 180
    or p_body is null or length(btrim(p_body)) not between 1 and 30000 then
    raise exception 'Invalid template title or body' using errcode='22023';
  end if;
  v_next := coalesce(v_template.current_version,0)+1;
  insert into public.rental_contract_template_versions(business_id,template_id,version_number,title,body,content_hash,published_by)
  values(null,v_template.id,v_next,btrim(p_title),p_body,
    encode(extensions.digest(btrim(p_title)||E'\\n'||p_body,'sha256'),'hex'),v_user)
  returning id into v_id;
  update public.rental_contract_templates set status='active',current_version=v_next where id=v_template.id;
  insert into private.platform_configuration_audit(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user,'platform.contract_template.published','rental_contract_template',v_template.id,
    jsonb_build_object('version_id',v_id,'version_number',v_next,'title',p_title));
  return v_id;
end $$;
revoke all on function private.publish_rental_contract_template(uuid,text,text) from public,anon,authenticated;
grant execute on function private.publish_rental_contract_template(uuid,text,text) to authenticated;
grant execute on function public.publish_rental_contract_template(uuid,text,text) to authenticated;

create or replace function private.issue_rental_contract_from_template(p_contract_id uuid,p_template_version_id uuid)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_contract public.rental_contracts%rowtype;
  v_template public.rental_contract_template_versions%rowtype;
  v_user uuid := auth.uid();
  v_body text;
  v_content jsonb;
  v_version uuid;
  v_next integer;
  v_customer text;
  v_vehicle text;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_contract from public.rental_contracts where id=p_contract_id for update;
  if not found then raise exception 'Contract not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_contract.business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_contract.status<>'draft' then raise exception 'Only draft contracts can be issued' using errcode='22023'; end if;
  select * into v_template from public.rental_contract_template_versions
    where id=p_template_version_id and business_id is null
      and exists(select 1 from public.rental_contract_templates t
        where t.id=rental_contract_template_versions.template_id and t.business_id is null and t.status='active');
  if not found then raise exception 'Published RentFlow system template not found' using errcode='P0002'; end if;
  v_customer := coalesce(v_contract.snapshot #>> '{customer,full_name}','');
  v_vehicle := concat_ws(' ',v_contract.snapshot #>> '{vehicle,make}',v_contract.snapshot #>> '{vehicle,model}');
  v_body := v_template.body;
  v_body := replace(v_body,'{{contract_number}}',v_contract.contract_number);
  v_body := replace(v_body,'{{customer_name}}',v_customer);
  v_body := replace(v_body,'{{vehicle}}',v_vehicle);
  v_body := replace(v_body,'{{vehicle_registration}}',coalesce(v_contract.snapshot #>> '{vehicle,registration_number}',''));
  v_body := replace(v_body,'{{start_at}}',coalesce(v_contract.snapshot #>> '{period,start_at}',''));
  v_body := replace(v_body,'{{end_at}}',coalesce(v_contract.snapshot #>> '{period,end_at}',''));
  v_body := replace(v_body,'{{total_amount}}',coalesce(v_contract.snapshot #>> '{financial,total_amount}',''));
  v_body := replace(v_body,'{{currency_code}}',coalesce(v_contract.snapshot #>> '{financial,currency_code}','MZN'));
  v_content := jsonb_build_object('snapshot',v_contract.snapshot,'template_version_id',v_template.id,
    'template_version',v_template.version_number,'title',v_template.title,'body',v_body);
  v_next := coalesce(v_contract.current_version,0)+1;
  insert into public.rental_contract_versions(business_id,contract_id,version_number,content,content_hash,issued_by)
  values(v_contract.business_id,v_contract.id,v_next,v_content,encode(extensions.digest(v_content::text,'sha256'),'hex'),v_user)
  returning id into v_version;
  update public.rental_contracts set status='issued',issued_at=now(),current_version=v_next,
    template_version_id=v_template.id,document_title=v_template.title,document_body=v_body,
    document_hash=encode(extensions.digest(v_content::text,'sha256'),'hex')
  where id=v_contract.id;
  return v_version;
end $$;


-- Expose only the authenticated, tenant-scoped template-based issuance entry point.
revoke all on function private.issue_rental_contract_from_template(uuid,uuid) from public,anon,authenticated;
grant execute on function private.issue_rental_contract_from_template(uuid,uuid) to authenticated;
create or replace function public.issue_rental_contract_from_template(p_contract_id uuid,p_template_version_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select private.issue_rental_contract_from_template($1,$2); $$;
revoke all on function public.issue_rental_contract_from_template(uuid,uuid) from public,anon;
grant execute on function public.issue_rental_contract_from_template(uuid,uuid) to authenticated;

-- Link new ledger entries to the global platform rule while retaining historical tenant-rule references.
alter table public.rental_payment_distributions alter column rule_id drop not null;
alter table public.rental_payment_distributions
  add column platform_rule_id uuid references public.rental_platform_distribution_rules(id) on delete restrict;
alter table public.rental_payment_distributions
  add constraint rental_payment_distributions_rule_source_check
  check ((rule_id is null) <> (platform_rule_id is null));
create index rental_payment_distributions_platform_rule_idx
  on public.rental_payment_distributions(platform_rule_id) where platform_rule_id is not null;

-- Distribution is now calculated exclusively from the centrally administered policy.
create or replace function private.calculate_rental_payment_distribution(p_payment_id uuid)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $$
declare
  v_user uuid := (select auth.uid());
  v_payment public.rental_payment_transactions%rowtype;
  v_charge public.rental_charges%rowtype;
  v_rule public.rental_platform_distribution_rules%rowtype;
  v_lessor numeric(14,2);
  v_platform numeric(14,2);
  v_existing integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode='P0002'; end if;
  if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if v_payment.status<>'confirmed' then raise exception 'Only confirmed receipts can be distributed' using errcode='22023'; end if;
  select * into v_charge from public.rental_charges where id=v_payment.charge_id and business_id=v_payment.business_id;
  select count(*) into v_existing from public.rental_payment_distributions where payment_transaction_id=p_payment_id;
  if v_existing=2 then
    return (select jsonb_agg(jsonb_build_object('beneficiary_type',d.beneficiary_type,'amount',d.amount,'currency_code',d.currency_code))
      from public.rental_payment_distributions d where d.payment_transaction_id=p_payment_id);
  end if;
  if v_existing<>0 then raise exception 'Distribution ledger is inconsistent' using errcode='23514'; end if;
  select * into v_rule from public.rental_platform_distribution_rules r
    where r.currency_code=v_payment.currency_code and r.valid_from<=v_payment.confirmed_at
      and (r.valid_until is null or r.valid_until>v_payment.confirmed_at)
    order by r.valid_from desc limit 1;
  if not found then raise exception 'No active RentFlow platform distribution policy is configured for this currency' using errcode='22023'; end if;
  v_lessor := round(v_payment.amount*v_rule.lessor_share_bps/10000.0,2);
  v_platform := v_payment.amount-v_lessor;
  insert into public.rental_payment_distributions(business_id,charge_id,payment_transaction_id,platform_rule_id,beneficiary_type,amount,currency_code)
  values(v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'lessor',v_lessor,v_payment.currency_code),
    (v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'platform',v_platform,v_payment.currency_code);
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_payment.business_id,v_user,'payment.distribution.calculated','rental_payment_transaction',p_payment_id::text,
    jsonb_build_object('lessor_amount',v_lessor,'platform_amount',v_platform,'currency_code',v_payment.currency_code,'rule_id',v_rule.id),
    jsonb_build_object('source','m7_platform_policy','funds_moved',false));
  return jsonb_build_array(jsonb_build_object('beneficiary_type','lessor','amount',v_lessor,'currency_code',v_payment.currency_code),
    jsonb_build_object('beneficiary_type','platform','amount',v_platform,'currency_code',v_payment.currency_code));
end $$;


-- Security-advisor remediation: keep privileged write logic in private SECURITY DEFINER
-- functions and expose only SECURITY INVOKER wrappers through the public Data API.
create or replace function private.create_business_expense(
 p_business_id uuid,p_vehicle_id uuid,p_category text,p_description text,
 p_amount numeric,p_expense_date date,p_reference text default null
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid := (select auth.uid()); v_currency char(3); v_id uuid;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then
  raise exception 'Insufficient business role' using errcode='42501';
 end if;
 if p_category not in ('fuel','maintenance','insurance','licensing','cleaning','tolls','parking','staff','other')
  or p_description is null or length(btrim(p_description)) not between 3 and 500
  or p_amount is null or p_amount <= 0 or p_expense_date is null
  or (p_reference is not null and length(p_reference)>120) then
  raise exception 'Invalid expense data' using errcode='22023';
 end if;
 select currency_code into v_currency from public.businesses where id=p_business_id;
 if v_currency is null then raise exception 'Business not found' using errcode='P0002'; end if;
 if p_vehicle_id is not null and not exists(select 1 from public.vehicles where id=p_vehicle_id and business_id=p_business_id) then
  raise exception 'Vehicle not found in active business' using errcode='23503';
 end if;
 insert into public.business_expenses(business_id,vehicle_id,category,description,amount,currency_code,expense_date,reference,created_by)
 values(p_business_id,p_vehicle_id,p_category,btrim(p_description),p_amount,v_currency,p_expense_date,nullif(btrim(p_reference),''),v_user)
 returning id into v_id;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,metadata)
 values(p_business_id,v_user,'expense.created','business_expense',v_id::text,
 jsonb_build_object('category',p_category,'amount',p_amount,'currency_code',v_currency,'vehicle_id',p_vehicle_id));
 return v_id;
end $$;
revoke all on function private.create_business_expense(uuid,uuid,text,text,numeric,date,text) from public,anon,authenticated;
grant execute on function private.create_business_expense(uuid,uuid,text,text,numeric,date,text) to authenticated;
create or replace function public.create_business_expense(
 p_business_id uuid,p_vehicle_id uuid,p_category text,p_description text,
 p_amount numeric,p_expense_date date,p_reference text default null
) returns uuid language sql security invoker set search_path=''
as $$ select private.create_business_expense($1,$2,$3,$4,$5,$6,$7); $$;
revoke all on function public.create_business_expense(uuid,uuid,text,text,numeric,date,text) from public,anon;
grant execute on function public.create_business_expense(uuid,uuid,text,text,numeric,date,text) to authenticated;

-- Certificate operations retain their tenant-role checks in private functions.
-- Public wrappers do not need SECURITY DEFINER and must not bypass their caller context.
create or replace function public.issue_rental_contract_certificate(p_contract_id uuid)
returns text language sql security invoker set search_path=''
as $$ select private.issue_rental_contract_certificate($1); $$;
revoke all on function public.issue_rental_contract_certificate(uuid) from public,anon;
grant execute on function public.issue_rental_contract_certificate(uuid) to authenticated;

create or replace function public.revoke_rental_contract_certificate(p_contract_id uuid)
returns boolean language sql security invoker set search_path=''
as $$ select private.revoke_rental_contract_certificate($1); $$;
revoke all on function public.revoke_rental_contract_certificate(uuid) from public,anon;
grant execute on function public.revoke_rental_contract_certificate(uuid) to authenticated;
