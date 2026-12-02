# FAEberpunk activation for the existing ship

The default launcher selected the preserved November 25 installation, whose source
did not match `wayglass/current`. That installation also contained private material
overrides. Canonical source already had the mineral assets, room compositions,
optical renderer and six material variations; another renderer was unnecessary.

The existing material preference now governs painted panels and the optical field
together. Registered room names and full surface identifiers resolve through the
existing registry. Absolute font references now pass through Vite's asset bundler,
so the same local, content-hashed fonts load in preview and on the authenticated
host. Room tracks and permission labels shrink and wrap without clipping content.
The working Wyrdrune conduit remains; the decorative Codex sigil is retired.

The shared helm and utility dock occupy layout space. Removed Watercolour-specific
fixed helms had squeezed navigation and covered the painting. Touch remains a
working instrument in the painting, separated from its introduction. A measured
layout variable accounts for the actual chrome height rather than assuming a
single header height on every device.

## Delivery and recovery

`npm run wayglass:deploy:server` builds and stages the existing host and writes
`wayglass-build.json`. The receipt identifies source HEAD, modified build inputs,
and SHA-256 hashes of the staged HTML, scripts, styles, fonts and host shim.
The installation verifier compares both staged and HTTP-served bytes:

```
node scripts/verify-wayglass-installation.mjs BASE_URL STAGED_ROOT EXPECTED_CANONICAL_SHA
```

The default launcher must require this verification before opening the ship.
A successful compilation or an unchanged script filename is insufficient.
The running candidate and replacement installation reuse the original private
host data owner; the old checkout, private launcher and data backup are retained.
Private paths and credentials do not belong in source receipts or public archives.

## Evidence and its limits

The existing visual harness enumerates every registered room. Chromium and WebKit
check desktop, iPad and iPhone browser profiles, declared fonts and material assets,
viewport reflow, clipped headings and overlapping helm controls. Keyboard traces,
target sizes and obscured controls remain available for inspection. The material
behaviour check exercises all six painted variations, persistence, real room
navigation, Feather and a WebGL-unavailable fallback; none may submit provider work.
Its receipt has a separate filename so it cannot replace the room capture receipt.
Every declared font is explicitly loaded before capture, with timed polling that
does not depend on a 3D compositor's animation frames. Failed captures include
their stage and font states. The Linux WebKit run exposed readiness timeouts in
the Nursery and Lift; those failures remain in the evidence archive.
CI installs its browser harness outside the application dependency tree. Installing
it with `npm install --no-save` at the root had changed 46 existing dependencies
after `npm ci`, so that run did not preserve the locked application environment.

The existing Living Cypher browser gate still tests the real timed animation,
Watercolour pigment response, Codex and manuscript recovery. Its clock pause now
allows a minute of protocol scheduling lead before the tested gesture; the exact
animation intervals and assertions are unchanged. The one-second lead failed on
a busy runner before it reached the browser. That failure is retained.
Writing's intermediate is now observed at a controlled browser-clock frame too.
The gate records the active scenario and uses bounded waits, so a missed animation
phase cannot leave a whole CI job waiting without an attributable failure.

Visual comparison uses the established composition and material references in
[FAEberpunk Living Ship Experience V2](FAEBERPUNK_LIVING_SHIP_EXPERIENCE_V2.md),
the authored mineral assets and the preserved before/after captures. The canonical
approved raster directory contains no images. Captures therefore remain marked
`awaiting-approved-reference`; a machine pass does not silently approve a new
visual baseline. Browser profiles and WebKit are distinct from physical Safari
and VoiceOver checks on an iPad or iPhone.

The original IBM encounter `dc7rl25pv6mc73bt0ic0` on `ibm_kingston`, its 128 genuine
ordered shots, provider archive, native Return and next unsubmitted circuit are
preserved. Priority Zero adds no developmental or quantum encounter events.
Phase II has no authority to spend additional IBM credits.

Observed results and remaining acceptance boundaries are recorded in
[the execution receipt](WTL_LOOM_002_PRIORITY_ZERO_RECEIPT.json).
