create or replace function public.decide_reservation_extension(
 p_business_id uuid,
 p_extension_id uuid,
 p_status text,
 p_decision_note text default null
) returns public.reservation_extensions
language plpgsql
security invoker
set search_path = ''
as $$
declare
 v_extension public.reservation_extensions;
 v_reservation public.reservations;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_status not in ('approved','rejected') then raise exception 'Invalid decision' using errcode='22023'; end if;
 if not private.has_business_role(p_business_id,array['owner','admin','manager']) then
  raise exception 'Insufficient business role' using errcode='42501';
 end if;
 select * into v_extension from public.reservation_extensions
  where business_id=p_business_id and id=p_extension_id for update;
 if not found then raise exception 'Extension not found' using errcode='P0002'; end if;
 if v_extension.status<>'requested' then raise exception 'Extension already decided' using errcode='23505'; end if;
 if p_status='approved' then
  select * into v_reservation from public.reservations
   where business_id=p_business_id and id=v_extension.reservation_id for update;
  if not found or v_reservation.status in ('completed','cancelled') then
   raise exception 'Reservation cannot be extended' using errcode='23514';
  end if;
  update public.reservations set
   end_at=v_extension.requested_end_at,
   total_amount=ceil(extract(epoch from (v_extension.requested_end_at-start_at))/86400.0)*daily_rate
   where business_id=p_business_id and id=v_extension.reservation_id;
 end if;
 update public.reservation_extensions set status=p_status,
  decision_note=left(p_decision_note,1000),decided_by=auth.uid(),decided_at=now()
  where business_id=p_business_id and id=p_extension_id returning * into v_extension;
 return v_extension;
end;
$$;
revoke all on function public.decide_reservation_extension(uuid,uuid,text,text) from public,anon;
grant execute on function public.decide_reservation_extension(uuid,uuid,text,text) to authenticated;
