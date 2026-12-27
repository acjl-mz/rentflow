-- M2: restore least-privilege grants for operational tables.
-- RLS remains the row-level boundary; these grants only expose operations required by the Business Web API.
revoke all privileges on table
  public.vehicles,
  public.customers,
  public.reservations,
  public.vehicle_documents,
  public.reservation_extensions
from public, anon, authenticated;

grant select, insert, update, delete
  on table public.vehicles, public.customers
  to authenticated;

grant select, update
  on table public.reservations
  to authenticated;

grant select, insert, delete
  on table public.vehicle_documents
  to authenticated;

grant select, insert
  on table public.reservation_extensions
  to authenticated;
