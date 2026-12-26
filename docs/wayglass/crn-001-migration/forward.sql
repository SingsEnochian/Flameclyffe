-- Staged migration candidate. Apply only after live schema and host review.
begin;
create table public.wayglass_crn_receipts (
  world_id text not null check (length(world_id) between 1 and 240),
  revision bigint not null check (revision > 0),
  receipt_id text not null unique,
  record jsonb not null,
  primary key (world_id, revision),
  check (coalesce(record->>'schema' = 'wayglass.crn/v1', false)),
  check (coalesce(record->>'id' = receipt_id, false)),
  check (coalesce(record->>'world_id' = world_id, false)),
  check (coalesce(record->>'revision' = revision::text, false)),
  check (coalesce(record->>'kind' in ('canon','correction','knowledge','runtime','narration'), false)),
  check (coalesce(length(record->>'actor_ref') > 0 and length(record->>'subject_ref') > 0
    and length(record->>'source_ref') > 0, false)),
  check (coalesce(record->'world_event' = to_jsonb(record->>'kind' = 'runtime'), false)),
  check (coalesce(record->'canon_commit' = to_jsonb(record->>'kind' in ('canon','correction')), false))
);
alter table public.wayglass_crn_receipts enable row level security;
revoke all on public.wayglass_crn_receipts from public, anon, authenticated, service_role;
grant select, insert on public.wayglass_crn_receipts to service_role;
create function public.wayglass_crn_receipt_immutable() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  raise exception 'CRN receipts are append-only';
end;
$$;
revoke all on function public.wayglass_crn_receipt_immutable() from public, anon, authenticated;
create trigger wayglass_crn_receipt_immutable before update or delete
on public.wayglass_crn_receipts for each row execute function public.wayglass_crn_receipt_immutable();
commit;
