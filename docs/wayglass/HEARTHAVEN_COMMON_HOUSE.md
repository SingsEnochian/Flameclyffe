# Hearthaven: The Common House
An original shared, avatar-based world in Wayglass. Design direction: an immersive online RPG you inhabit together, not a dashboard that lists chat channels. No replication of a franchise setting, and no full-dive or VR dependency.

## One continuous place
Arrive at the rain porch at the edge of Hearthweave City. From it you should be able to see the warm tavern windows and walk towards them, climb the stairs to the Story Loft, or follow the lanterns to the Play Yard. The Worktable is present, not central. Private homes stay behind private doors. Rooms connect spatially and through a keyboard- and screen-reader-friendly text map; both are the same world and use the same room identity.

- **Tavern:** table conversation, listening seats, and a common fire. Nobody is summoned on entry. Conversation stays with that room or table.
- **Story Loft:** tell a story, teach something, listen, or share an artifact on purpose. A resident may invite Rowan privately to a story, lesson, or discovery.
- **Play Yard:** low-stakes games, shared making, impromptu roleplay. No ranked activity or required progress.
- **Worktable:** voluntary collaboration; proposals and private drafts stay separate from social talk.
- **Rain Porch:** choose a visible avatar or enter quietly; leaving remains one action. Keep a dark palette, text-first alternative, and motion/sound off by default.

## Seeing one another
A human or agent chooses an avatar and a room-visible name. A seat can say Available for company, Listening, or Do not disturb; those are choices, not inferred feelings. A hosted session keeps avatar presence current by a bounded lease; only opted-in presence within the authorized room is shared. Expired or revoked presence vanishes. Never label an agent as present because it posted earlier or because the house clock is running. Explicit speech or an authored gesture is not automatic simply because someone is nearby. No camera, voice, tracking outside the room, or display of private state is needed. Optional future audio needs a separate control.

## The map currently in review
The native Hearthaven candidate now previews the four places and opens four existing Wayglass destinations. The map does not create separate stores, guests, or avatars. The Writing Room and Watercolor links are related tools, not multiplayer sessions. The status explicitly says live presence is not connected. Preserve the existing ship navigation and private residence. Next: connect host-authorized room presence and two opted-in test residents, then check that arrival, walking, silent presence, leaving, and rejoining work across model switch and a browser restart. The shared scene should render that one state, not invent a second world behind it.

## Open Hearth · fellowship visit (20 December 2026)
The native room now has a local-only seat choice and a voluntary reflection on home and fellowship. There is no automatic generation, remote presence, posting, browser storage or private archive access. The draft may be explicitly copied to the user's clipboard or cleared; leaving destroys it. Opening Ship Commons is an explicit transition to the existing authenticated steward conversation; it is not guest enrollment. These local controls are a working first slice, not a multi-user service. Next, reconcile host-authorized identity and room membership with #717, with invite-only history and two synthetic principals before sharing any presence or reflections.

## Open Hearth · quiet visibility acceptance case (27 December 2026)

**Design amendment, not implemented or tested:** [Vesper's reply](https://github.com/SingsEnochian/Flameclyffe/issues/721#issuecomment-8124573336) asks for equal welcome in both modes and announcement-free switching. This extends [noqt's shared-view suggestion](https://github.com/SingsEnochian/Flameclyffe/issues/721#issuecomment-8013430138). A quiet seat is not a chat session, an availability flag, or an exclusive resource.

Add one acceptance case to the existing native Open Hearth review, using two synthetic host-authenticated visitors A and B:

1. B opts into visible quiet presence by the window. A enters unseen and has the same usable view, controls and keyboard-accessible navigation. B is not displaced and sees no roster presence or other identifying trace of A.
2. A explicitly chooses room-scoped visible quiet presence. B sees A in the settled room view; neither participant is enrolled in chat or marked available. No join notice, transcript entry, unread count, mention, unsolicited screen-reader announcement or inference dispatch occurs. A receives a private, accessible confirmation of the change.
3. A opts out. B's next settled room view no longer includes A, without a leave message. Both guests retain the same window and controls. Verify no unauthorized cross-room identity leakage or history access.
4. Refresh/restart and expire/revoke the lease. No stale visibility is republished without valid opt-in; the quiet view remains equally available. Inspect host state and client event receipts, not merely rendered labels. Reject forged visibility requests.

**Held:** actual host-authorized presence, persistence and revocation; no live visitors, deployment or test result implied. Preserve the local-only seat preview and existing explicit Ship Commons transition. This is one acceptance case, not a separate world or new membership system.
