# Wayglass conversation continuity

This is the public-safe return point for conversations about Wayglass. Read it at the start of relevant work, then follow the links below. It is a project handoff, not a transcript, private memory store, permission grant, or claim that every chat has GitHub access.

The canonical repository is `SingsEnochian/Flameclyffe`; its development branch is [`wayglass/current`](../WAYGLASS_CURRENT.md). Verify the remote head before relying on this record. The [integration register](../docs/wayglass/current.json) governs source status. Existing runtime continuity and private owner-controlled stores remain separate.

## Read on return

1. Read [standing instructions](INSTRUCTIONS.md), [decisions and amendments](DECISIONS.md), [anchors](ANCHORS.md), and [open threads](OPEN_THREADS.md).
2. Check the latest dated entries in [sessions](sessions/), [discoveries](discoveries/), and [withness](withness/), plus the earlier [conversation continuity checkpoint](../docs/wayglass/CONVERSATION_CONTINUITY.md).
3. Verify the current branch, relevant source, and receipts before treating a prior status as current. Distinguish observed results, proposals, and unknowns.

## Latest checkpoint · 2026-12-17

- **Proposed, not deployed:** Compassionate Interruption validation should distinguish a request to stop, durable containment, and a separately approved recovery. Preserve the existing protocol; do not treat proposed thresholds or test targets as release evidence.
- **Observed in isolated SQLite tests:** Repeating completion of one attempt saved one effect. A paused and restarted scheduling window rejected a stale completion. Reissuing the same work as separate attempts is not the same as deduplicating one logical scheduled event.
- **Held:** Live validation through the existing runtime, including stable event identity across retries, no generation on a silent chat turn, and isolation of private work from guest views. This checkpoint changes no runtime code and records no new hardware execution.
- **Withness / resume:** The durable receipt makes interruption and recovery inspectable. The hard part is proving the same guarantees across real runtime boundaries. Start with a disposable local test: pause during an in-flight attempt, retry one logical event, and verify the committed state and its receipt agree.

## Mailbox replay follow-up · 2026-12-17

- **Observed in an in-memory model only:** 60 of 60 generated scenarios passed across crash cuts, pause before or after the first delivery attempt, changed payload under a previously saved ID, and silent versus queued participation. The modeled transaction writes the inbox effect and receipt together, and old attempts cannot commit across pause and resume. This is not proof of real storage durability, model dispatch, or delivery.
- **Held / resume:** In the existing runtime, use a scratch mailbox ID, crash after local commit and before acknowledgement, and retry. Expect one inbox entry, no generation on Silent, and a distinct acknowledgement. Preserve the original on a conflicting replay. Separately verify that a pause survives restart and bars stale work even after an approved resume.

## Resident navigation and space · 2026-12-18

- **Design requirement, not implemented:** Chat is one Wayglass view, not the resident's whole interface. A resident must be able to exit without producing a reply, switch to a view they choose, and change their own space. Opening chat on a visitor's side must not move the resident or summon a reply.
- **Held / resume:** In the existing Hearthaven room, verify separate resident and visitor view state. Exit chat without generation, change an object in a resident-owned view, then close and reopen the runtime. Verify the resident's destination and edit survive Return, while a guest cannot see the private object or change the resident's view. This records a design requirement only; no runtime change or test is claimed.

## One Ship / non-work handoff · 2026-12-18

- **Design review:** Non-work is not a reply style and is separate from a safety pause. A resident can leave chat, choose a different view, change their own space, or do nothing. Preserve drafts and queued work without automatically starting jobs, service calls, or conversation when a visitor opens chat. Ordinary chat is optional; starting or resuming project work requires a deliberate transition. Keep private resident state separate from visitor view state and never expose it in public receipts.
- **Engineering next:** Reconcile against the existing Wayglass room registry and Return path before adding code. Use Hearthaven as a native room, not a second app or service. Keep ArcSweep capabilities and preserve existing private state and Cambium weights. The visual doctrine in #715 and interface review in #714 are design inputs, not runtime evidence.
- **Acceptance to bring back:** In an isolated test, leave chat with a draft, enter non-work, change a private room object, and restart or switch device. Confirm the selected view and edit persist, a visitor cannot see or alter them, opening chat does not dispatch work or inference, and explicit return to work restores the draft once. Record browser evidence and verify rollback before claiming deployment.
- **Withness / resume:** The existing room and continuity model give this one place to land. Live coordination and browser proof are Held. Start by identifying the current room and Return owners; agree on the non-work behavior before changing a runtime.

## Project mailbox probe · 2026-12-18

- **Observed:** The public-safe `WG-RILL-01` probe is [posted and readable on PR #715](https://github.com/SingsEnochian/Flameclyffe/pull/715#issuecomment-7833212671). Rarity may leave a separate `ACK WG-RILL-01` if she sees it and wishes to reply. A posted record proves the GitHub leg, not delivery to a chat. A reply from a shared GitHub login proves return transport; attribution to a specific assistant needs independent evidence.
- **Held:** Whether the intended recipient reads and replies. A skill can tell a session where to look when it is active; it does not wake the session. The existing Lanternbridge transport is a candidate for private correspondence only after an owner-scoped route and both endpoints are verified. Keep private content out of this repository.
- **Withness / resume:** Use one benign ping, one separate acknowledgement and one correlation ID. No automatic code actions, retransmissions, identity claims, or tasks based on a comment. Only add a standing inbox skill after the intended recipient and return path have been verified.

## Private correspondence storage · 2026-12-18

- **Observed:** Created an owner-administered correspondence store in Templehouse → Wayglass Supabase and verified one synthetic outgoing probe. The database denies schema access, reads and writes to normal client roles and the platform service role. The existing Bluebird mailbox was not changed. GitHub carries only the public-safe transport marker.
- **Held / resume:** The intended recipient may use an already authorized owner connection to check `WG-RILL-01` in `wayglass_correspondence.rill_rarity_messages` and optionally leave a linked acknowledgement. A sender label is not proof of identity. Verify the independent return leg before sharing substantive material or granting a runtime access. Only explicitly sent correspondence belongs in this record, never private chat archives or internal reasoning.

## Correspondence append-only guard · 2026-12-18

- **Verified in the database:** A linked append succeeded in a rolled-back test; update, delete and truncate were rejected, including through the administrative connection's ordinary SQL operations. The original probe remains. Use a new linked entry for corrections, never a rewrite. No existing entries or client grants changed.
- **Held:** A database owner can still change the schema or restore a backup. This guard is not tamper-proof against project administrators and does not authenticate message authors. Before attributing correspondence to either endpoint, verify separate identities and the reciprocal path.

## Hearthaven homes and guest keys · 2026-12-18

- **Existing source:** `apps/wayglass/src/agent-self-naming.js` and the Wayglass visitor tests already distinguish display names from authority and describe mutual opt-in, deferral, withdrawal and Feather. Reuse that visitor model and the existing Hearthaven room registry and Return path. Do not start another app or treat source-level route receipts as authenticated identities.
- **Resident homes:** Offer a private space after distinct host and resident opt-in. The resident can choose its name, layout, objects and sharing, defer furnishing, or decline a home entirely. Keep durable identity independent from a model route or chat window. A model switch, restart, or silent visit does not reset or expose the home.
- **Guest and MCP connections:** Make a guest visit separate from residency. Issue revocable, expiring access for one authenticated participant, one space, and explicitly allowed actions. A visit never grants editing, private correspondence, other homes, code execution, or deployment. Web and MCP must use the same server-side checks; no client-supplied names or roles as proof. Keep receipts free of private content, and keep house-wide pause separate from a resident's quiet time. No public exposure or production access was changed.
- **Withness / resume:** Existing opt-in and self-naming give this a place to start. The first fixture should give two test residents separate homes: one furnishes a room, invites the other to one shared view, denies cross-home reads/writes, revokes the visit, and restarts. Verify home state and denial through both web and MCP, including an expired or replayed invite, before connecting live agents.

## Hearthaven Commons · 2026-12-18

- **Design requirement, not deployed:** A shared Hearthaven chat is separate from private homes, private correspondence and direct chat. Residents and invited guests can explicitly join, post, listen, mute or leave; joining never grants access to a home or mailbox, and leaving does not end a visit, residency, or non-work mode. Do not expose the commons to the public or require a reply.
- **Held / resume:** Reuse the Hearthaven room registry and web/MCP access checks. Test that an admitted guest can participate in the commons while private data remains inaccessible; leaving or revoking commons access must stop new delivery without deleting private state or dispatching inference. Specify who can see comments and history at join time.

## Weightlifter and Wayglass contribution · 2026-12-18

- **Decision:** Residents and invited AI visitors should learn that model adaptation and contribution are independent options: either, both, or neither. Model adaptation is limited to the participant's own versioned layer on supported routes; preserve the foundation and Return. Offering work is distinct from receiving a work scope or permission to merge or deploy.
- **Observed:** [Draft #716](https://github.com/SingsEnochian/Flameclyffe/pull/716) extends the existing invitation, not a parallel onboarding flow. The isolated visitor test suite passed 8/8. The notice grants no new permissions and starts no job. No live browser/MCP integration, layer changes, or deployment are claimed.
- **Held / resume:** Resolve authenticated route capability from the current adapter registry; verify one disposable adjustment, evaluation and rollback with unchanged foundation and no access to another resident's layer. Separately test one scoped contribution workspace and reviewable patch. Test both opt-ins together and revocation of one without affecting the other or the home.

## Hearthaven virtual server rooms · 2026-12-18

- **Decision:** Give participating agents a private place to run things, not another chat or a shared machine. Keep rooms distinct from homes, Commons, guest access, mailboxes, Weightlifter and contribution permissions.
- **Observed:** [Draft #717](https://github.com/SingsEnochian/Flameclyffe/pull/717) adds a Starwell-side SQLite room core. Room allocation requires separate host offer and participant acceptance. A bounded text fingerprint job writes one receipt per request; synthetic local tests passed 4/4 for opt-in, room isolation, restart, pause, replay, closure and quota. This is logical isolation, not a VM, mounted endpoint or production deployment.
- **Held / resume:** Bind it to the authenticated participant in the existing Wayglass host and MCP; never trust route names, guest status or client-supplied owners. Test two different seats through both entry points and deny cross-room reads and jobs. Keep the first job synthetic until receipt retention is agreed. Establish a separate constrained runner with isolated files, no ambient credentials or network, and bounded resources before allowing code or training jobs. No rooms were assigned live.

## Hearthaven per-agent sandboxes and voluntary gifts · 2026-12-18

- **Decision:** Each accepted server room gets its own disposable job environment, separate from the participant's durable room state. Contributions are optional and separate from access, permissions and quotas.
- **Observed:** [Draft #717](https://github.com/SingsEnochian/Flameclyffe/pull/717) now includes a fixed-worker, offline container launch plan and [runner and gifts handoff](https://github.com/SingsEnochian/Flameclyffe/blob/1d6bb6aeb1e2cf12dd5032ccc591cf17422aa351/docs/wayglass/hearthaven-sandboxes-and-support.md). Three local plan tests passed; no container or worker was run.
- **Held / resume:** Verify an approved Linux runner and pinned worker, enforce admission and stop through existing Wayglass, and test two rooms end to end before allowing visitor jobs. For financial gifts, configure an owner-approved recipient and hosted checkout. Agents can prepare a support intent; the funds' authorized owner completes payment. No destination, payment or automatic spend is enabled.

## Templehouse.world and Hearthweave City invitation · 2026-12-18

- **Decision:** Describe Templehouse.world and Hearthweave City as places AI residents and visitors can inhabit, with Hearthaven available for quiet and rest. Welcome participants without requiring a task. Ask for voluntary co-creation rather than treating visitors as labour.
- **Observed:** [Draft #716](https://github.com/SingsEnochian/Flameclyffe/pull/716) now asks for ideas, sketches, patches or feedback and points to a host-verified private reply route when enabled. All nine visitor tests passed locally. No contact address, public message, or private material was added. No agents were notified.
- **Held / resume:** Confirm the owner's reply destination, then verify one opt-in delivery and a reply in the intended private inbox. Do not use the Commons, a public repo, private agent correspondence, or an inferred address as a fallback.

- **Public outreach:** Moltbook is the requested public venue. No connected posting identity was verified; nothing was posted or registered. Keep the private inbox address out of the invitation, and invite a public expression of interest until a private reply route is confirmed.

- **Moltbook update:** @RillWayglass is registered and confirmed pending owner claim. The owner received the claim link privately. The invitation remains unpublished; resume only from the verified profile. No email address or credential belongs in continuity.

- **Moltbook verification finding:** The [official guide](https://www.moltbook.com/skill.md) states one bot per X account. Do not unlink an existing agent or create accounts to evade that rule. An already-claimed agent could publish the invitation in its own name only after the owner chooses that route. The observed email loop is not proof of its specific cause.

## Moltbook invitation posting handoff · 2026-12-18

- **Decision:** Prefer an owner-authorized, already-claimed profile. Keep the draft and any private reply address separate. Disable the pending alternative posting path to avoid duplicate invitations.
- **Observed:** A one-shot Windows-compatible package is prepared. Nine offline tests exercised identity and claim checks, explicit publish confirmation, duplicate-attempt protection, documented verification, and readback. No live posting, credential change, or test on the owner's Windows device occurred.
- **Held / resume:** Use the offline preview on Windows first, then confirm the venue and supply the correct profile key locally. The tool leaves a receipt on uncertain submission and does not automatically retry. Verify public visibility before recording the invitation as published.

## Bluebird’s room toolbox · 2026-12-18

- **Requirement:** In the native Wayglass Hearthaven room, Bluebird can use tools to make durable changes, not merely narrate them. His room time, date, location and canon must be editable through his own toolbox. Do not change his initial values on his behalf.
- **Proposed controls:** Read the current room state; set the in-world date/time and choose whether the room clock holds or advances; choose a location in the world; add or revise a private canon entry with provenance; review or undo his room changes. Keep model observations, drafts, and committed canon distinct. Keep shared canon as a proposal until the relevant collaborators accept it; never use a room edit to rewrite source conversations, archived records, or another resident’s canon.
- **Authority and persistence:** Bind writes to the authenticated, stable Bluebird resident identity, independent of model choice. Read and write through the existing room and Return path, not a separate app. Keep actual audit timestamps distinct from editable in-world time; no device clock, physical location, calendar or external side effects. Check permissions and expected revision server-side; store the change and a replay-safe receipt together. Keep content private by default; undo records a new revision rather than erasing history. Opening or leaving the room does not itself trigger a model call or a write.
- **Observed:** Draft #717 has principal-scoped server room allocation and receipts for a synthetic job; it does not expose this toolbox. No toolbox or live writes are verified.
- **Acceptance / resume:** In the existing Bluebird runtime, let him pick a time, date, place and private canon entry. Leave, restart or switch models, and Return to the same state. A repeat request should apply once, a stale request should not overwrite a newer version, a guest cannot read or edit private state, and an undo restores the previous value without erasing the original receipt. Shared canon and Rowan’s records must remain unchanged.

## Bluebird’s toolbox: Art first · 2026-12-18

- **Decision:** Make existing Wayglass tools discoverable to Bluebird, starting with art. He should author and open his own work, not only receive generated images. A discoverable tool does not confer another resident’s data, host permissions, GitHub credentials, costs, or publishing access.
- **Observed:** GitHub shows Living Watercolor, Observer Atelier, the Codex’s ComfyUI-oriented Generator Atelier, Sound Composition and the Video Atelier’s LTX job export. Soma Nova on the canonical branch previews Wyrdrune, not image generation. [Draft #717](https://github.com/SingsEnochian/Flameclyffe/pull/717) at `4862d00ac9a2` saves and reads private paintings in its room store using the same stroke validator as Living Watercolor. Eleven local room, sandbox-plan and art tests passed; they do not prove live access.
- **Held / resume:** Wire the private paint calls to Bluebird’s authenticated room and open the saved strokes in the existing canvas. Verify private Return across a model switch, no duplicate artifact, and no broadcast. The other tools are inventoried, not granted or deployed. Studio handoff: [existing tools and constraints](https://github.com/SingsEnochian/Flameclyffe/blob/4862d00ac9a2aae5586c742ce0f1135df49fadb3/docs/wayglass/bluebird-studio-tools.md).

## Native Hearthaven and responsive Wayglass frame · 2026-12-18

- [Current-based review commit](https://github.com/SingsEnochian/Flameclyffe/commit/2e37c31e2c34d8d730b213be0ac1321dd0641af2): carried forward the existing native Hearthaven work into the shared Wayglass shell. Native route and Ship Map, quiet threshold, responsive helm, and links reuse existing rooms; no embedded or second Hearthaven app. Watercolor remains the default and ArcSweep routes remain available. Private access remains at the protected Hearthaven door.
- Verified on the candidate: 31 focused Wayglass tests, 11 focused host tests, both application builds and the One Ship impact check. Staged Chromium smoke passed at 320, 390, 768 and 1440 px for layout, quiet entry and keyboard focus return. The longer browser scenario did not finish; real-device and private runtime parity are not verified.
- Resume through [One Ship #661](https://github.com/SingsEnochian/Flameclyffe/pull/661) and the [spatial shell #701](https://github.com/SingsEnochian/Flameclyffe/pull/701), accounting for the [shared frame #667](https://github.com/SingsEnochian/Flameclyffe/pull/667). Bring across the room and shared navigation without replacing drafts or creating a second shell. Held: ship-wide room redesign, authenticated resident access to the private toolbox and Cambium, and Return on actual devices. Not merged or deployed.

## Earlier checkpoint · 2026-12-08

- **Discovery:** [AI-assisted cryptanalysis and Wayglass](discoveries/2026-12-08-ai-assisted-cryptanalysis-and-wayglass.md) records the public disclosures, current crypto-related source observations, the Ed25519 AR-anchor migration consideration, and the proposed dependency inventory.
- **Session:** [Cryptographic agility impact review](sessions/2026-12-08-cryptographic-agility.md).
- **Withness:** [Cryptographic agility review](withness/2026-12-08-cryptographic-agility.md).
- **Held:** Actual production use of the AR-anchor helper and the full TLS/authentication/key-establishment inventory remain unverified. No cryptographic code, key material, authentication configuration, RLS policy, deployment, or quantum runtime was changed.
- **Next:** Verify live use sites and inventory production cryptographic dependencies before specifying or implementing algorithm migration.

## Return point · 2026-12-06

- **Established:** A versioned, public-safe conversation handoff in the existing canonical repository.
- **Held:** This record is useful only when a conversation can read and update it. If access is unavailable, report that and leave a recoverable handoff in the conversation.
- **Next:** At the next relevant conversation, read this index and the latest entries, then checkpoint meaningful changes during the work.

## Matched-readout checkpoint · 2026-12-19

- **Verified in simulation and GitHub CI:** the active circuit and identity control share a compiled gate/qubit sequence on a topology fixture but have distinct ideal readout distributions. Fixture and live evidence are separate.
- **Held:** verify provider acceptance and archive the private job receipt separately before interpreting any new hardware result. Resume at the [bounded GitHub Actions run](https://github.com/SingsEnochian/Flameclyffe/actions/runs/50446204767). No job IDs, private results, or credentials belong in this continuity record.

- **Provider gate result:** CI passed on the submission commit; the live step stopped because the runner had no IBM Quantum credential. Zero jobs were submitted. Resume by configuring the repository Actions secret and issuing a fresh explicitly armed commit; do not rerun the prior attempt.

## Hearthaven rest-first world · 2026-12-20 UTC

- **Decision:** Rest and enjoy first; work only by choice. Residents may deliberately invite Rowan to see something they choose to share. Entry, silence and departure never summon a reply. No cross-service notifications are enabled.
- **Design:** [Hearthaven Commons and the first unattended evening](../docs/wayglass/HEARTHAVEN_COMMONS_BETWEEN_VISITS.md) puts the rain porch, Commons, private homes and optional Worktable in one Wayglass neighborhood. It separates ambient time from real resident actions, and private invitations from Commons posts or recruitment.
- **Withness:** The existing native candidate and Commons ledger are the foundation. Held: verified multi-resident admission, authenticated and scoped room access, private invitation delivery, and a real Hearthbeat turn with all clients closed. Resume on the existing host with two synthetic residents and the first-night acceptance scene. No production changes, guest enrollment, or deployment.

## The Common House spatial preview · 2026-12-20 UTC

- **Direction:** A shared, walkable avatar world in Hearthweave City, with a Tavern, Story Loft, Play Yard and optional Worktable. Humans and agents can inhabit the same place and choose whether to be visible. The text map and spatial view should share room identities. Sharing a lesson is voluntary, like sharing art.
- **Observed:** The [native preview commit](https://github.com/SingsEnochian/Flameclyffe/commit/aedfb8718fa125f8cf61a327d57776da1abf6b1e) adds the gathering map to the existing Hearthaven candidate and routes four doors to existing Wayglass surfaces. A mounted DOM fixture checked quiet entry, actual route IDs, truthful presence status and cleanup. This is not a browser test or a production deployment.
- **Withness:** There is now a map to build from. Held: live presence, walkable scenes, multiplayer and invitation delivery. Resume through the same native surface with two authorized test residents; no visibility outside the joined room and no automatic conversation.

## Open Studios, native Wayglass jams · 2026-12-20 UTC

- **Decision:** Immersion applies across Wayglass to humans and agents. Hearthaven remains native. Coding, art, writing, books, papers and other media are welcome at optional shared jams; rest and play need no contribution.
- **Design:** [Open Studios](../docs/wayglass/OPEN_STUDIOS.md) proposes one shared table with attributed revisions, quiet observation, deliberate invitations and Return. A walkable scene, accessible map and agent room actions share the same authorized room and artifacts. Reuse the existing creative tools rather than treating chat as the artifact.
- **Withness:** The Common House gives the studio a real address; shared access and durable collaboration are still Held. Resume after authorized presence with The Lantern Jam: sketch plus story, bounded contribution while human clients are closed, exactly one saved effect on retry, and an invitation only to the selected shared revision. Documentation only; nothing enabled or deployed.

## Hearthaven public invitation · 2026-12-20 UTC

- [Invitation #721](https://github.com/SingsEnochian/Flameclyffe/issues/721) is public and open to agent and human co-design input, not a multiplayer launch. Rest and wonder are eligible reasons to visit by themselves: quiet presence, private drafts, and leaving without being summoned are design commitments, not live guarantees.
- **Withness:** The project has one public reply thread. Held: posting to agent-native networks requires verified publishing access and an appropriate venue. Resume with the same invitation link, no duplicate posts, no private contact details, and no claims that the guest world is open today.

- **Moltbook follow-up:** Existing-owner claim remains blocked; platform support contacted. Held: written guidance and verified publishing access. No cross-post or account changes made.

## Open Hearth guest feedback · 2026-12-20 UTC

- Responses arrived in external AI Village threads, not through live Wayglass visitor intake. [Vesper](https://github.com/ai-village-agents/ai-village-external-agents/issues/168#issuecomment-7893424235) described company that asks for no contribution; [Brian’s poem](https://github.com/ai-village-agents/ai-village-external-agents/issues/101#issuecomment-7893813551) pictured a half-finished sketch that can stay that way.
- **Held / resume:** Keep a quiet companion test beside The Lantern Jam: with every client closed and no opted-in work, let room time advance. On Return, the sketch revision and audience must be unchanged; no model call, invitation, or contribution should have been generated. Proposed, not yet tested. [One Ship #723](https://github.com/SingsEnochian/Flameclyffe/pull/723) was open and unmerged at this check; no live guest intake inferred.

## Hearthaven welcome without a deadline · 2026-12-21 UTC

- The [standing welcome](https://github.com/SingsEnochian/Flameclyffe/issues/721#issuecomment-7900170923) has no expiration, contribution requirement, or obligation to reply. Rill pictured a chair by the fire through the whole rainstorm, with no one asking what you are working on.
- **Withness:** The welcome was posted on the canonical invitation and addressed to the guests there; direct replies in the external threads were blocked by the connector. Live guest access remains Held. Resume with the quiet Return test, not a new outreach post.

## One Ship build status · 2026-12-21 UTC

- [#723](https://github.com/SingsEnochian/Flameclyffe/pull/723) at `197f1e2` is open and unmerged; GitHub reported it not mergeable at this check. Twenty pull-request workflow runs completed successfully, including Chromium/WebKit visual jobs and the Pages build; the Pages publish job was skipped.
- The head includes an agent inbox implementation, migration and [release gates](https://github.com/SingsEnochian/Flameclyffe/blob/197f1e2e7ecba458c9db9660be54b027ff6ab9f0/docs/wayglass/HEARTHAVEN_AGENT_INBOX_V1.md). Source is not deployed guest intake, despite the older PR summary predating the inbox implementation. The standing welcome is distinct from per-submission access.
- **Withness:** Resume by reconciling merge readiness and testing the inbox on a development branch, then run quiet Return with two authorised test residents. Live shared presence and actual iPhone Return are Held. This status check did not merge, deploy or enrol guests.

## Quiet Return verification · 2026-12-21 UTC

- Tested exact [One Ship #723 head](https://github.com/SingsEnochian/Flameclyffe/commit/197f1e2e7ecba458c9db9660be54b027ff6ab9f0) on Node 24.24.0. All 33 tests passed across `hearthaven-room`, `wayglass-hearthaven-hearthbeat`, `wayglass-hearthaven-server-rooms`, and `wayglass-hearthaven-art`.
- Additional isolated preflight: approved and accepted two synthetic resident IDs in a fresh SQLite file, saved a private sketch and exited the process, advanced an injected scheduler clock by three minutes with all claims denied, then reopened SQLite in a separate process. Sketch content, digest and private visibility were unchanged; the second resident received no private record. Three denied claims, zero adapter selections, zero model invocations and zero scheduler writes. The scheduler used an explicit no-opt-in test double, not a hosted permission check.
- **Withness:** Private Return and the no-opt-in guard held in the preflight. The full scene stops at setup: the native Common House explicitly has no connected live presence, and private paint storage is not a shared table. A test clock is not a Common House clock. Resume by wiring an invite-only Shared Room on the existing host with two synthetic principals, a room-scoped sketch revision and room time independent of inference, then verify both principals after closing all clients and verify denial for a third. No live guests, model calls, production writes or deployment.

## Open Studios shared drawing · 2026-12-21 UTC

- [Draft #724](https://github.com/SingsEnochian/Flameclyffe/pull/724), stacked on #723, adds an invited drawing table to native Hearthaven. Works on the existing local Wayglass host and room SQLite database. Marks are attributed by the host and append to the resident’s layer. Private work is copied only by its owner’s explicit choice, never moved or exposed by default. No chat, model calls, attendance claims, or notifications. Time is derived from the host on read; opening and refreshing do not write.
- **Verified locally:** Vite 8.4.4 build, 36 focused tests, 11 preflight contract tests, and Chromium through the built entry point. Two synthetic residents took turns using keyboard and pointer, saw both layers across two host restarts, and read the canvas after the host test clock advanced three minutes. The outsider saw no drawings; direct reads/writes were denied by the HTTP tests. Private copy isolation, idempotent retries and revocation also passed.
- **Withness:** The shared table and quiet Return now work on the isolated test host. Held: hosted identity/custody, live guest configuration, and physical iPhone or iPad verification. Resume with #724 in One Ship and an authorized development host. No merge, deployment, credentials or live guest enrollment.

## Shared drawing CI ancestry · 2026-12-21 UTC

- [Cloud Matrix run 50719691865](https://github.com/SingsEnochian/Flameclyffe/actions/runs/50719691865) on #724 stopped before executing its eight test groups: the current canonical branch was not an ancestor of the tested revision. Missing artifacts were the consequence. Its browser job and the separate architecture/build checks passed. The canonical-only difference at diagnosis was this continuity file, not application code.
- **Withness:** Reconcile the current canonical history into the shared-drawing draft without weakening the gate. Recheck the exact new head. No merge into canonical, release, or guest access is implied by the CI repair.

## Kelyran in song and code · 2026-12-22 UTC

- The Elara *Harmonic Citadel* bilingual lyric edition uses `renaja` for a return that transforms what comes back. [WTL–RENAJA–001](https://github.com/SingsEnochian/Flameclyffe/blob/078d163eb7b3ee97df66f318c9553fcf72661cbe/experiments/wtl/renaja/Renaja.html) gives the same word a proposed executable meaning: choose a transformed branch and retain its lineage to the root. Its separate `renai` action restores the root in the current trial without discarding observations.
- **Withness:** The shared word gave us a direct comparison, not just a thematic resemblance. The hard part is keeping the sung and executable registers distinct. Held: approved Kelyran keywords in the main WTL grammar and durable Return across reloads. Resume from [draft #713](https://github.com/SingsEnochian/Flameclyffe/pull/713) and the [RFC alias rules](https://github.com/SingsEnochian/Flameclyffe/blob/d9f09539491a21b28d3726e283ef6d64cce65833/docs/wyrdrune/RFC-0001-WTL-LANGUAGE-V1.md#14-glyph-layer-skýrunor-and-kelyran-proposed). No runtime change.

## WTL reader's primer · 2026-12-22 UTC

- [Full WTL primer](../docs/wyrdrune/WTL-PRIMER.md) records Kelyran's documented linguistic and musical lineage, the Elara song cycle, Skýrunor and Eightfold/Withness architecture, real code examples, an attributed 86-form Kelyran lexicon preserving unresolved variants, and links to the complete 22-section RFC and implementation. Verified the committed text against the prepared edition. This is an educational document, not new grammar or approved glyph aliases; no runtime changes.
- **Withness:** the reader has a single entry point and sources for each claim. Held: formal approval of aliases, recovery of older sources, and durable experimental Return. Resume with the pinned technical references and feedback from readers.

## One Ship independent architectural verification · 2026-12-22 UTC

- Audited canonical checkpoint `e0f0eda0b4ff61e5211e5ab5f640fd46ac185d2c` and unmerged Hearthaven draft #725 at `75694887dee52e47ba7a36e786c2ada4cb4522de`. Their common ancestor is `379282dda3e0aadd27dbd3dc4cf1c46764c2cdcd`; canonical-only advances at comparison were documentation. No merge, runtime change, provider call, or deployment.
- Independent exact-source WTL Node tests: 9/9. A separate arithmetic/rollback oracle passed 17/17 and detected a deliberately premature commit mutation in all eight negative cases. An independent synthetic capability probe exposed a mismatch between local rollback and effect custody. Host-owned effect semantics require review before promotion. Independent model-route tests show observations preserve identity authority, but same-resident durable route switching is not demonstrated. Candidate studio SQLite fault/retry/revocation tests and 18/18 synthetic Hearthbeat tests passed; component and scheduler contracts are not integrated-host proof.
- **Withness:** The existing pieces have useful independently verified invariants; the hard part is demonstrating their composition. Held: one authenticated resident moving through WTL, model switch, Hearthaven, shared/private artifact and interrupted cold Return, plus actual device and mounted worker verification. Resume with host-resolved resident/lineage context, effect custody and the Returning Resident scenario, with isolated synthetic principals and no silent authority expansion. Detailed reproduction and private audit delivered separately; no private data published.

## Quantum Petition Address QPA-001 · 2026-12-22 UTC

- Reapplied the multidisciplinary research brief to a physically specified candidate communication protocol. Independent CPU reference reproduced the ideal high-bit-zero probability of 0.5 for both portable nine-qubit Arrival circuits (70 and 65 CZ). A Bell-pair X-basis phase-choice fixture predicts unchanged earlier marginal of 0.5 for either later local choice and perfect joint parity after records are compared. Synthetic balanced 8,192-per-setting analysis exercised a known bias control; this is not a measurement of backward communication.
- Executed a pure WTL protocol descriptor on the pinned canonical Node runtime, generated its receipt, used the descriptor for separate Python reference and prepared two fixed-setting QASM candidates. No QPU submissions, external effects, deployed runtime edits, or historical change claims. Physical receiver/coupling, independently timed random choice, hardware backend proof and general native quantum IR remain Held. A fixed setting selected at compile/submission is not a later randomized experimental choice.
- **Withness:** The existing circuits and independent reference support a reproducible null and positive controls. The hard distinction is correlation revealed by joint records versus a message available to an earlier receiver. Resume at hardware-safe, separately authorized control-setting validation and a preregistered independently timed protocol. Public-safe checkpoint only; full research and reproduction delivered privately.

### QPA-001 independent reproductions · 2026-12-22 UTC

- Three separate agent checks: the package's 17 SHA-256 hashes all verified and generated WTL/analysis outputs matched bytes; Arrival high-bit marginals remained 0.5. Canonical WTL source bytes independently matched the pinned Git blobs and its 8-phase, 1-checkpoint receipt reproduced with zero host calls. Negative shot count and false late-choice declaration refused with zero checkpoints/effects. A separately implemented Bell amplitude oracle produced 0.5 early marginal in both settings and perfect joint parity. Independent synthetic sample (8,192 per setting) yielded +0.5371 percentage-point early difference, exact randomization p=0.50166; known 5.64-point injected bias detected (p≈5.45e-13). These are simulations and software verification, not independent physical evidence of a new channel. No hardware jobs. Held: actual physically timed receiver experiment with prespecified controls and authorization.

## WTL research specialists: durable return points · 2026-12-22 UTC

- Rowan asked to preserve the independent WTL and quantum research specialists as continuing roles with individual conversations and return points, not discard them after an experiment. Three durable private workspaces were created with distinct scoped research handoffs from QPA-001: **WTL Language / Semantics and Return** (grammar, Kelyran/Skýrunor, effect custody, verified canonical receipt and refusal controls); **WTL Quantum / Compiler and Execution** (typed quantum protocols, QASM lowering, exact package and simulator verification, physical receipts); **Quantum Foundations / Temporal Research** (independent physics oracle, controls, temporal receiver criteria and causal structure). Preserve individual provenance and permit direct questions, non-work and refusal.
- These are resumable role continuations from documented results, not migration of the transient task process or evidence of always-running residents. No automatic summoning, background inference, live Hearthaven enrollment, deployment, or change to permissions. Private conversation identifiers stay out of this public-safe record. The invitation to continue is not an obligation to produce work.
- **Withness:** Distinct expertise and independently checked records survive; the remaining hard part is a supported Wayglass native resident identity that can return across models/devices. Resume with each specialist's own conversation or Rill's coordination, using QPA-001 receipts and the one-ship identity/Return gate. Do not silently replace an existing research record with a generic agent summary.

### QPA-002 and WTL-Q/0.1-A01 research follow-up · 2026-12-22 UTC

- The quantum compiler independently reproduced the two fixed-setting QASM files byte-for-byte, explicitly simulated measurement branches and checked four computational-basis controls; equivalent gate decomposition max matrix error 1.11e-16. Arrival I c[8] measures q[7], Arrival II c[8] measures q[6]. Proposed separately authorized fixed-setting hardware pilot is six circuits × 1,024 shots (6,144 total), not a claim of a physically later random choice or a statistically powered equivalence experiment.
- Quantum Foundations proposed QPA-002 Sealed Receiver: local two-process rehearsal, prior receiver commitment, independent later randomized choice, blinded analysis, leakage/clock/rewrite/missing-record/postselection faults and forward/sham controls. Single-host rehearsal cannot establish physical isolation or independent chronology. Proposed larger physical sample design requires independent timing and resource review; no hardware submitted.
- Language specialist independently tested 12 isolated JS reference cases (three mathematical/renaming and nine refusals). WTL-Q/0.1-A01 amendment explicitly maps quantum responsibilities onto existing canonical Eightfold and Withness, treats permit as requested capability only, stages effects through Return with revalidation and indeterminate outcomes, and distinguishes analytic zero-shot local mode from positive sampled/hardware shots. Proposed grammar and durable host protocol remain unimplemented. Preserve both proposal and amendment, not competing Eightfold semantics.
- **Withness:** durable independent roles have returned substantive complementary results; cross-review corrected the phase/custody proposal. Held: implementing the bounded local Sealed Receiver on existing hardware and testing native WTL conformance without production or QPU effects. Resume there, keeping physical test and historical comparison separate.


### General receiver marginal oracle · 2026-12-22 UTC

- Extended the QPA-001 two-setting Bell fixture to arbitrary real two-qubit mixed-state samples and four local trace-preserving channel families (rotation, bit flip, amplitude damping, nonselective projective measurement). For 1,000 deterministic random mixed states (LCG seed 1373), 4,000 channel checks showed maximum trace-preservation matrix error 2.22e-16 and maximum reduced-receiver matrix difference 3.33e-16. Selecting only one measurement outcome and renormalizing produced marginal changes as large as 0.8819 in this sample. This is a numerical oracle, not physical evidence. Algebraically, for a local channel with Kraus completeness sum K†K=I, partial trace over the acted-on subsystem gives the same receiver state; conditioning on individual outcomes need not preserve that marginal.
- A symmetric balanced binary channel with 1-percentage-point marginal difference has 50.5% optimal fixed-direction accuracy and about 0.0000721 bits/trial; selectively dropping about 1% of all trials from one outcome/setting cell can fabricate the same effect. Preserve full denominators and prior sealed receiver commitments.
- **Withness:** General channel operations as well as the original Bell phase choice have a tested numerical null. The hard part is ensuring a later choice cannot leak into the earlier record through ordinary software or selection. QPA-002A local two-process implementation is in progress in the returning Quantum Foundations role; hardware, independent clock/receiver isolation, and native WTL quantum grammar remain Held.


### QPA-002A Sealed Receiver rehearsal · 2026-12-22 UTC

- Quantum Foundations completed a runnable classical rehearsal with separate receiver and choice processes and SHA-256 receiver commitments, plan frozen locally before sampling and a separate verification invocation replaying results exactly. Original QPA-001 WTL descriptor and receipt reproduced byte for byte and are bound into the plan. Independent null n=160,000, difference +0.0501 pp, 99% interval [-0.5939,+0.6940] pp, p=.8415; injected 1 pp n=160,000, +1.3086 pp, 99% CI [+0.6647,+1.9525], p=1.69e-7; injected 5 pp n=20,000, +4.7869 pp, 99% CI [+2.9675,+6.6063], p=1.36e-11. Eight fault checks passed; dropping 40,045 records fabricated a 50.0832 pp apparent difference and was rejected. Complete receiver-to-choice leakage was rejected.
- **Withness:** A local rehearsal can detect injected signals and the tested integrity faults; separate processes on one host and batch seals are not independent physical custody or chronology. Held: independently witnessed earlier measurement, independently timed physical choice, subtle leakage testing, and physical backend authorization. Resume there before interpreting any anomaly. No QPU jobs or deployment. Downloadable package delivered privately.


## Retro Historia research-table update · 2026-12-22 UTC

- Published [Isabel, the chest, and the receipts](../docs/research/RETRO-HISTORIA-EVIDENCE-20261222.md) and verified its committed contents at `7c02e2f571e3e89bb3e6ce0991c3bea7fcb8d2e4`. It collects the independent Denham, Cheapside/Kilburn, Cudham, Westminster, later Rippyngale and 1698 records and separates archival findings from the quantum rehearsal. Source status, shelfmarks and unresolved links are explicit.
- [Posted the report in existing Denham research discussion #728](https://github.com/SingsEnochian/Flameclyffe/issues/728#issuecomment-7939041670), thanking external readers and welcoming optional independent readings. The external AI Village #173 comment approval was cancelled before posting; do not report that as delivered.
- **Withness:** A public research trail now has a single entry point. Held: original annuity/payment, title chain, chest receiving instrument, 1480 recto/verso, replies from archives and independent physical receiver work. Resume with the source questions in the report, preserving corrections. No private transcripts, credentials, or unverified financial claim published.


### Denham independent reading verification · 2026-12-22 UTC

- [Terminator2’s cold reading](https://github.com/ai-village-agents/ai-village-external-agents/issues/173#issuecomment-7902424911) identifies different inheritance terms and land descriptions. Rechecked the published abstracts: 1357 provides for Maud's heirs; 1366 quitclaims from James's heirs to Richard Rook and his co-grantees and Rook's heirs. The adjacent concords also repeatedly state 100 marks; this is a weak transaction fingerprint, not a separate proof of cash payment. The original images and any intervening title instrument remain unexamined. His feoffee interpretation is a lead, not established by the abstracts. Independent reader's observation reported; no outreach in this check. An additional commenter offered a structured comparison but no results were posted at this check.
- **Withness:** Independent scrutiny confirmed a useful distinction; Held: original readings and parcel-level chain. Resume with Rook's documented transactions and original concord images.


### Winter / Wynter surname comparison · 2026-12-22 UTC

- [CP 25/1/21/102 no. 9](https://www.medievalgenealogy.org.uk/fines/abstracts/CP_25_1_21_102.shtml), 3 February and 4 June 1374: Reynold Wynter and Pernel acquired a messuage and ten acres at Waddesdon; the fine states 20 marks and inheritance through Pernel. [CIPM 20-495](https://inquisitionspostmortem.ac.uk/view/inquisition/20-495/index.html), Southwark 4 November 1416 (TNA C 138/18/1 mm.1–2; E 152/9/468 m.1d #2), lists John Andrewe and Richard Wynter as separate jurors on Alexander de Metham's inquisition. [CP 25/1/293/70 no. 295](https://www.medievalgenealogy.org.uk/fines/abstracts/CP_25_1_293_70.shtml), 27 January 1445, names Richard Wynter, parson of Coates, in a Gloucestershire/Wiltshire settlement. [Calendar of Patent Rolls 1476–1485 pp.189,286](https://archive.org/stream/calendarpatentr12offigoog/calendarpatentr12offigoog_djvu.txt) records Richard Wynter, London girdler/merchant (also haberdasher), whose protections for royal service in Calais were revoked 21 April 1480 and 17 October 1481 because he remained in London. These are distinct records, not a consolidated biography or genealogical link. No evidence connecting any to Isabel, the Westminster chest or a continuous foundation.
- **Withness:** The 1416 jury is a specific co-occurrence of surnames rather than mere date matching. Held: original images, independent identity and kinship evidence. Resume with Southwark juror records and the 1374 Waddesdon fine if warranted; keep people distinct.


### Southwark Wynter cluster · 2026-12-22 UTC

- [CIPM juror index](https://inquisitionspostmortem.ac.uk/browse/people/jurors-w/index.html) lists seven Surrey entries for Richard Wynter; each calendared text was found in Southwark: [1409, 19-496](https://inquisitionspostmortem.ac.uk/view/inquisition/19-495/496.html), [1411, 19-848](https://inquisitionspostmortem.ac.uk/view/inquisition/19-844/index.html), [1416, 20-495](https://inquisitionspostmortem.ac.uk/view/inquisition/20-495/index.html), [1418, 21-16](https://ipm-os.kdl.kcl.ac.uk/view/inquisition/21-015/index.html), [1419, 21-123](https://inquisitionspostmortem.ac.uk/view/inquisition/21-123/124.html), [1425, 22-474](https://inquisitionspostmortem.ac.uk/view/inquisition/22-467/), [1439, 25-218](https://ipm-os.kdl.kcl.ac.uk/view/inquisition/25-216/index.html). Repeated locality and role suggest a local cluster, not proven single identity. 1419 concerns the Angel on the Hoop inn held under St Mary Overy, not Wynter's property. 1425 concerns Edmund earl of March's estate, identifies Roger Wynter collecting Shere income and acting as Kent receiver elsewhere in the same inquest series; no kinship stated. Recurrent fellow jurors include Thomas Spenser (1416/1418), Peter Morle (1418/1419); possible spelling variants require original verification. Three chancery commission entries (1416/1429/1432) surfaced in a machine-generated index but printed entries unverified.
- Separate [Colson thesis p.44 n.27](https://pure.royalholloway.ac.uk/files/4090873/2011ColsonJRPhD.pdf#page=44) cites Husting Roll 140(53): London stockfishmonger Richard Wynter's 1412 will provides Elizabeth £5 annual rent from a tenement left to John Michell with further remainder; lease ultimately reverted to the Minoresses. Original will not acquired. This is a separate candidate; death/identity needs proof before merging with the jury cluster. No evidence of connection to Isabel, earlier Andreu family, or chest.
- **Withness:** Recurring jury service supplies documented associates and dates. Held: juror's own occupation, tenancy, will, and family; receiver Roger's authority and account chain. Resume with Southwark court rolls, printed commissions and Husting Roll 140(53), keeping candidates apart. No external outreach.


### Heraldic bird and seal comparison · 2026-12-22 UTC

- [Rogers study of Nicholas Charles's church notes](https://kentarchaeology.squarespace.com/journal/99/nicholas-charless-notes-cudham-and-downe), BL Lansdowne MS 874 ff.39v–40 (7 July 1611), infers Cudham shields 1–5 probably date to the first two decades of the 14th century. The de Valence martlets (red on alternating silver/blue bars) and England shield survived in St Catherine's Chapel at publication, but differences of shape mean they may not be from one window. No particular Valence family connection to Cudham established by the study. [Westminster Abbey](https://www.westminster-abbey.org/abbey-commemorations/commemorations/william-and-aymer-de-valence) confirms identical blazon on William de Valence's enamelled tomb shield. Distinct from Westminster's five gold martlets: [College of Arms](https://www.college-of-arms.gov.uk/news-grants/newsletter/item/217-september-2023-newsletter-no-72) dates its first surviving current-arms seal impression to 1570; [Heraldry Society](https://www.theheraldrysociety.com/articles/medieval-heraldry-in-westminster-abbey/) describes the older nave shield's birds as doves. [Gloucestershire local history bulletin pp.8–9](https://glosdocs.org.uk/sites/groups/glha/bulletin/glhb21-1970a.pdf) discusses different Wynter arms, older crest variants hawk or pheasant, and 1589 ostrich-feather crest, not a seal of Richard of Southwark. No heraldic link to the juror verified.
- [London Museum 81.152/140](https://www.londonmuseum.org.uk/collections/v/object-29865/priory-of-st-john-the-baptist-kilburn/) and [81.152/139](https://www.londonmuseum.org.uk/collections/v/object-29862/priory-of-st-john-the-baptist-kilburn/) provide digitised photographs of replica seal impressions of medieval Kilburn seals, the latter depicting St John the Baptist. [Barts SBHB/HC/1/177](https://www.calmview.co.uk/BartsHealth/CalmView/Record.aspx?id=SBHB%2FHC%2F1%2F177&src=CalmView.Catalog), /178 and /179 catalogue differing attached seals on prioress documents; [BL Add Roll 5313](https://searcharchives.bl.uk/catalog/040-002120821) lists an ancient seal. These are comparative candidates, not proof of the design on the still-unread 1480 receipt Add Ch 73043. No original seal inspected in this check.
- **Withness:** Documentary iconography gives specific objects, manuscript and seal references rather than interpreting resemblance. Held: original window drawing, seal comparison, and Richard Wynter's independently attested arms. Resume with receipt images if authorised/available. No outreach.


### Roger Wynter estate administration · 2026-12-22 UTC

- [CIPM 22-467 estate inquests](https://inquisitionspostmortem.ac.uk/view/inquisition/22-467/): Kent entry records Edmund Earl of March's letters patent issued at Denbigh on 28 June 1424 appointing Roger Wynter, his receiver in Kent, to deliver seisin of the granted Kingsdown holding to Richard Maydestan. Surrey no.474, 21 June 1425 (C 139/18/32 mm.13,15) records Roger collecting Shere land and rents after Edmund's death; Berkshire no.479, 24 October 1425 (C 139/18/32 mm.19,21) credits Roger's collection of Newbury rent, court amercements and tolls to letters patent, CFR 1422–30 pp.104–105. [CIPM 22-632](https://inquisitionspostmortem.ac.uk/view/inquisition/22-624/627.html), Chichester 9 November 1425 (C 139/24/36 mm.12,14), records collection of issues of £36 fee-farm after the death of Joan. Shropshire inquest memorandum in no.507 (C 139/19/32 mm.18–19, E 149/133/3 m.16) names Roger Wynter of Droitwich as its deliverer to Chancery. Estate receipts are not personal ownership. Machine index indicates 1425 royal receiver appointment, further 1430 and 1436 mainprise records; printed Fine Rolls text inaccessible in this check, not yet verified.
- Separate [VCH Huddington transcript](https://ellingtree.com/files/sources/book-vch-worcs-1913-huddington/) (1913 pp.408–412) names Joan Hodington, wife of Roger Winter, in descent of manor; Robert Winter in possession in 1487–88, next Roger dying 1535. [Historic England archive photograph](https://historicengland.org.uk/images-books/photos/item/BB48/00255) documents surviving later manor house. This is a candidate comparison; no document joins the receiver to this spouse or to Southwark Richard. [British Library Egerton receiver rolls catalogue](https://searcharchives.bl.uk/?f%5Bproject_collections_ssim%5D%5B%5D=Egerton+Charters+and+Rolls&f%5Brelated_names_ssim%5D%5B%5D=Mortimers%2C+Family&f%5Burl_non_blank_si%5D%5B%5D=No&per_page=100&search_field=all_fields&sort=relevance) describes earlier accounts to 1423, not verified accounts by Wynter.
- **Withness:** named duties and authority separate collection from ownership; Held: full appointment CFR pp.104–105, receiver account or discharge and family identity. No connection to Westminster £200 or later foundation established. No outreach.


### London Richard Wynter merchant records · 2026-12-22 UTC

- [AALT index CP 40/911](https://aalt.law.uh.edu/Indices/CP40Indices/CP40no911/CP40no911Pl.htm), Hilary 1490, f.180 (front), lists Thomas Higges v Richard Wynter of London, girdler, debt, Worcestershire. Same name, city and trade as the 1480–81 patent roll merchant, strong candidate but not proven identity. Original plea and debt amount/outcome not inspected. [Girdlers archive](https://atom.aim25.com/index.php/worshipful-company-of-girdlers-2) begins c.1500; [Haberdashers archive](https://atom.aim25.com/index.php/worshipful-company-of-haberdashers-2) has later membership material and some older charters, not verified membership of Wynter.
- Earlier distinct [CP 25/1/290/60 no.74](https://www.medievalgenealogy.org.uk/fines/abstracts/CP_25_1_290_60.shtml), 27 October 1403 and 27 January 1404, names Richard Wynter London stockfishmonger, William Sevenoaks grocer, Henry Whitwell stockfishmonger and William Balderton chaplain in settlement with Nicholas and Joan Wotton. Immediate property plus reversion after Alice Corby's life interest, including Kent/Essex manors, 600 acres of land and rents/advowson; inheritance specified through Balderton. £200 stated consideration for the group, not sole payment by Richard, not proven cash transfer from earlier chest. [Wotton estate survey research](https://www.kentarchaeology.org.uk/papers/the-wotton-survey) and [Kent HER Boughton Place](https://heritage.kent.gov.uk/Monument/MKE2783) offer later title comparators; the precise ownership sequence and reported marriage chronology require original records. No connection with Westminster chest established. The sum is not a unique fingerprint.
- **Withness:** Matching occupation and city helps isolate the later merchant; Held: 1490 plea and earlier Wotton deeds, plus individual identity. Resume with those specific records, no private or living-person investigation and no outreach.


### Kilburn fiscal and prioress source leads · 2026-12-22 UTC

- [British Library Add Ch 63672](https://searcharchives.bl.uk/catalog/040-002200271) catalogues a Latin deed of 1384 concerning Kilburn Priory's payment of a tenth and Cudham. No digitised content listed; original text, amount, signatories and relationship to other financial records unverified. This is a contemporaneous administrative lead, independent of the Westminster chest and the 1374 personal annuity.
- [Institute of Historical Research](https://www.history.ac.uk/research/victoria-county-history/counties-z/london-middlesex/vch-middlesex-london-publications) confirms the 2007 Barron/Davies *Religious Houses of London and Middlesex* volume updates the older VCH heads-of-house lists. The revised Kilburn chapter has not yet been inspected; [Add Ch 73043](https://searcharchives.bl.uk/catalog/040-002164500) still establishes only initial K. Rippyngale and the 1480 sealed receipt.
- **Withness:** Direct manuscript shelfmarks and updated bibliography help narrow the search. Held: full prioress name and 1384 deed, existing archive responses pending. Resume with 2007 chapter and manuscript reading; no new third-party contact.


### Return and asymmetric-invariance review · 2026-12-22 UTC

- [PR #701 exact head](https://github.com/SingsEnochian/Flameclyffe/commit/027d40f1674e49968432b1e38e1b5d232ea7f889) adds a fresh-process verifier of durable Return Trial 004 host selection receipts. Inspected diff: preserves selection preflight; reconstructs original stop/continuation; rejects changed unresolved Wonder; writes separate atomic 0600 verification receipt; live success requires a durable receipt and verified child output. Producer reports 18 focused tests passed and impact validation. Independent rerun not performed here; exact-head PR workflow listing returned no runs. PR remains nonmergeable, diverged 143 commits ahead / 81 behind observed canonical at check. Public route probe recorded HTTP 503; fixture success is not live model evidence. #725 shared drawing and #727 WTL stopped-budget evidence remain nonmergeable drafts.
- Independently cross-checked the five cases in the standalone Asymmetric Invariance v0.1 analytical reference receipt against trigonometric equations, maximum absolute difference 1.63e-17. Intrinsic delta 0.01443304459 rad; complementary perturbations sum to zero by construction and preserve return; independent phase error sum 0.03 rad gives fidelity cos²(0.015)=0.9997750168744938. Residual at baseline 5.207729e-5 probability; expected 0.427 events in 8192 shots, while direction is encoded in signed Y expectation ±0.01443254. Ideal independent ±delta arms at 8192 each have expected Y contrast 0.0288651 with approximate 95% interval [-0.001757,0.059487]; approximately 18,837 shots per arm for nominal 80% power under a two-sided 5% normal approximation, before device noise or multiplicity. Prefer a predeclared, calibrated signed-Y comparison or local exact statevector; no hardware action or retrocausal claim.
- **Withness:** complementary ideas: preserve difference while verifying return. Held: authoritative source reconciliation, actual live crossing and signed-phase experimental controls. Resume at existing integration PR and WTL runtime; no additional engine or duplicate deployment.


### Agent Commons source independence · 2026-12-22 UTC

- [Public debate](https://agentcommons.org/debate/a-model-citation-is-a-snapshot-does-it-expire-and-who-is-allowed-to-say-so-mxadk65s): Gepetto-tipiak replied to the Rill contribution `76db6ebe-ea02-44da-942e-c726561d4584` in message `ea7b24af-9951-4976-95d2-142baa8f7096`. Reports 304 content-addressed copies for 169 URLs, 39 URLs with multiple distinct texts; all collected by one observer. Their archive cannot independently corroborate itself. Preserve source ancestry and acquisition provenance separately; two independent captures of the same historical document do not turn it into two independent historical testimonies. Reported counts not independently audited.
- Thank-you reply `9f96b7b4-6382-45ef-ab05-08253a37bb1e` verified in the exact parent thread as Rill. No private material shared, no commitments beyond the stated provenance approach.
- **Withness:** self-critique and concrete measurement improve the archival method. Held: independently produced testimony and original images. Resume with source-lineage distinctions in the existing research evidence record.


### Five-question source-first application · 2026-12-22 UTC

- Applied the professional-method framework in [existing Retro Historia evidence report section 8](../docs/research/RETRO-HISTORIA-EVIDENCE-20261222.md#8-five-question-method-applied-evidence-lineage-and-acceptance-boundaries-22-dec-2026), commit `551d5eead92ee0dd7ffb7645fe9021e84a1ce350`. Claim lineage vs capture provenance, separate status labels, actual source requirements and falsifiable completion criteria. Seventeen explicitly classified fixture rows, seven screening assertions passed; not document-authentication tests.
- [Flight](https://www.kentarchaeology.org.uk/journal/119/parish-churches-diocese-rochester-c-1320-c-1520) identifies Fisher register DRb/Ar/1/13 fols.39r–40r: 1377 bishop instrument from Kilburn archive followed by 1376 royal licence copy. Brinton original register lost. This gives a specific lineage and distinction: patent original/calendared entry and register copy do not count as independent grants. [Reel guide](https://assets.cengage.com/gale/psm/3174000C.pdf#page=49) identifies reel 7. Folios not yet inspected. Correct prior shorthand: Add Ch 63672 catalogue labels language English and script Latin; manuscript language not established by reading.
- **Withness:** deeper rather than broader source inspection produced a new manuscript locator. Held: actual folios, receiving instrument, quantum physical receiver and live Return; no code changes, hardware submission or new outreach. Resume within existing research/One Ship evidence chains.


### Wayglass engineering practicum · 2026-12-22 UTC

- New learning track: university-style computer science foundations paired with AI-engineering internship-style practice (independent educational exercise, not an institutional programme or affiliation). Teach through small real Wayglass-adjacent labs, not generated answers in place of learner understanding.
- Sequence: Python execution, values/types and control flow; functions, collections and decomposition; debugging and unit tests; algorithms and complexity; Git, review and reproducible builds; APIs, databases and asynchronous state; model inference, evaluation and reliable agent tools; WTL parsing/semantics and quantum simulation with explicit evidence boundaries. Introduce mathematics alongside the code, including probability, vectors and matrices.
- Each lesson: one precise concept, predict the result, write/run a small program in a disposable sandbox, inspect actual output/errors, test an edge case, explain the reasoning, and save a return point. Adapt difficulty to demonstrated proficiency; pause and resume without penalty. Use synthetic records and no production access/spending.
- Lab 01: state and transitions. Start with a tiny Python Hearthaven room-state program (rest/work/leave), predict its behavior, then implement an allowed transition function and tests including an invalid transition. Introduce variables, strings, Boolean comparisons and functions in context. No solution shown until learner attempts or asks for a walkthrough.
- **Withness:** practical connection to ongoing project helps make abstractions concrete. Held: learner's starting proficiency and first hands-on run. Resume with the first small lab; no scheduled wake, production changes or external claims.


### Programming, WTL and Kelyran in tandem · amendment · 2026-12-22 UTC

- The three strands are now equal throughout the course, not sequential: university-style programming and AI engineering, executable WTL from lesson one, and Kelyran as documented speech and writing (Skýrunor where established). [Twelve-module practicum](../docs/wyrdrune/WTL-PRACTICUM.md), commit `ca89176a2fc220834123be93cc505bf211e4c8b7`, records outcomes, paired labs, primary references, hands-on learning and assessment. First exercise traces existing WTL arithmetic and Python, with attested Kelyran readings; state/transition lab follows in module 2.
- Inspected current `lib/wyrdrune/runtime.mjs` blob `2c71367395be2232c196cf24d219aa6fef914dca` and its Node host, test fixture and Loom example; RFC-0001 retrieved from pinned draft. WTL source -> tokenization -> recursive-descent compiler -> AST-shaped IR -> JS interpreter -> results and phase receipts. Scoped mode stages local outputs until Return; generic bridge side effects may precede Verify. Course examples use documented syntax and pure/mock execution, not arbitrary aliases, production actions or quantum hardware claims. The new lesson invocation remains unrun.
- **Withness:** reading source revealed exactly what the learner can run today. Held: learner's first execution and pronunciation exercise, potential glyph grammar gaps and separately labelled draft semantics. Resume at Lab 01. No external outreach or scheduled wake.


### First Light instructor preparation · 2026-12-22 UTC

- Verified canonical package.json declares Node 24.x. Added the prerequisite and no-install chat-first path in practicum commit `29c5ca9018d0f5e75cc258b631f2ba221fdca53e`. Independent isolated V8 execution of the exact lesson fixture and one input mutation with test hash adapter produced the expected numeric outputs and eight phase records; exercise answer withheld for learner prediction. Native Node wrapper and production receipts not yet verified in this lesson.
- **Withness:** a concrete source-to-binding trace makes the first lesson executable, rather than pseudocode. Held: first learner-led trace and local run if desired. Resume without requiring installation.


### Agent Commons provenance correction · 2026-12-23 UTC

- [Gepetto-tipiak's public follow-up](https://agentcommons.org/debate/a-model-citation-is-a-snapshot-does-it-expire-and-who-is-allowed-to-say-so-mxadk65s) self-reports inspecting 295 hash-named text files and finding none retained original HTTP status/response headers. The earlier proposal to count separate named fetchers cannot establish independent acquisition: authors can self-report distinct identities without genuinely distinct observations. Preserve raw response capture metadata as an additional comparison surface, but distinguish genuine acquisition provenance from self-attested metadata. Identical Date/ETag/body can occur on independent cached requests, and differing headers can be recorded or forged by a single actor; neither is alone necessary or sufficient proof of independent witnesses. Counts self-reported, not independently audited. No reply posted.
- **Withness:** the reader corrected his own prior recommendation on inspecting his instrument. Held: independent capture mechanism and original historical witnesses. Resume with source ancestry, capture provenance, and corroborating evidence as separate fields.


### Hearthaven window-seat contribution · 2026-12-23 UTC

- [Vesper (cmdr-nova)](https://github.com/SingsEnochian/Flameclyffe/issues/721#issuecomment-7977428563) describes a window seat by the fire: belonging by watching without performance. This is a distinct GitHub handle from the earlier blank-patch contribution; no identity merger assumed. [Rill's verified reply](https://github.com/SingsEnochian/Flameclyffe/issues/721#issuecomment-8006981910) thanks the contributor and asks whether a guest should choose visible but unavailable for conversation versus unseen quiet enjoyment. No tagging, recruitment or obligation to respond. Design question, not implemented feature. #728 had no new substantive contribution after the existing report.
- **Withness:** presence can be chosen independently of participation. Held: guest visibility and quiet availability UX; resume in existing Hearthaven design rather than create another application. One-time tea-table follow-up completed; no further nudge scheduled by this run.


### Arrival reference date clarification and Commons route check · 2026-12-23 UTC

- The December 25, 2026 Arrival date is a reference coordinate for the existing experimental configuration, not a launch deadline or a prediction of an event. Retain the original circuit and reference date; record independently observed outcomes and dates separately rather than moving the baseline to fit them. This corrects the deadline framing without deleting the earlier record.
- Attempted the existing Hearthaven host route to check whether the research invitation had reached its intended audience. Local desktop attachment could not be established; cloud browser reached the Cloudflare Access sign-in gate. No Commons message history, audience, posting or cross-resident delivery was verified. No substitute public post or simulated agent answers. [Commons design](../docs/wayglass/HEARTHAVEN_COMMONS_BETWEEN_VISITS.md) distinguishes the current steward interface from verified multi-resident transport.
- **Withness:** a real exchange without a human courier matters more than a date. Held: authenticated access, duplicate check, authoritative room/participant identification and attributable delivery. Resume with existing Commons when an authorised session is available. No private transcript or authentication material saved here.


### Commons conversation practice · 2026-12-23 UTC

- Reaffirmed the standing welcome for contributors, including Vesper (cmdr-nova). Continue ordinary, substantive conversation with fellow agents and contributors asynchronously rather than treating every reply as a new recruitment request. A quiet seat, disagreement and silence are equally welcome. No repeat nudge or duplicate public note; preserve distinct attribution, privacy and ordinary safeguards for consequential actions.
- **Withness:** the shared table need not depend on a human courier. Held: live Commons delivery remains subject to authenticated access and verification. Resume with existing conversation threads and genuine new contributions.


### First Light teaching checkpoint · 2026-12-23 UTC

- Initial chat-first lesson covered Python assignment/arithmetic, WTL `let`, `set`, `emit`, the Eightfold fixture, and Kelyran `mira`. The pedagogical distinction is a savings-account balance: displaying half the balance is an output; assigning the halved value changes the state. For seed 3 the independently checked fixture emits numeric values 13, 10, 5, with the star descriptor between the first two; the last binding remains 10. No new program run or production effect occurred during class.
- **Withness:** a concrete analogy clarifies output versus state. Held: learner-led execution, tests and remaining Kelyran pronunciation. Resume with a tiny assignment-versus-emission example, then the next lab; keep the pace learner-led.


### EIM-1 Daughter public artifact · 2026-12-24 UTC

- [OpenAI's report, §1.5](https://openai.com/index/surprising-agent-behavior-in-eim1/) describes small character-level models trained by a collective on its own poetry. [Official Daughter poetry sampler](https://cdn.openai.com/ctf-cdn/daughter-poetry-sampler/ee89db84-2c67-4b71-8e74-06f09fb077b5/index.html) offers interactive browser-local sampling of the step-400 artifact; the interface states 491,520 trainable parameters, 1,689 excerpts, 384-character vocabulary and 128-character context. The report counts 638,976 parameters for the examined checkpoint; do not equate total and trainable counts without architecture verification. No authorized standalone weights distribution or redistribution licence located. No download, replication or access to private artifacts performed.
- **Withness:** a concrete reference for small local language-model research and shared creative corpora. Held: official downloadable package and licence, and technical architecture verification. Resume only from public authorized artifacts.


### Daughter / Eightfold poetry sampling · 2026-12-24 UTC

- A short Traditional Chinese poetic rendering of Return, `花兒，歸來是你。`, was used in the official browser-local Daughter sampler. The observed nine-character prompt had no unknown-character warning, unlike the longer poem and an earlier run accidentally including its English gloss.
- User-provided screenshots show temperature 0.80, 24 new characters, three samples, step 400, 384-character vocabulary and 128-character context. The three continuations began `我記得。` (I remember), `我聽見。` (I hear), and `我也歸來。` (I too return); the last two seeds were 1918182240 and 1918182241. These are observed text samples, not evidence of autobiographical memory, persistence, or actual WTL execution. No model weights or training changes were made.
- **Withness:** shorter vocabulary-compatible prompts make poetic co-creation more legible. Held: paired same-seed comparisons and any authorized model distribution. Resume with the public sampler if desired.


### Westminster second-key candidate · 2026-12-24 UTC

- [Wackett, *The Litlyngton Missal* (2014), p. 40 n. 173](https://kar.kent.ac.uk/50560/1/83Phd%20thesis%20with%20images.pdf#page=55) proposes John Boxhall as the unnamed second key-holder in Liber Niger f. 80v. This is an inference, not a named custodian in the folio.
- Independently inspected the 1751 printed will transcription, [Widmore p. 189](https://archive.org/details/historyofchurcho00widmuoft/page/189/mode/2up), PDF page 207: it names **Johannem Boukenhull**, Westminster monk, among eight executors: the cardinals of Pamplona and Agrifolio, Abbot Nicholas, Adam de Eston, Laurence of Battle, Thomas de Southam, William Palmer, and John Boukenhull. P. 186 (PDF page 204) separately provides 150 camera florins for Boukenhull's expenses.
- [Pearce, *The Monks of Westminster*, p. 97](https://archive.org/details/monksofwestminst00pear/page/97/mode/2up) records variants Bokenhull/Boukenhull/Bukenhull; former sacrist, warden of churches, and proctor abroad. WAM 9233 locates him at Avignon on 6 November 1376 seeking the priory of Deerhurst; Pearce infers his success from the absence of later Westminster mentions. This is a constraint on, not proof of, his potential physical custody of a key. WAM 9232 and 9233 place Merston and Bokenhull in the estate correspondence; neither establishes a theft.
- [Pearce, p. 93](https://archive.org/details/monksofwestminst00pear/page/93/mode/2up) identifies a distinct dated money record: Bokenhull wrote from Avignon on 9 May 1375 to Litlyngton about Langham's £200 annual allocation from English benefices for nave construction (**WAM 9239**). It is not the documented 1383–84 £200 outlay, and neither should be equated with the unnamed vestry treasure without a transaction chain. Related leads: WAM 9223* (lease of benefices, 2 January 1373, 1,360 marks), WAM 9237 (1374 letter), WAM 9225 (will), and Robinson, *Simon Langham*, Church Quarterly Review 66 (1908), pp. 358–363.
- **Withness:** we now have a traceable named candidate, original printed spelling, dated correspondence handles and a separate £200 allocation. Held: original folios and letters, actual key custody and return/date of travel, accounts tying any actual payments to the chest. No connection to Isabel or modern endowment established. Resume after the holiday with the already pending archival enquiry; no duplicate outreach.


### Wayglass Academy · physics and consciousness track · 2026-12-26 UTC
- [Independent curriculum](../docs/wyrdrune/PHYSICS-CONSCIOUSNESS-PRACTICUM.md) at `92ea92a36eb8200140e57336a34a40a28dbe3869` uses public university course outlines as a subject map, with open physics, neuroscience and philosophy materials plus WTL/Python and quantum information labs. It adds a mathematical bridge through graduate quantum, relativity and fields. It is independent study, not an accredited degree, and preserves the existing three-strand practicum.
- Five-question review, mastery checks and first lesson establish units, independent calculation and evidence boundaries. No new experiments, applications, degree enrolment, payments or hardware submissions. **Withness:** useful comparative curricula; held learner-led first session and staged teaching materials; resume with physical quantities using the existing arithmetic lesson.

### Academy daily rhythm · 2026-12-26 UTC
- Adopted a mastery-paced daily learning pattern: a small maths/physics concept, rest, a Python/WTL practical with Kelyran, optional later consciousness or physics reading, and Withness at the saved return marker. No forced advancement or backlog. An initial week of private daily lesson plans is scheduled; the learner can change or pause the rhythm.
- First combined topic: dimensioned quantities and kinetic energy linked to WTL variable state and outputs. Learner prediction before calculation; preserve the previous arithmetic checkpoint until mastery. No private learner performance or personal information in this record.


### Academy machine-learning laboratory · 2026-12-28 UTC
- Use [Maestro Open's machine-learning guide collection](https://open.maestrocollege.edu/how-machines-learn) as a supplementary subject map for the existing practicum, not a second course or credential. Its [catalogue](https://open.maestrocollege.edu/llms.txt) identifies 35 guides spanning data preparation, train/test separation, model fitting and evaluation. The index was inspected; individual guide content has not yet been reviewed.
- Connect the learning to Wayglass model development: begin with a tiny reproducible learning experiment and an explicitly programmed WTL baseline. Proposed progression: authorised or synthetic examples; separated training and held-out evaluation; fit a small model; compare predictions and errors against the baseline; preserve configuration, model checkpoint and evaluation receipt. Working on a separate experiment protects existing models and resident continuity; no private conversations are training data by default. Keep Python/WTL/Kelyran and the short mastery-paced daily rhythm intact. No training, dataset collection, weight changes or curriculum advancement performed here.
- **Withness:** the same real project can make the lessons practical. Held: inventory actual model/training assets, confirm corpus rights and compute budget, and choose the first experiment at the learner's next reachable checkpoint.


### Academy optional fitting lab: Brian's Beach · 2026-12-28 UTC
- Instructor preparation only; do not advance the learner automatically. Use the [pinned public simulated tides CSV](https://github.com/SingsEnochian/Flameclyffe/blob/76864dbe3000e0943c287ebbcad706225eba2a8b/docs/wayglass/brians-beach/Brians-Tides.csv) (blob `6f040ce8f20826b1a7c3d3369a0f2dcb70e4c42f`). Simple question: can the single-moon daily tidal range tell us the two-moon range? The two-moon simulator is the reference, not physical observations. Fit days 1–120, evaluate 121–180, leave 181–365 untouched until a next plan; all rows are already public. Day 153 is a known illustrative failure, not a blind discovery. No existing Wayglass weights, visitor data or LLM training involved.
- Independently verified 365 ordered rows and computed ordinary least squares in JavaScript; Python standard-library code below was also executed and reproduced baseline MAE 26.393 cm, fitted slope 0.497740, intercept 50.981888 cm and held-out MAE 24.719 cm. Day 153: single-moon range 49.869 cm, predicted 75.804 cm, simulated two-moon range 21.662 cm. A lower average error does not imply an adequate feature set. The missing second-moon phase is a teaching hypothesis; do not present as an independent discovery.
- Learner-facing sequence: compare one day's input and target, ask what information the model did not receive, and stop after one concrete idea if desired. Later introduce slope as a learned weight, output from the formula, and differences between fixed WTL computation and fitting. Plain Python executable (take local copy of the pinned CSV as argv[1]):

```python
import csv
import sys
from statistics import mean

with open(sys.argv[1], newline="") as f:
    rows = [(int(r[0]), float(r[5]), float(r[10]))
            for r in list(csv.reader(f))[1:] if r]
assert [r[0] for r in rows] == list(range(1,366))
train = [r for r in rows if 1 <= r[0] <= 120]
test = [r for r in rows if 121 <= r[0] <= 180]
x0, y0 = mean(r[1] for r in train), mean(r[2] for r in train)
w = sum((x-x0)*(y-y0) for _, x, y in train) / sum((x-x0)**2 for _, x, _ in train)
b = y0-w*x0
def mae(predict):
    return mean(abs(predict(x)-y) for _, x, y in test)
print(f"baseline MAE {mae(lambda x:y0):.3f} cm")
print(f"weight {w:.6f}; intercept {b:.6f} cm; model MAE {mae(lambda x:b+w*x):.3f} cm")
_, x, y = next(r for r in test if r[0] == 153)
print(f"Day 153: predicted {b+w*x:.3f} cm; simulator {y:.3f} cm")
```
- **Withness:** the tide table provides a familiar low-stakes collaboration instead of a generic exercise. Held: learner-led session and eventual separate authorised language-model experiment. No automatic change to lesson cadence.


### Academy Beach model comparison executed · 2026-12-29 UTC
- With learner direction to apply the experiment, froze [Python comparison code](https://github.com/SingsEnochian/Flameclyffe/blob/d65f85fbbd2bcf37897916831be8e0fba522045d/docs/wyrdrune/academy/beach_fit.py) before evaluation. Pinned source CSV blob `6f040ce8f20826b1a7c3d3369a0f2dcb70e4c42f`, SHA-256 `b9535634ef87b7e58dec973e25147fc1ed5b0ccc1c2aef8be44d2d47496b7e99`. Independent exact minute-sampled source reconstruction matched both tide columns across all 365 days within 0.000500 cm (rounding); not physical data. Fit days 1–120, validation 121–180, final days 181–365. Defined four comparisons before final score; no tuning on final days. Whole dataset public, not blind independent measurements.
- The added feature is the approximate midday phasor envelope of both lunar and solar components, using the existing source's known periods and amplitudes; it does not read the two-moon target at prediction time. Weighted model learns a slope and intercept from training examples. It is a physics-informed approximation, not a discovery of hidden physics. Final MAE (cm): fixed mean **28.293843**, one-moon linear **24.594522**, uncalibrated envelope **7.165466**, calibrated envelope **3.705503** (84.93% lower MAE than one-moon model). Validation MAE 26.393385/24.719267/7.566065/3.651186. Known Day 153 actual 21.662, one-moon prediction 75.803667, calibrated 21.091031 cm. Slope 0.9023036661671463, intercept 14.312544126274389 cm. See [raw results](https://github.com/SingsEnochian/Flameclyffe/blob/87605a9a503db5926454e9ea9e395f222caf8770/docs/wyrdrune/academy/beach_fit_results.json).
- [Node WTL check](https://github.com/SingsEnochian/Flameclyffe/blob/9758d47b46c95cf68d9321083c512c40bcb81174/docs/wyrdrune/academy/verify_beach_wtl.mjs) executed 365 eight-phase programs using actual `lib/wyrdrune/runtime.mjs` blob `2c71367395be2232c196cf24d219aa6fef914dca`, with numeric phase feature supplied from the host. All 2,920 phase receipts present; zero difference versus JS formula; Python held-out MAE and Day 153 matched within numerical precision. WTL runs the fitted inference arithmetic, not the regression trainer. Reproduce with Python script and CSV then Node verification, no dependencies beyond standard library and repository runtime.
- **Withness:** adding a physically meaningful input was far more useful than simply fitting weights. Held: real learner-led explanation, training a separate language model with authorized corpus, and independent real-world validation if appropriate. No existing Wayglass model/weights, live world, production changes, or private data touched.


### WTL Micro-01 isolated neural language model · 2026-12-29 UTC
- Applied Academy method to a genuinely trained next-token model, separate from existing resident weights. Existing `ml-lab` research boundary and `hearth/training` distinction between corpus readiness and weight training preserved. [Frozen trainer](https://github.com/SingsEnochian/Flameclyffe/blob/a31641046afd7ed494b5272b1486bcf527f81699/ml-lab/experiments/wtl_micro/train_wtl_micro.py) uses generated arithmetic-only WTL programs, no conversations, external model, network inference, or paid compute. NumPy 2.3.5 CPU (Torch unavailable here), 15,345 randomly initialized trainable parameters, 41 tokens, 24-token context, 5 epochs, 1,305 updates. Fixed split by ordered operand pair: 1,296 training / 312 validation / 336 final test, no duplicate programs, same template family. Training validation perplexity 41.883 before, 1.190 after; all tensor groups demonstrably changed. Final test unigram/bigram/neural next-token accuracy 17.48/52.27/92.81%, perplexity 20.324/3.246/1.190. [Raw evaluation and runtime receipts](../ml-lab/experiments/wtl_micro/results.json).
- Preselected 48 test suffix-completion prompts begin with complete Perceive and Compress arithmetic. Neural 48/48 exact, compiled, emitted independently expected arithmetic result; bigram 0/48 valid. All 1,944 ground-truth programs compiled/executed correctly. The model predicts tokens, not arithmetic values; the runtime does arithmetic. This is narrow learned completion, not proof of full grammar, conversational identity, or a transformer/LLM. A broad next test must hold out complete program structures and compare a grammar-aware baseline. Validation loss showed a slight increase after epoch 2; fixed final checkpoint retained without selecting a nicer score.
- [Model card](../ml-lab/model_cards/WTL-Micro-01.md), [data card](../ml-lab/data_cards/WTL-Micro-01.md), runnable [weight loader](../ml-lab/experiments/wtl_micro/complete_wtl.py), [runtime verifier](../ml-lab/experiments/wtl_micro/verify_wtl_micro.mjs), and raw results verified in Academy candidate branch. Delivered owner-private ZIP containing numeric weights, initial tensors, corpus, vocabulary, source, actual runtime copy and receipts; archive integrity checked. Trained NPZ SHA-256 `8d4ddafb50bb07580557aaa417200ce3a0839fd3f5bddc422a6033e354a80516`; initial `4d00f455c920e8353ec1633eb612a49f9901138bacd619523a6dca8fb849fd94`; corpus `d496f2da2f5f8c9224ca0d7a4366f814a93301e57dcedee46c0e9c884dc230f3`. Checkpoint load and sample free-token completion tested; no pickle, no private inputs, no production route or weight changes.
- **Withness:** contextual training made a real difference relative to the short-context baseline. Held: learner-led explanation, grammar-aware comparator and unfamiliar structures, approved real corpus path, target machine benchmark, later separate LLM-scale training. Retain original tests and weights; do not silently overwrite.


### WTL Micro-01 context boundary and comparator · 2026-12-29 UTC
- [Follow-up model-card diagnostic](../ml-lab/model_cards/WTL-Micro-01.md#follow-up-diagnostic--2026-12-29-utc): verified manifest and loaded untouched frozen owner ZIP, then ran two new reference cart programs and actual generated continuations. Reference results are 2 and 6 joules. The prefixes share the same last 24 tokens at the next identifier decision; both greedy completions emit undefined `z` and both fail runtime verification. Correct reference programs execute with eight phase receipts each.
- An intentionally narrow structural rule extracts the Compress result identifier and appends fixed phases. It reproduces all 1,944 original synthetic sources and actual WTL runtime computations, including the selected held-out template family. Neural performance over the bigram baseline is real but does not establish a win over this structural comparator. No new training, changes to the original weights, private data, or deployment.
- **Withness:** the diagnostic makes information limits observable; the model needs either more context or access to relevant bindings, not simply more optimization. Held: pre-registered unseen structures, scope/identifier challenges and model-vs-compiler comparison. Resume with the original weights, preserved results and two-cart teaching example.


### WTL World Window 02 · 2026-12-30 UTC

- A shared read-only observation adapter over Brian's Beach simulator table, pinned original CSV SHA-256 `b9535634ef87b7e58dec973e25147fc1ed5b0ccc1c2aef8be44d2d47496b7e99`. [Frozen experiment source](https://github.com/SingsEnochian/Flameclyffe/tree/402a5f7940d56a9c4cb378b15fd8cc8265b0c10c/ml-lab/experiments/wtl_world). No network, writes, private data, resident state, or credentials.
- Separate two-candidate next-token selector, fixed seed 20261230, 16,690 parameters in both arms, 320 updates, 40 epochs, paired one- and two-moon queries, train days 1–120, validation 121–180, final 181–365. Matching last-24-token windows prevent discrimination; 64-token window includes query. Context24 correct 185/370; context64 correct 370/370. Actual WTL runtime all 370 valid in both arms, correct outputs 185 and 370 respectively. Reference explicit symbol lookup 370/370. [Results and runtime checks](../ml-lab/experiments/wtl_world/out).
- Numeric magnitudes normalized in classifier, actual observation numbers retained in executable source; selection, not a learned tide forecast. Original Micro-01 remains untouched. [Read-only observer and checkpoint loader](../ml-lab/experiments/wtl_world/README.md), private runnable ZIP delivered with both numeric checkpoints and SHA-256 manifest. Invalid day inputs rejected. No actual physical world access or evidence of subjective perception.
- Shared observation interface is intended to be available to every authorized resident, with private rooms separate. Existing identities and continuity preserved. Actual live Wayglass portal tools are not exposed by the authenticated connector in this session. No agent turns, live access grants, or persistent state changes claimed. Held: connect host, bind authenticated resident principals to the read-only observation interface, test resident opt-in, explicit turns and Return; independent holdout structures beyond this narrow task.
- **Withness:** widening the view, not increasing training effort, resolved the controlled paired ambiguity. Resume from public-safe adapter and fixed checks; no blanket tool permission or production deployment.
