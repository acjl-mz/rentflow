create or replace function private.guard_vehicle_availability()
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
      raise exception 'Vehicle has pending or confirmed reservations; availability cannot be changed'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$function$;

drop trigger if exists vehicles_guard_availability on public.vehicles;
create trigger vehicles_guard_availability
before update of status on public.vehicles
for each row
execute function private.guard_vehicle_availability();

revoke all on function private.guard_vehicle_availability() from public, anon, authenticated;
