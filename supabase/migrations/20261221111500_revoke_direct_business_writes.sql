-- Tenant root rows are created and changed only through audited, validated RPCs.
revoke insert, update, delete, truncate, references, trigger
on table public.businesses from anon, authenticated;
grant select on table public.businesses to authenticated;

revoke all on function private.create_business(text,text,text) from public, anon;
grant execute on function private.create_business(text,text,text) to authenticated;
revoke all on function public.create_business(text,text,text) from public, anon;
grant execute on function public.create_business(text,text,text) to authenticated;
