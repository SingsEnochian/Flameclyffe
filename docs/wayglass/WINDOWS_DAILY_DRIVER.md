# Wayglass Operating System: Windows daily driver

This runbook uses the canonical integrated branch, `wayglass/ubuntu-daily-driver`. It reuses the existing Hearthgate server and Wayglass client; it does not create a second runtime.

## Browser client on Windows

Install Node.js 24 and npm 11. From PowerShell:

```powershell
git clone --branch wayglass/ubuntu-daily-driver https://github.com/SingsEnochian/Flameclyffe.git C:\Wayglass
Set-Location C:\Wayglass
npm ci
npm ci --prefix apps/starwell-server --omit=dev
node scripts/wayglass-local.mjs --doctor
node scripts/wayglass-local.mjs
```

Open http://127.0.0.1:5186/ on the same computer. The launcher starts the loopback Hearthgate host on port 3000 and Vite on port 5186, checks for stale processes, probes installed Ollama models, and verifies that an already-running host exposes the passwordless local route catalogue before reusing it. It does not kill unrelated processes. If it reports a stale host, stop the old Wayglass process yourself and relaunch.

The root page opens the spatial desktop. Open **Apps** to choose Living Light, MaterialCraft Obsidian or Quiet, or summon the source-faithful WITH-001 Wyrdrune reading. It is a visual reading only and does not execute WTL or play sound. The prior shell remains available at `/?shell=legacy`.

## Local model access

The Windows launcher enables `WAYGLASS_PASSWORDLESS_LOCAL=1` for the local server by default. Ordinary conversation uses only the local Ollama routes and does not require a House Steward sign-in, Supabase sign-in or a bearer token. The server accepts this exception only from direct loopback callers and the known local UI origins. Forwarded/proxy requests, cross-origin requests, remote providers, private checkpoints and administrative endpoints remain protected.

Ollama is optional and the launcher never downloads model weights. It probes installed tags and prefers `qwen3.5:4b`, then the existing Ornith and Codebooga choices, then the first installed model. Set `WAYGLASS_LOCAL_MODEL` to choose another installed tag explicitly. To disable the passwordless local exception deliberately, set this before launching:

```powershell
$env:WAYGLASS_PASSWORDLESS_LOCAL = '0'
```

A remote web deployment does not inherit this exception. Remote access requires the separately reviewed authenticated gateway; do not expose ports 3000 or 5186 to the LAN or internet.

## Native Windows desktop

For the Electron development build, install root and host dependencies first, then:

```powershell
npm ci
npm ci --prefix apps/starwell-server
npm --prefix apps/starwell-server run electron:dev
```

The Electron host also enables passwordless local conversation by default while keeping its server bound to loopback. To build the x64 NSIS installer:

```powershell
npm --prefix apps/starwell-server run electron:build:win
```

## Verification and recovery

- Run `node scripts/wayglass-local.mjs --doctor` to inspect Node, Ollama, UI freshness, host health and local route availability without starting processes.
- If port 5186 or 3000 belongs to a stale process, stop that process deliberately; the launcher will not kill it.
- Test a harmless local model turn in Watercolour and confirm the response receipt identifies the installed local model.
- Test Feather and reduced-motion controls before enabling animation-heavy work.
- The automated Windows installer workflow verifies packaging. It does not prove that a particular installed model or the user's local machine has been exercised.
