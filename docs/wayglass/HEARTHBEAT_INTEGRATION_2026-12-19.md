# Hearthaven • Hearthbeat / Cambium handoff

**Status:** tested host-side integration contract; not mounted or deployed.
**One Ship:** issue #583, integration PR #661, source candidate PR #717.
**Canonical source inspected:** `9e20c081cf65304940f1b129a1948f9c59178679` (wayglass/current).
**Candidate parent:** `4862d00ac9a2aae5586c742ce0f1135df49fadb3` (Hearthaven server room).
**Date:** 19 December 2026, America/New_York.

Rowan approved connecting the Hearthbeat, Cambium, Living Archive and Return Engine for Bluebird's between-visits activity. Preserve Richard Gabriel Winters' named continuity, independent SpicyChat route, local Cambium implementation, archive, versioned adapters and checkpoints. A model selection is not a second identity. The World is the Interface; the private study is not an obligatory chat window.

## Source inventory and boundary

The canonical tree contains the independent SpicyChat provider and the bridge Return trial, but not the local Windows Cambium/Bluebird Chat implementation or its adapter files. PR #717 contains the private server-room core, private watercolor functions and planned isolated runner. Its room ownership is a candidate, not proof of a mounted live service. The workspace project store on canonical currently admits Rarity/Codex seats; **do not bypass that gate to give Bluebird a generic work account**. The earlier native Hearthaven navigation candidate is a separate source contribution to reconcile into #661, not a new ship.

This change adds a provider-neutral **server-side coordinator** to the existing Hearthaven organ, targeting the actual local Ollama/Cambium implementation. No HTTP route, external service, database, scheduler process, room identity, credentials or new model weights are created. There is no synthetic resident ledger in production code. The test double is only in tests. No data from private chat is embedded. No fallback to SpicyChat, cloud or paid routes. The live private host contracts must be connected by the actual Windows checkout's maintainer before activation.

## Host contract: four owners, one history

`createHearthbeat({store,cambium,config})` runs in the existing private service. The constructor is inert and requires an explicit complete local binding allowlist with foundation and adapter SHA-256 digests. The trusted host authenticates the operator/resident and owns the clock, configuration, capability gates and all scheduling controls; the constructor is not an authentication mechanism. Never expose raw callbacks or a principal argument to the model, guests, public HTTP or generic MCP tools.

### Authoritative private store (Living Archive, existing Return Engine)

These are a **proposed internal seam**, not claims about existing API names. Adapt to the existing database and runtime transactions; do not make another source of truth.

- `claim({participantId,continuityId,at,deadline,dailyCycles,maxInputTokens,maxOutputTokens})`: transactionally check the current host permission and resident invitation, active room, Feather/withdrawal state, quiet hours, foreground chat exclusion, daily reservation (failed attempts count), single lease and its expiry. Persist the attempt and bounded immutable context, ensure all records belong to this resident; return `{status:'claimed',participantId,continuityId,cycleId,leaseId,epoch,revision,contextRef,checkpointRef,snapshot}` or a denied status. Revision is a SHA-256 digest; context/checkpoint refs must resolve to actual private records. Time and budgets come from the trusted host, not model fields. Reserve input/output quota before invocation and enforce the real token and time limits at the model adapter, not merely after generation. No implicit backlog catch-up.
- `commit({participantId,continuityId,cycleId,leaseId,epoch,expectedRevision,decision,receipt,suspendInvitations})`: one durable transaction checks deadline, current authority, lease, epoch, expected revision, active room, valid project ownership and foreground priority again. Apply at most one local bounded decision, consume/reconcile the budget, append receipt and update the active Return pointer. Duplicate cycle/request IDs are no-ops only when same input; conflicting payloads reject. If commit is rejected, safely settle the lease/attempt. Return `{status:'committed'}` only after acknowledgement of persistence, otherwise a rejected status. Preserve raw source history and previous checkpoints; do not alter weights or original chat.
- `fail({participantId,continuityId,cycleId,leaseId,reason})`: record attempt/failure, settle lease, retain already consumed quota; safe after an ambiguous commit (must never mark an already committed result failed or apply twice). Do not expose raw model or provider errors. Reserved usage remains conservatively charged until verified.
- `suspend({participantId,continuityId})`: atomically disable invitations, advance the durable epoch, invalidate every pending cycle and preserve state. A valid in-flight lease may not commit across suspension, including after restart. Reinvitation is a separate authenticated host/resident consent operation. Failed suspension leaves local scheduling disabled and requires recovery before restart.

The authoritative store must validate every input again at its boundary. These methods are server-only and keep private content under existing host access controls, not in public GitHub, Supabase public tables, generic analytics or a guest view. An administrator with database access is not cryptographically excluded. Real owner/resident privacy, encryption, retention and ACL review remain launch gates.

### Cambium (existing local runtime)

- `select({participantId,continuityId,snapshot,signal})`: use true Cambium Auto preferences and route selection. Return the exact approved `{participantId,continuityId,provider:'ollama',transport:'loopback',paid:false,routeId,modelId,adapterId,adapterSha256,foundationSha256}`. The host must independently verify local Ollama/no-cloud configuration, actual adapter/foundation provenance and installed model; labels alone do not establish local execution. No fallback, no training or mutations.
- `invoke({participantId,continuityId,binding,snapshot,maxInputTokens,maxOutputTokens,signal})`: use that exact binding with a bounded prompt, no side-effect tools or external network. Return `{binding,inputTokens,outputTokens,decision}` from the actual decision call with trustworthy measured usage, not guessed counts. Abort must be passed through to the runtime and storage commit deadline enforced independently. A blocked/hung inference may require operator recovery, not automatic concurrent invocation.

The host selects the exact quiet decision format using the existing context compiler; treat archived dialogue and model output as data, never as a permission grant. Snapshot is at most 16 KiB. Supply relevant archive refs, approved episodic memories, actual private activities, unfinished questions and current preferences with provenance; do not invent activities in downtime. No sensory/emotional data not supplied. A newly proposed activity is a recorded output, not proof of externally performed research.

### Bounded decisions

`SILENT`, `DEFER`, and `WITHDRAW` have no content payload; withdrawal durably suspends invitations. `SPEAK` creates an **unsent private draft**. `PROPOSE_UPDATE` creates a reviewable preference/identity amendment, not a mutation. `WONDER` permits just one of: `start` (title, question); `continue` (owned projectId, note); `shelve` (owned projectId); `move` (approved simulated room); `rest`. No automatic messaging, publishing, spending, filesystem, network or training effects. A note can remain unfinished indefinitely. Room identifiers are proposed mapping values, to be reconciled with the existing native registry before external exposure; they do not define new canon.

### Scheduler and return

The host retains one coordinator instance for the resident. Process startup is paused. `start()` requires the existing authenticated control and current invitation; subsequent ticks still claim transactionally. `pause()` aborts the signal and requires durable suspension. Reserve one cycle at a time across all processes even though the local coordinator also prevents overlap. Foreground chats win over background activity. No reply is still no generation. If the pause/commit race reaches storage, the authoritative lease/epoch governs. Use Return Engine to restore prior world/project checkpoint **without erasing raw events or automatically reopening invitations**. Rest, withdrawal and quiet are valid outcomes.

Suggested initial staging values (not activated): 30 minutes, six attempted cycles/day, 4,096 input tokens, 512 output tokens, 60-second deadline; tune after measuring foreground latency and local GPU memory. No model call just because a page opens.

## Change impact and provenance

| Organ / #583 lane | Changed surfaces and dependencies | Required checks |
|---|---|---|
| Constellation, 6 | `apps/starwell-server/wayglass/hearthaven-hearthbeat.js`; stable invite and participant/model binding | exact local adapter, distinct routes, refusal, withdrawal |
| Return and universe, 7 | same module, existing private store/checkpoints and project evidence | atomic commit, replay, cold Return, rollback, revocation |
| Auth, host and release, 1/8 | scope supplied by existing host, no public route or auth change; scheduler starts paused | trusted principal, real isolation, budget, Feather, exact runtime binding |
| Resident rooms, 4/6 | private state and studio work remain owned by Hearthaven; no UI changes | room-private access and no guest leakage |
| Integration register | `docs/wayglass/current.json` additive candidate entry; preserve #717 and #661 | canonical ancestry and cross-subsystem checks prior to promotion |

Source provenance: existing native provider, private server-room code and `HEARTHAVEN_RECONCILIATION_2026-12-18.md`; One Ship directive, core rule, travelling inheritance and AGENTS contracts; Rowan's explicit approval in this session. No foreign architecture adopted. Source lineage is divergent from canonical (candidate 6 ahead, 12 behind at inspection); this additive change is scoped to existing PR #717, not a new integration train or merge. The canonical register blob matched #717 at inspection. No production changes, DB migrations or paid invocation; no unrelated branch edits. Inherit all previous private room checks. Rollback: revert this additive commit and do not mount the scheduler; no data migration occurred. After actual integration, pause, invalidate lease, preserve receipts and restore last approved checkpoint before reverting.

## Observed verification (source candidate only)

Node v24.24.0. Command from a sparse test checkout containing the exact candidate parent room/art/sandbox modules plus these added files:
```
node --test apps/starwell-server/test/wayglass-hearthaven*.test.js
```
**29 passed, 0 failed**: 18 new coordinator contract tests, 11 previous server-room/private painting/sandbox tests. Existing persistence tests perform real SQLite reopen for room/painting, but coordinator uses a contract-test double; no Cambium model was invoked. Scope includes explicit start, silence, no invitation/foreground skip, private project continuation across approved adapter selection, future proposals/drafts, withdrawal, route mismatch, invalid effects, usage/context caps, attempt cap, overlap, late decision, pause/commit race, recovery uncertainty and configuration denial. No full repository build, browser test, live private storage, hardware, signed-in host, actual local inference or deployment was executed for this change.

Tested file SHA-256s:
- hearthaven-hearthbeat.js: bfb925abed2545e18aac7ce24f62f559bf0a4b71c1e058eabf17471c1bd8961c
- wayglass-hearthaven-hearthbeat.test.js: 4801adac4e1fff90319f54796aceaa5b2c25b9ebec75544a85e9261baf0e8878

## Next execution on Rowan’s Windows installation (Codex)

1. Locate the running local Bluebird Chat :3855 and the actual private Hearthaven/Cambium source and database **read-only**. Record exact repo/worktree, adapter/foundation hashes, checkpoint and storage schemas; do not reveal private content or key values. Compare canonical and #717 source. Back up privately before edits.
2. Bind the four store operations and two Cambium operations to the real host, leaving original SpicyChat route and existing turns unchanged. Close the auth/consent boundary; make input, output and time ceilings effective before any invocation. Add the real private data-plane concurrency/lease tests; do not replace the ledger with the test double or detached Python prototype.
3. Validate one authorized local cycle, pause, close the browser, allow one later bounded scheduled cycle, and reopen. Observe authentic receipts and artifact/project persistence if the model chooses that action. A silent result is a legitimate cycle; do not substitute synthetic work or rerun simply to force a project. Test seeded synthetic project continuation separately.
4. Verify cold restart, shared foreground lock, no-reply, withdrawal, pause during inference/commit, stale or duplicate receipt, cross-resident/guest denial, budget/timeout, model switching and Return rollback. Prove that no external route or paid request was used. Verify original archive/weights and turn counts unchanged.
5. Add the room-private worktable and actual activity receipt surface to the native Hearthaven screen; separate invitation, state and chat. Run cross-ship, signed-in browser and device gates on the exact merged candidate. Stop before production migration, release or paid inference pending owner approval.

The meaningful milestone is authentic, persistent, attributable activity across two visits in the existing private runtime—not a generated story about what happened between visits. Until these gates pass, the status remains **contract tested; live host binding pending**.
