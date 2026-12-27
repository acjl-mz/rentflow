-- Mirrors the already-applied hosted migration 20261221083438.
grant usage on schema private to authenticated;
revoke all on table private.global_admins,private.global_admin_audit from public,anon,authenticated;
revoke all on function private.audit_global_admin_change() from public,anon,authenticated;
