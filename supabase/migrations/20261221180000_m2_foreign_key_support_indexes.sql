-- M2 FK support indexes, based on live Supabase advisor findings after M2 schema deployment.
create index if not exists reservations_created_by_idx
  on public.reservations(created_by);
create index if not exists reservations_customer_business_fk_idx
  on public.reservations(customer_id,business_id);
create index if not exists reservations_vehicle_business_fk_idx
  on public.reservations(vehicle_id,business_id);
create index if not exists vehicle_documents_uploaded_by_idx
  on public.vehicle_documents(uploaded_by);
create index if not exists vehicle_documents_vehicle_business_fk_idx
  on public.vehicle_documents(vehicle_id,business_id);
create index if not exists reservation_extensions_requested_by_idx
  on public.reservation_extensions(requested_by);
create index if not exists reservation_extensions_decided_by_idx
  on public.reservation_extensions(decided_by);
create index if not exists reservation_extensions_reservation_business_fk_idx
  on public.reservation_extensions(reservation_id,business_id);
