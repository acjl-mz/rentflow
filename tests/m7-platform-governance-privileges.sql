-- Executed only against the disposable local Supabase stack in CI.
-- Validate effective PostgreSQL EXECUTE privileges after the M7 migration.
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
