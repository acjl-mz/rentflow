-- M3: controlled incident lifecycle and resolution.
create or replace function private.update_rental_incident_status(
 p_incident_id uuid,p_status text,p_resolution text default null
) returns uuid language plpgsql security definer set search_path='pg_catalog'
as $$
declare v_incident public.rental_incidents%rowtype; v_resolution text := nullif(btrim(p_resolution),'');
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_status is null or p_status not in ('open','under_review','resolved','closed')
  or (p_status in ('resolved','closed') and length(coalesce(v_resolution,''))<5)
  or length(coalesce(p_resolution,''))>5000 then raise exception 'Invalid incident status or resolution' using errcode='22023'; end if;
 select * into v_incident from public.rental_incidents where id=p_incident_id for update;
 if not found then raise exception 'Incident not found' using errcode='P0002'; end if;
 if not private.has_business_role(v_incident.business_id,array['owner','admin','manager','operations']) then raise exception 'Business permission denied' using errcode='42501'; end if;
 if v_incident.status='closed' and p_status<>'closed' then raise exception 'Closed incidents cannot be reopened' using errcode='22023'; end if;
 if v_incident.status='resolved' and p_status='open' then raise exception 'Resolved incidents must return to review before reopening' using errcode='22023'; end if;
 update public.rental_incidents set status=p_status,
  resolution=case when p_status in ('resolved','closed') then v_resolution else null end,
  resolved_at=case when p_status in ('resolved','closed') then now() else null end,
  resolved_by=case when p_status in ('resolved','closed') then auth.uid() else null end,
  updated_at=now() where id=p_incident_id;
 return p_incident_id;
end $$;
create or replace function public.update_rental_incident_status(p_incident_id uuid,p_status text,p_resolution text default null)
returns uuid language sql security invoker set search_path=''
as $$ select private.update_rental_incident_status($1,$2,$3); $$;
revoke all on function private.update_rental_incident_status(uuid,text,text) from public,anon,authenticated;
grant execute on function private.update_rental_incident_status(uuid,text,text) to authenticated;
revoke all on function public.update_rental_incident_status(uuid,text,text) from public,anon;
grant execute on function public.update_rental_incident_status(uuid,text,text) to authenticated;
