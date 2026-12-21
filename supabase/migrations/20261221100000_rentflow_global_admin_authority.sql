-- RentFlow M7 — server-authoritative global administrator identity.
create table if not exists private.global_admins (
  user_id uuid primary key references auth.users(id) on delete restrict,
  assigned_at timestamptz not null default now(),
  assigned_by text not null,
  assignment_reason text not null
);

revoke all on table private.global_admins from public, anon, authenticated;
revoke all on schema private from public, anon, authenticated;

create or replace function public.is_global_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from private.global_admins ga
    where ga.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_global_admin() from public, anon;
grant execute on function public.is_global_admin() to authenticated;

create table if not exists private.global_admin_audit (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (action in ('assigned','revoked')),
  actor text not null,
  reason text not null,
  occurred_at timestamptz not null default now()
);
revoke all on table private.global_admin_audit from public, anon, authenticated;

create or replace function private.audit_global_admin_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  insert into private.global_admin_audit(user_id, action, actor, reason)
  values (
    coalesce(new.user_id, old.user_id),
    case when tg_op = 'INSERT' then 'assigned' else 'revoked' end,
    case when tg_op = 'INSERT' then new.assigned_by else current_user end,
    case when tg_op = 'INSERT' then new.assignment_reason else 'Revoked by authorised database operator' end
  );
  return coalesce(new, old);
end;
$$;
revoke all on function private.audit_global_admin_change() from public, anon, authenticated;
drop trigger if exists global_admins_audit on private.global_admins;
create trigger global_admins_audit
after insert or delete on private.global_admins
for each row execute function private.audit_global_admin_change();

comment on table private.global_admins is
  'Server-controlled global RentFlow administrators. Never writable from client sessions.';
comment on function public.is_global_admin() is
  'Returns true only for users assigned in private.global_admins; client metadata and business memberships are not authoritative.';
