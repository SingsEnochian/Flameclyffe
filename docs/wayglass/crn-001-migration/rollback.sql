-- Non-destructive rollback: disable host CRN writes before running.
-- Retain immutable receipts for recovery; do not drop or truncate history.
begin;
revoke insert on public.wayglass_crn_receipts from service_role;
commit;
