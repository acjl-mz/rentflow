-- Read-only live smoke test for existing authenticated tenant memberships.
-- Safe to execute against a shared database: no persistent rows or schema changes.
-- Uses existing active memberships only; all test state is rolled back.
begin;

create temporary table rf_m4_live_memberships on commit drop as
select user_id,business_id,role
from public.business_memberships
where status='active';

grant select on rf_m4_live_memberships to authenticated;

do $$
declare
  r record;
  other_business uuid;
begin
  if (select count(*) from pg_temp.rf_m4_live_memberships)<2 then
    raise exception 'M4 live role smoke test requires at least two active memberships';
  end if;

  for r in select user_id,business_id,role from pg_temp.rf_m4_live_memberships loop
    perform set_config('request.jwt.claim.sub',r.user_id::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',r.user_id::text,'role','authenticated')::text,true);

    if not private.has_business_role(r.business_id,array[r.role]) then
      raise exception 'Active membership role was not recognized';
    end if;

    if private.has_business_role(r.business_id,array['operations','viewer']) then
      raise exception 'Membership unexpectedly gained an unauthorized operational/read-only role';
    end if;

    select b.id into other_business
    from public.businesses b
    where b.id<>r.business_id
    order by b.id
    limit 1;

    if other_business is not null
      and private.has_business_role(other_business,array['owner','admin','manager','finance']) then
      raise exception 'Cross-tenant role membership leak detected';
    end if;
  end loop;
end $$;

select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','',true);

set local role authenticated;

do $$
declare
  r record;
  visible_businesses integer;
  visible_memberships integer;
begin
  for r in
    select user_id,count(distinct business_id)::integer as expected_businesses,
           count(*)::integer as expected_memberships
    from pg_temp.rf_m4_live_memberships
    group by user_id
  loop
    perform set_config('request.jwt.claim.sub',r.user_id::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',r.user_id::text,'role','authenticated')::text,true);

    select count(*) into visible_businesses from public.businesses;
    select count(*) into visible_memberships from public.business_memberships;

    if visible_businesses<>r.expected_businesses then
      raise exception 'Business RLS isolation mismatch: expected %, got %',r.expected_businesses,visible_businesses;
    end if;

    if visible_memberships<>r.expected_memberships then
      raise exception 'Membership RLS isolation mismatch: expected %, got %',r.expected_memberships,visible_memberships;
    end if;
  end loop;
end $$;

rollback;
