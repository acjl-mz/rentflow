-- RentFlow M3 remote database contract checks.
-- Read-only assertions: run after the seven M3 migrations have been reconciled.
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
    'rental_inspection_revisions','rental_incidents'
  ]) as expected(table_name)
  left join pg_class c on c.oid=to_regclass('public.'||expected.table_name)
  where c.oid is null or not c.relrowsecurity or not c.relforcerowsecurity;
  if v_missing is not null then
    raise exception 'M3 tables missing RLS/FORCE RLS: %', v_missing;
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
