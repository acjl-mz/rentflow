-- M5 database contract. Run only after the M5 migration in isolated local Supabase.
do $$
declare v_table text; v_fn regprocedure; v_policy text;
begin
 foreach v_table in array array[
  'rental_financial_beneficiaries','rental_settlements','rental_settlement_attempts',
  'rental_settlement_reconciliations','rental_settlement_reversals','rental_accounting_ledger_entries'
 ] loop
  if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname=v_table and c.relrowsecurity and c.relforcerowsecurity) then
    raise exception 'M5 forced RLS missing for %',v_table;
  end if;
  if has_table_privilege('anon','public.'||v_table,'select')
    or has_table_privilege('anon','public.'||v_table,'insert')
    or has_table_privilege('authenticated','public.'||v_table,'insert')
    or has_table_privilege('authenticated','public.'||v_table,'update')
    or has_table_privilege('authenticated','public.'||v_table,'delete') then
    raise exception 'Unexpected direct table privilege for %',v_table;
  end if;
  select qual into v_policy from pg_policies where schemaname='public' and tablename=v_table and cmd='SELECT';
  if v_policy is null or position('has_business_role' in v_policy)=0 then
    raise exception 'Tenant finance read policy missing for %',v_table;
  end if;
 end loop;
 if not exists(select 1 from pg_trigger where tgname='rental_accounting_ledger_immutable' and not tgisinternal) then
  raise exception 'Append-only ledger trigger missing';
 end if;
 if has_function_privilege('anon','public.post_rental_payment_to_ledger(uuid)','execute')
  or has_function_privilege('anon','public.simulate_rental_settlement_attempt(uuid,text,text)','execute')
  or has_function_privilege('anon','public.reconcile_rental_settlement(uuid,numeric,text,text,text)','execute')
  or has_function_privilege('anon','public.record_rental_settlement_reversal(uuid,numeric,text,text)','execute')
  or has_function_privilege('anon','public.verify_rental_financial_beneficiary(uuid,text,text)','execute') then
  raise exception 'M5 RPC exposed to anon';
 end if;
 foreach v_fn in array array[
  'public.post_rental_payment_to_ledger(uuid)'::regprocedure,
  'public.simulate_rental_settlement_attempt(uuid,text,text)'::regprocedure,
  'public.reconcile_rental_settlement(uuid,numeric,text,text,text)'::regprocedure,
  'public.record_rental_settlement_reversal(uuid,numeric,text,text)'::regprocedure,
  'public.verify_rental_financial_beneficiary(uuid,text,text)'::regprocedure
 ] loop
  if not has_function_privilege('authenticated',v_fn,'execute') then
   raise exception 'M5 RPC not granted to authenticated: %',v_fn;
  end if;
 end loop;
 if position('execution_mode' in pg_get_functiondef('private.simulate_rental_settlement_attempt(uuid,text,text)'::regprocedure))=0
  or position('sandbox' in pg_get_functiondef('private.simulate_rental_settlement_attempt(uuid,text,text)'::regprocedure))=0
  or position('funds_moved' in pg_get_functiondef('private.simulate_rental_settlement_attempt(uuid,text,text)'::regprocedure))=0 then
  raise exception 'Settlement simulator does not enforce sandbox/no-funds semantics';
 end if; if position('verification_status=''verified''' in pg_get_functiondef('private.simulate_rental_settlement_attempt(uuid,text,text)'::regprocedure))=0 then
  raise exception 'Settlement simulator does not require verified beneficiary';
 end if;
 if position('reversal_of_entry_id' in pg_get_functiondef('private.record_rental_settlement_reversal(uuid,numeric,text,text)'::regprocedure))=0
  or position('reversed' in pg_get_functiondef('private.record_rental_settlement_reversal(uuid,numeric,text,text)'::regprocedure))=0 then
  raise exception 'Compensating reversal entries are not preserved';
 end if;
 if position('Only confirmed direct receipts can be posted' in pg_get_functiondef('private.post_rental_payment_to_ledger(uuid)'::regprocedure))=0
  or position('funds_moved' in pg_get_functiondef('private.post_rental_payment_to_ledger(uuid)'::regprocedure))=0 then
  raise exception 'Ledger does not enforce confirmed receipt and no-funds semantics';
 end if;
end $$;
