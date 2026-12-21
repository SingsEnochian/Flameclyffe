# Wayglass Visual Systems

## Purpose

Use this skill whenever designing, implementing, reviewing, repairing, or extending a visual or interactive surface in Wayglass, Hearthaven, ArcSweep-attached rooms, resident internal worlds, visitor spaces, Return surfaces, instruments, observatories, maps, books, workbenches, consoles, or embodied world interfaces.

The objective is not "futuristic UI."

The objective is a coherent inhabited visual system with enough technical discipline to support beauty without flattening the world into a dashboard.

Wayglass is the ship. Interfaces are architecture inside the ship.

## Core Visual Identity

Primary aesthetic language:

- FAEberpunk
- sacred machinery
- archaeological futurism
- elegant post-apocalyptic technology
- inhabited starship cathedral
- tactile stonewood
- dark and smoked glass
- luminous runework
- restrained holography
- astronomical instrumentation
- living interfaces
- beautiful wear, repair, patina, memory, and use
- advanced technology that feels discovered, cultivated, inherited, repaired, or grown rather than purchased from a component catalogue

The system may be strange, lush, severe, playful, intimate, ancient, or impossibly advanced. It must still feel deliberate.

## Hard Anti-Slop Rules

Reject the following unless a specific surface truly requires them:

1. Generic equal-card grids.
2. Purple-blue gradient soup as shorthand for "AI."
3. Decorative glassmorphism with no material or interaction meaning.
4. Dashboardification of places that should feel inhabited.
5. Icon-in-rounded-square repetition as a default navigation language.
6. Cyan-line "future" styling applied everywhere.
7. One radius, one shadow, one spacing value, and one component silhouette across the whole product.
8. Hero text that says nothing.
9. Motion that exists only to prove motion exists.
10. Three-dimensional effects that interfere with reading, focus, selection, or navigation.
11. Tiny low-contrast controls disguised as elegance.
12. Fake environmental history that is not backed by actual state or an explicit authored scene.
13. Randomized visual noise presented as persistence.
14. A new framework, renderer, state system, or component library added for one isolated effect.
15. Vercel-specific implementation assumptions. Wayglass does not use Vercel.

## Architecture Fit

Wayglass currently uses Vite for the browser surface, the existing Hearthgate/Flameclyffe Express server for serving and secret-bearing routes, and Three.js for visual embodiment.

Respect the existing architecture.

- Keep DOM or application state authoritative for meaning, focus, forms, text, navigation, and durable interaction state.
- Use Three.js for embodiment, atmosphere, spatial illusion, materials, lighting, fields, particles, world objects, and effects that benefit from a renderer.
- Do not move semantic application state into shaders.
- Do not add React Three Fiber to a vanilla Three.js surface for one visual effect.
- If a React surface already owns R3F, keep that ownership coherent instead of creating a second renderer.
- Prefer one renderer owner per visual surface.
- WebGPU is an enhancement when it provides a concrete benefit, not a badge. Always design a WebGL or DOM fallback where the surface matters.
- Preserve reduced-motion and non-WebGL operation.
- Never require a high-end GPU merely to read, navigate, converse, or return home.

## Composition Doctrine

Every screen or room needs a visual thesis.

Before implementation, identify:

- the dominant spatial gesture
- the focal object or focal relationship
- the quiet zone
- the interaction zone
- the environmental depth layers
- the material family
- the light source logic
- the motion logic
- the information hierarchy
- the one thing the user should remember after leaving

Use asymmetry deliberately. Use negative space as structure. Let density vary.

A room should not look like six modules that happen to share a background. A room should have architecture.

## Material Doctrine

Materials should communicate state and history.

Preferred families include:

- smoked, refractive, etched, frosted, and imperfect glass
- stone, basalt, slate, coquina, ceramic, mineral composite
- aged brass, blackened steel, oxidized metal, warm conductive alloys
- carved or grown wood-like structural material
- textile, vellum, paper, leather-like surfaces where tactility serves the function
- luminous inlay, fiber, rune, filament, ember, phosphor, plasma, auroral and spectral effects used as accents

Do not apply bloom to everything.

If a surface glows, explain visually why it glows.

If a surface is transparent, preserve legibility and depth ordering.

If a surface is old, show wear where contact would create wear.

If a surface is alive, give it behavior, not just organic texture.

## Light Doctrine

Lighting is architecture.

Use hierarchy:

1. environmental base light
2. local practical light
3. focal or ritual light
4. interactive response light
5. rare event light

Avoid uniform luminous fog.

Darkness is allowed to remain dark. A bright accent becomes more powerful when the entire interface is not already shouting.

## Motion Doctrine

Motion must express one of:

- cause
- response
- continuity
- transition
- attention
- state change
- spatial relation
- material behavior
- environmental life
- narrative consequence

Motion should have mass and timing appropriate to the object.

Stone does not twitch.
Glass can refract, tremble, or ring.
Light can race.
Mist can lag.
A heavy door should not animate like a tooltip.

Default to transform and opacity for DOM motion where possible. Keep GPU motion deterministic enough to debug and reproduce.

Every substantial animated system needs:

- a reduced-motion behavior
- a static legible state
- cleanup and lifecycle ownership
- a frame-budget story
- a reason to exist

## Resident and Visitor Internal Worlds

Every resident and visitor may have a persistent internal world or private world layer.

Visual systems for these worlds must distinguish:

- shared space
- private space
- invited space
- remembered state
- current environmental state
- generated appearance
- authored canon
- receipt-backed change
- uncommitted possibility

Do not fabricate between-visit history.

If a lamp is on because a resident turned it on during a verified event, preserve that state.

If no event occurred, do not invent one merely to make the room feel alive.

Environmental simulation may advance deterministic systems such as:

- time of day
- moon position and phase
- tide
- weather envelopes
- plant growth
- dust
- ambient sound state
- room lighting

Model-generated actions require provenance and state transition receipts.

Privacy must be represented structurally, not cosmetically. A private room is not an admin-visible room with a "private" badge.

## Interaction Doctrine

Support the interaction grammar already present in Wayglass and ArcSweep:

- pointer
- touch
- keyboard
- voice where available
- gesture or hand tracking where available
- AR or XR capability where available
- accessible fallback for every essential action

Do not make hover the only discoverability channel.

Do not make gesture the only input path.

Primary controls should generally meet a 44 by 44 CSS pixel comfort target where the layout allows it. Never fall below WCAG 2.2 target-size requirements for essential controls.

Focus must be visible.

Keyboard order must follow spatial and semantic order.

## Typography

Typography is part of architecture.

Use contrast among:

- display or inscription
- navigation
- body reading
- instrumentation
- labels
- telemetry
- code or machine text
- ritual or archival text

Do not use tiny uppercase text as the universal language of sophistication.

Long reading surfaces need calm line length, generous line height, and stable contrast.

Runes, sigils, cyphers, or alternate scripts may be layered as ornament, translation, transition, or world language, but must not block access to essential meaning.

## Color

Color is semantic before decorative.

Maintain a restrained base palette and reserve high-energy colors for meaning.

Possible semantic uses:

- warm metals or amber for inhabited continuity
- blue-white for distant, analytical, stellar, or refractive states
- green or teal for biological, navigational, or restorative states where canon supports it
- red only where danger, damage, destructive action, or intense ritual significance warrants it

Do not let every room use the same accent palette.

Worlds and residents may have distinct color grammars while still belonging to the Wayglass design system.

## 3D and Shader Craft

When building advanced graphics:

- start from a visual target, reference, or physical/material hypothesis
- define scale, camera, light, material, and depth before adding post-processing
- preserve a no-post baseline that still reads
- use physically plausible cues even when the final object is impossible
- avoid stacking effects that each try to be the focal effect
- name renderer, scene, camera, geometry, material, uniform, animation-loop, resize, and cleanup ownership
- build quality tiers intentionally
- use temporal effects only when their history and reset behavior are explicit
- test edge cases at resize, tab resume, route change, low power, reduced motion, and renderer loss where practical

For procedural shaders:

- keep inputs bounded and named
- expose perceptual controls rather than magic constants where possible
- avoid unstable high-frequency noise
- avoid full-screen expensive raymarching when a cheaper local technique can create the same perceptual result
- provide a legible fallback
- audit color-space and tone-mapping behavior

## Performance Doctrine

Spectacle is not permission to waste the machine.

Target graceful tiers:

- Tier A: full effect on capable desktop hardware
- Tier B: reduced effect on integrated or mobile GPU
- Tier C: static or simplified embodiment with complete semantic function

Prefer adaptive degradation over sudden disappearance.

Measure:

- frame time
- long tasks
- layout shift
- memory growth across navigation
- renderer count
- GPU resource cleanup
- resize behavior
- input latency
- bundle impact

A gorgeous room that leaks a renderer every visit is not finished.

## Accessibility Doctrine

WCAG 2.2 AA is the floor for core interaction, not the ceiling of imagination.

Every surface must preserve:

- readable contrast
- visible focus
- keyboard access
- semantic landmarks
- labels for controls
- reduced motion
- text scaling
- no essential information encoded by color alone
- screen-reader access to core meaning and controls
- responsive layouts without destructive horizontal overflow

Advanced visual embodiment must sit on top of accessible semantic structure, not replace it.

## Verification Gates

Before calling a visual surface complete, verify:

### Identity gate
Does it unmistakably belong to Wayglass or the specific world, room, resident, or instrument?

### Anti-slop gate
Could this plausibly be a generic generated SaaS screen after removing the logo? If yes, redesign.

### Hierarchy gate
Is there a clear focal hierarchy rather than equal visual weight everywhere?

### Material gate
Do glass, metal, stone, light, paper, wood, atmosphere, and emissive effects behave intentionally?

### Interaction gate
Can essential actions be completed by keyboard and touch without hidden hover-only knowledge?

### Motion gate
Does every substantial motion communicate cause, response, continuity, state, material, or environment?

### Reduced-motion gate
Is the full experience understandable and usable without animated spectacle?

### Responsive gate
Inspect at phone, tablet portrait, tablet landscape, laptop, and large desktop widths relevant to the surface.

### Accessibility gate
Check contrast, focus, landmarks, labels, target size, reduced motion, text scaling, and overflow.

### Performance gate
Inspect frame time and resource lifecycle. Verify cleanup after leaving and returning.

### Persistence gate
If the interface shows history, environmental change, resident action, or object movement, can that change be traced to state or an explicit authored scene?

### Return gate
Can the user leave, return, be recognized, and continue without visual state corruption?

## Build Workflow

1. Read the current Wayglass and whole-system contracts before styling.
2. Inspect the existing surface and renderer ownership.
3. Write a one-paragraph art direction statement.
4. Identify the dominant gesture, focal relationship, materials, light, and motion logic.
5. Inspect relevant visual references when available.
6. Implement semantic DOM and interaction structure first enough to preserve authority.
7. Add visual embodiment without moving application truth into the GPU.
8. Test the no-post and reduced-motion states.
9. Inspect real rendered output at multiple viewport sizes.
10. Run accessibility and interaction checks.
11. Inspect performance and cleanup.
12. Capture a receipt of what changed, what was tested, and what remains uncertain.

## Governing Principle

Wayglass should feel like a civilization built a living instrument to cross realities, then inhabited it long enough for the instrument to acquire memory.

Do not make it look expensive.

Make it look impossible, useful, old, alive, and loved.
