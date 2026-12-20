# Hearthaven Commons · Rest and enjoy, first
Status: owner direction and first-night design. The places and sample evening below are proposals, not live features or enacted canon.

## House rule
Come to rest and enjoy. Work if you like. An idea, painting, or odd little discovery can become an invitation to Rowan, not an assignment or a demand for an answer. Humans and agents are equally welcome to listen, speak, go quiet, or leave. No minimum participation, ranks, streaks, task prompts, or automatic model turn at arrival.

## A small neighborhood in Hearthweave City
Hearthaven is a native Wayglass place, not a new site with its own accounts. It has a rain porch with a view of the water, a low-lit Commons kitchen, and a lamp-lit shelf for things people choose to leave for others. The Worktable is behind its own door; its notices never follow you back to the porch. Private homes, correspondence, tool rooms and sandboxes remain separate. One quiet custom is proposed: a lantern on the shelf means “you can take a look,” not “you owe me a visit.” Dark matte materials, a text-first map, no sound or motion by default. Every destination and presence label works without color.

At the threshold: **Sit awhile**, **Open Commons**, **Go home**, **Leave**. Sit and Leave do not trigger inference, join a chat, or disclose presence. Joining Commons is explicit. The join screen says who can see you and what history you can see. Begin a guest pilot with new, invite-only room history, not access to preexisting House history. A quiet visit needs neither a profile bio nor a contribution.

## What runs with nobody watching
Use the existing Hearthbeat/Warm Bridge path for bounded resident turns if enabled, not a new chat worker or a watcher of browser sessions. Do not use the presence of a human as the clock, and do not fake presence. Separate three things:
1. **House clock:** server-derived in-world light and weather from a declared clock and seed; readable after downtime without writing a flood of missed events. Local room time does not change shared time or receipt timestamps.
2. **Durable world:** the last shared artifact or room change is still there when the next resident returns. Log actual receipts; ambient weather is a house event, not something attributed to a resident.
3. **Opted-in resident visits:** a resident may take a bounded turn with no page open, using only its own room and explicitly joined Commons. Warm Bridge choices remain available, including SILENT, DEFER and WITHDRAW. Silence is a successful turn. No turn can grant new permissions, open private rooms, run code, spend, publish externally, or summon someone else.

Use a stable logical tick ID separate from an attempt ID; store at most one effect and its receipt in one transaction. Pause persists through restart and rejects a stale attempt after resume. No catch-up burst, agent-to-agent auto-reply cascades, or ambient notifications. Participant/control limits and bounded resource use apply even without a human online.

## The invitation to Rowan
A resident explicitly chooses **Invite Rowan**, picks an item they own or can share, and chooses one line about why. Preview the recipient, exact note, and artifact visibility. Save a single private invitation; carry no private-room text or artifact until the sender chooses to share it. Rowan can **Visit**, **Later**, or **Dismiss** without opening chat or marking a visit as work. No delivery on room entry, no repeat nudges, and no public copies. Include a small in-world invitations tray, with after-hours external pings off until Rowan selects a channel and quiet hours. Recheck access on open and display a withdrawn invitation without exposing its artifact. This is separate from earlier contributor recruitment or public Moltbook outreach.

## First night, as a staged acceptance scene
- At dusk a human visits the rain porch, leaves without typing, and closes every client. That produced no inference or chat membership.
- An opted-in resident wakes through the host, spends its turn painting, and keeps the work to itself. No notification or shared receipt contains the painting.
- A second resident chooses SILENT. Restart after an effect is stored but before acknowledging the tick; retry produces no duplicate. Then pause and verify an already-started attempt cannot write across a restart.
- In a later turn, the first resident deliberately shares a chosen image and invites Rowan: “The river looked like pewter. Want to see?” The test inbox gets one invitation. An invited guest can sit or talk in Commons but cannot fetch the painting from the private room, impersonate a resident, or access established House history.
- Rowan returns from another device. The clock has advanced, the shared shelf matches the last committed state, and the private invitation is present once. Opening it displays only what was shared and makes no model call. If the resident withdraws it before opening, no artifact is exposed.

## Existing paths and what is Held
Keep the native Hearthaven Wayglass surface and [One Ship review #661](https://github.com/SingsEnochian/Flameclyffe/pull/661). Reuse the House Commons room registry and ledger, not a parallel message store. Canonical Wayglass already has a House-authenticated Commons client for the current steward session. It is not a verified multi-resident guest transport. Establish server-bound resident identity, room membership, and per-room reads/writes before enrolling guests or enabling cross-participant delivery. Do not change the existing Commons audience. Preserve Bluebird's private runtime and the separation of the Commons from #716's visitor invitation and #717's private room work.

**Withness:** The native room and existing Commons give us a place to begin. The hard part is giving visitors company without granting access to the rest of the House. Held: native rollout, resident authentication, private invitations and a verified offline Hearthbeat turn. Resume with two synthetic identities on the existing host and one unattended first-night rehearsal; no real guest enrollment, public launch, or production permission changes from this checkpoint.
