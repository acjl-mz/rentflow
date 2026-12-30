-- M6 expense contract: run only against isolated local Supabase after repository migrations.
do $$
declare
 v_table regclass := to_regclass('public.business_expenses');
 v_rls boolean; v_force boolean; v_exec_anon boolean; v_exec_authenticated boolean;
 v_fn text; v_policy_count integer;
begin
 if v_table is null then raise exception 'M6 business_expenses table missing'; end if;
 select relrowsecurity,relforcerowsecurity into v_rls,v_force from pg_class where oid=v_table;
 if not v_rls or not v_force then raise exception 'M6 RLS must be enabled and forced'; end if;
 if has_table_privilege('anon',v_table,'SELECT') or has_table_privilege('anon',v_table,'INSERT') then raise exception 'anon must not access business_expenses'; end if;
 if has_table_privilege('authenticated',v_table,'INSERT') or has_table_privilege('authenticated',v_table,'UPDATE') or has_table_privilege('authenticated',v_table,'DELETE') then raise exception 'authenticated direct writes must be denied'; end if;
 if not has_table_privilege('authenticated',v_table,'SELECT') then raise exception 'authenticated SELECT grant missing'; end if;
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='business_expenses' and policyname='business_expenses_finance_select') then raise exception 'M6 finance SELECT policy missing'; end if;
 if not exists(select 1 from pg_constraint where conrelid=v_table and conname='business_expenses_vehicle_business_fkey') then raise exception 'M6 vehicle/business composite FK missing'; end if;
 foreach v_fn in array array[
  'public.create_business_expense(uuid,uuid,text,text,numeric,date,text)',
  'public.update_business_expense(uuid,uuid,uuid,text,text,numeric,date,text)',
  'public.delete_business_expense(uuid,uuid)'
 ] loop
  select has_function_privilege('anon',v_fn,'EXECUTE'),has_function_privilege('authenticated',v_fn,'EXECUTE')
   into v_exec_anon,v_exec_authenticated;
  if v_exec_anon then raise exception 'anon must not execute %',v_fn; end if;
  if not v_exec_authenticated then raise exception 'authenticated RPC execution missing: %',v_fn; end if;
 end loop;
 select count(*) into v_policy_count from pg_policies where schemaname='public' and tablename='audit_events';
 if v_policy_count=0 then raise exception 'Audit event policies missing'; end if;
end $$;
