-- M2: prevent taking a vehicle out of service while it has live reservations.
-- The advisory lock serializes status changes with create_reservation/update_pending_reservation.
create or replace function private.prevent_vehicle_unavailability_with_reservations()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $function$
begin
  if new.status is distinct from old.status and new.status <> 'available' then
    perform pg_advisory_xact_lock(hashtextextended(new.id::text, 0));
    if exists (
      select 1
      from public.reservations r
      where r.vehicle_id = new.id
        and r.business_id = new.business_id
        and r.status in ('pending', 'confirmed')
        and r.end_at > now()
    ) then
      raise exception 'Vehicle has pending or confirmed reservations and cannot be taken out of service'
        using errcode = '23P01';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function private.prevent_vehicle_unavailability_with_reservations() from public, anon, authenticated;

drop trigger if exists vehicles_guard_live_reservations on public.vehicles;
create trigger vehicles_guard_live_reservations
before update of status on public.vehicles
for each row execute function private.prevent_vehicle_unavailability_with_reservations();
