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

drop trigger if exists global_contract_template_versions_no_truncate on public.rental_contract_template_versions;
create trigger global_contract_template_versions_no_truncate
  before truncate on public.rental_contract_template_versions
  for each statement execute function private.reject_governance_history_mutation();

-- Defence in depth: no API or service credential receives direct destructive
-- privileges. SECURITY DEFINER governance RPCs remain the sole write path.
revoke update, delete, truncate on table private.platform_configuration_audit
  from public, anon, authenticated, service_role;
revoke update, delete, truncate on table public.rental_platform_distribution_rules
  from public, anon, authenticated, service_role;
revoke update, delete, truncate on table public.rental_contract_template_versions
  from public, anon, authenticated, service_role;

comment on function private.reject_governance_history_mutation() is
  'Rejects mutation of append-only RentFlow governance evidence and published global revisions.';
