-- M5: non-custodial accounting ledger and sandbox-only settlement simulation.
-- No wallet custody, payment initiation, bank transfer, M-Pesa B2C or real funds movement.
-- M4 distributions use a UUID primary key but do not expose a composite
-- business-scoped key. Add one so M5 settlement references cannot cross tenants.
alter table public.rental_payment_distributions
  add constraint rental_payment_distributions_id_business_key unique (id,business_id);

create table public.rental_financial_beneficiaries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  beneficiary_type text not null check (beneficiary_type in ('lessor','platform')),
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  verification_note text,
  verified_by uuid references auth.users(id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_financial_beneficiaries_business_type_key unique (business_id,beneficiary_type),
  constraint rental_financial_beneficiaries_verification_check check (
    (verification_status='verified' and verified_by is not null and verified_at is not null)
    or (verification_status<>'verified' and verified_by is null and verified_at is null)
  ),
  constraint rental_financial_beneficiaries_id_business_key unique (id,business_id)
);

create table public.rental_settlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  beneficiary_id uuid not null,
  distribution_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  currency_code char(3) not null,
  status text not null default 'calculated' check (status in ('calculated','processing','settled','failed','reconciliation_required','partially_reversed','reversed')),
  execution_mode text not null default 'sandbox' check (execution_mode='sandbox'),
  idempotency_key text not null,
  attempt_count integer not null default 0 check (attempt_count>=0),
  settled_at timestamptz,
  last_failure_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rental_settlements_beneficiary_business_fkey foreign key (beneficiary_id,business_id)
    references public.rental_financial_beneficiaries(id,business_id) on delete restrict,
  constraint rental_settlements_distribution_business_fkey foreign key (distribution_id,business_id)
    references public.rental_payment_distributions(id,business_id) on delete restrict,
  constraint rental_settlements_distribution_unique unique (distribution_id),
  constraint rental_settlements_idempotency_key unique (business_id,idempotency_key),
  constraint rental_settlements_id_business_key unique (id,business_id)
);
create index rental_settlements_business_status_idx on public.rental_settlements(business_id,status,created_at desc);

create table public.rental_settlement_attempts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  settlement_id uuid not null,
  attempt_number integer not null check (attempt_number>0),
  status text not null check (status in ('succeeded','failed')),
  provider_code text not null default 'sandbox_simulator' check (provider_code='sandbox_simulator'),
  idempotency_key text not null,
  provider_reference text,
  response_payload jsonb not null default '{"simulated":true,"funds_moved":false}'::jsonb,
  failure_code text,
  started_at timestamptz not null default now(),
  completed_at timestamptz not null default now(),
  constraint rental_settlement_attempts_settlement_business_fkey foreign key (settlement_id,business_id)
    references public.rental_settlements(id,business_id) on delete restrict,
  constraint rental_settlement_attempts_number_unique unique (settlement_id,attempt_number),
  constraint rental_settlement_attempts_idempotency_unique unique (business_id,idempotency_key)
);
create index rental_settlement_attempts_business_time_idx on public.rental_settlement_attempts(business_id,started_at desc);

create table public.rental_settlement_reconciliations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  settlement_id uuid not null,
  expected_amount numeric(14,2) not null check (expected_amount>=0),
  observed_amount numeric(14,2) not null check (observed_amount>=0),
  currency_code char(3) not null,
  status text not null check (status in ('matched','mismatch')),
  source text not null default 'sandbox_statement' check (source='sandbox_statement'),
  external_reference text,
  notes text,
  idempotency_key text not null,
  reconciled_by uuid not null references auth.users(id) on delete restrict,
  reconciled_at timestamptz not null default now(),
  constraint rental_settlement_reconciliations_settlement_business_fkey foreign key (settlement_id,business_id)
    references public.rental_settlements(id,business_id) on delete restrict,
  constraint rental_settlement_reconciliations_idempotency_unique unique (business_id,idempotency_key)
);
create index rental_settlement_reconciliations_business_status_idx on public.rental_settlement_reconciliations(business_id,status,reconciled_at desc);

create table public.rental_settlement_reversals (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  settlement_id uuid not null,
  amount numeric(14,2) not null check (amount>0),
  reason text not null check (length(btrim(reason)) between 5 and 1000),
  status text not null default 'recorded' check (status='recorded'),
  idempotency_key text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint rental_settlement_reversals_settlement_business_fkey foreign key (settlement_id,business_id)
    references public.rental_settlements(id,business_id) on delete restrict,
  constraint rental_settlement_reversals_idempotency_unique unique (business_id,idempotency_key)
);
create index rental_settlement_reversals_business_time_idx on public.rental_settlement_reversals(business_id,created_at desc);

create table public.rental_accounting_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  settlement_id uuid not null,
  distribution_id uuid not null,
  source_type text not null check (source_type in ('payment_distribution','settlement_reversal')),
  source_id uuid not null,
  line_number smallint not null check (line_number in (1,2)),
  account_code text not null check (account_code in ('direct_receipt_control','beneficiary_payable')),
  entry_side text not null check (entry_side in ('debit','credit')),
  amount numeric(14,2) not null check (amount>0),
  currency_code char(3) not null,
  idempotency_key text not null,
  reversal_of_entry_id uuid references public.rental_accounting_ledger_entries(id) on delete restrict,
  metadata jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default now(),
  constraint rental_accounting_ledger_settlement_business_fkey foreign key (settlement_id,business_id)
    references public.rental_settlements(id,business_id) on delete restrict,
  constraint rental_accounting_ledger_distribution_business_fkey foreign key (distribution_id,business_id)
    references public.rental_payment_distributions(id,business_id) on delete restrict,
  constraint rental_accounting_ledger_idempotency_unique unique (business_id,idempotency_key),
  constraint rental_accounting_ledger_line_unique unique (source_type,source_id,line_number)
);
create index rental_accounting_ledger_business_time_idx on public.rental_accounting_ledger_entries(business_id,recorded_at desc);
create index rental_accounting_ledger_settlement_idx on public.rental_accounting_ledger_entries(settlement_id,recorded_at);

alter table public.rental_financial_beneficiaries enable row level security;
alter table public.rental_financial_beneficiaries force row level security;
alter table public.rental_settlements enable row level security;
alter table public.rental_settlements force row level security;
alter table public.rental_settlement_attempts enable row level security;
alter table public.rental_settlement_attempts force row level security;
alter table public.rental_settlement_reconciliations enable row level security;
alter table public.rental_settlement_reconciliations force row level security;
alter table public.rental_settlement_reversals enable row level security;
alter table public.rental_settlement_reversals force row level security;
alter table public.rental_accounting_ledger_entries enable row level security;
alter table public.rental_accounting_ledger_entries force row level security;

create policy rental_financial_beneficiaries_finance_select on public.rental_financial_beneficiaries for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_settlements_finance_select on public.rental_settlements for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_settlement_attempts_finance_select on public.rental_settlement_attempts for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_settlement_reconciliations_finance_select on public.rental_settlement_reconciliations for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_settlement_reversals_finance_select on public.rental_settlement_reversals for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));
create policy rental_accounting_ledger_finance_select on public.rental_accounting_ledger_entries for select to authenticated using (private.has_business_role(business_id,array['owner','admin','manager','finance']));

revoke all privileges on table public.rental_financial_beneficiaries,public.rental_settlements,public.rental_settlement_attempts,
 public.rental_settlement_reconciliations,public.rental_settlement_reversals,public.rental_accounting_ledger_entries from public,anon,authenticated;
grant select on public.rental_financial_beneficiaries,public.rental_settlements,public.rental_settlement_attempts,
 public.rental_settlement_reconciliations,public.rental_settlement_reversals,public.rental_accounting_ledger_entries to authenticated;
-- Public RPC wrappers are SECURITY INVOKER and resolve private functions under caller privileges.
grant usage on schema private to authenticated;

create or replace function private.prevent_rental_ledger_mutation()
returns trigger language plpgsql set search_path=''
as $$ begin raise exception 'Accounting ledger is append-only; post a compensating entry' using errcode='55000'; end $$;
revoke all on function private.prevent_rental_ledger_mutation() from public,anon,authenticated;
create trigger rental_accounting_ledger_immutable before update or delete on public.rental_accounting_ledger_entries
for each row execute function private.prevent_rental_ledger_mutation();

create or replace function private.post_rental_payment_to_ledger(p_payment_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 v_user uuid:=(select auth.uid());
 v_payment public.rental_payment_transactions%rowtype;
 v_dist public.rental_payment_distributions%rowtype;
 v_beneficiary_id uuid;
 v_settlement_id uuid;
 v_count integer;
 v_total numeric(14,2);
 v_result jsonb:='[]'::jsonb;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 select * into v_payment from public.rental_payment_transactions where id=p_payment_id for update;
 if not found then raise exception 'Payment not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_payment.business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if v_payment.status<>'confirmed' then raise exception 'Only confirmed direct receipts can be posted' using errcode='22023'; end if;
 select count(*),coalesce(sum(amount),0) into v_count,v_total from public.rental_payment_distributions where payment_transaction_id=p_payment_id and business_id=v_payment.business_id;
 if v_count<>2 or round(v_total,2)<>round(v_payment.amount,2) then raise exception 'Payment distribution is incomplete or unbalanced' using errcode='23514'; end if;
 for v_dist in select * from public.rental_payment_distributions where payment_transaction_id=p_payment_id and business_id=v_payment.business_id order by beneficiary_type loop
   insert into public.rental_financial_beneficiaries(business_id,beneficiary_type)
   values(v_dist.business_id,v_dist.beneficiary_type)
   on conflict (business_id,beneficiary_type) do update set updated_at=now()
   returning id into v_beneficiary_id;
   insert into public.rental_settlements(business_id,beneficiary_id,distribution_id,amount,currency_code,idempotency_key)
   values(v_dist.business_id,v_beneficiary_id,v_dist.id,v_dist.amount,v_dist.currency_code,'m5:distribution:'||v_dist.id::text)
   on conflict (business_id,idempotency_key) do nothing;
   select id into v_settlement_id from public.rental_settlements where business_id=v_dist.business_id and idempotency_key='m5:distribution:'||v_dist.id::text;
   insert into public.rental_accounting_ledger_entries(
     business_id,settlement_id,distribution_id,source_type,source_id,line_number,account_code,entry_side,amount,currency_code,idempotency_key,metadata
   ) values
   (v_dist.business_id,v_settlement_id,v_dist.id,'payment_distribution',v_dist.id,1,'direct_receipt_control','debit',v_dist.amount,v_dist.currency_code,'m5:distribution:'||v_dist.id::text||':debit',
    jsonb_build_object('funds_moved',false,'receipt_channel','direct_to_lessor','payment_id',p_payment_id)),
   (v_dist.business_id,v_settlement_id,v_dist.id,'payment_distribution',v_dist.id,2,'beneficiary_payable','credit',v_dist.amount,v_dist.currency_code,'m5:distribution:'||v_dist.id::text||':credit',
    jsonb_build_object('funds_moved',false,'beneficiary_type',v_dist.beneficiary_type,'payment_id',p_payment_id))
   on conflict (business_id,idempotency_key) do nothing;
   v_result:=v_result||jsonb_build_array(jsonb_build_object('settlement_id',v_settlement_id,'beneficiary_type',v_dist.beneficiary_type,'amount',v_dist.amount,'currency_code',v_dist.currency_code,'execution_mode','sandbox'));
 end loop;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
 values(v_payment.business_id,v_user,'finance.ledger.posted','rental_payment_transaction',p_payment_id::text,
   jsonb_build_object('amount',v_payment.amount,'currency_code',v_payment.currency_code,'settlements',v_result),
   jsonb_build_object('source','m5_rpc','funds_moved',false));
 return jsonb_build_object('payment_id',p_payment_id,'entries_posted',v_count*2,'settlements',v_result,'funds_moved',false);
end $$;
revoke all on function private.post_rental_payment_to_ledger(uuid) from public,anon,authenticated;
grant execute on function private.post_rental_payment_to_ledger(uuid) to authenticated;
create or replace function public.post_rental_payment_to_ledger(p_payment_id uuid)
returns jsonb language sql security invoker set search_path=''
as $$ select private.post_rental_payment_to_ledger($1); $$;
revoke all on function public.post_rental_payment_to_ledger(uuid) from public,anon;
grant execute on function public.post_rental_payment_to_ledger(uuid) to authenticated;

create or replace function private.simulate_rental_settlement_attempt(p_settlement_id uuid,p_outcome text,p_failure_code text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=(select auth.uid());v_settlement public.rental_settlements%rowtype;v_attempt integer;v_attempt_id uuid;v_idempotency text;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_outcome not in ('success','failure') then raise exception 'Invalid sandbox outcome' using errcode='22023'; end if;
 select * into v_settlement from public.rental_settlements where id=p_settlement_id for update;
 if not found then raise exception 'Settlement not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_settlement.business_id,array['owner','admin','finance']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if v_settlement.execution_mode<>'sandbox' then raise exception 'Only sandbox settlement simulation is available' using errcode='0A000'; end if;
 if not exists(select 1 from public.rental_financial_beneficiaries b where b.id=v_settlement.beneficiary_id and b.business_id=v_settlement.business_id and b.verification_status='verified') then
   raise exception 'Beneficiary must be verified before sandbox settlement simulation' using errcode='23514';
 end if;
 if v_settlement.status not in ('calculated','failed') then raise exception 'Settlement is not eligible for another attempt' using errcode='22023'; end if;
 v_attempt:=v_settlement.attempt_count+1;
 v_idempotency:='m5:settlement:'||p_settlement_id::text||':attempt:'||v_attempt::text;
 insert into public.rental_settlement_attempts(business_id,settlement_id,attempt_number,status,idempotency_key,provider_reference,response_payload,failure_code)
 values(v_settlement.business_id,p_settlement_id,v_attempt,case when p_outcome='success' then 'succeeded' else 'failed' end,v_idempotency,
   'sandbox-'||replace(p_settlement_id::text,'-','')||'-'||v_attempt,
   jsonb_build_object('simulated',true,'funds_moved',false,'outcome',p_outcome),
   case when p_outcome='failure' then coalesce(nullif(btrim(p_failure_code),''),'SIMULATED_FAILURE') else null end)
 returning id into v_attempt_id;
 update public.rental_settlements set attempt_count=v_attempt,
   status=case when p_outcome='success' then 'settled' else 'failed' end,
   settled_at=case when p_outcome='success' then now() else null end,
   last_failure_code=case when p_outcome='failure' then coalesce(nullif(btrim(p_failure_code),''),'SIMULATED_FAILURE') else null end,
   updated_at=now()
 where id=p_settlement_id;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
 values(v_settlement.business_id,v_user,'finance.settlement.simulated','rental_settlement',p_settlement_id::text,
   jsonb_build_object('status',case when p_outcome='success' then 'settled' else 'failed' end,'attempt',v_attempt),
   jsonb_build_object('source','m5_sandbox','simulated',true,'funds_moved',false));
 return jsonb_build_object('settlement_id',p_settlement_id,'attempt_id',v_attempt_id,'attempt_number',v_attempt,
   'status',case when p_outcome='success' then 'settled' else 'failed' end,'simulated',true,'funds_moved',false);
end $$;
revoke all on function private.simulate_rental_settlement_attempt(uuid,text,text) from public,anon,authenticated;
grant execute on function private.simulate_rental_settlement_attempt(uuid,text,text) to authenticated;
create or replace function public.simulate_rental_settlement_attempt(p_settlement_id uuid,p_outcome text,p_failure_code text default null)
returns jsonb language sql security invoker set search_path=''
as $$ select private.simulate_rental_settlement_attempt($1,$2,$3); $$;
revoke all on function public.simulate_rental_settlement_attempt(uuid,text,text) from public,anon;
grant execute on function public.simulate_rental_settlement_attempt(uuid,text,text) to authenticated;

create or replace function private.reconcile_rental_settlement(p_settlement_id uuid,p_observed_amount numeric,p_external_reference text,p_notes text,p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=(select auth.uid());v_settlement public.rental_settlements%rowtype;v_status text;v_id uuid;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_observed_amount is null or p_observed_amount<0 or length(btrim(coalesce(p_idempotency_key,'')))<8 then raise exception 'Invalid reconciliation input' using errcode='22023'; end if;
 select * into v_settlement from public.rental_settlements where id=p_settlement_id for update;
 if not found then raise exception 'Settlement not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_settlement.business_id,array['owner','admin','finance']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 select id,status into v_id,v_status from public.rental_settlement_reconciliations
 where business_id=v_settlement.business_id and idempotency_key=p_idempotency_key;
 if found then
   if exists(select 1 from public.rental_settlement_reconciliations where id=v_id
      and (settlement_id<>p_settlement_id or observed_amount<>p_observed_amount
        or coalesce(external_reference,'')<>coalesce(nullif(btrim(p_external_reference),'') ,'')
        or coalesce(notes,'')<>coalesce(nullif(btrim(p_notes),'') ,''))) then
     raise exception 'Idempotency key already used with different reconciliation data' using errcode='23505';
   end if;
   return jsonb_build_object('reconciliation_id',v_id,'status',v_status,'funds_moved',false,'idempotent_replay',true);
 end if;
 if v_settlement.status not in ('settled','reconciliation_required') then raise exception 'Only simulated settlements can be reconciled' using errcode='22023'; end if;
 v_status:=case when round(p_observed_amount,2)=round(v_settlement.amount,2) then 'matched' else 'mismatch' end;
 insert into public.rental_settlement_reconciliations(business_id,settlement_id,expected_amount,observed_amount,currency_code,status,external_reference,notes,idempotency_key,reconciled_by)
 values(v_settlement.business_id,p_settlement_id,v_settlement.amount,p_observed_amount,v_settlement.currency_code,v_status,
   nullif(btrim(p_external_reference),''),nullif(btrim(p_notes),''),p_idempotency_key,v_user)
 returning id into v_id;
 update public.rental_settlements set status=case when v_status='matched' then 'settled' else 'reconciliation_required' end,updated_at=now()
 where id=p_settlement_id;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
 values(v_settlement.business_id,v_user,'finance.settlement.reconciled','rental_settlement',p_settlement_id::text,
   jsonb_build_object('status',v_status,'expected_amount',v_settlement.amount,'observed_amount',p_observed_amount),
   jsonb_build_object('source','m5_sandbox','funds_moved',false));
 return jsonb_build_object('reconciliation_id',v_id,'status',v_status,'funds_moved',false);
end $$;
revoke all on function private.reconcile_rental_settlement(uuid,numeric,text,text,text) from public,anon,authenticated;
grant execute on function private.reconcile_rental_settlement(uuid,numeric,text,text,text) to authenticated;
create or replace function public.reconcile_rental_settlement(p_settlement_id uuid,p_observed_amount numeric,p_external_reference text,p_notes text,p_idempotency_key text)
returns jsonb language sql security invoker set search_path=''
as $$ select private.reconcile_rental_settlement($1,$2,$3,$4,$5); $$;
revoke all on function public.reconcile_rental_settlement(uuid,numeric,text,text,text) from public,anon;
grant execute on function public.reconcile_rental_settlement(uuid,numeric,text,text,text) to authenticated;

create or replace function private.record_rental_settlement_reversal(p_settlement_id uuid,p_amount numeric,p_reason text,p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=(select auth.uid());v_settlement public.rental_settlements%rowtype;v_reversed numeric(14,2);v_id uuid;v_dist_id uuid;v_original uuid;v_new_status text;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_amount is null or p_amount<=0 or length(btrim(coalesce(p_reason,''))) not between 5 and 1000 or length(btrim(coalesce(p_idempotency_key,'')))<8 then raise exception 'Invalid reversal details' using errcode='22023'; end if;
 select * into v_settlement from public.rental_settlements where id=p_settlement_id for update;
 if not found then raise exception 'Settlement not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_settlement.business_id,array['owner','admin','finance']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 select id into v_id from public.rental_settlement_reversals
 where business_id=v_settlement.business_id and idempotency_key=p_idempotency_key;
 if found then
   if exists(select 1 from public.rental_settlement_reversals where id=v_id
      and (settlement_id<>p_settlement_id or amount<>p_amount or reason<>btrim(p_reason))) then
     raise exception 'Idempotency key already used with different reversal data' using errcode='23505';
   end if;
   return jsonb_build_object('reversal_id',v_id,'settlement_status',v_settlement.status,'funds_moved',false,'idempotent_replay',true);
 end if;
 if v_settlement.status not in ('settled','partially_reversed') then raise exception 'Only settled sandbox entries can be reversed' using errcode='22023'; end if;
 select coalesce(sum(amount),0) into v_reversed from public.rental_settlement_reversals where settlement_id=p_settlement_id;
 if v_reversed+p_amount>v_settlement.amount then raise exception 'Reversal exceeds unreversed settlement amount' using errcode='22023'; end if;
 insert into public.rental_settlement_reversals(business_id,settlement_id,amount,reason,idempotency_key,created_by)
 values(v_settlement.business_id,p_settlement_id,p_amount,btrim(p_reason),p_idempotency_key,v_user)
 returning id into v_id;
 select distribution_id into v_dist_id from public.rental_settlements where id=p_settlement_id;
 select id into v_original from public.rental_accounting_ledger_entries
 where settlement_id=p_settlement_id and source_type='payment_distribution' and account_code='beneficiary_payable' and entry_side='credit' limit 1;
 insert into public.rental_accounting_ledger_entries(
   business_id,settlement_id,distribution_id,source_type,source_id,line_number,account_code,entry_side,amount,currency_code,idempotency_key,reversal_of_entry_id,metadata
 ) values
 (v_settlement.business_id,p_settlement_id,v_dist_id,'settlement_reversal',v_id,1,'beneficiary_payable','debit',p_amount,v_settlement.currency_code,'m5:reversal:'||v_id::text||':debit',v_original,jsonb_build_object('funds_moved',false,'reason',btrim(p_reason))),
 (v_settlement.business_id,p_settlement_id,v_dist_id,'settlement_reversal',v_id,2,'direct_receipt_control','credit',p_amount,v_settlement.currency_code,'m5:reversal:'||v_id::text||':credit',null,jsonb_build_object('funds_moved',false,'reason',btrim(p_reason)));
 v_new_status:=case when v_reversed+p_amount=v_settlement.amount then 'reversed' else 'partially_reversed' end;
 update public.rental_settlements set status=v_new_status,updated_at=now() where id=p_settlement_id;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
 values(v_settlement.business_id,v_user,'finance.settlement.reversed','rental_settlement',p_settlement_id::text,
   jsonb_build_object('reversal_id',v_id,'amount',p_amount,'status',v_new_status),
   jsonb_build_object('source','m5_sandbox','funds_moved',false));
 return jsonb_build_object('reversal_id',v_id,'settlement_status',v_new_status,'funds_moved',false);
end $$;
revoke all on function private.record_rental_settlement_reversal(uuid,numeric,text,text) from public,anon,authenticated;
grant execute on function private.record_rental_settlement_reversal(uuid,numeric,text,text) to authenticated;
create or replace function public.record_rental_settlement_reversal(p_settlement_id uuid,p_amount numeric,p_reason text,p_idempotency_key text)
returns jsonb language sql security invoker set search_path=''
as $$ select private.record_rental_settlement_reversal($1,$2,$3,$4); $$;
revoke all on function public.record_rental_settlement_reversal(uuid,numeric,text,text) from public,anon;
grant execute on function public.record_rental_settlement_reversal(uuid,numeric,text,text) to authenticated;

create or replace function private.verify_rental_financial_beneficiary(p_beneficiary_id uuid,p_status text,p_note text default null)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=(select auth.uid());v_beneficiary public.rental_financial_beneficiaries%rowtype;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_status not in ('verified','rejected','pending') then raise exception 'Invalid beneficiary verification status' using errcode='22023'; end if;
 select * into v_beneficiary from public.rental_financial_beneficiaries where id=p_beneficiary_id for update;
 if not found then raise exception 'Beneficiary not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_beneficiary.business_id,array['owner','admin']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 update public.rental_financial_beneficiaries set verification_status=p_status,
   verified_by=case when p_status='verified' then v_user else null end,
   verified_at=case when p_status='verified' then now() else null end,
   verification_note=nullif(btrim(p_note),''),updated_at=now()
 where id=p_beneficiary_id;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,after_data,metadata)
 values(v_beneficiary.business_id,v_user,'finance.beneficiary.verification_updated','rental_financial_beneficiary',p_beneficiary_id::text,
   jsonb_build_object('verification_status',p_status,'verification_note',nullif(btrim(p_note),'')),
   jsonb_build_object('source','m5_rpc','funds_moved',false));
 return p_beneficiary_id;
end $$;
revoke all on function private.verify_rental_financial_beneficiary(uuid,text,text) from public,anon,authenticated;
grant execute on function private.verify_rental_financial_beneficiary(uuid,text,text) to authenticated;
create or replace function public.verify_rental_financial_beneficiary(p_beneficiary_id uuid,p_status text,p_note text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.verify_rental_financial_beneficiary($1,$2,$3); $$;
revoke all on function public.verify_rental_financial_beneficiary(uuid,text,text) from public,anon;
grant execute on function public.verify_rental_financial_beneficiary(uuid,text,text) to authenticated;


create or replace function private.get_rental_accounting_workspace(p_business_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=(select auth.uid());v_result jsonb;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 select jsonb_build_object(
  'beneficiaries',coalesce((select jsonb_agg(to_jsonb(b) order by b.beneficiary_type) from public.rental_financial_beneficiaries b where b.business_id=p_business_id),'[]'::jsonb),
  'settlements',coalesce((select jsonb_agg(to_jsonb(s)||jsonb_build_object(
    'beneficiary_type',b.beneficiary_type,
    'attempts',coalesce((select jsonb_agg(to_jsonb(a) order by a.attempt_number desc) from public.rental_settlement_attempts a where a.settlement_id=s.id),'[]'::jsonb),
    'reconciliations',coalesce((select jsonb_agg(to_jsonb(r) order by r.reconciled_at desc) from public.rental_settlement_reconciliations r where r.settlement_id=s.id),'[]'::jsonb),
    'reversals',coalesce((select jsonb_agg(to_jsonb(rv) order by rv.created_at desc) from public.rental_settlement_reversals rv where rv.settlement_id=s.id),'[]'::jsonb)
  ) order by s.created_at desc) from public.rental_settlements s join public.rental_financial_beneficiaries b on b.id=s.beneficiary_id and b.business_id=s.business_id where s.business_id=p_business_id),'[]'::jsonb),
  'ledger',coalesce((select jsonb_agg(to_jsonb(l) order by l.recorded_at desc) from public.rental_accounting_ledger_entries l where l.business_id=p_business_id),'[]'::jsonb),
  'confirmed_unposted',coalesce((select jsonb_agg(jsonb_build_object('payment_id',p.id,'amount',p.amount,'currency_code',p.currency_code,'confirmed_at',p.confirmed_at,'charge_id',p.charge_id))
    from public.rental_payment_transactions p
    where p.business_id=p_business_id and p.status='confirmed'
      and exists(select 1 from public.rental_payment_distributions d where d.payment_transaction_id=p.id and d.business_id=p_business_id)
      and not exists(select 1 from public.rental_settlements s join public.rental_payment_distributions d on d.id=s.distribution_id where d.payment_transaction_id=p.id and s.business_id=p_business_id)
  ),'[]'::jsonb),
  'balances',jsonb_build_object(
   'calculated',coalesce((select sum(amount) from public.rental_settlements where business_id=p_business_id and status='calculated'),0),
   'processing',coalesce((select sum(amount) from public.rental_settlements where business_id=p_business_id and status='processing'),0),
   'settled',coalesce((select sum(amount) from public.rental_settlements where business_id=p_business_id and status in ('settled','partially_reversed')),0),
   'failed',coalesce((select sum(amount) from public.rental_settlements where business_id=p_business_id and status in ('failed','reconciliation_required')),0),
   'reversed',coalesce((select sum(amount) from public.rental_settlement_reversals where business_id=p_business_id),0)
  )
 ) into v_result;
 return v_result;
end $$;
revoke all on function private.get_rental_accounting_workspace(uuid) from public,anon,authenticated;
grant execute on function private.get_rental_accounting_workspace(uuid) to authenticated;
create or replace function public.get_rental_accounting_workspace(p_business_id uuid)
returns jsonb language sql security invoker set search_path=''
as $$ select private.get_rental_accounting_workspace($1); $$;
revoke all on function public.get_rental_accounting_workspace(uuid) from public,anon;
grant execute on function public.get_rental_accounting_workspace(uuid) to authenticated;
