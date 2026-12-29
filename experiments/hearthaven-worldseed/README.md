# Worldseed 001
Single-process local persistence experiment. Run `node experiments/hearthaven-worldseed/world.test.mjs` and `node experiments/hearthaven-worldseed/server.test.mjs`.

Moving the chair needs a key. Start the server with `WORLDSEED_KEYS='{"yourname":"a-long-secret"}'` and the Godot room with `WORLDSEED_KEY=a-long-secret`. Looking is open to anything on this machine. Keys are a prototype door lock, not real authentication, and any keyholder can move the one chair. Run only one server per save file.

No network exposure. Clock is elapsed wall time, not a physics integrator. Future integration: canonical room and doorway capabilities, authenticated transport, Godot renderer. Do not deploy as-is.
