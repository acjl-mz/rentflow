-- M2: atomic edit of pending reservations. This migration is committed to the work branch only.
create or replace function private.update_pending_reservation(
  p_business_id uuid,
  p_reservation_id uuid,
  p_vehicle_id uuid,
  p_customer_id uuid,
  p_start_at timestamptz,
  p_end_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_current public.reservations%rowtype;
  v_rate numeric(14,2);
  v_currency char(3);
  v_days integer;
  v_total numeric(14,2);
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not private.has_business_role(p_business_id,array['owner','admin','manager','operations']) then
    raise exception 'Business permission denied' using errcode='42501';
  end if;
  if p_start_at is null or p_end_at is null or p_end_at <= p_start_at then
    raise exception 'Invalid reservation period' using errcode='22023';
  end if;

  select * into v_current from public.reservations
  where id=p_reservation_id and business_id=p_business_id for update;
  if not found then raise exception 'Reservation not found' using errcode='P0002'; end if;
  if v_current.status <> 'pending' then
    raise exception 'Only pending reservations can be edited' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(least(v_current.vehicle_id::text,p_vehicle_id::text),0));
  if v_current.vehicle_id <> p_vehicle_id then
    perform pg_advisory_xact_lock(hashtextextended(greatest(v_current.vehicle_id::text,p_vehicle_id::text),0));
  end if;

  select v.daily_rate,b.currency_code into v_rate,v_currency
  from public.vehicles v join public.businesses b on b.id=v.business_id
  where v.id=p_vehicle_id and v.business_id=p_business_id and v.status='available';
  if not found then raise exception 'Vehicle unavailable or not found' using errcode='P0002'; end if;
  if v_rate is null then raise exception 'Vehicle daily rate is not configured' using errcode='22023'; end if;
  if p_customer_id is not null and not exists (
    select 1 from public.customers c where c.id=p_customer_id and c.business_id=p_business_id
  ) then raise exception 'Customer not found in this business' using errcode='23503'; end if;

  if exists (
    select 1 from public.reservations r
    where r.business_id=p_business_id and r.vehicle_id=p_vehicle_id
      and r.id<>p_reservation_id and r.status in ('pending','confirmed')
      and r.start_at<p_end_at and r.end_at>p_start_at
  ) then raise exception 'Vehicle already has a reservation in this period' using errcode='23P01'; end if;

  v_days:=greatest(1,ceil(extract(epoch from (p_end_at-p_start_at))/86400.0)::integer);
  v_total:=round(v_rate*v_days,2);
  update public.reservations set vehicle_id=p_vehicle_id,customer_id=p_customer_id,
    start_at=p_start_at,end_at=p_end_at,daily_rate_snapshot=v_rate,
    billable_days=v_days,total_amount=v_total,currency_code=v_currency
  where id=p_reservation_id and business_id=p_business_id;
  return p_reservation_id;
end;
$$;

revoke all on function private.update_pending_reservation(uuid,uuid,uuid,uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function private.update_pending_reservation(uuid,uuid,uuid,uuid,timestamptz,timestamptz) to authenticated;

create or replace function public.update_pending_reservation(
  p_business_id uuid,p_reservation_id uuid,p_vehicle_id uuid,p_customer_id uuid,
  p_start_at timestamptz,p_end_at timestamptz
)
returns uuid language sql security invoker set search_path=''
as $$ select private.update_pending_reservation(p_business_id,p_reservation_id,p_vehicle_id,p_customer_id,p_start_at,p_end_at); $$;
revoke all on function public.update_pending_reservation(uuid,uuid,uuid,uuid,timestamptz,timestamptz) from public,anon;
grant execute on function public.update_pending_reservation(uuid,uuid,uuid,uuid,timestamptz,timestamptz) to authenticated;


-- Preserve operational changes in the existing reservation audit stream.
create or replace function private.audit_reservation_change()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
declare
  v_action text;
begin
  if tg_op = 'INSERT' then
    v_action := 'reservation.created';
  elsif old.vehicle_id is distinct from new.vehicle_id
     or old.customer_id is distinct from new.customer_id
     or old.start_at is distinct from new.start_at
     or old.end_at is distinct from new.end_at then
    v_action := 'reservation.updated';
  else
    v_action := 'reservation.status_changed';
  end if;

  insert into public.audit_events(
    business_id, actor_user_id, action, entity_type, entity_id,
    before_data, after_data, metadata
  ) values (
    coalesce(new.business_id, old.business_id),
    (select auth.uid()),
    v_action,
    'reservation',
    coalesce(new.id, old.id)::text,
    case when tg_op = 'INSERT' then null else jsonb_build_object(
      'vehicle_id', old.vehicle_id,
      'customer_id', old.customer_id,
      'start_at', old.start_at,
      'end_at', old.end_at,
      'status', old.status,
      'daily_rate_snapshot', old.daily_rate_snapshot,
      'billable_days', old.billable_days,
      'total_amount', old.total_amount,
      'currency_code', old.currency_code
    ) end,
    case when tg_op = 'DELETE' then null else jsonb_build_object(
      'vehicle_id', new.vehicle_id,
      'customer_id', new.customer_id,
      'start_at', new.start_at,
      'end_at', new.end_at,
      'status', new.status,
      'daily_rate_snapshot', new.daily_rate_snapshot,
      'billable_days', new.billable_days,
      'total_amount', new.total_amount,
      'currency_code', new.currency_code
    ) end,
    jsonb_build_object('source', 'database_trigger')
  );
  return coalesce(new, old);
end;
$$;
revoke all on function private.audit_reservation_change() from public, anon, authenticated;


-- Attach the richer audit function to the reservation lifecycle.
-- The trigger may already exist in environments where the function was reconciled
-- separately; replace it idempotently so this migration is self-contained.
drop trigger if exists reservations_audit on public.reservations;
create trigger reservations_audit
after insert or update on public.reservations
for each row execute function private.audit_reservation_change();
