-- RentFlow M1 — append-only audit events for tenant configuration changes.
create or replace function private.audit_business_update()
returns trigger language plpgsql security definer set search_path = 'pg_catalog'
as $$
begin
  if (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
    insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,before_data,after_data,metadata)
    values(new.id,(select auth.uid()),'business.updated','business',new.id::text,
      to_jsonb(old)-'updated_at',to_jsonb(new)-'updated_at',jsonb_build_object('source','database_trigger'));
  end if;
  return new;
end;
$$;
create or replace function private.audit_business_settings_update()
returns trigger language plpgsql security definer set search_path = 'pg_catalog'
as $$
begin
  if (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
    insert into public.audit_events(business_id,actor_user_id,action,entity_type,entity_id,before_data,after_data,metadata)
    values(new.business_id,(select auth.uid()),'business.settings.updated','business_settings',new.business_id::text,
      to_jsonb(old)-'updated_at',to_jsonb(new)-'updated_at',jsonb_build_object('source','database_trigger'));
  end if;
  return new;
end;
$$;
revoke all on function private.audit_business_update() from public,anon,authenticated;
revoke all on function private.audit_business_settings_update() from public,anon,authenticated;
drop trigger if exists businesses_audit_update on public.businesses;
create trigger businesses_audit_update after update on public.businesses for each row execute function private.audit_business_update();
drop trigger if exists business_settings_audit_update on public.business_settings;
create trigger business_settings_audit_update after update on public.business_settings for each row execute function private.audit_business_settings_update();