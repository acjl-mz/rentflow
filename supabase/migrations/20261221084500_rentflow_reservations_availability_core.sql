-- Mirrors the already-applied hosted reservation schema and RPC.
create unique index if not exists vehicles_id_business_unique on public.vehicles(id,business_id);
create unique index if not exists customers_id_business_unique on public.customers(id,business_id);
create table if not exists public.reservations (
 id uuid primary key default gen_random_uuid(),business_id uuid not null references public.businesses(id) on delete cascade,
 vehicle_id uuid not null,customer_id uuid,start_at timestamptz not null,end_at timestamptz not null,
 status text not null default 'pending' check(status in ('pending','confirmed','cancelled','completed')),
 daily_rate_snapshot numeric(14,2) not null check(daily_rate_snapshot>=0),billable_days integer not null check(billable_days>=1),
 total_amount numeric(14,2) not null check(total_amount>=0),currency_code char(3) not null default 'MZN',notes text,
 created_by uuid not null references auth.users(id) on delete restrict,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 constraint reservations_period_check check(end_at>start_at),
 constraint reservations_vehicle_business_fkey foreign key(vehicle_id,business_id) references public.vehicles(id,business_id) on delete restrict,
 constraint reservations_customer_business_fkey foreign key(customer_id,business_id) references public.customers(id,business_id) on delete restrict
);
create index if not exists reservations_business_period_idx on public.reservations(business_id,start_at,end_at);
create index if not exists reservations_vehicle_period_idx on public.reservations(vehicle_id,start_at,end_at) where status in ('pending','confirmed');
alter table public.reservations enable row level security; alter table public.reservations force row level security;
drop policy if exists reservations_member_select on public.reservations;
create policy reservations_member_select on public.reservations for select to authenticated using(private.is_business_member(business_id));
drop policy if exists reservations_manager_update on public.reservations;
create policy reservations_manager_update on public.reservations for update to authenticated using(private.has_business_role(business_id,array['owner','admin','manager','operations'])) with check(private.has_business_role(business_id,array['owner','admin','manager','operations']));
grant select on public.reservations to authenticated; grant update(status) on public.reservations to authenticated;
revoke insert,delete on public.reservations from anon,authenticated;
create or replace function private.create_reservation(p_business_id uuid,p_vehicle_id uuid,p_customer_id uuid,p_start_at timestamptz,p_end_at timestamptz,p_notes text default null)
returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$ declare v_user_id uuid:=(select auth.uid());v_rate numeric(14,2);v_currency char(3);v_days integer;v_total numeric(14,2);v_id uuid;
begin
 if v_user_id is null then raise exception 'Authentication required' using errcode='28000';end if;
 if not private.has_business_role(p_business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501';end if;
 if p_start_at is null or p_end_at is null or p_end_at<=p_start_at then raise exception 'Invalid reservation period' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_vehicle_id::text,0));
 select v.daily_rate,b.currency_code into v_rate,v_currency from public.vehicles v join public.businesses b on b.id=v.business_id where v.id=p_vehicle_id and v.business_id=p_business_id and v.status='available';
 if not found then raise exception 'Vehicle unavailable or not found' using errcode='P0002';end if;
 if v_rate is null then raise exception 'Vehicle daily rate is not configured' using errcode='22023';end if;
 if p_customer_id is not null and not exists(select 1 from public.customers c where c.id=p_customer_id and c.business_id=p_business_id) then raise exception 'Customer not found in this business' using errcode='23503';end if;
 if exists(select 1 from public.reservations r where r.vehicle_id=p_vehicle_id and r.business_id=p_business_id and r.status in ('pending','confirmed') and r.start_at<p_end_at and r.end_at>p_start_at) then raise exception 'Vehicle already has a reservation in this period' using errcode='23P01';end if;
 v_days:=greatest(1,ceil(extract(epoch from(p_end_at-p_start_at))/86400.0)::integer);v_total:=round(v_rate*v_days,2);
 insert into public.reservations(business_id,vehicle_id,customer_id,start_at,end_at,daily_rate_snapshot,billable_days,total_amount,currency_code,notes,created_by)
 values(p_business_id,p_vehicle_id,p_customer_id,p_start_at,p_end_at,v_rate,v_days,v_total,v_currency,left(nullif(btrim(p_notes),''),1000),v_user_id) returning id into v_id;
 return v_id;
end; $$;
revoke all on function private.create_reservation(uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon;
grant execute on function private.create_reservation(uuid,uuid,uuid,timestamptz,timestamptz,text) to authenticated;
create or replace function public.create_reservation(p_business_id uuid,p_vehicle_id uuid,p_customer_id uuid,p_start_at timestamptz,p_end_at timestamptz,p_notes text default null)
returns uuid language sql security invoker set search_path='' as $$ select private.create_reservation(p_business_id,p_vehicle_id,p_customer_id,p_start_at,p_end_at,p_notes); $$;
revoke all on function public.create_reservation(uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon;
grant execute on function public.create_reservation(uuid,uuid,uuid,timestamptz,timestamptz,text) to authenticated;
create or replace function private.guard_reservation_status()
returns trigger language plpgsql security definer set search_path='pg_catalog'
as $$ begin
 if new.status is distinct from old.status and not((old.status='pending' and new.status in('confirmed','cancelled')) or(old.status='confirmed' and new.status in('cancelled','completed'))) then raise exception 'Invalid reservation status transition' using errcode='22023';end if;
 new.updated_at:=now();return new;
end; $$;
revoke all on function private.guard_reservation_status() from public,anon,authenticated;
drop trigger if exists reservations_guard_status on public.reservations;
create trigger reservations_guard_status before update on public.reservations for each row execute function private.guard_reservation_status();
create or replace function private.audit_reservation_change()
returns trigger language plpgsql security definer set search_path='pg_catalog'
as $$ begin
 insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,before_data,after_data,metadata)
 values(coalesce(new.business_id,old.business_id),(select auth.uid()),case when tg_op='INSERT' then 'reservation.created' else 'reservation.status_changed' end,'reservation',coalesce(new.id,old.id)::text,
 case when tg_op='INSERT' then null else jsonb_build_object('status',old.status) end,
 case when tg_op='DELETE' then null else jsonb_build_object('status',new.status,'total_amount',new.total_amount,'billable_days',new.billable_days) end,jsonb_build_object('source','database_trigger'));
 return coalesce(new,old);
end; $$;
revoke all on function private.audit_reservation_change() from public,anon,authenticated;
drop trigger if exists reservations_audit on public.reservations;
create trigger reservations_audit after insert or update on public.reservations for each row execute function private.audit_reservation_change();
