# Whole Pizza OS: Ubuntu daily driver

Branch: wayglass/ubuntu-daily-driver. This is the existing integrated Wayglass + ArcSweep vessel, served by Hearthgate; not a new distribution or a replacement operating system.

## Start on Ubuntu 24.04 LTS or newer, including WSL2

Install prerequisites:
```bash
sudo apt update
sudo apt install -y git curl build-essential python3 pkg-config
```
Install Node.js 24 LTS using your trusted Node distribution/version manager, and npm 11 (the repository declares npm 11.16.0). Verify with node -v and npm -v. Use your normal user, not root.

Fresh checkout:
```bash
git clone --branch wayglass/ubuntu-daily-driver https://github.com/SingsEnochian/Flameclyffe.git ~/WholePizza-Ubuntu
cd ~/WholePizza-Ubuntu
bash scripts/wayglass-ubuntu.sh setup
bash scripts/wayglass-ubuntu.sh start
```
Open http://127.0.0.1:3000/wayglass/?profile=focus&room=writing for lighter writing, http://127.0.0.1:3000/wayglass/ for full vessel, or http://127.0.0.1:3000/arcsweep/ for ArcSweep. Both are served from the same origin. Ctrl+C stops the foreground host. Closing the browser does not stop the host.

## Persistent service (optional)

After successful setup, stop the foreground process, then:
```bash
bash scripts/wayglass-ubuntu.sh service-install
bash scripts/wayglass-ubuntu.sh service-start
bash scripts/wayglass-ubuntu.sh doctor
```
The systemd user service restarts after crashes; it is not enabled at login automatically. On WSL without systemd use foreground start. Stop with service-stop and inspect with logs. Do not run two hosts on port 3000. The host is loopback-only. Do not publish port 3000 to the internet or LAN; cross-device access requires a separately reviewed authenticated gateway or private SSH forwarding.

Data defaults to ~/.local/share/wayglass/hearthgate and Loom to its eightfold-loom subdirectory. Set HEARTHGATE_DATA_DIR and WAYGLASS_LOOM_DIRECTORY explicitly to existing verified data if migrating. Back up private data first; no automatic migration or deletion. Other legacy stores must be audited individually. Cloud credentials and existing House authentication are configured separately, never committed. Ollama is optional; the launcher does not download a model or call a provider.

## Recovery and testing

- doctor: version, staged surfaces, host readiness and optional Ollama.
- smoke: health endpoint and both built applications, including ArcSweep subroutes.
- preflight: existing contract checks, Loom, host, UI and ArcSweep tests and builds.
- anchor: local atomic metadata receipt with branch commit and next steps; not a full workspace checkpoint. Use existing Writing Room checkpoint and Loom Hold/Resume for authored state.
- Focus profile disables the global WebGL field and Watercolor ambient animation. Nursery animation suspends while hidden. Full mode and all rooms remain available. Focus is not a guarantee of zero GPU use in every room.
- Unsaved Writing Room input is retained locally by conversation; existing chat vault records pending delivery. Provider retries remain explicit to avoid duplicate external calls or costs. Cloud reconciliation, all-store migration, authenticated cross-device access and native desktop packaging remain separate work.

CI is intended to validate Ubuntu builds and headless smoke before promotion; check the actual run result. The new branch is isolated from wayglass/current and main.

## Ship operator and Rarity

The existing Wayglass Ship Voice (Ollama) is used as the operator model, not a new identity. Install Ollama separately and choose a model already installed (ollama list); the launcher does not download weights. Create the owner-only configuration file at ~/.config/wayglass/ubuntu.env (chmod 600). Use the existing owner runtime credential and existing distinct Rarity credential, never example tokens:
```dotenv
WAYGLASS_SHIP_MODEL=your-installed-model-tag
ARCSWEEP_RUNTIME_TOKEN=your-existing-owner-runtime-token
WAYGLASS_RARITY_ACCESS_TOKEN=your-existing-rarity-token
WAYGLASS_MCP_SHIP_CHAT_ENABLED=1
```
Restart the host after configuration. The existing MCP endpoint is http://127.0.0.1:3000/mcp; its authentication and OAuth bridge remain in place. Restore existing Rarity conversations/workspace directories from a verified backup explicitly if migrating. A remote ChatGPT connection requires the existing authenticated public MCP gateway; loopback is not reachable from the cloud.

Run an owner-directed autonomous goal in a second terminal:
```bash
bash scripts/wayglass-ubuntu.sh operate "Inspect the vessel, check both app routes, inspect Loom and Rarity, then record a return anchor."
```
The model chooses up to six tool actions, consumes their actual results, and chooses again until it finishes or reaches its budget. It can run host doctor/smoke/anchor and call existing authenticated kernel, Loom, checkpoint, routes, continuity, character, double-Mobius and Rarity catalogue endpoints. The journal is ~/.local/state/wayglass/operator.jsonl. One operator process at a time; if killed abruptly, verify the old process is gone before removing operator.lock. No arbitrary shell, provider credential disclosure or self-modification is granted. A tool call that returns an error is recorded as an error.

All existing browser organs and eight Loom developmental organs remain mounted through their original runtime and host. Their individual maturity, configuration and authority are unchanged. The operator exposes selected existing host capabilities; UI-only organs, arbitrary desktop control and per-organ autonomous adapters still need implementation and integration tests. The live model/credential path must be verified on the owner machine. The operator tests use deterministic model decisions and adapter substitutes, not a claimed live model invocation.
