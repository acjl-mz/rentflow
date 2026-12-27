-- M7.1: allow system-owned global template revisions on tenant contracts without
-- weakening tenant ownership checks for legacy business-owned template revisions.
--
-- A global template revision intentionally has business_id NULL. The original
-- composite FK (template_version_id,business_id) therefore rejected valid
-- global revisions for every tenant contract. Replace that FK with an identity
-- FK and enforce the ownership boundary in a trigger:
--   * global revision (business_id NULL) may be used by any tenant;
--   * legacy tenant revision may only be used by its owning business.
alter table public.rental_contracts
  drop constraint if exists rental_contracts_template_version_business_fkey;

alter table public.rental_contracts
  add constraint rental_contracts_template_version_id_fkey
  foreign key (template_version_id)
  references public.rental_contract_template_versions(id)
  on delete restrict;

create or replace function private.enforce_rental_contract_template_scope()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
declare
  v_template_business_id uuid;
begin
  if new.template_version_id is null then
    return new;
  end if;

  select tv.business_id
    into v_template_business_id
    from public.rental_contract_template_versions tv
   where tv.id = new.template_version_id;

  if not found then
    raise exception 'Contract template version does not exist'
      using errcode = '23503';
  end if;

  if v_template_business_id is not null
     and v_template_business_id <> new.business_id then
    raise exception 'Contract template version belongs to another business'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_rental_contract_template_scope() from public, anon, authenticated;

drop trigger if exists rental_contracts_template_scope_guard on public.rental_contracts;
create trigger rental_contracts_template_scope_guard
  before insert or update of template_version_id, business_id
  on public.rental_contracts
  for each row
  execute function private.enforce_rental_contract_template_scope();
