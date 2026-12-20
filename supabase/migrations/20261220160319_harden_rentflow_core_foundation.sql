revoke all privileges on table public.profiles,public.businesses,public.business_memberships,
  public.business_settings,public.audit_events from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select,insert on public.businesses to authenticated;
grant update(name,legal_name,business_type,country_code,currency_code,timezone)
  on public.businesses to authenticated;
grant select on public.business_memberships to authenticated;
grant select,insert on public.business_settings to authenticated;
grant update(timezone,currency_code,locale,settings) on public.business_settings to authenticated;
grant select on public.audit_events to authenticated;

comment on table public.businesses is 'RentFlow tenant root: an individual vehicle owner or rental operator.';
comment on table public.business_memberships is 'Tenant membership and scoped business role assignment.';
comment on table public.business_settings is 'Tenant-level timezone, currency, locale and configuration defaults.';
comment on table public.audit_events is 'Database-generated append-only audit trail for business and security events.';
