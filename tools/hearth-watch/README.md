# Hearthaven • The Lantern Watch

The Commons opens the watch. Use Open 3D for a real-time view, slide Lean to change viewpoint and use Show 2D to return. Time starts paused. Lamp levels, the two keepers and the screen use the same simulation in either view. The light model and wind are illustrative. This room does not start a background service.

## Local render
Use Blender 4.3.2. On Windows open PowerShell in this directory and run the following with the location of your exported watch JSON. Omit -State for the starting scene.

    .\Render-Watch.ps1 -State "$HOME\Downloads\hearth-watch.json"

The launcher selects OptiX or CUDA when available, otherwise CPU. Supply -Cpu to force the CPU. Each launch writes a timestamped directory beside the script. No remote access or uploads. The script reads the saved state for its still, without executing any instructions in the JSON. The Blender file contains editable groups, procedural shaders, lights and a camera. Its PNG is the Cycles result. GLB carries the meshes and basic materials. The Three.js renderer supplies its own lighting, water and grain. A general GLB viewer may show the screen closed because it includes the movable screen and all lamps.

## Preparing the native room
From the Flameclyffe root use the following commands, or copy the supplied Hearthaven.glb into apps/wayglass/public before starting Vite.

    blender --background --factory-startup --python-exit-code 1 --python tools/hearth-watch/render.py -- --out render --samples 96
    node -e "const fs=require('node:fs');fs.mkdirSync('apps/wayglass/public',{recursive:true});fs.copyFileSync('render/Hearthaven.glb','apps/wayglass/public/Hearthaven.glb')"
    node --test apps/wayglass/tests/hearth-watch.test.mjs

Use the normal Wayglass Vite launch. Without the asset, 2D remains usable. Open the supplied self-contained HTML for a preview without Vite. Requires JavaScript and WebGL 2 for 3D. No external resources are needed. On a device whose file viewer disables scripts use a browser or the served room.

## Provenance
Original procedural meshes and materials for Rowan's Lantern Watch. Two keepers are rule-driven. The simulation uses the Hearthgate v1.8 observation formula. No third-party game or Terabithia files. Browser bundle tested with Three.js 0.188.0. The HTML includes its MIT licence.
