-- M2 live-database regression. Every inserted row and audit event is rolled back.
begin;
do $rentflow_test$
declare
  v_business uuid; v_user uuid; v_vehicle uuid; v_reservation uuid;
  v_extension uuid; v_vehicle_ok uuid; v_reservation_ok uuid; v_extension_ok uuid;
  v_duplicate_blocked boolean := false; v_conflict_blocked boolean := false;
  v_end timestamptz; v_days integer; v_total numeric;
begin
  select m.business_id,m.user_id into v_business,v_user
  from public.business_memberships m join public.businesses b on b.id=m.business_id
  where m.status='active' and m.role in ('owner','admin','manager') order by b.created_at limit 1;
  if v_business is null then raise exception 'No active business decision-maker available'; end if;
  perform set_config('request.jwt.claim.sub',v_user::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_user::text,'role','authenticated')::text,true);
  insert into public.vehicles(business_id,registration_number,make,model,daily_rate,status)
  values(v_business,'RF-E2E-TEMP-'||substr(gen_random_uuid()::text,1,8),'RentFlow','Conflict Test',4500,'available') returning id into v_vehicle;
  insert into public.reservations(business_id,vehicle_id,start_at,end_at,status,daily_rate_snapshot,billable_days,total_amount,currency_code,created_by)
  values(v_business,v_vehicle,'2035-01-01 09:00+02','2035-01-03 09:00+02','confirmed',4500,2,9000,'MZN',v_user) returning id into v_reservation;
  insert into public.reservation_extensions(business_id,reservation_id,requested_end_at,reason,requested_by)
  values(v_business,v_reservation,'2035-01-05 09:00+02','rollback duplicate test',v_user) returning id into v_extension;
  begin
    insert into public.reservation_extensions(business_id,reservation_id,requested_end_at,reason,requested_by)
    values(v_business,v_reservation,'2035-01-06 09:00+02','duplicate guard',v_user);
  exception when unique_violation then v_duplicate_blocked:=true; end;
  if not v_duplicate_blocked then raise exception 'Duplicate pending extension was not blocked'; end if;
  insert into public.reservations(business_id,vehicle_id,start_at,end_at,status,daily_rate_snapshot,billable_days,total_amount,currency_code,created_by)
  values(v_business,v_vehicle,'2035-01-03 21:00+02','2035-01-05 09:00+02','confirmed',4500,2,9000,'MZN',v_user) returning id into v_reservation_ok;
  begin perform public.decide_reservation_extension(v_extension,'approve','conflict test');
  exception when exclusion_violation then v_conflict_blocked:=true; end;
  if not v_conflict_blocked then raise exception 'Overlapping extension was not blocked'; end if;
  if (select end_at from public.reservations where id=v_reservation)<>'2035-01-03 09:00+02'::timestamptz then raise exception 'Conflict changed reservation'; end if;
  if (select status from public.reservation_extensions where id=v_extension)<>'pending' then raise exception 'Conflict changed extension status'; end if;
  insert into public.vehicles(business_id,registration_number,make,model,daily_rate,status)
  values(v_business,'RF-E2E-TEMP-'||substr(gen_random_uuid()::text,1,8),'RentFlow','Approval Test',3200,'available') returning id into v_vehicle_ok;
  insert into public.reservations(business_id,vehicle_id,start_at,end_at,status,daily_rate_snapshot,billable_days,total_amount,currency_code,created_by)
  values(v_business,v_vehicle_ok,'2035-02-01 09:00+02','2035-02-03 09:00+02','confirmed',3200,2,6400,'MZN',v_user) returning id into v_reservation_ok;
  insert into public.reservation_extensions(business_id,reservation_id,requested_end_at,reason,requested_by)
  values(v_business,v_reservation_ok,'2035-02-05 09:00+02','approval calculation test',v_user) returning id into v_extension_ok;
  perform public.decide_reservation_extension(v_extension_ok,'approve','rollback approved');
  select end_at,billable_days,total_amount into v_end,v_days,v_total from public.reservations where id=v_reservation_ok;
  if v_end<>'2035-02-05 09:00+02'::timestamptz or v_days<>4 or v_total<>12800 then raise exception 'Incorrect extension calculation'; end if;
  if (select status from public.reservation_extensions where id=v_extension_ok)<>'approved' then raise exception 'Extension status not approved'; end if;
  if not exists(select 1 from public.audit_events where entity_type='reservation_extensions' and entity_id=v_extension_ok::text and action='reservation_extensions.update') then raise exception 'Extension audit missing'; end if;
  if not exists(select 1 from public.audit_events where entity_type='reservation' and entity_id=v_reservation_ok::text and action='reservation.updated') then raise exception 'Reservation audit missing'; end if;
end
$rentflow_test$;
rollback;
