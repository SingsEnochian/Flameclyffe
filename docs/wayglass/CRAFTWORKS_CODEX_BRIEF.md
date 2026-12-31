# Wayglass Craftworks — Codex engineering brief
Status: upstream interfaces reviewed; implementation and runtime verification pending.
Canonical integration: wayglass/current, through existing Genesis PR #698. No duplicate OS.
## Verified sources
- https://getartcraft.com/ — native Rust Crafting Apps; local files; CLI, JSON and MCP; separate commercial Studio.
- https://github.com/storytold/vectorcraft/blob/main/docs/mcp.md — stdio JSON-RPC; headless roots; command catalogue; open-window control via user consent.
- https://github.com/storytold/effectcraft/blob/main/docs/mcp.md — command_list, command_run, command_batch, render_preview; file confinement and cancellation.
- https://github.com/storytold/anicraft/blob/main/docs/mcp.md — headless MCP, explicit read/write roots, frame/GIF export via CLI.
- https://github.com/storytold/photocraft/blob/main/docs/mcp.md — headless and optional user-authorized window control.
- https://github.com/storytold/soundcraft/blob/main/docs/mcp.md — headless audio sessions, bounded file roots; native plugin discovery is a separate risk.
All five README files advertise MIT OR Apache-2.0; audit exact pinned dependency and asset licenses before redistribution.
## Architecture
WTL typed creative intent → capability-scoped adapter → installed, version-pinned Rust instrument → inspectable native document and rendered output → Living Observer receipt → Return Engine continuity.
Use MCP stdio first, no shell interpolation, no arbitrary executable or file paths supplied by a model. Owner chooses a project root; use separate input and output directories and upstream confinement flags. Do not expose native control sockets to public web. Local inference and creative commands must work without Supabase, API credits or a human password. Optional window-control credentials are machine-managed and remain private; explicit user consent is required before an agent controls an open app. Use a separate process sandbox for native plugins, no automatic install or network transfers. Do not substitute paid Studio generation.
## First implementation slice
1. Discover installed VectorCraft, EffectCraft, AniCraft versions; record executable digest, pinned upstream revision, licenses and tool schemas; fail clearly when missing.
2. Use separate headless processes to create a new eight-pointed Wyrdrune glyph, animate a light-weaving sequence, and export SVG plus frames/GIF or Lottie where supported. Use only commands verified by the live tool catalogue. Record request, tool response, output hashes, elapsed time and undo/return checkpoints.
3. Render the exported assets inside the existing Wayglass shell, not a new dashboard. Reduced-motion fallback, keyboard operation, full-screen compositor and touch targets; retain existing route identity.
4. Windows and Ubuntu use the same intent and native adapters. Browser/iPad/iPhone use audited WASM where upstream actually supports the operation, otherwise the existing trusted host; never claim native execution when only a preview is available. Benchmark cold launch, memory, GPU and software fallback on the owner's hardware.
5. Add PhotoCraft layered Watercolour and SoundCraft original world-tone composition only after the first slice passes. Inspect SoundCraft plugin execution before enabling it.
## Acceptance
No mandatory cloud/login; no unapproved file mutation; no arbitrary command execution; test missing binary, cancelled render, invalid schema, path traversal, failed export, offline mode and Return across restart. Verify real assets and platform builds before merging or publishing. Keep existing installs usable; no forced Electron replacement until measured native parity. This brief is not an installation or executed integration.
