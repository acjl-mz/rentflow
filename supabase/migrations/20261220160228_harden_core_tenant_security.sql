alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_memberships enable row level security;
alter table public.business_settings enable row level security;
alter table public.audit_events enable row level security;
alter table public.profiles force row level security;
alter table public.businesses force row level security;
alter table public.business_memberships force row level security;
alter table public.business_settings force row level security;
alter table public.audit_events force row level security;

create policy profiles_select_self on public.profiles
for select to authenticated using(id=(select auth.uid()));
create policy profiles_update_self on public.profiles
for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));

create policy businesses_insert_creator on public.businesses
for insert to authenticated with check(created_by=(select auth.uid()));
create policy businesses_select_member on public.businesses
for select to authenticated using(private.is_business_member(id));
create policy businesses_update_admin on public.businesses
for update to authenticated
using(private.has_business_role(id,array['owner','admin']))
with check(private.has_business_role(id,array['owner','admin']));

create policy memberships_select_member_or_admin on public.business_memberships
for select to authenticated
using(user_id=(select auth.uid()) or private.has_business_role(business_id,array['owner','admin']));

create policy business_settings_select_member on public.business_settings
for select to authenticated using(private.is_business_member(business_id));
create policy business_settings_insert_owner on public.business_settings
for insert to authenticated with check(private.has_business_role(business_id,array['owner','admin']));
create policy business_settings_update_admin on public.business_settings
for update to authenticated
using(private.has_business_role(business_id,array['owner','admin']))
with check(private.has_business_role(business_id,array['owner','admin']));

create policy audit_events_select_authorized on public.audit_events
for select to authenticated
using(private.has_business_role(business_id,array['owner','admin','manager','finance']));
