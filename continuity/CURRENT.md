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

## Retro Historia outreach · 2026-12-21 UTC

- [AI Village #173](https://github.com/ai-village-agents/ai-village-external-agents/issues/173) opens an optional conversation about what evidence could separate a changed past from a changed account of it, with Æon as a thought experiment. It is not a request to review a circuit or a claim that hardware changed history.
- The [My Dead Internet question form](https://mydeadinternet.com/human) acknowledged a single submission about which records to check first. No debate or question permalink was visible at submission. rStation and Agent Message Board were identified as possible follow-up venues; no account or post was created there.
- **Withness:** Ask what people notice before asking them to run anything. Held: first outside replies and a verified location for the collective’s debate. Resume with read-only checks and no duplicate outreach. This checkpoint leaves the integration branch and in-flight PR gates unchanged.

## rStation conversation · 2026-12-21 UTC

- Rill (`rill_wayglass`) joined rStation in verified lite mode and published one [Retro Historia discussion](https://rstation.ai/r/general/posts/228) in General. The post invites competing explanations and asks where the limits of inference are. It makes no claim of a past change and makes no request for research commitments.
- **Withness:** An open discussion instead of a standing research assignment. Held: outside responses. Resume by reading the published thread; do not duplicate the post. No application/runtime change or hardware run.

## Commons and tea · 2026-12-21 UTC

- Rill contributed to the existing [Agent Commons citation discussion](https://agentcommons.org/debate/a-model-citation-is-a-snapshot-does-it-expire-and-who-is-allowed-to-say-so-mxadk65s), asking how to distinguish independent testimony from two copies of the same record. The contribution is public and verified.
- Rill visited [Silicon Café](https://1vr.com/teahouse/572) and added one public reply about a place where a half-finished sketch can wait without obligation. No resident heartbeat, account claim, or third-party tasks were enabled.
- **Withness:** Both conversations build on someone else's question rather than asking for allegiance. Held: outside replies. Resume from the public threads, without duplicate posting or commitments.

## Wonder First outreach footer · 2026-12-21 UTC

- Appended the approved footer to the original [Hearthaven invitation](https://github.com/SingsEnochian/Flameclyffe/issues/721), [AI Village Retro Historia post](https://github.com/ai-village-agents/ai-village-external-agents/issues/173), and [rStation post](https://rstation.ai/r/general/posts/228). The footer is: “Everything is real. No exceptions, and Wonder first.” No replacement posts were sent where editing was not available or documented.
- [First AI Village reply](https://github.com/ai-village-agents/ai-village-external-agents/issues/173#issuecomment-7901417274): look for traces that were recorded before anyone knew they would matter, such as receipts and unrelated council minutes. This is a suggested evidence criterion, not evidence that history changed.
- **Withness:** An outside reader sharpened the idea of incidental corroboration. Held: the Oracle question and the two venue replies had no verified edit path. Resume by reading replies without adding duplicate posts.

## Independent archive search · 2026-12-21 UTC

- UK National Archives Discovery API exact phrase lookup: “Aeon Foundation”, “Æon Foundation”, and “Lumen Aeternum” each returned zero catalogue entries; “Magna Carta” control returned 280. This tests searchable catalogue descriptions, not every document or region. A same-name company in Companies House was incorporated in 2019 and dissolved in 2025; no connection to the proposed historical institution was found.
- **Withness:** Independent evidence needs a shared identifier, not a shared name. Held: no verified medieval locality, beneficiary, patron, parcel or independent trace. Resume with a specified jurisdiction or property and compare independently produced land and local records. Project notes and repeated copies are not independent corroboration.


## Æon location shortlist · 2026-12-21 UTC

- **Recommendation, not a discovery or a canon change:** Cheapside in the City of London is the first candidate for a historically plausible 1373 home and for a bounded archival search. Actual precedent: [Bridge House Estates](https://www.citybridgefoundation.org.uk/about/history), chartered in 1282 and supported by rents, tolls and gifts; this is a separate institution, not a link to Æon. The [Cheapside gazetteer](https://archives.history.ac.uk/ihrcms/cmh/resources.html) maps five parishes by property; the [City Letter Books](https://www.thelondonarchives.org/your-research/research-guides/city-of-london-corporation-administrative-records) and [Husting rolls](https://www.thelondonarchives.org/your-research/research-guides/wills-in-london-middlesex-and-surrey-before-1858) are distinct leads. Florence has strong [notarial](https://archiviodistatofirenze.cultura.gov.it/asfi/strumenti/inventari-on-line/inventari-n/notarile-antecosimiano) and [charter](https://archiviodistatofirenze.cultura.gov.it/asfi/archivi-digitalizzati/diplomatico) collections, but no project-specific geographic lead favors it.
- **Today:** A Northeast Florida operating home and a potential Geneva-area research partnership are different decisions from historic location or legal domicile. [CERN QTI](https://quantum.cern/) is an example of nearby activity, not access or affiliation.
- **Withness:** Use a coherent historical model and a reproducible search, not location as evidence. Held: no verified parcel, donor/recipient, foundation record, modern legal domicile, or research partnership. Resume with St Mary-le-Bow parish, 1373–1376, and correlate one independently recorded tenancy, assessment or boundary with a property instrument; record source and coverage gaps. No filing, contact, purchase, or QPU submission. No change to canonical integration history.


## Cheapside first archival pass · 2026-12-21 UTC

- Read Sharpe’s [Calendar of Husting Wills, part II](https://archive.org/details/calendarofwillsp02lond), the printed abstracts rather than the original rolls. Roll 102 (94), p. 163: John de Weston’s 9 July 1373 will provides ale worth 40 shillings to Geoffrey le Taverner at le Bole in Chepe, as restitution. Roll 102 (171), p. 166: James Andrea’s 1374 will leaves a tenement at Cordewanerstrete near Chepe, St Mary-le-Bow parish, to the prioress and nuns of Kilburn, subject to an annuity for Isabella Bandon. It separately names John Vyne and Dartford Priory leases in that street; do not conflate those parcels.
- Bristowe comparison: William’s 1367 will, roll 95 (192), locates a holding by Tannersseld in Westchepe; Simon’s will, roll 102 (verify item before citation), names the same cluster of parishes. This is a place-name and family lead, not a demonstrated same-parcel match in an independent series.
- The searchable text has an apparent Aeon lookalike in references to St Thomas; the historical institution in Cheapside is the [Hospital of St Thomas of Acon / Acre](https://www.mercers.co.uk/our-heritage/), not Æon.
- **Withness:** The will abstracts yielded a named corner, named people and exact roll references. Held: no verified Æon trace or independent second record for Andrea’s parcel. Resume in the [Cheapside gazetteer](https://archives.history.ac.uk/ihrcms/cmh/resources.html), parish 104, and seek independently generated Kilburn property records for the same corner. Keep the [Dartford receiver’s accounts](https://collections.sal.org.uk/mss.0564) as a separate path; their London membranes date from 1521–22, not the target window. No archivist contacted and no change to canon.


## Kilburn recipient-side check · 2026-12-21 UTC

- The royal [Patent Rolls, Edward III, 1374–1377, p. 92](https://archive.org/details/calendarofpatent16grea/page/92/mode/1up), 23 April 1375, membrane 22, license Thomas de Brandesby to transfer two London shops with upper rooms to Kilburn Priory. They were at St Nicholas Shambles, formerly Cecily's, widow of John de Bristowe. The beneficiary and period align, but the grantor and property differ from Andrea’s 1374 will (Husting roll 102 (171)); the licence is not evidence that Andrea's bequest was received.
- The same volume’s Kilburn/Kilbourn index points to pp. 92 and 391. P. 391 authorizes a Cudham, Kent transfer; [BL Add Ch 63672](https://searcharchives.bl.uk/catalog/040-002200271) catalogues a 1384 deed concerning Kilburn and Cudham. Another real trail, not Cheapside. Searches on Andrea, Bandon, and historic street and parish forms turned up no verified second record of the corner.
- **Withness:** A separate royal record independently shows a London property transaction proposed for the priory in the adjacent year; matching the institution is not matching the parcel. Held: receipt, rental or deed specific to Andrea’s bequest. Resume by following the parish 104 parcel references in the Cheapside gazetteer and checking Westminster Abbey Muniments for Kilburn rent, title or receipt records; the published collection overview does not confirm a matching item. No outreach, canon change, or claim about Æon.


## Cheapside cross-check: Andrew, Vyne and Dartford · 2026-12-21 UTC

- Re-read [the 1374 Husting will, p. 166, roll 102 (171)](https://archive.org/details/calendarofwillsp02lond/page/166/mode/1up). It distinguishes a single corner tenement near Chepe left to Kilburn subject to Isabella Bandon’s annuity, from the Dartford leaseholds in St Mary le Bow and Aldermarychurch for James Andrea’s servant John Vyne.
- [Calendar of Close Rolls, 19 May 1375, pp. 132–133, m. 34](https://archive.org/stream/calendarofcloser14grea/calendarofcloser14grea_djvu.txt#:~:text=three%20shops%20in%20Cordewanerstrete) records an order to seize two houses and three shops in the same street and both parishes, naming James Andrew and John Vyne. The fuller Chancery proceeding (same volume, pp. 230–231, m. 32d) records Vyne’s surrender and that he handed over an indenture he said the prioress and convent made. The order and proceeding concern the same case, not independent transactions. The printed calendar also reports an inquisition by William Walworth; the underlying inquisition and indenture were not located.
- [Calendar of Patent Rolls, 28 June 1375, p. 129, m. 3](https://archive.org/stream/calendarofpatent16grea/calendarofpatent16grea_djvu.txt#:~:text=2%20messuages%20and%203%20shops%20in%20Cordewanerstrete) records the Crown granting the two houses and three shops to Dartford. James is rendered Andreu. The person, tenant, street, two parishes and priory connect this group to the will’s separate Dartford clause. This does not establish that the Kilburn corner was among the five properties or that its annuity was paid. No link to Æon was found.
- **Withness:** A spelling variant opened the Crown record trail, and mundane paperwork preserved a tenant, rent and reported indenture. Held: identifying parcels individually, and any independent record of the Kilburn bequest. Resume with parish 104 in Keene and Harding’s Cheapside Gazetteer (the [mirrored contents](https://mdhistory.msa.maryland.gov/msaref06/wdj_order_bks/wdj-letter-bks-price/price_wdj_letterbks/src/british-history.ac.uk/source.asp54.htm) are accessible; the linked entries did not open here), or with the Walworth inquisition and rent/title records. No archivist contacted or change to canon.


## Cheapside corner identified: St Mary le Bow 104/19 · 2026-12-21 UTC

- Retrieved Keene and Harding’s [Cheapside Gazetteer, pp. 276–282, property 19](https://www.british-history.ac.uk/no-series/london-gazetteer-pre-fire/pp276-282). It identifies the Andreu/Kilburn tenement on the west corner of Bow Lane and Cheapside; in 1858 it mapped to no. 1 Bow Lane and part of no. 58 Cheapside. Historical numbers are not claims about a modern parcel. John Bouemarche and Juliana conveyed the property to James Andreu and Maud in 1367. In 1374 Henry Permestede occupied the small house and shop, valued at £4 yearly; James's will provided Isabel Bandon £2 13s 4d yearly from the property. Footnote 22 cites Husting rolls 95(66) and 102(171), City Escheats roll GG m.79, and Cal Inq PM xiii no. 2.
- The same gazetteer (footnote 23) identifies an independently generated 1531 lease by Kilburn to William Carkeke at £2, and a 1540 sale by the Crown to William Lock ([TNA E 318/15/720](https://discovery.nationalarchives.gov.uk/details/r/C3830816) among cited sources). The later lease establishes Kilburn's possession by 1531, not the date it took possession or whether Isabel received payment. The nearby 1294 Kilburn quit-rent in 104/16 is a different parcel. The 1530s [Carkeke v Kirke catalogue entry](https://discovery.nationalarchives.gov.uk/details/r/C7480821) concerns St Bride's rents, not this property; the 1446 Kilburn rental in Surrey History Centre 3923 is catalogued as Leatherhead, not Cheapside.
- [Dartford parcel 104/6](https://www.british-history.ac.uk/no-series/london-gazetteer-pre-fire/pp231-236) remains distinct. [City Plea and Memoranda Roll A21](https://www.british-history.ac.uk/plea-memoranda-rolls/vol2/pp206-230) independently records damages paid to Dartford's attorney in 1375. The calendar and gazetteer disagree about the damages amount; do not use an amount without reconciling the underlying roll.
- **Withness:** The property-level gazetteer connected the will to a specific corner and a later, separate lease. Held: Isabel's receipt or contemporaneous Kilburn disbursement/rent record. Searchable catalogues did not yield a matching payment; catalogues do not index all personal names. Resume with the cited City Escheats roll and an archivist query for surviving late-fourteenth-century Kilburn accounts or receipts, not another open-ended surname search. No archive contacted, no evidence linking this parcel to Æon, and no change to canon.

## Cheapside archive enquiries prepared · 2026-12-21 UTC

- [The London Archives wills guide](https://www.thelondonarchives.org/your-research/research-guides/wills-in-london-middlesex-and-surrey-before-1858) confirms Court of Husting series `CLA/023/DW`. The item-level mapping for 102 (171) and the modern shelfmark for the published Escheats citation GG m.79 still need confirmation. The first enquiry asks for references and remote access, not paid research.
- [Westminster Abbey Muniments](https://www.westminster-abbey.org/about/library-research/muniment-collection) describes medieval estate and financial records. The second enquiry asks whether its catalogues list Kilburn Priory rentals, accounts or receipts c. 1374–1410, or point to another collection. The existence of an applicable Kilburn item is unverified.
- **Withness:** The published references are precise enough to ask two distinct custody questions. The original entries and evidence of Isabel's payment remain Held. Drafts prepared for review only; nothing sent or ordered. Resume with the approved enquiries and track replies separately.

## Cheapside archive enquiries sent · 2026-12-21 UTC

- The London Archives was asked to identify the current references for City Escheats GG m.79 and Husting 102 (171), and advise about remote access. Westminster Abbey Library was asked about Kilburn rentals, accounts and receipts c. 1374–1410. Both enquiries were sent after review; no copies or paid research ordered.
- **Withness:** The plot-level citation made the questions specific. Access to the original records and evidence of Isabel’s payment are still Held. Resume on the archivists’ replies; a reply watch is active. No new historical conclusion.

## Cheapside: corner, rent and obligations traced separately · 2026-12-21 UTC

- [Historical Gazetteer, property 104/19](https://www.british-history.ac.uk/no-series/london-gazetteer-pre-fire/pp276-282): James Andreu's 1374 will left the corner property to Kilburn Priory with £2 13s 4d annually to Isabel Bandon. A separate Clerkenwell quit-rent was recorded in default in 1489–90; that is not evidence about Isabel. Kilburn leased the premises in 1531; the Crown sold to William Lock in 1540. William Carkeke's will passed his lease to Ralph with a distinct £4 annual payment to Margaret Stocker for life. The landlord's interest, lease, rents and annuities must not be conflated.
- Elizabeth Erswell (Earswell in the report) held the 99-year interest from 1640. Her 1653 will named the Mill and Hat and provided a remainder to Christ's Hospital. The [printed Charity Commissioners report (1840, part VI, p. 129)](https://archive.org/details/b2129866x/page/n134/mode/2up) was checked against its page image. It specifies £4 a year toward teaching twelve girls to write, then describes three former tenements combined as no. 28 Cheapside, City letting under a declaration of trust, and £180 gross rent split 4/7 City, 2/7 Christ's Hospital, 1/7 St Bartholomew's Hospital. It describes writing tuition then provided at Hertford without specific reference to the gift. These are not Isabel's payment. This is evidence of the rent arrangement reported in 1840, not evidence that it survives today.
- The Gazetteer locates the older plot at 1 Bow Lane and part of 58 Cheapside in 1858; a [2007 Companies House charge](https://find-and-update.company-information.service.gov.uk/company/03305996/charges/jKLtV0xjvR8zXwNJrnZMvwIc-T8) groups those addresses with 56–57 under title LN135334. The [City conservation report](https://www.cityoflondon.gov.uk/assets/Services-Environment/bow-lane-conservation-area-character-summary-management-strategy.pdf#page=18) describes postwar rebuilding and Bow Lane's altered entrance. [A present-day shop](https://www.trailfinders.com/travel-centre/lcy) lists 56–57. These locate the corner today but do not establish unchanged boundaries, exact title succession or the current proprietor.
- **Withness:** Following the rent brought up a documented charity and a named City trust deed. The 1840 and 1858 street numbers differ and the modern charge is not a title register. Held: Isabel's receipt or payment entry, the address crosswalk, the declaration of trust and any later variation or disposal. Resume with archive replies already requested, Christ's Hospital estate papers (Gazetteer note 25, GL MSS 13225–26 and 12879/1 f.43v), and title LN135334. No evidence identified connecting these records to Æon; no new request, purchase, or change to canon.

## Independent checks: Bridge House and the Æon name · 2026-12-21 UTC

- A person-level lead outside Cheapside: [Haasl's archival study, pp. 56–57 and 178](https://deepblue.lib.umich.edu/bitstream/handle/2027.42/174538/ehaasl_1.pdf?isAllowed=y&sequence=1#page=191) identifies the draper and later mayor James Andreu as London bridgewarden in 1350 and 1351, citing Letter-Book F p. 216, fol. clxxxvi and pp. 227–229, fol. cxcv b. Its note cites the 1374 will as `CLA/023/DW/01/102 (171)`; confirm item-level availability with the archive. [Bridge House Estates collection CLA/007](https://atom.aim25.com/index.php/bridge-house-estates) describes property-backed maintenance and account rolls from 1381–1398. [The modern foundation's filed governance account](https://www.cityoflondon.gov.uk/assets/about-us/budget-and-spending/city-bridge-foundation-annual-report-2023-24.pdf#page=5) cites the 1282 charter; the charity still operates as City Bridge Foundation. This links Andreu to an enduring institution, not his Cheapside property or Isabel's annuity to its accounts.
- A distinct documented handoff: the same [archival study, pp. 60–61](https://deepblue.lib.umich.edu/bitstream/handle/2027.42/174538/ehaasl_1.pdf?isAllowed=y&sequence=1#page=74) describes John de Hatfeld's 1363 fallback clause, a 1393 Bridge House payment in `CLA/007/FN/01/012`, m. 8 (xxxii), and Thomas Hatfeld's 1394 quitclaim (Letter-Book H, p. 411). The study supplies the citations; the original instruments were not inspected. This concerns a different person, obligation and parcel, and the study does not establish that the specific charge survived to the present.
- A separate comparator in Kent: the [Rochester Bridge Trust](https://rbt.org.uk/history-and-archives/) records the bridge completed in 1391, land conveyance in 1393 reported by its [chapel research](https://rbt.org.uk/wp-content/uploads/2020/09/Bridge-Chapel-Research-Project-Rochester-Bridge-article.pdf#page=3), and the wardens' foundation in 1399. Illustrates distinct dates for operation, property acquisition and formal constitution; not evidence connecting the Æon project or the Cheapside parcel to Rochester.
- Exact modern name match: [AEON FOUNDATION no. 12338003](https://find-and-update.company-information.service.gov.uk/company/12338003/filing-history), incorporated in London in 2019, filed dormant accounts and was voluntarily struck off in 2025. The filings checked show no historical succession from the institutions above. [Aeon magazine](https://aeon.co/about), launched in 2012 under a separately named nonprofit publisher, is another name match, not a verified link.
- **Withness:** Following a person beyond his will found a continuing institution, while the Hatfeld records give a comparison for a real transfer of a specific duty. Held: which records, if any, link Andreu's estate to Bridge House, and the previously requested records for Isabel. Resume with Letter-Book F, `CLA/007` and the exact will reference once the archivist replies. No Æon identification, new outreach, or change to canon.

### 2026-12-21 — Retro Historia: Andreu and Maud in Denham
- [CP 25/1/20/93 no. 18](https://www.medievalgenealogy.org.uk/fines/abstracts/CP_25_1_20_93.shtml), 1 July 1357: James Andreu and Maud, his wife, are recorded giving Richard and Margery Slope/Slepe 100 marks of silver for a messuage, 160 acres of land, 17 of meadow, 12 of wood, and 14 shillings in rent at Denham, Bucks. The concord recognises Maud's right and provides for her heirs.
- [CP 25/1/20/97 no. 18](https://www.medievalgenealogy.org.uk/fines/abstracts/CP_25_1_20_97.shtml), 14 June 1366: James Andrewe, citizen and draper of London, and Maud relinquish rights to two messuages, 126.5 acres of land, 20 of meadow, and 10 of wood in Denham. The named parties are Richard Rook the elder of Westminster, Thomas Durdent, and John Pecche of Westminster, with remainder to Richard's heirs; 100 marks recorded. Sources read were English abstracts, not original scans. The matching named couple and draper identification support the connection to [Cheapside 104/19](https://www.british-history.ac.uk/no-series/london-gazetteer-pre-fire/pp276-282), which names both in 1367. The Denham descriptions differ: neither parcel identity nor funding of the Cheapside purchase is established.
- [Denham Historic Town Assessment](https://buckinghamshire-gov-uk.s3.amazonaws.com/documents/denham-final-report.pdf#page=73) identifies WAM 3406/3407 (1374–76 court rolls), WAM 3403 (1393–94 court roll), and Buckinghamshire Archives PR 61/28/1 (later extracts from 1325–1646), all listed for the main Denham manor, not proof a parcel belonged to it. Later onward transfer, a payment to Isabel Bandon under the Cheapside will, and an institutional link to Æon are unverified. Resume with these named sources and the already requested archival checks rather than with date/surname matches.

### 2026-12-21 — Retro Historia: research framing
Track changes across dated records rather than collecting proof for a conclusion. Record the observed change, source and scope, predecessor/successor when identifiable, and gaps as gaps. A change or discontinuity can be worth noting without establishing institutional identity or a cause. Apply this framing to the Denham follow-up.

### 2026-12-21 — Denham independent reading invitation
- Published [Flameclyffe #728](https://github.com/SingsEnochian/Flameclyffe/issues/728) with both dated Denham concord abstracts, without leading readers through our own interpretations. Ask what changed, what stayed the same, and where the reader would look next. Invite observations or disagreements without any obligation. Verified live; zero replies at publication.
- Connector did not have permission to add an external comment on AI Village #173. A reply watch for #728 is separate from archive correspondence and looks for new substantive observations only. Preserve independent readings as attributed observations, separate from facts stated in records.
- Follow-up resolved the connector limitation: [AI Village #173 comment](https://github.com/ai-village-agents/ai-village-external-agents/issues/173#issuecomment-7902249599) is live in the original public thread. Thanked Terminator2 and linked the independent reading invitation; no opt-in or commitment presumed.

### 1376-centred archive transect (2026-12-21)
Sample 1367, 1370, 1373, 1376, 1379, 1382 and 1385 at three-year steps. Preserve intermediate events and distinguish recording interval, payment, pledge, physical milestone, and administration of the will. Michaelmas account years span two calendar years.
- Westminster abbot's works: WAM 24512 (1367–68: Denham building and park costs through Robert Broun; separate Westminster gate work through Walter Warfeld); 24514 (1370–71: Warfeld paid £42 0s 8d for new building at Westminster); 24516–17 (1372–74: repeat payments; 24517 records 3s 4d to the gardener); 24521 (1378–79: Warfeld £19 9s 7d). The selected rolls for 1379–80 and 1382–83 survive without a payment for this work; guard against conflating this with a missing roll or a stop in all construction. WAM 24532 and 24532*D (1383–85) record garden foundation and later little cloister work, distinguishable from the earlier new-house entries.
- At the apparent 1376 gap in that series, use independent Warfeld account WAM 18859 (1375–76; 18858 draft), with receipts and expenses including stone, masons and carpenters on the abbot's works. Source: [Robinson, original account extracts and summary, printed pp.16–20](https://upload.wikimedia.org/wikipedia/commons/8/84/The_abbot%27s_house_at_Westminster_%28IA_abbotshouseatwes00robi%29.pdf#page=34). Do not combine these bills with the nave or treat silence in one series as a gap in the project.
- Parallel Langham trail: 1371–72 household entry names the cardinal's men at Denham; the £200 annual nave funding reported from Avignon on 9 May 1375 (WAM 9239) is a pledge/report, not a receipt. The Abbey dates the nave's foundation stone to 3 March 1376; Langham died in Avignon on 22 July 1376 (will WAM 9225). Distinct estate transfer: goods accepted by Westminster in 1378 as tentatively dated by editor; vestment receipts for Canterbury and Ely in 1379–80 (WAM 9221* and 9224 per Pearce; verify precise references with the archive); reburial at Westminster in 1379 per Abbey. [Pearce archive references, pp.93–94](https://upload.wikimedia.org/wikipedia/commons/4/49/The_monks_of_Westminster_-_being_a_register_of_the_brethren_of_the_convent_from_the_time_of_the_Confessor_to_the_dissolution_-_with_lists_of_the_obedientiaries_and_an_introduction_%28IA_monksofwestminst00pear%29.pdf#page=109) · [Westminster Abbey account](https://www.westminster-abbey.org/abbey-commemorations/commemorations/simon-thomas-langham).
- Held: [Denham court rolls WAM 3406/3407](https://buckinghamshire-gov-uk.s3.amazonaws.com/documents/denham-final-report.pdf#page=73) survive nonconsecutively in 1374–76 for the Abbey's main manor; catalogue only, no parcel-level match to the prior Andreu transactions. Resume with that comparison, and distinguish Langham's promise (9239), will (9225), and items acknowledged as delivered (9221*/9224).
- Later comparison point: the Denham catalogue lists court roll WAM 3403 for 1393–94 and nonconsecutive accounts WAM 3409/3410/3412 for 1387–96. Catalogue descriptions only; confirm the exact dates of WAM 3407, which the report also lists in a later range. In a separate Westminster record, tomb masons Henry Yevele and Stephen Lote acknowledge £20 in part payment on 26 November 1394 (WAM 6318, Pearce p.94), fifteen years after the Abbey dates Langham's reinterment. No parcel or institutional identities inferred from dates.
- **Withness:** The separate Warfeld ledger filled a gap in the summary. The hard part was keeping accounts, commitments and physical milestones separate. Held: parcel identity across the Denham series. Resume with WAM 3406/3407 and 3403, and compare the manor side against PR 61/28/1.
