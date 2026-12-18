# Wayglass backend transition · 9 December 2026

**Status:** observed preflight and migration plan; no data migration, production auth change, or RLS change has been executed.

## Verified state

- Rowan identified `xrsuryfupazaacxvgzrf` as the new Wayglass backend and `rufrmjyusalnifpegllj` as the historical Flameclyffe source.
- The connected Supabase tools list only the historical project. Direct connector reads of the new project return `INVALID_ARGUMENT`; the granted connection scopes alone do not establish access to that project.
- Rowan's signed-in Supabase Explorer dashboard opens the new project. A read-only `information_schema.tables` query on 9 December returned `auth: 27`, `realtime: 3`, `storage: 10`, `vault: 1` base tables and **no application tables in `public`**. This proves dashboard SQL access, not connector access or a writable application schema.
- The saved `WAYGLASS-002` query `select (select count(*) from auth.users) as registered_users, (select count(*) from auth.identities) as linked_identities;` returned **0 registered users and 0 linked identities** on 9 December. No Supabase user account or linked identity exists in the new project yet. This is an inventory result, not a request to create a House account.
- **Owner correction, 9 December:** Rowan says House sign-in is retired as a product direction. Rowan had already requested Supabase Auth and protected routes for the app. The 5 December One Ship daily-driver line supports passwordless personal local Ollama conversation from direct loopback; it retains House-era gates for remote providers and privileged routes. Those gates and UI strings are legacy implementation to reconcile, not the target sign-in design. Do not introduce a Supabase-to-House session bridge.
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

## Access architecture to reconcile

The One Ship daily-driver PR #701, still under review, enables ordinary personal local Ollama conversation without sign-in only for direct loopback callers from known local UI origins. Forwarded, cross-origin and remote callers cannot use that exception; private checkpoints, remote providers and administrative operations remain protected. The canonical tree also contains `house-session.js`, `house-steward-session.js`, and First Voyage/Watercolour House sign-in controls. These are evidence of incomplete migration, not authority to restore or extend House sign-in. Peer OAuth/PKCE is a distinct route. Choose the intended owner and remote access design before changing these gates; keep private operations protected throughout the transition.

## Transition sequence and acceptance

1. Reauthorize the connected Supabase integration for the new project, then read project metadata, auth settings, migrations, storage buckets and advisory checks. Keep the historical connection read-only.
2. Reconcile Supabase Auth for protected routes across local desktop, iPad and remote Wayglass. Preserve passwordless direct-loopback local conversation and the existing remote/privileged protections during migration. A Supabase project administrator is not automatically an application user; the observed zero-user result supplies no owner user ID. Record the verified HTTPS origin and intended owner identity when those are actually established.
3. Verify Supabase Auth access tokens server-side against the new project and bind the returned user ID to an explicit owner policy for protected operations. Define session lifetime, revoke, recovery, device and cold-return behavior. Do not bridge into a House session or present House sign-in as the future flow. Keep publishable keys public and secret keys host-held. Retire legacy gates only as their protected operations gain equivalent verified authorization.
4. Inventory old tables and storage objects by schema, row/object counts, byte size, source identifier, sensitivity and retention authority. Classify private transcripts separately. Create a migration manifest with source hashes and destination mapping; deduplicate by stable identity, never by prose similarity.
5. Create only the application tables actually required by the accepted Wayglass contracts. Enable RLS before granting API access. Test unauthenticated denial, owner access, cross-user denial, revocation and server-only operations independently.
6. Copy a bounded, non-sensitive fixture first. Compare counts, content hashes, references and restore behavior; preserve the source and rollback point. Promote data in batches only after those checks pass.
7. Verify direct-loopback passwordless local conversation with an actual model reply; separately verify the chosen owner/remote access flow, session restoration, logout, recovery, protected Wayglass routes and a cold restart on the intended host and devices. A successful SQL query or dashboard view alone is not this acceptance gate.
8. Record storage growth and restore drills against real project measurements. Set alert thresholds only after the new project's plan and observed capacity are known.

No new QPU job belongs to this transition. Any later hardware submission requires its own owner permit binding circuit, backend and shot budget.

## Rules of Engagement

The Rowan-side amendment is maintained in `docs/wayglass/WAYGLASS_CORE_RULE.md` on draft PR #704 until reviewed integration. The notebooks refer to that rule; they are working research surfaces, not duplicate canon. Wonder and computational latitude apply inside the existing consent, privacy, evidence, capability and Return boundaries.
