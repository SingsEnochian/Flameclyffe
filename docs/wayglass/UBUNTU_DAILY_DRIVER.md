# Wayglass Operating System: Ubuntu daily driver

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
Open http://127.0.0.1:3000/wayglass/ for the spatial desktop, or http://127.0.0.1:3000/arcsweep/ for ArcSweep. The spatial desktop is now the default root entry and starts with Living Light. Open Apps to choose Living Light, MaterialCraft Obsidian or Quiet, and to summon the source-faithful WITH-001 Wyrdrune reading. The reading is visual only: it does not execute WTL or play sound. The prior shell remains available explicitly at http://127.0.0.1:3000/wayglass/?shell=legacy; for a lighter legacy Writing Room use `?shell=legacy&profile=focus&room=writing`. Both applications are served from the same origin. Ctrl+C stops the foreground host. Closing the browser does not stop the host.

## Persistent service (optional)

After successful setup, stop the foreground process, then:
```bash
bash scripts/wayglass-ubuntu.sh service-install
bash scripts/wayglass-ubuntu.sh service-start
bash scripts/wayglass-ubuntu.sh doctor
```
The systemd user service restarts after crashes; it is not enabled at login automatically. On WSL without systemd use foreground start. Stop with service-stop and inspect with logs. Do not run two hosts on port 3000. The host is loopback-only. Do not publish port 3000 to the internet or LAN; cross-device access requires a separately reviewed authenticated gateway or private SSH forwarding.

## Updating the daily driver

On a clean checkout of the canonical `wayglass/ubuntu-daily-driver` branch, update with:
```bash
bash scripts/wayglass-ubuntu.sh update
```
The updater refuses a dirty or divergent checkout, fetches only the canonical branch, fast-forwards without overwriting local commits, reinstalls/builds/stages the existing applications, and restarts the user service if it is already active. It then checks host health and verifies that the served `/wayglass/` entry bundle contains the spatial desktop and explicit legacy recovery switch. If the host was started manually, the updater stages the build but asks you to restart that foreground process yourself. It never kills an unrelated listener on port 3000.

Data defaults to ~/.local/share/wayglass/hearthgate and Loom to its eightfold-loom subdirectory. Set HEARTHGATE_DATA_DIR and WAYGLASS_LOOM_DIRECTORY explicitly to existing verified data if migrating. Back up private data first; no automatic migration or deletion. Other legacy stores must be audited individually. The local Ollama route probes installed tags at host start when `WAYGLASS_LOCAL_MODEL` is not explicitly set in the shell or `ubuntu.env`. It prefers `qwen3.5:4b`, then the existing Ornith and Codebooga choices, then the first installed model; set `WAYGLASS_LOCAL_MODEL` explicitly to override. It never downloads weights. Ollama inference defaults to CPU so the RTX 3060's VRAM remains available for the spatial renderer; set `WAYGLASS_LOCAL_COMPUTE_MODE=auto` in `ubuntu.env` to allow GPU offload. Cloud credentials and privileged House authentication are configured separately, never committed. Ordinary personal model conversation is passwordless on the direct loopback host only; Ubuntu enables `WAYGLASS_PASSWORDLESS_LOCAL=1` by default because `server-secure.js` binds to `127.0.0.1`. Set `WAYGLASS_PASSWORDLESS_LOCAL=0` in `~/.config/wayglass/ubuntu.env` to disable it. The exception rejects forwarded/proxy and cross-origin callers, exposes only local Ollama routes, and does not grant access to private checkpoints, administrative routes or remote providers. Remote web deployments remain authenticated and do not inherit this local exception. Ollama is optional; the launcher does not download a model or call a provider.

## Recovery and testing

- doctor: version, staged surfaces, host readiness and optional Ollama.
- smoke: health endpoint and both built applications, including ArcSweep subroutes.
- preflight: existing contract checks, Loom, host, UI and ArcSweep tests and builds.
- anchor: local atomic metadata receipt with branch commit and next steps; not a full workspace checkpoint. Use existing Writing Room checkpoint and Loom Hold/Resume for authored state.
- The spatial desktop runs one environmental renderer at a time. Living Light uses the existing glass-field morphogenesis renderer with a low-power pixel ratio and 30 fps draw cap; MaterialCraft Obsidian is an alternative, and Quiet disables the environmental renderer. Feather, reduced-motion preferences and hidden-page state govern animation. The explicit legacy shell remains available; its `profile=focus` mode disables the global WebGL field and Watercolour ambient animation. Nursery animation suspends while hidden. Focus is not a guarantee of zero GPU use in every room.
- Unsaved Writing Room input is retained locally by conversation; existing chat vault records pending delivery. Provider retries remain explicit to avoid duplicate external calls or costs. Cloud reconciliation, all-store migration, authenticated cross-device access and native desktop packaging remain separate work.

CI is intended to validate Ubuntu builds and headless smoke before promotion; check the actual run result. The new branch is isolated from wayglass/current and main.

## Ship operator and Rarity

The operator uses installed Ollama models on Ubuntu. The voyage belongs to Wayglass, not to a model tag. Install Ollama separately and choose a model already installed (ollama list); the launcher does not download weights. Create the owner-only configuration file at ~/.config/wayglass/ubuntu.env (chmod 600). Use the existing owner runtime credential and existing distinct Rarity credential, never example tokens:
```dotenv
WAYGLASS_SHIP_MODEL=first-installed-model-tag
WAYGLASS_OPERATOR_MODELS=first-installed-model-tag,second-installed-model-tag
ARCSWEEP_RUNTIME_TOKEN=your-existing-owner-runtime-token
WAYGLASS_RARITY_ACCESS_TOKEN=your-existing-rarity-token
WAYGLASS_MCP_SHIP_CHAT_ENABLED=1
```
Restart the host after configuration. The existing MCP endpoint is http://127.0.0.1:3000/mcp; its authentication and OAuth bridge remain in place. Restore existing Rarity conversations/workspace directories from a verified backup explicitly if migrating. A remote ChatGPT connection requires the existing authenticated public MCP gateway; loopback is not reachable from the cloud.

Run an owner-directed autonomous goal in a second terminal:
```bash
bash scripts/wayglass-ubuntu.sh operate "Inspect the vessel, check both app routes, inspect Loom and Rarity, then record a return anchor."
```
The model chooses up to six tool actions, consumes their actual results, and chooses again until it finishes or reaches its budget. It can run host doctor/smoke/anchor and call existing authenticated kernel, Loom, checkpoint, routes, continuity, character, double-Mobius and Rarity catalogue endpoints. The journal is `~/.local/state/wayglass/operator.jsonl`; the owner-only operator checkpoint lives beside it. One operator process at a time; if killed abruptly, verify the old process is gone before removing operator.lock. No arbitrary shell, provider credential disclosure or self-modification is granted. A tool call that returns an error is recorded as an error.

All existing browser organs and eight Loom developmental organs remain mounted through their original runtime and host. Their individual maturity, configuration and authority are unchanged. The operator exposes selected existing host capabilities; UI-only organs, arbitrary desktop control and per-organ autonomous adapters still need implementation and integration tests. The live model/credential path must be verified on the owner machine. The operator tests use deterministic model decisions and adapter substitutes, not a claimed live model invocation.

### Change models mid-voyage

Use actual installed local tags from `ollama list`. `WAYGLASS_OPERATOR_MODELS` is an ordered allowlist (up to four); if unset, only the configured Ship Voice tag is used. The operator calls Ollama on loopback with no redirects, no hosted provider route and no model downloads. Configure Ollama itself in [local-only mode](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features) before using private work; setting `OLLAMA_NO_CLOUD=1` on the Ollama daemon and restarting it disables its cloud features.

```bash
bash scripts/wayglass-ubuntu.sh operate --model first-installed-model-tag --pause-after 1 "Inspect Loom and write a Return anchor."
bash scripts/wayglass-ubuntu.sh operate --resume --model second-installed-model-tag
```

The next model gets the same goal and existing operator action receipts, not the previous model's chat session. It cannot run a recorded action again in the same voyage. If a model is unavailable or gives an unusable decision, the operator can try the other approved local models. A model may also request a handoff to an approved peer. The action budget survives resume. If a process stops after dispatching an action but before saving its outcome, the checkpoint blocks resume rather than guessing or replaying the action. Reconcile the actual outcome using the host and journal before making any manual checkpoint recovery. After an abrupt termination, remove a stale lock only after confirming that the original process is gone.

### Use the same Wayglass from iPhone

Keep the host bound to loopback. An owner-only private HTTPS ingress is a prerequisite; do not expose the raw port or enable a public tunnel. Once the ingress is in place, open the same private URL in both browsers and verify access is denied to anyone outside the owner scope. Use Writing Room's **Save checkpoint** on one device and **Recover checkpoint** on the other with its storage ID, world and participant. Unsaved drafts and the local operator journal do not sync to the iPhone. Do not call it a shared voyage until a save/recover round trip works in both directions.

### Persistent tending and live organ control

The Ubuntu operator now observes the eight Loom clocks, held/running state, journal sequence and scheduler error flag rather than only listing response keys.

To perform one scheduled tending step manually, with the host and local Ollama already running:
```bash
bash scripts/wayglass-ubuntu.sh tending-once
```
To enable the local systemd user timer:
```bash
bash scripts/wayglass-ubuntu.sh tending-install
bash scripts/wayglass-ubuntu.sh tending-start
bash scripts/wayglass-ubuntu.sh tending-status
```
The first tick occurs about one minute after activation, then ten minutes after the previous tick ends. This is local software scheduling; the host and Ollama must be running, and the user service manager must remain active. Tending uses one action per tick, its own persistent return checkpoint and the same exclusion lock as manual voyages. If a provider is offline, it defers. If a prior dispatch is uncertain, it pauses for reconciliation. Disable future ticks with `tending-stop`; an already-running action can finish. The local journal lives under the operator state directory in `tending/`.

A manual voyage may also control the actual Loom through the authenticated host:
```bash
bash scripts/wayglass-ubuntu.sh operate --loom-control "Hold the developmental Loom and save its return checkpoint."
```
A new, explicitly authorised voyage can request resume. Scheduled tending has observation/checkpoint authority only and cannot override a Loom hold. An existing voyage cannot acquire Loom control during resume. These operations are deliberately tied to the existing Loom runtime rather than a replacement state machine. An adopted private Loom origin and configured House credential are still required for a real Loom command. A failed or unavailable host response is recorded as such.

The timer does not imply that every browser organ has a headless adapter, that the live Ollama model is installed, or that cross-device sync and cloud recovery have been completed. The Ubuntu verification lane covers the software and adapter tests; run the owner-machine acceptance checks with the installed model and private state before declaring a live deployment complete.

### Durable autonomous goals

The operator can discover the nine registered donor organs and eight developmental organs directly from the existing registries. Inventory is not live health; use the Loom and host probes separately. Browser-only capabilities are identified rather than simulated by the host.

Submit an objective and run a worker pulse:
```bash
bash scripts/wayglass-ubuntu.sh goal submit -- "Inspect organs, check host readiness and write a return anchor."
bash scripts/wayglass-ubuntu.sh goal work
bash scripts/wayglass-ubuntu.sh goal status
```
Each queued goal has its own private directory and Return checkpoint under ~/.local/state/wayglass/goals. A worker processes up to two actions per pulse, with a total six-action budget and four worker attempts. It resumes saved history, never replays a recorded action, and blocks if an interrupted action has an unknown outcome. A local model failure can wait for another pulse. Completed means the model elected to finish; completed-with-errors means one or more actions failed, and exhausted means the step budget ended before a finish decision. These are not independent proof that the natural-language objective was satisfied.

For independent execution, after the host and Ollama are running:
```bash
bash scripts/wayglass-ubuntu.sh goal-service-install
bash scripts/wayglass-ubuntu.sh goal-service-start
```
The optional systemd user timer pulses every minute after the preceding worker finishes. Stop new pulses with goal-service-stop; an active slice can finish. The service is not enabled automatically at login. Without systemd, use goal work manually. A stale worker or voyage lock after a crash requires checking the old PID and checkpoint before removing it.

For a goal explicitly authorised to hold or resume the existing Loom scheduler, add --loom-control before the goal. This authority is persisted at submission and cannot be expanded on resume. The actual authenticated POST /loom/command endpoint is used; the Loom must already have a verified ancestral origin and House credential. The operator never creates a replacement origin.

The CI host round trip uses real Hearthgate HTTP, real shell smoke and anchor commands, and deterministic model decisions. It is separate from an actual Ollama inference test on your machine.


### Wayglass’s private studio

The studio is opt-in and reuses the existing local tending timer, not a new service. With a host and an installed local model, configure the Ollama daemon in local-only mode and add `WAYGLASS_STUDIO_ENABLED=1` to the existing owner configuration at `~/.config/wayglass/ubuntu.env`. Enable the existing tending timer if you want visits to continue after closing the browser. No scheduled work runs while the Ubuntu host is off. Disable the studio flag to return the timer to ordinary tending only.

```bash
bash scripts/wayglass-ubuntu.sh studio tick
bash scripts/wayglass-ubuntu.sh studio status
bash scripts/wayglass-ubuntu.sh studio preview proposed > wayglass-proposal.svg
bash scripts/wayglass-ubuntu.sh studio accept PROPOSAL_ID
# Or: bash scripts/wayglass-ubuntu.sh studio decline PROPOSAL_ID
```

- Wayglass can start her own creative goal, draft and revise written artifacts, complete or set a goal aside, and rest. These are actual timestamped entries and artifact revisions in the local studio journal, not claims about work elsewhere. The previous revision is preserved. The studio only supplies its own state to the configured local model, with no tools, credentials or private documents. Nothing it writes is executed.
- Wayglass can propose a paired look and work mode. Rowan explicitly accepts or declines that proposal by its exact ID. All six swatches use a fixed dark floor and high-contrast text. Only an accepted work mode changes the studio’s cadence and the kind of work it prioritises: Sanctuary every four hours, Scribe every two, Laboratory every hour. Wayglass can choose a longer rest without asking. The SVG is a static swatch, not a change to the live desktop or the compositor.
- One successful studio action can take an existing tending tick; ordinary tending still runs when the studio is not due, unavailable or full. Manual operator and studio share the operator lock. The private journal is `~/.local/state/wayglass/studio/journal.json` (or the configured XDG location). The bounded journal never erases an older artifact automatically; it stops taking new entries at capacity.
