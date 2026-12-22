-- M3: expose evidence identifiers (never storage paths) to the customer portal.
-- The identifiers are required to request a token-scoped, short-lived signed URL.
create or replace function private.get_rental_customer_portal(p_token text)
returns jsonb
language plpgsql
security definer
set search_path='pg_catalog'
as $$
declare
  v_link public.rental_customer_access_links%rowtype;
  v_contract public.rental_contracts%rowtype;
  v_result jsonb;
begin
  if p_token is null or length(p_token)<32 then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select * into v_link
  from public.rental_customer_access_links
  where token_hash=encode(extensions.digest(p_token,'sha256'),'hex')
    and revoked_at is null and expires_at>now()
  for update;

  if not found then
    raise exception 'Invalid or expired access link' using errcode='42501';
  end if;

  select * into v_contract
  from public.rental_contracts
  where id=v_link.contract_id and business_id=v_link.business_id;

  if not found then
    raise exception 'Contract not found' using errcode='P0002';
  end if;

  update public.rental_customer_access_links set last_used_at=now() where id=v_link.id;

  select jsonb_build_object(
    'contract',jsonb_build_object(
      'id',v_contract.id,
      'contract_number',v_contract.contract_number,
      'status',v_contract.status,
      'snapshot',v_contract.snapshot,
      'document_title',v_contract.document_title,
      'document_body',v_contract.document_body,
      'document_hash',v_contract.document_hash,
      'issued_at',v_contract.issued_at,
      'current_version',v_contract.current_version
    ),
    'inspections',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',i.id,
        'inspection_type',i.inspection_type,
        'status',case when i.status='review_requested' and i.review_deadline<=now() then 'review_expired' else i.status end,
        'odometer_km',i.odometer_km,
        'fuel_percent',i.fuel_percent,
        'checklist',i.checklist,
        'notes',i.notes,
        'recorded_at',i.recorded_at,
        'review_deadline',i.review_deadline,
        'review_reason',i.review_reason,
        'evidence',coalesce((
          select jsonb_agg(jsonb_build_object(
            'id',e.id,
            'caption',e.caption,
            'media_type',e.media_type,
            'uploaded_at',e.uploaded_at
          ) order by e.uploaded_at)
          from public.rental_inspection_evidence e
          where e.inspection_id=i.id and e.business_id=i.business_id
        ),'[]'::jsonb),
        'revisions',coalesce((
          select jsonb_agg(jsonb_build_object(
            'revision_number',r.revision_number,
            'odometer_km',r.odometer_km,
            'fuel_percent',r.fuel_percent,
            'checklist',r.checklist,
            'notes',r.notes,
            'revision_reason',r.revision_reason,
            'changed_at',r.changed_at
          ) order by r.revision_number)
          from public.rental_inspection_revisions r
          where r.inspection_id=i.id and r.business_id=i.business_id
        ),'[]'::jsonb),
        'review_history',coalesce((
          select jsonb_agg(jsonb_build_object(
            'reason',rv.reason,
            'status',case when rv.status='open' and rv.deadline_at<=now() then 'expired' else rv.status end,
            'requested_at',rv.requested_at,
            'deadline_at',rv.deadline_at,
            'resolution',rv.resolution,
            'resolved_at',rv.resolved_at
          ) order by rv.requested_at)
          from public.rental_inspection_reviews rv
          where rv.inspection_id=i.id and rv.business_id=i.business_id
        ),'[]'::jsonb)
      ) order by i.recorded_at)
      from public.rental_vehicle_inspections i
      where i.contract_id=v_contract.id and i.business_id=v_contract.business_id
    ),'[]'::jsonb)
  ) into v_result;

  return v_result;
end
$$;
