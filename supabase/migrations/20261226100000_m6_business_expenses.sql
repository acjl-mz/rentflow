-- M6: tenant-scoped vehicle and business expenses.
-- Versioned for isolated validation; do not apply to hosted Supabase without explicit approval.
create table public.business_expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  vehicle_id uuid,
  category text not null check (category in ('fuel','maintenance','insurance','licensing','cleaning','tolls','parking','staff','other')),
  description text not null check (length(btrim(description)) between 3 and 500),
  amount numeric(14,2) not null check (amount > 0),
  currency_code char(3) not null,
  expense_date date not null,
  reference text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint business_expenses_vehicle_business_fkey foreign key(vehicle_id,business_id)
    references public.vehicles(id,business_id) on delete restrict,
  constraint business_expenses_id_business_key unique(id,business_id)
);
create index business_expenses_business_date_idx on public.business_expenses(business_id,expense_date desc);
create index business_expenses_vehicle_date_idx on public.business_expenses(vehicle_id,expense_date desc) where vehicle_id is not null;
alter table public.business_expenses enable row level security;
alter table public.business_expenses force row level security;
create policy business_expenses_finance_select on public.business_expenses
 for select to authenticated using(private.has_business_role(business_id,array['owner','admin','manager','finance']));
revoke all privileges on table public.business_expenses from public,anon,authenticated;
grant select on public.business_expenses to authenticated;

create or replace function public.create_business_expense(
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
end;
$$;
revoke all on function public.create_business_expense(uuid,uuid,text,text,numeric,date,text) from public,anon;
grant execute on function public.create_business_expense(uuid,uuid,text,text,numeric,date,text) to authenticated;
