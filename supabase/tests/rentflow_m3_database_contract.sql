-- RentFlow M3 remote database contract checks.
-- Read-only assertions: run only after all versioned M3 migrations have been applied and reconciled.
do $$
declare
  v_missing text;
  v_expiry text;
  v_review text;
begin
  select string_agg(expected.table_name, ', ' order by expected.table_name)
    into v_missing
  from unnest(array[
    'rental_contracts','rental_contract_versions','rental_contract_templates',
    'rental_contract_template_versions','rental_contract_protection',
    'rental_customer_access_links','rental_vehicle_inspections',
    'rental_inspection_evidence','rental_inspection_reviews',
    'rental_inspection_revisions','rental_incidents','rental_contract_certificates'
  ]) as expected(table_name)
  left join pg_class c on c.oid=to_regclass('public.'||expected.table_name)
  where c.oid is null or not c.relrowsecurity or not c.relforcerowsecurity;
  if v_missing is not null then
    raise exception 'M3 tables missing RLS/FORCE RLS: %', v_missing;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='rental_inspection_evidence'
      and column_name='customer_access_link_id'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='rental_inspection_evidence'
      and column_name='uploaded_by' and is_nullable='YES'
  ) then
    raise exception 'M3 customer evidence uploader columns are not reconciled';
  end if;

  if to_regprocedure('public.issue_rental_contract_certificate(uuid)') is null
     or to_regprocedure('public.revoke_rental_contract_certificate(uuid)') is null
     or to_regprocedure('public.verify_rental_contract_certificate(text)') is null
     or to_regprocedure('public.verify_rental_contract_certificate_rate_limited(text,text)') is null
     or to_regprocedure('public.verify_rental_contract_certificate_rate_limited(text,text)') is null
     or to_regprocedure('public.update_rental_incident_status(uuid,text,text)') is null
     or to_regprocedure('public.get_rental_customer_evidence_upload_context(text,uuid)') is null
     or to_regprocedure('public.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text)') is null
     or to_regprocedure('private.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text)') is null then
    raise exception 'M3 QR, customer evidence upload or incident lifecycle RPCs are missing';
  end if;

  if has_function_privilege('anon','public.issue_rental_contract_certificate(uuid)','EXECUTE')
     or has_function_privilege('anon','public.revoke_rental_contract_certificate(uuid)','EXECUTE')
     or has_function_privilege('anon','public.update_rental_incident_status(uuid,text,text)','EXECUTE')
     or has_function_privilege('anon','public.verify_rental_contract_certificate(text)','EXECUTE')
     or has_function_privilege('anon','public.verify_rental_contract_certificate_rate_limited(text,text)','EXECUTE')
     or not has_function_privilege('service_role','public.verify_rental_contract_certificate_rate_limited(text,text)','EXECUTE')
     or has_function_privilege('anon','private.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text)','EXECUTE')
     or has_function_privilege('authenticated','private.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text)','EXECUTE')
     or not has_function_privilege('service_role','public.get_rental_customer_evidence_upload_context(text,uuid)','EXECUTE')
     or not has_function_privilege('service_role','public.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text)','EXECUTE')
     or has_function_privilege('anon','public.get_rental_customer_evidence_upload_context(text,uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.get_rental_customer_evidence_upload_context(text,uuid)','EXECUTE')
     or has_function_privilege('anon','public.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text)','EXECUTE')
     or has_function_privilege('authenticated','public.register_rental_customer_inspection_evidence(text,uuid,text,text,bigint,text,text)','EXECUTE') then
    raise exception 'M3 QR/customer upload/incident RPC grants violate the intended access model';
  end if;

  if to_regclass('private.rental_qr_verification_rate_limits') is null
     or has_table_privilege('anon','private.rental_qr_verification_rate_limits','SELECT')
     or has_table_privilege('authenticated','private.rental_qr_verification_rate_limits','SELECT')
     or not exists (select 1 from pg_indexes where schemaname='private' and indexname='rental_qr_verification_rate_limits_expiry_idx') then
    raise exception 'M3 QR rate-limit storage or least-privilege boundary is missing';
  end if;

  if to_regclass('private.rental_qr_verification_rate_limits') is null
     or has_table_privilege('anon','private.rental_qr_verification_rate_limits','SELECT')
     or has_table_privilege('authenticated','private.rental_qr_verification_rate_limits','SELECT')
     or not exists (select 1 from pg_indexes where schemaname='private' and indexname='rental_qr_verification_rate_limits_expiry_idx') then
    raise exception 'M3 QR rate-limit storage or least-privilege boundary is missing';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname='public' and tablename like 'rental_%' and cmd <> 'SELECT'
  ) then
    raise exception 'Unexpected direct write RLS policy exists on an M3 table';
  end if;
  if exists (
    select 1 from information_schema.role_table_grants
    where table_schema='public' and table_name like 'rental_%'
      and grantee in ('anon','authenticated') and privilege_type <> 'SELECT'
  ) then
    raise exception 'Unexpected direct write table grant exists on an M3 table';
  end if;

  if not exists (
    select 1 from storage.buckets
    where id='rentflow-vehicle-documents' and public=false
      and file_size_limit=10485760
      and allowed_mime_types @> array['application/pdf','image/jpeg','image/png']::text[]
  ) then
    raise exception 'M3 evidence bucket is not private or does not enforce expected limits';
  end if;

  if not exists (
    select 1 from cron.job
    where jobname='rentflow-expire-inspection-reviews'
      and active=true and schedule='*/5 * * * *'
      and command='select private.expire_rental_inspection_reviews();'
  ) then
    raise exception 'M3 inspection review expiry cron job is not active as expected';
  end if;
  if (
    select count(*)
    from cron.job_run_details d join cron.job j using(jobid)
    where j.jobname='rentflow-expire-inspection-reviews' and d.status='succeeded'
  ) < 2 then
    raise exception 'M3 expiry scheduler has fewer than two successful executions';
  end if;

  select pg_get_functiondef(
    to_regprocedure('private.request_rental_inspection_review(uuid,text,text)')
  ) into v_review;
  if v_review is null or position('48 hours' in lower(v_review))=0 then
    raise exception 'M3 review request does not enforce the 48-hour response window';
  end if;

  select pg_get_functiondef(
    to_regprocedure('private.expire_rental_inspection_reviews()')
  ) into v_expiry;
  if v_expiry is null
     or position('review_expired' in lower(v_expiry))=0
     or position('accepted' in lower(v_expiry))>0
     or has_function_privilege(
       'anon', to_regprocedure('private.expire_rental_inspection_reviews()'), 'EXECUTE'
     )
     or has_function_privilege(
       'authenticated', to_regprocedure('private.expire_rental_inspection_reviews()'), 'EXECUTE'
     ) then
    raise exception 'M3 expiry function security or no-auto-acceptance invariant failed';
  end if;

  if exists (
    select 1
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='private' and p.proname like '%rental%'
      and (
        not p.prosecdef
        or not coalesce(p.proconfig @> array['search_path=pg_catalog'],false)
      )
  ) then
    raise exception 'M3 private RPC is missing SECURITY DEFINER or a fixed safe search_path';
  end if;
end $$;
