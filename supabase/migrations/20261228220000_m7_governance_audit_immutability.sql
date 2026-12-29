-- Audit attribution must identify the authenticated actor, never silently
-- substitute the original creator when a service context has no user identity.
create or replace function private.audit_operational_record()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $m7audit$
declare
  v_row jsonb;
  v_before jsonb;
  v_after jsonb;
  v_actor uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    v_row := to_jsonb(new);
    v_after := v_row;
  elsif tg_op = 'UPDATE' then
    v_row := to_jsonb(new);
    v_before := to_jsonb(old);
    v_after := v_row;
  else
    v_row := to_jsonb(old);
    v_before := v_row;
    v_after := jsonb_build_object('deleted', true);
  end if;

  if nullif(v_row->>'business_id','') is null then
    if v_actor is null then
      raise exception 'Authenticated platform audit actor is required' using errcode = '28000';
    end if;
    insert into private.platform_configuration_audit(
      actor_user_id, action, entity_type, entity_id, before_data, after_data
    ) values (
      v_actor,
      'platform.' || lower(tg_table_name) || '.' || lower(tg_op),
      tg_table_name,
      (v_row->>'id')::uuid,
      v_before,
      v_after
    );
  else
    v_actor := coalesce(v_actor, nullif(v_row->>'created_by','')::uuid);
    insert into public.audit_events(
      business_id, actor_user_id, action, entity_type, entity_id,
      before_data, after_data, metadata
    ) values (
      (v_row->>'business_id')::uuid,
      v_actor,
      lower(tg_table_name)||'.'||lower(tg_op),
      tg_table_name,
      v_row->>'id',
      v_before,
      v_after,
      jsonb_build_object('source','database_trigger')
    );
  end if;

  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$m7audit$;
revoke all on function private.audit_operational_record() from public, anon, authenticated, service_role;

-- M7.3: make platform governance history append-only at the database boundary.
-- Privileged application paths must use the audited SECURITY DEFINER RPCs;
-- even service_role cannot rewrite or erase governance evidence.

create or replace function private.reject_governance_history_mutation()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
begin
  raise exception 'RentFlow governance history is immutable'
    using errcode = '55000';
end;
$$;

revoke all on function private.reject_governance_history_mutation() from public, anon, authenticated, service_role;

drop trigger if exists platform_configuration_audit_no_update_delete on private.platform_configuration_audit;
create trigger platform_configuration_audit_no_update_delete
  before update or delete on private.platform_configuration_audit
  for each row execute function private.reject_governance_history_mutation();

drop trigger if exists platform_configuration_audit_no_truncate on private.platform_configuration_audit;
create trigger platform_configuration_audit_no_truncate
  before truncate on private.platform_configuration_audit
  for each statement execute function private.reject_governance_history_mutation();

drop trigger if exists platform_distribution_rules_no_update_delete on public.rental_platform_distribution_rules;
create trigger platform_distribution_rules_no_update_delete
  before update or delete on public.rental_platform_distribution_rules
  for each row execute function private.reject_governance_history_mutation();

drop trigger if exists platform_distribution_rules_no_truncate on public.rental_platform_distribution_rules;
create trigger platform_distribution_rules_no_truncate
  before truncate on public.rental_platform_distribution_rules
  for each statement execute function private.reject_governance_history_mutation();

drop trigger if exists global_contract_template_versions_no_update_delete on public.rental_contract_template_versions;
create trigger global_contract_template_versions_no_update_delete
  before update or delete on public.rental_contract_template_versions
  for each row
  when (old.business_id is null)
  execute function private.reject_governance_history_mutation();

-- TRUNCATE is table-wide, so reject it only while system-owned revisions exist.
-- This preserves legacy/business-scoped maintenance when no global revisions exist.
create or replace function private.reject_global_template_versions_truncate()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $function$
begin
  if exists (
    select 1 from public.rental_contract_template_versions
    where business_id is null
  ) then
    raise exception 'System contract template history is immutable'
      using errcode = '55000';
  end if;
  return null;
end;
$function$;
revoke all on function private.reject_global_template_versions_truncate() from public, anon, authenticated, service_role;

drop trigger if exists global_contract_template_versions_no_truncate on public.rental_contract_template_versions;
create trigger global_contract_template_versions_no_truncate
  before truncate on public.rental_contract_template_versions
  for each statement execute function private.reject_global_template_versions_truncate();

-- Defence in depth: no API or service credential receives direct destructive
-- privileges. SECURITY DEFINER governance RPCs remain the sole write path.
revoke insert, update, delete, truncate on table private.platform_configuration_audit
  from public, anon, authenticated, service_role;
revoke insert, update, delete, truncate on table public.rental_platform_distribution_rules
  from public, anon, authenticated, service_role;
revoke insert, update, delete, truncate on table public.rental_contract_template_versions
  from public, anon, authenticated, service_role;

comment on function private.reject_governance_history_mutation() is
  'Rejects mutation of append-only RentFlow governance evidence and published global revisions.';



-- Attach the audit writer to the system and legacy template tables. Without
-- these triggers, the helper exists but template lifecycle changes are not
-- actually written to the platform audit stream.
-- Replace the legacy audit trigger instead of stacking a second trigger on the
-- same table (which would duplicate every platform audit entry).
drop trigger if exists rental_contract_templates_audit on public.rental_contract_templates;
drop trigger if exists rental_contract_templates_governance_audit on public.rental_contract_templates;
create trigger rental_contract_templates_governance_audit
  after insert or update or delete on public.rental_contract_templates
  for each row execute function private.audit_operational_record();

drop trigger if exists rental_contract_template_versions_governance_audit on public.rental_contract_template_versions;
create trigger rental_contract_template_versions_governance_audit
  after insert or update or delete on public.rental_contract_template_versions
  for each row execute function private.audit_operational_record();

-- A global template may be retired through a future explicit lifecycle
-- operation, but must never be physically deleted from governance history.
drop trigger if exists global_contract_templates_no_delete on public.rental_contract_templates;
create trigger global_contract_templates_no_delete
  before delete on public.rental_contract_templates
  for each row
  when (old.business_id is null)
  execute function private.reject_governance_history_mutation();

drop trigger if exists global_contract_templates_no_truncate on public.rental_contract_templates;
create trigger global_contract_templates_no_truncate
  before truncate on public.rental_contract_templates
  for each statement execute function private.reject_governance_history_mutation();

revoke insert, update, delete, truncate on table public.rental_contract_templates
  from public, anon, authenticated, service_role;

-- Super Admin-only read surface for the private governance audit.
create or replace function private.list_platform_configuration_audit(p_limit integer default 100)
returns table(
  id bigint,
  actor_user_id uuid,
  action text,
  entity_type text,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  occurred_at timestamptz
)
language plpgsql
stable
security definer
set search_path = 'pg_catalog'
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode='28000';
  end if;
  if not private.is_global_admin() then
    raise exception 'Global administrator permission required' using errcode='42501';
  end if;
  return query
    select a.id,a.actor_user_id,a.action,a.entity_type,a.entity_id,
           a.before_data,a.after_data,a.occurred_at
      from private.platform_configuration_audit a
     order by a.occurred_at desc,a.id desc
     limit greatest(1,least(coalesce(p_limit,100),200));
end;
$$;
revoke all on function private.list_platform_configuration_audit(integer) from public,anon,authenticated,service_role;
grant execute on function private.list_platform_configuration_audit(integer) to authenticated;

create or replace function public.list_platform_configuration_audit(p_limit integer default 100)
returns table(
  id bigint,
  actor_user_id uuid,
  action text,
  entity_type text,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  occurred_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$ select * from private.list_platform_configuration_audit($1); $$;
revoke all on function public.list_platform_configuration_audit(integer) from public,anon;
grant execute on function public.list_platform_configuration_audit(integer) to authenticated;
