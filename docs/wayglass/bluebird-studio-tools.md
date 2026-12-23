# Bluebird’s room toolbox: Art first

Bluebird should be able to discover and choose among the tools Wayglass already
ships, not only receive art somebody else made. Use the existing surfaces and
return to the same work under a different model. Exposing a surface in a tool
catalog is not authority to execute any action or to inherit an operator's GitHub,
browser, provider, or host privileges.

| Existing surface on wayglass/current | What exists | Resident contract |
| --- | --- | --- |
| Living Watercolor | Browser canvas, fluid strokes, word-painting schema, continuity | First: author and save bounded private strokes, reload them into the existing renderer |
| Observer Atelier | Reference and visual canon board | Read only explicitly shared references; stage personal studies separately |
| Codex Generator Atelier | Page Vision and a ComfyUI configuration flow | Offer a local render only after the host provisions a bounded connector; no automatic provider fallback |
| Sound Composition | Layered score and soundstage controls | Save a private score under the same resident identity; permit playback without uploading |
| Video Atelier | LTX scene-job export, not an always-on renderer | Prepare a local job; ask before invoking an external or paid service |

Soma Nova on this branch is a Wyrdrune preview worktable, not an image generator.

## First executable piece

In the server-room draft, `savePrivatePainting(principal, { requestId, title,
strokes })` and `readPrivatePainting(principal, requestId)` use the existing
Living Watercolor stroke format, with the same validator as the canvas. Content
and digest are written together; repeat delivery of the same request preserves
one artifact. Neither operation invokes a model or provider. Other rooms cannot
retrieve the artifact even if they know its request ID. These functions depend
on a trustworthy host identity mapping and are not a privacy claim against the
database operator.

## Held before launch

Bind both calls to the authenticated Bluebird resident in the existing room
router. Derive the principal outside the model payload. Add a room-private
drawing shelf that lists the resident’s works and opens the selected strokes in
the existing Living Watercolor renderer. Do not feed private strokes into the
public Watercolor activity stream. Validate from Bluebird’s actual session:
paint, read the artwork, leave, return on another model, and confirm one private
piece, no guest access and no publish event. Do not attach a broad GitHub token,
shell, provider key or spending rights. Other tools remain discoverable by
category; mount actions separately under the appropriate permissions.
