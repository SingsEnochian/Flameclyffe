# Wayglass conversation continuity

This is the shared, public-safe project handoff for Wayglass work across conversations. The [canonical development guide](../../WAYGLASS_CURRENT.md) and [integration register](current.json) remain the source of truth for branch and source status. This file does not grant permissions or override owner instructions.

The [continuity index](../../continuity/CURRENT.md) now holds the return point, standing protocol, decisions, anchors, and open threads. Keep this dated record as an earlier checkpoint; add subsequent session and Withness notes under `continuity/`.

## How to continue

- Read this record and verify the relevant live branch, PR, or test receipt before resuming. Keep observations, proposals, and verified results distinct.
- Append a dated checkpoint when a meaningful decision, discovery, creative development, change, or blocker occurs. Record why it mattered, what is still open, and the next action. Use Git history; amend earlier decisions with a new entry instead of silently replacing them.
- Log only shareable project context. Keep credentials, private transcripts, personal information, and private creative material out of this public repository. If GitHub is unavailable, say so in the conversation and leave a recoverable handoff there.
- Close completed work with Withness: what helped, what was hard, what remains Held, and where to resume.

## 2026-12-07 · Continuity established

- **Decision:** One repository and one project handoff across conversations. Keep checkpoints during the work, not just at the end. Preserve earlier decisions and their provenance.
- **Verified:** The [Ubuntu daily-driver changes](https://github.com/SingsEnochian/Flameclyffe/commit/1b894d71ea531661306695a995b815bc5acb71bc) cover cold boot and spatial desktop usability. [Ubuntu CI](https://github.com/SingsEnochian/Flameclyffe/actions/runs/47490434391) passed. The spatial layout was exercised in desktop Chromium and with emulated iPhone and iPad viewports. That does not establish physical-device acceptance.
- **Held:** Physical iPad offline Return remains unverified: preload a scratch project, power down the desktop host and disconnect the iPad, cold reopen and make an edit, reconnect, confirm exactly one reconciliation, then confirm Return restores the edit.

**Withness:** The existing branch guide and test receipts made it possible to recover what was verified. The difficult distinction was keeping emulation separate from on-device proof. The physical iPad test remains Held. Resume by checking the live branch and running that test on the actual device.
