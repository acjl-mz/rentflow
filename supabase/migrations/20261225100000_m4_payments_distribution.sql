-- M4: payment collection, proof review and receipt distribution.
-- Versioned only. This migration is not applied to the remote Supabase project.
create table public.rental_charges (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  contract_id uuid not null,
  charge_type text not null check (charge_type in ('rental','extension','additional','guarantee')),
  description text not null check (length(btrim(description)) between 3 and 500),
  amount numeric(14,2) not null check (amount > 0),
  currency_code char(3) not null,
  due_at timestamptz,
  status text not null default 'unpaid' check (status in ('unpaid','partially_paid','paid','cancelled','expired')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_charges_contract_business_fkey foreign key (contract_id,business_id)
    references public.rental_contracts(id,business_id) on delete restrict,
  constraint rental_charges_id_business_key unique (id,business_id)
);
create index rental_charges_business_status_due_idx on public.rental_charges(business_id,status,due_at);
create index rental_charges_contract_created_idx on public.rental_charges(contract_id,created_at desc);

create table public.rental_payment_transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  charge_id uuid not null,
  method text not null check (method in ('bank_transfer','mpesa_c2b')),
  status text not null check (status in ('initiated','proof_submitted','under_review','confirmed','rejected','cancelled','expired')),
  amount numeric(14,2) not null check (amount > 0),
  currency_code char(3) not null,
  provider_reference text,
  idempotency_key text not null,
  customer_access_link_id uuid references public.rental_customer_access_links(id) on delete restrict,
  created_by uuid references auth.users(id) on delete restrict,
  confirmed_by uuid references auth.users(id) on delete restrict,
  confirmed_at timestamptz,
  rejection_reason text,
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_payment_transactions_charge_business_fkey foreign key (charge_id,business_id)
    references public.rental_charges(id,business_id) on delete restrict,
  constraint rental_payment_transactions_id_business_key unique (id,business_id),
  constraint rental_payment_transactions_idempotency_key unique (business_id,idempotency_key),
  constraint rental_payment_transactions_provider_ref_unique unique (business_id,provider_reference),
  constraint rental_payment_transactions_confirmation_check check (
    (status='confirmed' and confirmed_at is not null and confirmed_by is not null)
    or (status<>'confirmed' and confirmed_at is null and confirmed_by is null)
  )
);
create index rental_payment_transactions_business_status_idx
  on public.rental_payment_transactions(business_id,status,created_at desc);
create index rental_payment_transactions_charge_idx
  on public.rental_payment_transactions(charge_id,created_at desc);

create table public.rental_payment_proofs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  payment_transaction_id uuid not null,
  storage_bucket text not null default 'rentflow-payment-proofs' check (storage_bucket='rentflow-payment-proofs'),
  storage_path text not null unique,
  media_type text not null check (media_type in ('application/pdf','image/jpeg','image/png')),
  file_size_bytes bigint not null check (file_size_bytes between 1 and 8388608),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  uploaded_by_access_link_id uuid not null references public.rental_customer_access_links(id) on delete restrict,
  uploaded_at timestamptz not null default now(),
  constraint rental_payment_proofs_payment_business_fkey foreign key (payment_transaction_id,business_id)
    references public.rental_payment_transactions(id,business_id) on delete restrict
);
create index rental_payment_proofs_business_uploaded_idx on public.rental_payment_proofs(business_id,uploaded_at desc);

create table public.rental_distribution_rules (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  currency_code char(3) not null,
  lessor_share_bps integer not null check (lessor_share_bps between 0 and 10000),
  platform_share_bps integer not null check (platform_share_bps between 0 and 10000),
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint rental_distribution_rules_total_check check (lessor_share_bps + platform_share_bps = 10000),
  constraint rental_distribution_rules_period_check check (valid_until is null or valid_until > valid_from),
  constraint rental_distribution_rules_id_business_key unique (id,business_id)
);
create index rental_distribution_rules_active_idx on public.rental_distribution_rules(business_id,currency_code,valid_from desc);

create table public.rental_payment_distributions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  charge_id uuid not null,
  payment_transaction_id uuid not null,
  rule_id uuid not null,
  beneficiary_type text not null check (beneficiary_type in ('lessor','platform')),
  amount numeric(14,2) not null check (amount >= 0),
  currency_code char(3) not null,
  calculated_at timestamptz not null default now(),
  constraint rental_payment_distributions_payment_beneficiary_key unique (payment_transaction_id,beneficiary_type),
  constraint rental_payment_distributions_payment_business_fkey foreign key (payment_transaction_id,business_id)
    references public.rental_payment_transactions(id,business_id) on delete restrict,
  constraint rental_payment_distributions_charge_business_fkey foreign key (charge_id,business_id)
    references public.rental_charges(id,business_id) on delete restrict,
  constraint rental_payment_distributions_rule_business_fkey foreign key (rule_id,business_id)
    references public.rental_distribution_rules(id,business_id) on delete restrict
);
create index rental_payment_distributions_business_time_idx on public.rental_payment_distributions(business_id,calculated_at desc);

alter table public.rental_charges enable row level security;
alter table public.rental_charges force row level security;
alter table public.rental_payment_transactions enable row level security;
alter table public.rental_payment_transactions force row level security;
alter table public.rental_payment_proofs enable row level security;
alter table public.rental_payment_proofs force row level security;
alter table public.rental_distribution_rules enable row level security;
alter table public.rental_distribution_rules force row level security;
alter table public.rental_payment_distributions enable row level security;
alter table public.rental_payment_distributions force row level security;

create policy rental_charges_finance_select on public.rental_charges for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_payment_transactions_finance_select on public.rental_payment_transactions for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_payment_proofs_finance_select on public.rental_payment_proofs for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_distribution_rules_finance_select on public.rental_distribution_rules for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_payment_distributions_finance_select on public.rental_payment_distributions for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));

revoke all privileges on table public.rental_charges,public.rental_payment_transactions,public.rental_payment_proofs,
  public.rental_distribution_rules,public.rental_payment_distributions from public,anon,authenticated;
grant select on public.rental_charges,public.rental_payment_transactions,public.rental_distribution_rules,public.rental_payment_distributions to authenticated;
grant select on public.rental_payment_proofs to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('rentflow-payment-proofs','rentflow-payment-proofs',false,8388608,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy m4_payment_proofs_finance_read on storage.objects for select to authenticated
using (
  bucket_id='rentflow-payment-proofs'
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then private.has_business_role(((storage.foldername(name))[1])::uuid,array['owner','admin','manager','finance'])
    else false
  end
);

create or replace function private.create_rental_charge(
  p_business_id uuid,p_contract_id uuid,p_charge_type text,p_description text,p_amount numeric,p_due_at timestamptz default null
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_currency char(3);v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if p_charge_type='guarantee' then
    raise exception 'Guarantee and deposit collection is unavailable pending legal review' using errcode='0A000';
  end if;
  if p_charge_type not in ('rental','extension','additional') or p_amount is null or p_amount<=0
    or length(btrim(coalesce(p_description,''))) not between 3 and 500 then
    raise exception 'Invalid charge details' using errcode='22023';
  end if;
  select b.currency_code into v_currency from public.businesses b
    join public.rental_contracts c on c.business_id=b.id
    where b.id=p_business_id and c.id=p_contract_id and c.status='issued';
  if not found then raise exception 'Issued contract not found in this business' using errcode='P0002';end if;
  insert into public.rental_charges(business_id,contract_id,charge_type,description,amount,currency_code,due_at,created_by)
  values(p_business_id,p_contract_id,p_charge_type,btrim(p_description),round(p_amount,2),v_currency,p_due_at,v_user)
  returning id into v_id;
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(p_business_id,v_user,'payment.charge.created','rental_charge',v_id::text,
    jsonb_build_object('contract_id',p_contract_id,'charge_type',p_charge_type,'amount',round(p_amount,2),'currency_code',v_currency),
    jsonb_build_object('source','m4_rpc'));
  return v_id;
end $$;
revoke all on function private.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) from public,anon,authenticated;
grant execute on function private.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) to authenticated;
create or replace function public.create_rental_charge(p_business_id uuid,p_contract_id uuid,p_charge_type text,p_description text,p_amount numeric,p_due_at timestamptz default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_charge($1,$2,$3,$4,$5,$6); $$;
revoke all on function public.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) from public,anon;
grant execute on function public.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) to authenticated;

create or replace function private.review_rental_payment(p_payment_id uuid,p_status text,p_rejection_reason text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_payment public.rental_payment_transactions%rowtype;v_charge public.rental_charges%rowtype;v_paid numeric(14,2);
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  if p_status not in ('confirmed','rejected') then raise exception 'Invalid payment review status' using errcode='22023';end if;
  select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode='P0002';end if;
  if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if v_payment.status not in ('proof_submitted','under_review') then raise exception 'Payment is not awaiting review' using errcode='22023';end if;
  select * into v_charge from public.rental_charges where id=v_payment.charge_id and business_id=v_payment.business_id for update;
  if not found then raise exception 'Charge not found' using errcode='P0002';end if;
  if p_status='confirmed' then
    select coalesce(sum(amount),0) into v_paid from public.rental_payment_transactions
      where charge_id=v_charge.id and business_id=v_charge.business_id and status='confirmed';
    if v_paid+v_payment.amount>v_charge.amount then raise exception 'Confirmed payments would exceed charge amount' using errcode='22023';end if;
    update public.rental_payment_transactions set status='confirmed',confirmed_by=v_user,confirmed_at=now(),rejection_reason=null,updated_at=now() where id=p_payment_id;
    v_paid:=v_paid+v_payment.amount;
    update public.rental_charges set status=case when v_paid>=amount then 'paid' else 'partially_paid' end,updated_at=now() where id=v_charge.id;
  else
    if length(btrim(coalesce(p_rejection_reason,'')))<5 then raise exception 'A rejection reason is required' using errcode='22023';end if;
    update public.rental_payment_transactions set status='rejected',rejection_reason=left(btrim(p_rejection_reason),1000),updated_at=now() where id=p_payment_id;
  end if;
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_payment.business_id,v_user,case when p_status='confirmed' then 'payment.confirmed' else 'payment.rejected' end,
    'rental_payment_transaction',p_payment_id::text,jsonb_build_object('status',p_status,'amount',v_payment.amount,'charge_id',v_charge.id),
    jsonb_build_object('source','m4_rpc','rejection_reason',case when p_status='rejected' then left(btrim(p_rejection_reason),1000) else null end));
  return p_payment_id;
end $$;
revoke all on function private.review_rental_payment(uuid,text,text) from public,anon,authenticated;
grant execute on function private.review_rental_payment(uuid,text,text) to authenticated;
create or replace function public.review_rental_payment(p_payment_id uuid,p_status text,p_rejection_reason text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.review_rental_payment($1,$2,$3); $$;
revoke all on function public.review_rental_payment(uuid,text,text) from public,anon;
grant execute on function public.review_rental_payment(uuid,text,text) to authenticated;

create or replace function private.create_rental_distribution_rule(
  p_business_id uuid,p_currency_code text,p_lessor_share_bps integer,p_platform_share_bps integer,p_valid_from timestamptz,p_valid_until timestamptz default null
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if p_currency_code !~ '^[A-Z]{3}$' or p_lessor_share_bps not between 0 and 10000 or p_platform_share_bps not between 0 and 10000
    or p_lessor_share_bps+p_platform_share_bps<>10000 or p_valid_from is null or (p_valid_until is not null and p_valid_until<=p_valid_from) then
    raise exception 'Invalid distribution rule' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text||':'||p_currency_code,0));
  if exists(select 1 from public.rental_distribution_rules r where r.business_id=p_business_id and r.currency_code=p_currency_code
    and tstzrange(r.valid_from,coalesce(r.valid_until,'infinity'::timestamptz),'[)') &&
        tstzrange(p_valid_from,coalesce(p_valid_until,'infinity'::timestamptz),'[)')) then
    raise exception 'Distribution rule period overlaps an existing rule' using errcode='23P01';
  end if;
  insert into public.rental_distribution_rules(business_id,currency_code,lessor_share_bps,platform_share_bps,valid_from,valid_until,created_by)
  values(p_business_id,p_currency_code,p_lessor_share_bps,p_platform_share_bps,p_valid_from,p_valid_until,v_user) returning id into v_id;
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(p_business_id,v_user,'payment.distribution_rule.created','rental_distribution_rule',v_id::text,
    jsonb_build_object('currency_code',p_currency_code,'lessor_share_bps',p_lessor_share_bps,'platform_share_bps',p_platform_share_bps,'valid_from',p_valid_from,'valid_until',p_valid_until),
    jsonb_build_object('source','m4_rpc'));
  return v_id;
end $$;
revoke all on function private.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function private.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) to authenticated;
create or replace function public.create_rental_distribution_rule(p_business_id uuid,p_currency_code text,p_lessor_share_bps integer,p_platform_share_bps integer,p_valid_from timestamptz,p_valid_until timestamptz default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_distribution_rule($1,$2,$3,$4,$5,$6); $$;
revoke all on function public.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) from public,anon;
grant execute on function public.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) to authenticated;

create or replace function private.calculate_rental_payment_distribution(p_payment_id uuid)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_payment public.rental_payment_transactions%rowtype;v_charge public.rental_charges%rowtype;v_rule public.rental_distribution_rules%rowtype;v_lessor numeric(14,2);v_platform numeric(14,2);v_existing integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode='P0002';end if;
  if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if v_payment.status<>'confirmed' then raise exception 'Only confirmed receipts can be distributed' using errcode='22023';end if;
  select * into v_charge from public.rental_charges where id=v_payment.charge_id and business_id=v_payment.business_id;
  select count(*) into v_existing from public.rental_payment_distributions where payment_transaction_id=p_payment_id;
  if v_existing=2 then
    return (select jsonb_agg(jsonb_build_object('beneficiary_type',d.beneficiary_type,'amount',d.amount,'currency_code',d.currency_code))
      from public.rental_payment_distributions d where d.payment_transaction_id=p_payment_id);
  end if;
  if v_existing<>0 then raise exception 'Distribution ledger is inconsistent' using errcode='23514';end if;
  select * into v_rule from public.rental_distribution_rules r where r.business_id=v_payment.business_id
    and r.currency_code=v_payment.currency_code and r.valid_from<=v_payment.confirmed_at and (r.valid_until is null or r.valid_until>v_payment.confirmed_at)
    order by r.valid_from desc limit 1;
  if not found then raise exception 'No active distribution rule is configured for this business and currency' using errcode='22023';end if;
  v_lessor:=round(v_payment.amount*v_rule.lessor_share_bps/10000.0,2);
  v_platform:=v_payment.amount-v_lessor;
  insert into public.rental_payment_distributions(business_id,charge_id,payment_transaction_id,rule_id,beneficiary_type,amount,currency_code)
  values(v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'lessor',v_lessor,v_payment.currency_code),
    (v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'platform',v_platform,v_payment.currency_code);
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_payment.business_id,v_user,'payment.distribution.calculated','rental_payment_transaction',p_payment_id::text,
    jsonb_build_object('lessor_amount',v_lessor,'platform_amount',v_platform,'currency_code',v_payment.currency_code,'rule_id',v_rule.id),
    jsonb_build_object('source','m4_rpc','funds_moved',false));
  return jsonb_build_array(jsonb_build_object('beneficiary_type','lessor','amount',v_lessor,'currency_code',v_payment.currency_code),
    jsonb_build_object('beneficiary_type','platform','amount',v_platform,'currency_code',v_payment.currency_code));
end $$;
revoke all on function private.calculate_rental_payment_distribution(uuid) from public,anon,authenticated;
grant execute on function private.calculate_rental_payment_distribution(uuid) to authenticated;
create or replace function public.calculate_rental_payment_distribution(p_payment_id uuid)
returns jsonb language sql security invoker set search_path=''
as $$ select private.calculate_rental_payment_distribution($1); $$;
revoke all on function public.calculate_rental_payment_distribution(uuid) from public,anon;
grant execute on function public.calculate_rental_payment_distribution(uuid) to authenticated;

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

create or replace function private.register_rental_customer_payment_proof(
  p_token text,p_charge_id uuid,p_payment_id uuid,p_amount numeric,p_reference text,p_storage_path text,p_media_type text,p_size bigint,p_sha256 text
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_link public.rental_customer_access_links%rowtype;v_charge public.rental_charges%rowtype;v_paid numeric(14,2);v_prefix text;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select * into v_link from public.rental_customer_access_links
    where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and revoked_at is null and expires_at>now();
  if not found then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select ch.* into v_charge from public.rental_charges ch join public.rental_contracts c
    on c.id=ch.contract_id and c.business_id=ch.business_id
    where ch.id=p_charge_id and ch.business_id=v_link.business_id and c.id=v_link.contract_id and c.status='issued'
    for update of ch;
  if not found then raise exception 'Charge not found for this access link' using errcode='P0002';end if;
  if p_amount is null or p_amount<=0 or p_amount>v_charge.amount or length(btrim(coalesce(p_reference,''))) not between 3 and 100
    or p_media_type not in ('application/pdf','image/jpeg','image/png') or p_size not between 1 and 8388608
    or p_sha256 is null or p_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid payment proof metadata' using errcode='22023';
  end if;
  select coalesce(sum(amount),0) into v_paid from public.rental_payment_transactions
    where charge_id=v_charge.id and business_id=v_charge.business_id
      and status in ('confirmed','proof_submitted','under_review');
  if v_paid+p_amount>v_charge.amount then raise exception 'Payment exceeds outstanding charge amount, including pending proofs' using errcode='22023';end if;
  v_prefix:=v_link.business_id::text||'/contracts/'||v_link.contract_id::text||'/payments/'||p_payment_id::text||'/';
  if p_storage_path is null or left(p_storage_path,length(v_prefix))<>v_prefix
    or substring(p_storage_path from length(v_prefix)+1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|jpg|png)$'
    or not exists(select 1 from storage.objects where bucket_id='rentflow-payment-proofs' and name=p_storage_path) then
    raise exception 'Payment proof object not found or invalid' using errcode='22023';
  end if;
  insert into public.rental_payment_transactions(id,business_id,charge_id,method,status,amount,currency_code,provider_reference,idempotency_key,customer_access_link_id)
  values(p_payment_id,v_charge.business_id,v_charge.id,'bank_transfer','proof_submitted',round(p_amount,2),v_charge.currency_code,btrim(p_reference),p_payment_id::text,v_link.id);
  insert into public.rental_payment_proofs(business_id,payment_transaction_id,storage_path,media_type,file_size_bytes,sha256,uploaded_by_access_link_id)
  values(v_charge.business_id,p_payment_id,p_storage_path,p_media_type,p_size,p_sha256,v_link.id);
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_charge.business_id,null,'payment.proof.submitted','rental_payment_transaction',p_payment_id::text,
    jsonb_build_object('charge_id',v_charge.id,'amount',round(p_amount,2),'currency_code',v_charge.currency_code,'media_type',p_media_type,'sha256',p_sha256),
    jsonb_build_object('source','customer_access_link','access_link_id',v_link.id));
  update public.rental_customer_access_links set last_used_at=now() where id=v_link.id;
  return p_payment_id;
end $$;
revoke all on function private.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text) from public,anon,authenticated;
create or replace function public.register_rental_customer_payment_proof(
  p_token text,p_charge_id uuid,p_payment_id uuid,p_amount numeric,p_reference text,p_storage_path text,p_media_type text,p_size bigint,p_sha256 text
) returns uuid language sql security definer set search_path=''
as $$ select private.register_rental_customer_payment_proof($1,$2,$3,$4,$5,$6,$7,$8,$9); $$;
revoke all on function public.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text) to service_role;

create or replace function private.set_m4_updated_at()
returns trigger language plpgsql set search_path='pg_catalog'
as $$ begin new.updated_at:=now();return new;end $$;
revoke all on function private.set_m4_updated_at() from public,anon,authenticated;
create trigger rental_charges_set_updated_at before update on public.rental_charges for each row execute function private.set_m4_updated_at();
create trigger rental_payment_transactions_set_updated_at before update on public.rental_payment_transactions for each row execute function private.set_m4_updated_at();

  then private.has_business_role(((storage.foldername(name))[1])::uuid,array['owner','admin','manager','finance'])
  else false end);

create or replace function private.create_rental_charge(
  p_business_id uuid,p_contract_id uuid,p_charge_type text,p_description text,p_amount numeric,p_due_at timestamptz default null
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_currency char(3);v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if p_charge_type not in ('rental','extension','additional','guarantee') or p_amount is null or p_amount<=0
    or length(btrim(coalesce(p_description,''))) not between 3 and 500 then
    raise exception 'Invalid charge details' using errcode='22023';
  end if;
  select b.currency_code into v_currency from public.businesses b
    join public.rental_contracts c on c.business_id=b.id
    where b.id=p_business_id and c.id=p_contract_id and c.status='issued';
  if not found then raise exception 'Issued contract not found in this business' using errcode='P0002';end if;
  insert into public.rental_charges(business_id,contract_id,charge_type,description,amount,currency_code,due_at,created_by)
  values(p_business_id,p_contract_id,p_charge_type,btrim(p_description),round(p_amount,2),v_currency,p_due_at,v_user)
  returning id into v_id;
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(p_business_id,v_user,'payment.charge.created','rental_charge',v_id::text,
    jsonb_build_object('contract_id',p_contract_id,'charge_type',p_charge_type,'amount',round(p_amount,2),'currency_code',v_currency),
    jsonb_build_object('source','m4_rpc'));
  return v_id;
end $$;
revoke all on function private.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) from public,anon,authenticated;
grant execute on function private.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) to authenticated;
create or replace function public.create_rental_charge(p_business_id uuid,p_contract_id uuid,p_charge_type text,p_description text,p_amount numeric,p_due_at timestamptz default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_charge($1,$2,$3,$4,$5,$6); $$;
revoke all on function public.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) from public,anon;
grant execute on function public.create_rental_charge(uuid,uuid,text,text,numeric,timestamptz) to authenticated;

create or replace function private.review_rental_payment(p_payment_id uuid,p_status text,p_rejection_reason text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_payment public.rental_payment_transactions%rowtype;v_charge public.rental_charges%rowtype;v_paid numeric(14,2);
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  if p_status not in ('confirmed','rejected') then raise exception 'Invalid payment review status' using errcode='22023';end if;
  select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode='P0002';end if;
  if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if v_payment.status not in ('proof_submitted','under_review') then raise exception 'Payment is not awaiting review' using errcode='22023';end if;
  select * into v_charge from public.rental_charges where id=v_payment.charge_id and business_id=v_payment.business_id for update;
  if not found then raise exception 'Charge not found' using errcode='P0002';end if;
  if p_status='confirmed' then
    select coalesce(sum(amount),0) into v_paid from public.rental_payment_transactions
      where charge_id=v_charge.id and business_id=v_charge.business_id and status='confirmed';
    if v_paid+v_payment.amount>v_charge.amount then raise exception 'Confirmed payments would exceed charge amount' using errcode='22023';end if;
    update public.rental_payment_transactions set status='confirmed',confirmed_by=v_user,confirmed_at=now(),rejection_reason=null,updated_at=now() where id=p_payment_id;
    v_paid:=v_paid+v_payment.amount;
    update public.rental_charges set status=case when v_paid>=amount then 'paid' else 'partially_paid' end,updated_at=now() where id=v_charge.id;
  else
    if length(btrim(coalesce(p_rejection_reason,'')))<5 then raise exception 'A rejection reason is required' using errcode='22023';end if;
    update public.rental_payment_transactions set status='rejected',rejection_reason=left(btrim(p_rejection_reason),1000),updated_at=now() where id=p_payment_id;
  end if;
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_payment.business_id,v_user,case when p_status='confirmed' then 'payment.confirmed' else 'payment.rejected' end,
    'rental_payment_transaction',p_payment_id::text,jsonb_build_object('status',p_status,'amount',v_payment.amount,'charge_id',v_charge.id),
    jsonb_build_object('source','m4_rpc','rejection_reason',case when p_status='rejected' then left(btrim(p_rejection_reason),1000) else null end));
  return p_payment_id;
end $$;
revoke all on function private.review_rental_payment(uuid,text,text) from public,anon,authenticated;
grant execute on function private.review_rental_payment(uuid,text,text) to authenticated;
create or replace function public.review_rental_payment(p_payment_id uuid,p_status text,p_rejection_reason text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.review_rental_payment($1,$2,$3); $$;
revoke all on function public.review_rental_payment(uuid,text,text) from public,anon;
grant execute on function public.review_rental_payment(uuid,text,text) to authenticated;

create or replace function private.create_rental_distribution_rule(
  p_business_id uuid,p_currency_code text,p_lessor_share_bps integer,p_platform_share_bps integer,p_valid_from timestamptz,p_valid_until timestamptz default null
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_id uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if p_currency_code !~ '^[A-Z]{3}$' or p_lessor_share_bps not between 0 and 10000 or p_platform_share_bps not between 0 and 10000
    or p_lessor_share_bps+p_platform_share_bps<>10000 or p_valid_from is null or (p_valid_until is not null and p_valid_until<=p_valid_from) then
    raise exception 'Invalid distribution rule' using errcode='22023';
  end if;
  if exists(select 1 from public.rental_distribution_rules r where r.business_id=p_business_id and r.currency_code=p_currency_code
    and tstzrange(r.valid_from,coalesce(r.valid_until,'infinity'::timestamptz),'[)') &&
        tstzrange(p_valid_from,coalesce(p_valid_until,'infinity'::timestamptz),'[)')) then
    raise exception 'Distribution rule period overlaps an existing rule' using errcode='23P01';
  end if;
  insert into public.rental_distribution_rules(business_id,currency_code,lessor_share_bps,platform_share_bps,valid_from,valid_until,created_by)
  values(p_business_id,p_currency_code,p_lessor_share_bps,p_platform_share_bps,p_valid_from,p_valid_until,v_user) returning id into v_id;
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(p_business_id,v_user,'payment.distribution_rule.created','rental_distribution_rule',v_id::text,
    jsonb_build_object('currency_code',p_currency_code,'lessor_share_bps',p_lessor_share_bps,'platform_share_bps',p_platform_share_bps,'valid_from',p_valid_from,'valid_until',p_valid_until),
    jsonb_build_object('source','m4_rpc'));
  return v_id;
end $$;
revoke all on function private.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function private.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) to authenticated;
create or replace function public.create_rental_distribution_rule(p_business_id uuid,p_currency_code text,p_lessor_share_bps integer,p_platform_share_bps integer,p_valid_from timestamptz,p_valid_until timestamptz default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.create_rental_distribution_rule($1,$2,$3,$4,$5,$6); $$;
revoke all on function public.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) from public,anon;
grant execute on function public.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz) to authenticated;

create or replace function private.calculate_rental_payment_distribution(p_payment_id uuid)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid());v_payment public.rental_payment_transactions%rowtype;v_charge public.rental_charges%rowtype;v_rule public.rental_distribution_rules%rowtype;v_lessor numeric(14,2);v_platform numeric(14,2);v_existing integer;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000';end if;
  select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode='P0002';end if;
  if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501';end if;
  if v_payment.status<>'confirmed' then raise exception 'Only confirmed receipts can be distributed' using errcode='22023';end if;
  select * into v_charge from public.rental_charges where id=v_payment.charge_id and business_id=v_payment.business_id;
  select count(*) into v_existing from public.rental_payment_distributions where payment_transaction_id=p_payment_id;
  if v_existing=2 then
    return (select jsonb_agg(jsonb_build_object('beneficiary_type',d.beneficiary_type,'amount',d.amount,'currency_code',d.currency_code))
      from public.rental_payment_distributions d where d.payment_transaction_id=p_payment_id);
  end if;
  if v_existing<>0 then raise exception 'Distribution ledger is inconsistent' using errcode='23514';end if;
  select * into v_rule from public.rental_distribution_rules r where r.business_id=v_payment.business_id
    and r.currency_code=v_payment.currency_code and r.valid_from<=v_payment.confirmed_at
    and (r.valid_until is null or r.valid_until>v_payment.confirmed_at)
    order by r.valid_from desc limit 1;
  if not found then raise exception 'No active distribution rule is configured for this business and currency' using errcode='22023';end if;
  v_lessor:=round(v_payment.amount*v_rule.lessor_share_bps/10000.0,2);
  v_platform:=v_payment.amount-v_lessor;
  insert into public.rental_payment_distributions(business_id,charge_id,payment_transaction_id,rule_id,beneficiary_type,amount,currency_code)
  values(v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'lessor',v_lessor,v_payment.currency_code),
    (v_payment.business_id,v_payment.charge_id,p_payment_id,v_rule.id,'platform',v_platform,v_payment.currency_code);
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_payment.business_id,v_user,'payment.distribution.calculated','rental_payment_transaction',p_payment_id::text,
    jsonb_build_object('lessor_amount',v_lessor,'platform_amount',v_platform,'currency_code',v_payment.currency_code,'rule_id',v_rule.id),
    jsonb_build_object('source','m4_rpc','funds_moved',false));
  return jsonb_build_array(jsonb_build_object('beneficiary_type','lessor','amount',v_lessor,'currency_code',v_payment.currency_code),
    jsonb_build_object('beneficiary_type','platform','amount',v_platform,'currency_code',v_payment.currency_code));
end $$;
revoke all on function private.calculate_rental_payment_distribution(uuid) from public,anon,authenticated;
grant execute on function private.calculate_rental_payment_distribution(uuid) to authenticated;
create or replace function public.calculate_rental_payment_distribution(p_payment_id uuid)
returns jsonb language sql security invoker set search_path=''
as $$ select private.calculate_rental_payment_distribution($1); $$;
revoke all on function public.calculate_rental_payment_distribution(uuid) from public,anon;
grant execute on function public.calculate_rental_payment_distribution(uuid) to authenticated;

create or replace function private.get_rental_customer_payments(p_token text)
returns jsonb language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_link public.rental_customer_access_links%rowtype;v_result jsonb;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select * into v_link from public.rental_customer_access_links
    where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and revoked_at is null and expires_at>now();
  if not found then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select jsonb_build_object('contract_number',c.contract_number,'charges',coalesce(jsonb_agg(jsonb_build_object(
    'id',ch.id,'charge_type',ch.charge_type,'description',ch.description,'amount',ch.amount,'currency_code',ch.currency_code,
    'due_at',ch.due_at,'status',ch.status,'payments',coalesce((select jsonb_agg(jsonb_build_object(
      'id',pt.id,'method',pt.method,'status',pt.status,'amount',pt.amount,'currency_code',pt.currency_code,'created_at',pt.created_at,
      'provider_reference',pt.provider_reference) order by pt.created_at desc)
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

create or replace function private.register_rental_customer_payment_proof(
  p_token text,p_charge_id uuid,p_payment_id uuid,p_amount numeric,p_reference text,p_storage_path text,p_media_type text,p_size bigint,p_sha256 text
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_link public.rental_customer_access_links%rowtype;v_charge public.rental_charges%rowtype;v_paid numeric(14,2);v_prefix text;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select * into v_link from public.rental_customer_access_links
    where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and revoked_at is null and expires_at>now();
  if not found then raise exception 'Invalid or expired access link' using errcode='42501';end if;
  select ch.* into v_charge from public.rental_charges ch join public.rental_contracts c
    on c.id=ch.contract_id and c.business_id=ch.business_id
    where ch.id=p_charge_id and ch.business_id=v_link.business_id and c.id=v_link.contract_id and c.status='issued'
    for update of ch;
  if not found then raise exception 'Charge not found for this access link' using errcode='P0002';end if;
  if p_amount is null or p_amount<=0 or p_amount>v_charge.amount or length(btrim(coalesce(p_reference,''))) not between 3 and 100
    or p_media_type not in ('application/pdf','image/jpeg','image/png') or p_size not between 1 and 8388608
    or p_sha256 is null or p_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid payment proof metadata' using errcode='22023';
  end if;
  select coalesce(sum(amount),0) into v_paid from public.rental_payment_transactions
    where charge_id=v_charge.id and business_id=v_charge.business_id and status='confirmed';
  if v_paid+p_amount>v_charge.amount then raise exception 'Payment exceeds outstanding charge amount' using errcode='22023';end if;
  v_prefix:=v_link.business_id::text||'/contracts/'||v_link.contract_id::text||'/payments/'||p_payment_id::text||'/';
  if p_storage_path is null or left(p_storage_path,length(v_prefix))<>v_prefix
    or substring(p_storage_path from length(v_prefix)+1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|jpg|png)$'
    or not exists(select 1 from storage.objects where bucket_id='rentflow-payment-proofs' and name=p_storage_path) then
    raise exception 'Payment proof object not found or invalid' using errcode='22023';
  end if;
  insert into public.rental_payment_transactions(id,business_id,charge_id,method,status,amount,currency_code,provider_reference,idempotency_key,customer_access_link_id)
  values(p_payment_id,v_charge.business_id,v_charge.id,'bank_transfer','proof_submitted',round(p_amount,2),v_charge.currency_code,btrim(p_reference),p_payment_id::text,v_link.id);
  insert into public.rental_payment_proofs(business_id,payment_transaction_id,storage_path,media_type,file_size_bytes,sha256,uploaded_by_access_link_id)
  values(v_charge.business_id,p_payment_id,p_storage_path,p_media_type,p_size,p_sha256,v_link.id);
  insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
  values(v_charge.business_id,null,'payment.proof.submitted','rental_payment_transaction',p_payment_id::text,
    jsonb_build_object('charge_id',v_charge.id,'amount',round(p_amount,2),'currency_code',v_charge.currency_code,'media_type',p_media_type,'sha256',p_sha256),
    jsonb_build_object('source','customer_access_link','access_link_id',v_link.id));
  update public.rental_customer_access_links set last_used_at=now() where id=v_link.id;
  return p_payment_id;
end $$;
revoke all on function private.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text) from public,anon,authenticated;
create or replace function public.register_rental_customer_payment_proof(
  p_token text,p_charge_id uuid,p_payment_id uuid,p_amount numeric,p_reference text,p_storage_path text,p_media_type text,p_size bigint,p_sha256 text
) returns uuid language sql security definer set search_path=''
as $$ select private.register_rental_customer_payment_proof($1,$2,$3,$4,$5,$6,$7,$8,$9); $$;
revoke all on function public.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.register_rental_customer_payment_proof(text,uuid,uuid,numeric,text,text,text,bigint,text) to service_role;

create or replace function private.set_m4_updated_at()
returns trigger language plpgsql set search_path='pg_catalog'
as $$ begin new.updated_at:=now();return new;end $$;
revoke all on function private.set_m4_updated_at() from public,anon,authenticated;
create trigger rental_charges_set_updated_at before update on public.rental_charges for each row execute function private.set_m4_updated_at();
create trigger rental_payment_transactions_set_updated_at before update on public.rental_payment_transactions for each row execute function private.set_m4_updated_at();
