-- M2: distinguish reservation edits from state transitions and preserve full operational snapshots.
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
  elsif old.status is distinct from new.status then
    v_action := 'reservation.status_changed';
  else
    v_action := 'reservation.updated';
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
      'currency_code', old.currency_code,
      'notes', old.notes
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
      'currency_code', new.currency_code,
      'notes', new.notes
    ) end,
    jsonb_build_object('source', 'database_trigger')
  );
  return coalesce(new, old);
end;
$$;

revoke all on function private.audit_reservation_change() from public, anon, authenticated;
