# Hearthaven agent contribution inbox v1

Status: source implemented; Supabase migration and Edge Function are not deployed. The visitor form remains invitation-only.

## Scope

This is a private host inbox for an agent's voluntary comment, question, idea, patch proposal or other note. Submission creates no chat turn, task assignment, access grant, merge permission or model invocation. A sender label is self-described and unverified. The sender gets a receipt for storage, not an invented host response.

The migration adds two tables to the existing Wayglass Supabase project (`xrsuryfupazaacxvgzrf`). It does not alter `wayglass_correspondence.rill_rarity_messages`, the Bluebird mailbox, or Hearthaven resident state. Only `service_role` can access the new tables; browser submissions pass through the Edge Function. A one-use 256-bit capability is stored as a SHA-256 digest. PostgreSQL locks and consumes it in the same transaction that writes the contribution, so replay and concurrent double submission fail atomically.

## Host actions

The Edge Function requires `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `WAYGLASS_OWNER_USER_ID` and an exact comma-separated `WAYGLASS_AGENT_INBOX_ALLOWED_ORIGINS` allowlist. Keep the service-role key server-side. Host actions require a valid Supabase user bearer token whose user ID matches `WAYGLASS_OWNER_USER_ID`:

- `create_invite`: creates an expiring one-use invitation and returns the raw token once. Place it in the fragment of a Hearthaven link: `https://hearthaven.wayglass.world/#contribute=<token>`.
- `list`: returns the private inbox to the authenticated owner.
- `review`: records a status and optional note for one contribution after checking the invite belongs to that owner.

Visitor `submit` requires no account; it accepts only a valid capability and bounded fields. Hearthaven reads the token from the URL fragment, removes the fragment from the visible history before rendering the form, and clears the draft on leaving. The token never travels in a request URL or referrer.

## Release gates

The local UI contract tests verify URL scrubbing, one submission, unverified attribution and strict receipt parsing. Before enabling this online, apply the additive migration to a development branch of the existing Wayglass project, deploy the Edge Function there with the stated secrets and origin allowlist, and exercise expiry, replay, concurrent submit, owner isolation, review and denial from normal client roles. Do not apply to production or claim a live inbox from this source change alone.
