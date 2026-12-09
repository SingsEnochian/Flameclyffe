# Wayglass backend transition · 9 December 2026

**Status:** observed preflight and migration plan; no data migration, production auth change, or RLS change has been executed.

## Verified state

- Rowan identified `xrsuryfupazaacxvgzrf` as the new Wayglass backend and `rufrmjyusalnifpegllj` as the historical Flameclyffe source.
- The connected Supabase tools list only the historical project. Direct connector reads of the new project return `INVALID_ARGUMENT`; the granted connection scopes alone do not establish access to that project.
- Rowan's signed-in Supabase Explorer dashboard opens the new project. A read-only `information_schema.tables` query on 9 December returned `auth: 27`, `realtime: 3`, `storage: 10`, `vault: 1` base tables and **no application tables in `public`**. This proves dashboard SQL access, not connector access or a writable application schema.
- The saved `WAYGLASS-002` query `select (select count(*) from auth.users) as registered_users, (select count(*) from auth.identities) as linked_identities;` returned **0 registered users and 0 linked identities** on 9 December. No Supabase owner identity exists there yet to bind to the House session. This does not imply that the existing House sign-in is broken.
- The historical project's `starwell-ai-repository-handling-rules` codex record remains unchanged. A connector `UPDATE` failed with `cannot execute UPDATE in a read-only transaction`; a follow-up read confirmed the amendment was absent.
- The new project's nine Explorer notebooks were saved with project-specific investigation notes. `WAYGLASS-001` and `WAYGLASS-002` have executable read-only queries with the observed results above. The other notebooks are method scaffolds, not completed experiments.

## Notebook index

| Notebook | Explorer ID | Current purpose |
| --- | --- | --- |
| WAYGLASS-001 · Backend Preflight & Continuity | `4f3cd487-87cd-456d-a21a-e353f71bea5b` | Schema inventory, source preservation, migration questions |
| WAYGLASS-002 · Auth & Access | `e3234fa1-d31f-4f92-abb9-4a5361dd3454` | Owner session and RLS method |
| WAYGLASS-003 · DEEP Observer | `b89fbb96-bde2-49ff-9ca7-fa7629ea969b` | Witness, inference and PREMAQC boundaries |
| WAYGLASS-004 · Capacity & Recovery | `462a8f85-df02-4a5d-bba3-ece0d31168a6` | Growth, quotas, backups and restore drills |
| WAYGLASS-005 · Wonder Lab | `3eb9dd10-ae5c-4cdd-849e-a5e62f979fa7` | Provisional and reversible inquiry |
| WAYGLASS-006 · Quantum Research & CHRONOS | `7530d9ec-dbfd-4712-a8bf-470c8eb04abd` | Hardware receipts and temporal research |
| WAYGLASS-007 · MANYWORLD & Computational Plasticity | `6c5a4cb5-c5d4-4e94-9357-d661a5946da7` | Comparative adaptive architecture work |
| WAYGLASS-008 · Wyrdrune Language Development | `4c7580f2-61de-4318-b7e1-7b86b4137416` | Language contracts and execution evidence |
| WAYGLASS-009 · Withness & Cross-System Continuity | `4729e196-4007-453f-876b-ef85fe4bdd6a` | Return, attribution and open questions |

## Existing authentication to extend

`apps/starwell-server/wayglass/house-session.js` issues a signed, HTTP-only House session after a configured local credential or a verified Cloudflare Access assertion. `apps/starwell-server/wayglass-runtime/house-session.mjs` verifies the signed cookie, with a separate local runtime-token bearer path. The frontend's `house-steward-session.js` and First Voyage/Watercolour sign-in surfaces consume this existing House route. The peer OAuth/PKCE route is separate. A Supabase user session must be verified by the server and bound to the named owner before it can enter this House contract; a client-side `getSession()` user object or publishable key is not owner proof.

## Transition sequence and acceptance

1. Reauthorize the connected Supabase integration for the new project, then read project metadata, auth settings, migrations, storage buckets and advisory checks. Keep the historical connection read-only.
2. Identify the actual Supabase owner user ID and verified HTTPS Wayglass origin. Do not infer either from a display name, email supplied by a browser, project administrator status or a model seat.
3. Add a server-verified Supabase Auth exchange that checks the active access token with the new project's Auth service, binds the returned user ID to the configured owner, caps the House session lifetime to the upstream token and existing policy, and preserves the current House routes until equivalent cold-return and revoke tests pass. Keep the publishable key public and all secret keys host-held.
4. Inventory old tables and storage objects by schema, row/object counts, byte size, source identifier, sensitivity and retention authority. Classify private transcripts separately. Create a migration manifest with source hashes and destination mapping; deduplicate by stable identity, never by prose similarity.
5. Create only the application tables actually required by the accepted Wayglass contracts. Enable RLS before granting API access. Test unauthenticated denial, owner access, cross-user denial, revocation and server-only operations independently.
6. Copy a bounded, non-sensitive fixture first. Compare counts, content hashes, references and restore behavior; preserve the source and rollback point. Promote data in batches only after those checks pass.
7. Verify actual login, session restoration, logout, recovery, protected Wayglass routes and a cold restart on the intended host and devices. A successful SQL query or dashboard view alone is not this acceptance gate.
8. Record storage growth and restore drills against real project measurements. Set alert thresholds only after the new project's plan and observed capacity are known.

No new QPU job belongs to this transition. Any later hardware submission requires its own owner permit binding circuit, backend and shot budget.

## Rules of Engagement

The Rowan-side amendment is maintained in `docs/wayglass/WAYGLASS_CORE_RULE.md` on draft PR #704 until reviewed integration. The notebooks refer to that rule; they are working research surfaces, not duplicate canon. Wonder and computational latitude apply inside the existing consent, privacy, evidence, capability and Return boundaries.
