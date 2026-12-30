-- M6: manually administered business licences. No prices, quotas or automatic billing are defined.
create table public.business_licenses (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null unique references public.businesses(id) on delete cascade,
 plan_code text not null check(plan_code in ('individual','professional','business')),
 status text not null check(status in ('active','suspended')),
 valid_from date not null default current_date,
 valid_until date,
 internal_notes text,
 assigned_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint business_licenses_validity_check check(valid_until is null or valid_until>=valid_from),
 constraint business_licenses_notes_length_check check(internal_notes is null or length(internal_notes)<=2000)
);
create index business_licenses_status_idx on public.business_licenses(status,valid_until);
alter table public.business_licenses enable row level security;
alter table public.business_licenses force row level security;
revoke all privileges on table public.business_licenses from public,anon,authenticated;
create index if not exists reservations_business_status_start_end_bi_idx on public.reservations(business_id,status,start_at,end_at);
create index if not exists rental_charges_business_status_due_bi_idx on public.rental_charges(business_id,status,due_at);
create index if not exists rental_payment_transactions_business_status_charge_bi_idx on public.rental_payment_transactions(business_id,status,charge_id);

create or replace function private.list_business_licenses()
returns table(id uuid,business_id uuid,business_name text,business_type text,plan_code text,status text,valid_from date,valid_until date,internal_notes text,assigned_by uuid,created_at timestamptz,updated_at timestamptz)
language plpgsql stable security definer set search_path='pg_catalog'
as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not private.is_global_admin() then raise exception 'Global administrator permission required' using errcode='42501'; end if;
 return query select l.id,l.business_id,b.name,b.business_type,l.plan_code,l.status,l.valid_from,l.valid_until,l.internal_notes,l.assigned_by,l.created_at,l.updated_at
 from public.business_licenses l join public.businesses b on b.id=l.business_id order by b.name,l.created_at desc;
end;
$$;

create or replace function private.assign_business_license(p_business_id uuid,p_plan_code text,p_status text,p_valid_from date,p_valid_until date,p_internal_notes text)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_user uuid:=(select auth.uid()); v_id uuid; v_before jsonb; v_after jsonb;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not private.is_global_admin() then raise exception 'Global administrator permission required' using errcode='42501'; end if;
 if p_business_id is null or p_plan_code not in ('individual','professional','business') or p_status not in ('active','suspended')
  or p_valid_from is null or (p_valid_until is not null and p_valid_until<p_valid_from)
  or (p_internal_notes is not null and length(p_internal_notes)>2000) then
  raise exception 'Invalid business licence data' using errcode='22023';
 end if;
 if not exists(select 1 from public.businesses where id=p_business_id and archived_at is null) then
  raise exception 'Active business not found' using errcode='P0002';
 end if;
 select to_jsonb(l) into v_before from public.business_licenses l where l.business_id=p_business_id;
 insert into public.business_licenses(business_id,plan_code,status,valid_from,valid_until,internal_notes,assigned_by)
 values(p_business_id,p_plan_code,p_status,p_valid_from,p_valid_until,nullif(btrim(p_internal_notes),''),v_user)
 on conflict(business_id) do update set plan_code=excluded.plan_code,status=excluded.status,valid_from=excluded.valid_from,
 valid_until=excluded.valid_until,internal_notes=excluded.internal_notes,assigned_by=excluded.assigned_by,updated_at=now()
 returning id,to_jsonb(business_licenses) into v_id,v_after;
 insert into private.platform_configuration_audit(actor_user_id,action,entity_type,entity_id,before_data,after_data)
 values(v_user,'platform.business_license.assigned','business_license',v_id,v_before,v_after);
 return v_id;
end;
$$;
revoke all on function private.list_business_licenses() from public,anon,authenticated;
revoke all on function private.assign_business_license(uuid,text,text,date,date,text) from public,anon,authenticated;

create or replace function public.list_business_licenses()
returns table(id uuid,business_id uuid,business_name text,business_type text,plan_code text,status text,valid_from date,valid_until date,internal_notes text,assigned_by uuid,created_at timestamptz,updated_at timestamptz)
language sql stable security definer set search_path=''
as $$ select * from private.list_business_licenses(); $$;
create or replace function public.assign_business_license(p_business_id uuid,p_plan_code text,p_status text,p_valid_from date,p_valid_until date,p_internal_notes text)
returns uuid language sql security definer set search_path=''
as $$ select private.assign_business_license($1,$2,$3,$4,$5,$6); $$;
revoke all on function public.list_business_licenses() from public,anon;
revoke all on function public.assign_business_license(uuid,text,text,date,date,text) from public,anon;
grant execute on function public.list_business_licenses() to authenticated;
grant execute on function public.assign_business_license(uuid,text,text,date,date,text) to authenticated;
