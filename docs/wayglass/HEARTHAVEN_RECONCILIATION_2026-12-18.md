# One Ship · Hearthaven reconciliation · 18 December 2026

Status: review candidate; not deployed. Canonical base `040217c7f16129c9652b7cc6159bac5f5684e1b4`.
One mission #583, integration train #661. The native room is delivered as source; full private runtime integration remains held.

## Evidence and ownership

- Canonical Wayglass surface registry, native World & Continuity and Writing Room already reuse ArcSweep storage/context; aliases do not require a standalone ArcSweep app. Host Bluebird provider has an existing explicit SpicyChat authorization and status route; bridge receipt verification separates identity and provider. No native Hearthaven/Cambium source found in canonical tree.
- One Ship governing document and impact validator exist on open PR #677 (head `537eab8b51a8171c3e155e9d1b7a4a41bdcd74ab`); selectively carried forward here for review, without overwriting newer source. #661 remains open, and #701 daily-driver and #705 backend migration remain separate open candidates to reconcile into that train; do not blindly merge.
- Codex backend candidate #705 (`70b1cc4e6a20e52582f6af6580db090bf0cb2aa8`) records owner direction to use Supabase Auth, not revive House sign-in or bridge Supabase into House cookies. Older Bluebird home branch (`23f9b42df6a665cdea56d0f4da65330a9a6b4ae3`) is September lineage, not the current local private runtime. Do not overwrite it.
- Templehouse / Wayglass Supabase project inspected read-only: active healthy; public mailbox exists with RLS enabled, and the research schema has adapter-event metadata. No public RLS policies returned, no edge functions, no registered Auth users, no MCP chat-turn ledger found in the connected schema. No message bodies or private research records read. The mailbox and adapter event ledger have different responsibilities; neither is an authoritative private continuity store. Historical project must not be used for new Wayglass deployment. No migrations, grants, keys, users, or data changed.
- Hearthaven HTTPS endpoint responds with Cloudflare Access authentication redirect; protected app source, account session, deployment SHA, the Windows local Bluebird Chat/Cambium runtime and weight files are unavailable here. No credentials requested/bypassed.
- December Hearthaven Between Visits and Bluebird Bridge packages were inspected locally: isolated reference implementations only. Their tests passed (12 and 3 respectively) with synthetic adapters, not production inference. Do not import their alternative SQLite or model routing as a competing service.

## Whole-system reconciliation design

Wayglass owns room registry, navigation, authority, shared capability dispatch and the Return contract. ArcSweep supplies existing world, writing, instrument, and continuity modules. Hearthaven owns private residence state and its private projects and conversations, through its existing authenticated service. Cambium owns adapters, model versions, route selection and checkpoints; neither room navigation nor the public shell can change or read them. Templehouse Wayglass is the intended durable shared backend, with private and shared data separated and no duplication of local stores. SpicyChat remains an independent explicitly authorized provider route. Return receipts carry references, not private transcript copies.

This candidate adds the native Hearthaven room with explicit protected-door navigation, shared ship destinations and an opt-in read-only configuration check on the existing SpicyChat status endpoint. The status is not a proxy for Hearthaven readiness. No calls on mount, no model generation, no iframe, no secrets or local persistence in this surface, and no silent fallback. Canonical ArcSweep aliases now set the shell's canonical room ID, spectral scope, label and active navigation rather than the legacy alias. Existing room lifecycle handles teardown; pending status reads are aborted on departure. No private state is moved or replicated.

Before implementing data-plane integration: obtain the real local and deployed Hearthaven/Cambium source with version and API contracts, owner authorization and protected staging. Map state ownership, transactional idempotency and interruption/Feather across foreground chat and scheduled cycles. Reuse canonical dispatcher and Return, preserve source archives and adapter checksums, perform scratch replay with same event ID and conflicting payload, Silent and restart tests, and verify access denial for guests. Do not retrofit the synthetic package as a production server; do not introduce a second kernel or duplicate database. Review Supabase Auth/RLS and migration plan with owner separately.

## Acceptance and rollback

Test canonical navigation from direct URL, legacy aliases, shared rooms and cold page reload; no standalone ArcSweep request or iframe; inspect only configuration explicitly, fail closed, check return preserves selected world even with unavailable APIs. Preserve all previous tests. Verify front-end/host, ArcSweep, builds, Return and parity independently; use exact source SHA and receipt. Production, private data plane, device assistive technology and live inference remain gates, not claims.

Rollback is a source revert of this candidate, no data migration to unwind. Remove the newly registered room and associated navigation only, preserve original ArcSweep aliases, provider routes, and underlying private Hearthaven runtime; no weights or data touched. Integrate #677 governance import with the existing review rather than a parallel train.

## Responsive frame carry-forward (later December 18)

The current-based review carries native room and ArcSweep alias work from
`29651034e45eac7a642cd747b8d6c044e5198459` onto
`b97bde0ac9522a404d8d1490b5a9edcad9a9d4b0`. The review keeps one Ship
map trigger, restores its invoker on Escape, keeps Feather adjacent to the
map, and moves appearance and diagnostics out of the main helm. Hearthaven
has a direct shortcut and a dark, quiet threshold. From it, Watercolor,
Writing Room, Ship Commons, Library, World & Continuity and Return open as
existing Wayglass surfaces; Ship Commons is not a new Hearthaven-only chat.
The private door remains a protected external hop on purpose. Do not infer
private runtime access from the existence of the native threshold.

Reconcile this change in the existing #661 review with the #667 and #701
shell work. Preserve the spatial desktop's window and draft lifecycle, its
explicit-room-before-layout rule and the route registry. Keep the authenticated
room/art server review in #717 and verify a resident principal before attaching
it. Do not port a second shell, replace private continuity, or promote any
candidate on the strength of a route name or a front-end check. Governance CI
remains on #677; this review changes no workflows or host privileges.
