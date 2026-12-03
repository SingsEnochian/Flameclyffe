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
