-- RentFlow M1 — converge least-privilege grants and append-only membership audit.
-- This migration mirrors the final hosted baseline and is safe to replay.

revoke all privileges on table
  public.profiles,
  public.businesses,
  public.business_memberships,
  public.business_settings,
  public.audit_events
from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (full_name, phone, avatar_path) on table public.profiles to authenticated;

grant select, insert on table public.businesses to authenticated;
grant update (name, legal_name, business_type, country_code, currency_code, timezone)
  on table public.businesses to authenticated;

grant select on table public.business_memberships to authenticated;
grant select on table public.business_settings to authenticated;
grant select on table public.audit_events to authenticated;

revoke all on function public.create_business(text, text, text) from public, anon;
grant execute on function public.create_business(text, text, text) to authenticated;

grant usage on schema private to authenticated;
revoke all on function private.is_business_member(uuid) from public, anon;
revoke all on function private.has_business_role(uuid, text[]) from public, anon;
grant execute on function private.is_business_member(uuid) to authenticated;
grant execute on function private.has_business_role(uuid, text[]) to authenticated;

create or replace function private.audit_membership_change()
returns trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
declare
  v_before jsonb;
  v_after jsonb;
  v_action text;
begin
  if tg_op = 'DELETE' then
    return old;
  end if;

  if tg_op = 'INSERT' then
    v_action := 'membership.created';
    v_after := to_jsonb(new) - 'created_at' - 'updated_at';
  else
    if (to_jsonb(new) - 'updated_at') is not distinct from
       (to_jsonb(old) - 'updated_at') then
      return new;
    end if;
    v_action := 'membership.updated';
    v_before := to_jsonb(old) - 'created_at' - 'updated_at';
    v_after := to_jsonb(new) - 'created_at' - 'updated_at';
  end if;

  insert into public.audit_events (
    business_id, actor_user_id, action, entity_type, entity_id,
    before_data, after_data, metadata
  ) values (
    new.business_id, (select auth.uid()), v_action,
    'business_membership', new.id::text, v_before, v_after,
    jsonb_build_object('source', 'database_trigger')
  );
  return new;
end;
$$;

revoke all on function private.audit_membership_change() from public, anon, authenticated;
drop trigger if exists memberships_audit_change on public.business_memberships;
create trigger memberships_audit_change
after insert or update on public.business_memberships
for each row execute function private.audit_membership_change();
