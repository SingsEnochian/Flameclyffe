-- Re-enable only after reviewing the schema, host binding and access checks.
begin;
grant insert on public.wayglass_crn_receipts to service_role;
commit;
