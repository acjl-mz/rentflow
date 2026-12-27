-- Executed only against the disposable local Supabase stack in CI.
-- Validate effective PostgreSQL EXECUTE privileges after the M7 migration,
-- then exercise the authorization boundary as authenticated non-admin/admin users.
do $$
declare
  item record;
  fn regprocedure;
  actual boolean;
begin
  for item in
    select * from (values
      ('public.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz)', false),
      ('private.create_rental_distribution_rule(uuid,text,integer,integer,timestamptz,timestamptz)', false),
      ('public.issue_rental_contract(uuid)', false),
      ('private.issue_rental_contract(uuid)', false),
      ('public.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz)', true),
      ('private.create_platform_distribution_rule(text,integer,integer,timestamptz,timestamptz)', true),
      ('public.create_rental_contract_template(uuid,text,text)', true),
      ('private.create_rental_contract_template(uuid,text,text)', true),
      ('public.publish_rental_contract_template(uuid,text,text)', true),
      ('private.publish_rental_contract_template(uuid,text,text)', true),
      ('public.issue_rental_contract_from_template(uuid,uuid)', true),
      ('private.issue_rental_contract_from_template(uuid,uuid)', true)
    ) as checks(signature, authenticated_expected)
  loop
    fn := to_regprocedure(item.signature);
    if fn is null then
      raise exception 'M7 privilege assertion: expected function % to exist', item.signature;
    end if;
    actual := has_function_privilege('authenticated', fn, 'EXECUTE');
    if actual is distinct from item.authenticated_expected then
      raise exception 'M7 privilege assertion failed for authenticated on %: expected %, got %',
        item.signature, item.authenticated_expected, actual;
    end if;
    actual := has_function_privilege('anon', fn, 'EXECUTE');
    if actual then
      raise exception 'M7 privilege assertion failed: anon can execute %', item.signature;
    end if;
  end loop;
end $$;

-- A normal authenticated identity may invoke the guarded RPCs, but must not
-- be able to create platform commission policy or create/publish system templates.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
begin
  begin
    perform public.create_platform_distribution_rule('XTS', 7000, 3000, now() + interval '100 years', null);
    raise exception 'M7 authorization assertion failed: non-admin created platform distribution rule';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.create_rental_contract_template(null, 'CI non-admin template', 'Must be rejected');
    raise exception 'M7 authorization assertion failed: non-admin created system template';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.publish_rental_contract_template(gen_random_uuid(), 'CI non-admin publish', 'Must be rejected');
    raise exception 'M7 authorization assertion failed: non-admin published system template';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- The separately seeded, isolated global-admin identity must be able to
-- create a policy and create/publish an official system template.
select set_config('request.jwt.claim.sub', :'admin_user_id', true);
do $$
declare
  v_template_id uuid;
  v_version_id uuid;
begin
  perform public.create_platform_distribution_rule('XTS', 6000, 4000, now() + interval '100 years', null);
  v_template_id := public.create_rental_contract_template(null, 'CI M7 ' || gen_random_uuid()::text, 'Isolated acceptance template');
  v_version_id := public.publish_rental_contract_template(v_template_id, 'CI M7 published', 'Official template body');
  if v_template_id is null or v_version_id is null then
    raise exception 'M7 authorization assertion failed: global admin could not publish an official template';
  end if;

end $$;

-- Audit records are deliberately private; inspect them only after leaving
-- the authenticated role, preserving the isolated admin JWT claim.
reset role;
do $$
declare
  v_actor uuid := auth.uid();
  v_template_id uuid;
begin
  if not exists (
    select 1 from private.platform_configuration_audit
    where actor_user_id = v_actor
      and action = 'platform.distribution_rule.created'
  ) then
    raise exception 'M7 audit assertion failed: platform distribution policy creation was not audited';
  end if;

  select entity_id into v_template_id
  from private.platform_configuration_audit
  where actor_user_id = v_actor
    and action = 'platform.rental_contract_templates.insert'
  order by created_at desc
  limit 1;

  if v_template_id is null then
    raise exception 'M7 audit assertion failed: system template creation was not audited';
  end if;

  if not exists (
    select 1 from private.platform_configuration_audit
    where actor_user_id = v_actor
      and entity_id = v_template_id
      and action = 'platform.contract_template.published'
  ) then
    raise exception 'M7 audit assertion failed: system template publication was not audited';
  end if;
end $$;
rollback;
