-- M6 Phase 1: controlled update/delete lifecycle for business expenses.
-- Additive migration. All writes remain behind authenticated, tenant-scoped RPCs.
create or replace function public.update_business_expense(
 p_business_id uuid,p_expense_id uuid,p_vehicle_id uuid,p_category text,
 p_description text,p_amount numeric,p_expense_date date,p_reference text default null
) returns uuid
language plpgsql security definer set search_path='pg_catalog'
as $$
declare
 v_user uuid := (select auth.uid());
 v_before jsonb;
 v_after jsonb;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then
  raise exception 'Insufficient business role' using errcode='42501';
 end if;
 if p_expense_id is null or p_category not in ('fuel','maintenance','insurance','licensing','cleaning','tolls','parking','staff','other')
  or p_description is null or length(btrim(p_description)) not between 3 and 500
  or p_amount is null or p_amount <= 0 or p_expense_date is null
  or (p_reference is not null and length(p_reference)>120) then
  raise exception 'Invalid expense data' using errcode='22023';
 end if;
 if p_vehicle_id is not null and not exists(select 1 from public.vehicles where id=p_vehicle_id and business_id=p_business_id) then
  raise exception 'Vehicle not found in active business' using errcode='23503';
 end if;
 select to_jsonb(e) into v_before from public.business_expenses e
 where e.id=p_expense_id and e.business_id=p_business_id for update;
 if v_before is null then raise exception 'Expense not found' using errcode='P0002'; end if;
 update public.business_expenses
 set vehicle_id=p_vehicle_id,category=p_category,description=btrim(p_description),
     amount=p_amount,expense_date=p_expense_date,reference=nullif(btrim(p_reference),'')
 where id=p_expense_id and business_id=p_business_id
 returning to_jsonb(business_expenses) into v_after;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,before_data,after_data,metadata)
 values(p_business_id,v_user,'expense.updated','business_expense',p_expense_id::text,v_before,v_after,
        jsonb_build_object('source','m6_expense_rpc'));
 return p_expense_id;
end;
$$;

create or replace function public.delete_business_expense(p_business_id uuid,p_expense_id uuid)
returns boolean language plpgsql security definer set search_path='pg_catalog'
as $$
declare
 v_user uuid := (select auth.uid());
 v_before jsonb;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not private.has_business_role(p_business_id,array['owner','admin','manager','finance']) then
  raise exception 'Insufficient business role' using errcode='42501';
 end if;
 select to_jsonb(e) into v_before from public.business_expenses e
 where e.id=p_expense_id and e.business_id=p_business_id for update;
 if v_before is null then raise exception 'Expense not found' using errcode='P0002'; end if;
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,before_data,metadata)
 values(p_business_id,v_user,'expense.deleted','business_expense',p_expense_id::text,v_before,
        jsonb_build_object('source','m6_expense_rpc'));
 delete from public.business_expenses where id=p_expense_id and business_id=p_business_id;
 return true;
end;
$$;

revoke all on function public.update_business_expense(uuid,uuid,uuid,text,text,numeric,date,text) from public,anon;
revoke all on function public.delete_business_expense(uuid,uuid) from public,anon;
grant execute on function public.update_business_expense(uuid,uuid,uuid,text,text,numeric,date,text) to authenticated;
grant execute on function public.delete_business_expense(uuid,uuid) to authenticated;
