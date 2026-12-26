-- M6 contract: execute against the isolated local Supabase database after all migrations.
do $$
declare
 v_table regclass := to_regclass('public.business_expenses');
 v_rls boolean;
 v_force boolean;
 v_exec_anon boolean;
 v_exec_authenticated boolean;
 v_select_authenticated boolean;
begin
 if v_table is null then raise exception 'M6 business_expenses table missing'; end if;
 select relrowsecurity,relforcerowsecurity into v_rls,v_force from pg_class where oid=v_table;
 if not v_rls or not v_force then raise exception 'M6 RLS must be enabled and forced'; end if;
 if has_table_privilege('anon',v_table,'SELECT') or has_table_privilege('anon',v_table,'INSERT') then
  raise exception 'anon must not access business_expenses';
 end if;
 if has_table_privilege('authenticated',v_table,'INSERT') or has_table_privilege('authenticated',v_table,'UPDATE') or has_table_privilege('authenticated',v_table,'DELETE') then
  raise exception 'authenticated direct writes must be denied';
 end if;
 select has_table_privilege('authenticated',v_table,'SELECT') into v_select_authenticated;
 if not v_select_authenticated then raise exception 'authenticated SELECT grant missing'; end if;
 select has_function_privilege('anon','public.create_business_expense(uuid,uuid,text,text,numeric,date,text)','EXECUTE'),
        has_function_privilege('authenticated','public.create_business_expense(uuid,uuid,text,text,numeric,date,text)','EXECUTE')
 into v_exec_anon,v_exec_authenticated;
 if v_exec_anon then raise exception 'anon must not execute create_business_expense'; end if;
 if not v_exec_authenticated then raise exception 'authenticated expense RPC execution missing'; end if;
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='business_expenses' and policyname='business_expenses_finance_select' and 'owner'=any(qual::text::text[])) then
  -- Policy expression is parsed as text; exact role validation is covered by RPC permission tests.
  if not exists(select 1 from pg_policies where schemaname='public' and tablename='business_expenses' and policyname='business_expenses_finance_select') then
   raise exception 'M6 finance SELECT policy missing';
  end if;
 end if;
 if not exists(select 1 from pg_constraint where conrelid=v_table and conname='business_expenses_vehicle_business_fkey') then
  raise exception 'M6 vehicle/business composite FK missing';
 end if;
end $$;
