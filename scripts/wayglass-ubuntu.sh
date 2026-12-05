#!/usr/bin/env bash
# Ubuntu entrypoint for the existing Whole Vessel; no duplicate runtime.
set -Eeuo pipefail
umask 077
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
cd "$ROOT"
export PORT=3000
export HEARTHGATE_DATA_DIR="${HEARTHGATE_DATA_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/wayglass/hearthgate}"
STATE="${XDG_STATE_HOME:-$HOME/.local/state}/wayglass"
CONFIG="${XDG_CONFIG_HOME:-$HOME/.config}/wayglass/ubuntu.env"
HOST="$ROOT/apps/starwell-server"
BASE=http://127.0.0.1:3000
mkdir -p "$HEARTHGATE_DATA_DIR" "$STATE"
export WAYGLASS_LOOM_DIRECTORY="${WAYGLASS_LOOM_DIRECTORY:-$HEARTHGATE_DATA_DIR/eightfold-loom}"
export WAYGLASS_RARITY_MCP_STORE="${WAYGLASS_RARITY_MCP_STORE:-$HEARTHGATE_DATA_DIR/wayglass-rarity-mcp-conversations.json}"
export WAYGLASS_WORKSPACE_DIR="${WAYGLASS_WORKSPACE_DIR:-$HEARTHGATE_DATA_DIR/wayglass-workspace-projects}"
export WAYGLASS_RARITY_ACCESS_FILE="${WAYGLASS_RARITY_ACCESS_FILE:-$HEARTHGATE_DATA_DIR/wayglass-rarity-access.local.txt}"
# Initialise only known public seed files during setup/start, never during
# a health poll. Publish each complete file without replacing an existing one.
seed_public_data(){
  local seed source target staged
  for seed in rooms.json bridges.json signals.json; do
    source="$HOST/data/$seed"
    target="$HEARTHGATE_DATA_DIR/$seed"
    [[ -f "$source" && ! -e "$target" && ! -L "$target" ]] || continue
    staged="$(mktemp "$HEARTHGATE_DATA_DIR/.seed.XXXXXXXX")"
    if ! cp -- "$source" "$staged"; then
      rm -f -- "$staged"
      return 1
    fi
    if ! ln -T -- "$staged" "$target" 2>/dev/null && [[ ! -e "$target" && ! -L "$target" ]]; then
      rm -f -- "$staged"
      die "Could not initialise $target."
    fi
    rm -f -- "$staged"
  done
}
die(){ printf 'Wayglass: %s\n' "$*" >&2; exit 1; }
check_node(){
  command -v node >/dev/null || die 'Install Node.js 24 LTS first.'
  command -v npm >/dev/null || die 'Install npm 11 first.'
  [[ "$(node -p 'process.versions.node.split(".")[0]')" == 24 ]] || die 'Node.js 24 required by repository.'
  [[ "$(npm --version | cut -d. -f1)" == 11 ]] || die 'npm 11 required by repository.'
}
health(){ curl -fsS --max-time 3 "$BASE/api/v1/wayglass/healthz" | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{try{const b=JSON.parse(s);if(b.schema!=="wayglass.host-health/v0.1"||b.status!=="ready")process.exitCode=1}catch{process.exitCode=1}})' ; }
smoke(){
  health
  local html js_refs bundle js spatial_found=0 legacy_found=0
  html="$(curl -fsS --max-time 10 "$BASE/wayglass/")"
  js_refs="$(printf '%s' "$html" | grep -oE '(src|href)="[^"]+\.js"' | sed -E 's/^(src|href)="([^"]+)"$/\2/' | sort -u)"
  [[ -n "$js_refs" ]] || die 'Wayglass root did not expose JavaScript assets.'
  while IFS= read -r bundle; do
    [[ -n "$bundle" ]] || continue
    if [[ "$bundle" == ./* ]]; then bundle="/wayglass/${bundle#./}"; fi
    js="$(curl -fsS --max-time 10 "$BASE$bundle")"
    if grep -q 'spatial-root' <<<"$js"; then spatial_found=1; fi
    if grep -q 'legacy' <<<"$js"; then legacy_found=1; fi
  done <<<"$js_refs"
  [[ "$spatial_found" -eq 1 ]] || die 'Served Wayglass assets are missing the spatial desktop.'
  [[ "$legacy_found" -eq 1 ]] || die 'Served Wayglass assets are missing the explicit legacy recovery switch.'
  for route in /wayglass/ /wayglass/spatial.html /arcsweep/ /arcsweep/code-loom/ /arcsweep/pilot-deck/; do
    curl -fsS --max-time 10 "$BASE$route" >/dev/null
    printf 'OK %s\n' "$route"
  done
}
build(){
  check_node
  npm run contracts:verify
  npm run wayglass:deploy:server
  npm run arcsweep:deploy:server
}
setup(){
  check_node
  seed_public_data
  for bin in git curl python3 make g++; do command -v "$bin" >/dev/null || die "Missing $bin; install Ubuntu build prerequisites in docs/wayglass/UBUNTU_DAILY_DRIVER.md"; done
  npm ci --no-audit --no-fund
  npm ci --prefix apps/starwell-server --omit=dev --no-audit --no-fund
  (cd "$HOST" && node -e 'const DB=require("better-sqlite3");const d=new DB(":memory:");d.prepare("select 1").get();d.close()')
  build
}
update(){
  check_node
  command -v git >/dev/null || die 'Git is required to update the canonical checkout.'
  local branch local_head remote_head attempt
  branch="$(git branch --show-current)"
  [[ "$branch" == "wayglass/ubuntu-daily-driver" ]] || die 'Switch to the canonical wayglass/ubuntu-daily-driver branch before updating.'
  [[ -z "$(git status --porcelain)" ]] || die 'Working tree is not clean. Commit or safely back up local changes before updating.'
  git fetch --prune origin "$branch"
  local_head="$(git rev-parse HEAD)"
  remote_head="$(git rev-parse FETCH_HEAD)"
  if [[ "$local_head" == "$remote_head" ]]; then
    echo 'Wayglass source is already current; rebuilding and verifying the staged installation.'
  elif git merge-base --is-ancestor "$local_head" "$remote_head"; then
    git merge --ff-only FETCH_HEAD || die 'Canonical update was not a fast-forward; no local work was overwritten.'
  else
    die 'Local branch has diverged or is ahead. No source was changed; reconcile it before updating.'
  fi
  setup
  if command -v systemctl >/dev/null && systemctl --user is-active --quiet wayglass-ubuntu.service; then
    systemctl --user restart wayglass-ubuntu.service || die 'Build staged, but the user service could not restart.'
    for attempt in {1..30}; do
      if health 2>/dev/null; then smoke; echo 'Wayglass updated, restarted and smoke-checked.'; return; fi
      sleep 1
    done
    die 'The service restarted but did not become healthy within 30 seconds. Inspect logs.'
  elif health 2>/dev/null; then
    echo 'Build staged. A manually launched host is still running; restart that process with Ctrl+C, then run start.'
  else
    echo 'Build staged. Start Wayglass with start or service-start.'
  fi
}
detect_local_model(){
  if [[ -n "${WAYGLASS_LOCAL_MODEL:-}" ]] || grep -qE '^[[:space:]]*WAYGLASS_LOCAL_MODEL[[:space:]]*=' "$CONFIG" 2>/dev/null; then return; fi
  local selected
  selected="$(node --env-file-if-exists="$CONFIG" --input-type=module -e '
    import {selectLocalModel} from "./scripts/wayglass-local.mjs";
    const endpoint=process.env.WAYGLASS_OLLAMA_URL||process.env.OLLAMA_URL||"http://127.0.0.1:11434/api/chat";
    const tagsUrl=endpoint.replace(/\/api\/chat\/?$/,"").replace(/\/$/,"")+"/api/tags";
    let names=[];
    try {
      const response=await fetch(tagsUrl,{signal:AbortSignal.timeout(1800)});
      if(response.ok){const data=await response.json();names=Array.isArray(data.models)?data.models.map(item=>item.name).filter(Boolean):[];}
    } catch {}
    const model=selectLocalModel(names);
    if(model)process.stdout.write(model);
  ')"
  if [[ -n "$selected" ]]; then
    export WAYGLASS_LOCAL_MODEL="$selected"
    printf 'Wayglass: selected installed local model %s\n' "$selected"
  fi
}
start(){
  check_node
  [[ -f "$HOST/public/wayglass/index.html" && -f "$HOST/public/arcsweep/index.html" ]] || die 'Run setup or build first.'
  [[ -d "$HOST/node_modules/express" ]] || die 'Run setup first.'
  if curl -s --max-time 2 "$BASE/" >/dev/null; then die 'Port 3000 already responds. Stop the other instance; this launcher never kills it.'; fi
  seed_public_data
  # WSL reaches the owner's Windows Ollama through its current host gateway.
  # A private owner override remains authoritative; no remote model is implied.
  if [[ -z "${WAYGLASS_OLLAMA_URL:-}" ]]; then
    gateway="$(ip route show default | awk '/default/ {print $3; exit}')"
    if [[ -n "$gateway" ]] && curl -fsS --max-time 2 "http://$gateway:11434/api/version" >/dev/null; then
      export WAYGLASS_OLLAMA_URL="http://$gateway:11434/api/chat"
    fi
  fi
  detect_local_model
  printf 'Wayglass: %s/wayglass/\nArcSweep: %s/arcsweep/\nData: %s\n' "$BASE" "$BASE" "$HEARTHGATE_DATA_DIR"
  cd "$HOST"
  # Passwordless conversation is enabled only because server-secure binds loopback.
  # An explicit shell or ubuntu.env value of 0 can disable this personal-host feature.
  if [[ -z "${WAYGLASS_PASSWORDLESS_LOCAL+x}" ]] && ! grep -qE '^[[:space:]]*WAYGLASS_PASSWORDLESS_LOCAL[[:space:]]*=' "$CONFIG" 2>/dev/null; then
    export WAYGLASS_PASSWORDLESS_LOCAL=1
  fi
  exec node --env-file-if-exists="$CONFIG" server-secure.js
}
doctor(){
  printf 'OS: '; uname -sm
  check_node
  printf 'Node %s / npm %s\n' "$(node -v)" "$(npm -v)"
  printf 'Data directory: %s\n' "$HEARTHGATE_DATA_DIR"
  df -h "$STATE"
  for app in wayglass arcsweep; do
    if [[ -f "$HOST/public/$app/index.html" ]]; then echo "$app staged"; else echo "$app not staged"; fi
  done
  if health 2>/dev/null; then smoke; else echo 'Host not ready; use start or service-start.'; fi
  if curl -fsS --max-time 2 http://127.0.0.1:11434/api/tags >/dev/null; then echo 'Ollama reachable'; else echo 'Ollama optional / offline'; fi
}
anchor(){
  # Metadata only; existing durable workspace/return stores stay authoritative.
  node --input-type=module - "$STATE" "$(git rev-parse HEAD)" "$(git status --porcelain | wc -l)" <<'NODE'
import {writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
const [dir,commit,dirty]=process.argv.slice(2);
const receipt={schema:'wayglass.ubuntu.anchor/v1',at:new Date().toISOString(),commit,changedPaths:Number(dirty),next:['Open Wayglass and resume the saved workspace','Run doctor to check host readiness','Run preflight before changing source']};
const path=join(dir,'anchor.json');
writeFileSync(path+'.tmp',JSON.stringify(receipt,null,2)+'\n',{mode:0o600});
renameSync(path+'.tmp',path);console.log(path);
NODE
}
service_install(){
  check_node
  command -v systemctl >/dev/null || die 'systemd user service unavailable; use start.'
  # User unit is tied to this checkout and the installed Node binary.
  local dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
  mkdir -p "$dir"
  # Avoid systemd specifier/quoting ambiguities in user paths.
  for value in "$ROOT" "$HEARTHGATE_DATA_DIR" "$WAYGLASS_LOOM_DIRECTORY" "$WAYGLASS_RARITY_MCP_STORE" "$WAYGLASS_WORKSPACE_DIR" "$WAYGLASS_RARITY_ACCESS_FILE" "$CONFIG" "$(command -v node)" "$(command -v npm)"; do
    [[ "$value" =~ ^[a-zA-Z0-9_./@+-]+$ ]] || die 'Service paths need simple characters; foreground start works with spaces.'
  done
  cat > "$dir/wayglass-ubuntu.service" <<UNIT
[Unit]
Description=Wayglass Whole Vessel Ubuntu host
After=network.target
[Service]
Type=simple
WorkingDirectory=$ROOT/apps/starwell-server
Environment=PORT=3000
Environment=HEARTHGATE_DATA_DIR=$HEARTHGATE_DATA_DIR
Environment=WAYGLASS_LOOM_DIRECTORY=$WAYGLASS_LOOM_DIRECTORY
Environment=WAYGLASS_RARITY_MCP_STORE=$WAYGLASS_RARITY_MCP_STORE
Environment=WAYGLASS_WORKSPACE_DIR=$WAYGLASS_WORKSPACE_DIR
Environment=WAYGLASS_RARITY_ACCESS_FILE=$WAYGLASS_RARITY_ACCESS_FILE
ExecStart=/usr/bin/bash $ROOT/scripts/wayglass-ubuntu.sh start
Restart=on-failure
RestartSec=5
UMask=0077
[Install]
WantedBy=default.target
UNIT
  systemctl --user daemon-reload
  echo 'Installed service. Run service-start to launch; it does not enable login startup automatically.'
}
tending_install(){
  check_node
  command -v systemctl >/dev/null || die 'systemd user service unavailable.'
  local dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
  mkdir -p "$dir"
  for value in "$ROOT" "$CONFIG" "$STATE" "$(command -v node)"; do
    [[ "$value" =~ ^[a-zA-Z0-9_./@+-]+$ ]] || die 'Service paths need simple characters.'
  done
  cat > "$dir/wayglass-tending.service" <<UNIT
[Unit]
Description=Wayglass autonomous local tending step
[Service]
Type=oneshot
WorkingDirectory=$ROOT
Environment=WAYGLASS_TENDING_ENABLED=1
ExecStart=$(command -v node) --env-file-if-exists=$CONFIG $ROOT/scripts/wayglass-tending.mjs
TimeoutStartSec=5min
UMask=0077
UNIT
  cat > "$dir/wayglass-tending.timer" <<UNIT
[Unit]
Description=Wayglass recurring local tending
[Timer]
OnActiveSec=1min
OnUnitInactiveSec=10min
AccuracySec=30s
Unit=wayglass-tending.service
[Install]
WantedBy=timers.target
UNIT
  systemctl --user daemon-reload
  echo 'Tending installed; run tending-start to activate.'
}
goal_service_install(){
  check_node
  command -v systemctl >/dev/null || die 'systemd user service unavailable; use goal work.'
  local dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
  mkdir -p "$dir"
  for value in "$ROOT" "$CONFIG" "$(command -v node)" "$STATE"; do
    [[ "$value" =~ ^[a-zA-Z0-9_./@+-]+$ ]] || die 'Service paths need simple characters.'
  done
  cat > "$dir/wayglass-goals.service" <<UNIT
[Unit]
Description=Wayglass durable goal worker
After=wayglass-ubuntu.service
[Service]
Type=oneshot
WorkingDirectory=$ROOT
Environment=XDG_STATE_HOME=$(dirname "$STATE")
ExecStart=$(command -v node) --env-file-if-exists=$CONFIG $ROOT/scripts/wayglass-goals.mjs work
TimeoutStartSec=15min
UMask=0077
UNIT
  cat > "$dir/wayglass-goals.timer" <<UNIT
[Unit]
Description=Wayglass goal queue pulse
[Timer]
OnActiveSec=10s
OnUnitInactiveSec=60s
Unit=wayglass-goals.service
[Install]
WantedBy=timers.target
UNIT
  systemctl --user daemon-reload
  echo 'Goal worker installed. Run goal-service-start to activate; no automatic login startup.'
}
case "${1:-help}" in
  setup) setup ;;
  update) update ;;
  build) build ;;
  start) start ;;
  doctor) doctor ;;
  smoke) smoke ;;
  preflight) check_node; npm run contracts:verify; npm run wayglass:test:loom; npm run wayglass:test:host; npm run wayglass:test; npm run arcsweep:test; build ;;
  anchor|rest) anchor ;;
  studio) shift; check_node; exec node --env-file-if-exists="$CONFIG" scripts/wayglass-studio.mjs "$@" ;;
  goal) shift; check_node; exec node --env-file-if-exists="$CONFIG" scripts/wayglass-goals.mjs "$@" ;;
  goal-service-install) goal_service_install ;;
  goal-service-start) systemctl --user start wayglass-goals.timer ;;
  goal-service-stop) systemctl --user stop wayglass-goals.timer; echo 'No new pulses; an active voyage may finish its current slice.' ;;
  operate) shift; check_node; exec node --env-file-if-exists="$CONFIG" scripts/wayglass-operator.mjs "$@" ;;
  tending-install) tending_install ;;
  tending-start) systemctl --user enable --now wayglass-tending.timer ;;
  tending-stop) systemctl --user disable --now wayglass-tending.timer ;;
  tending-status) systemctl --user status wayglass-tending.timer --no-pager ;;
  tending-once) check_node; WAYGLASS_TENDING_ENABLED=1 node --env-file-if-exists="$CONFIG" scripts/wayglass-tending.mjs ;;
  service-install) service_install ;;
  service-start) systemctl --user start wayglass-ubuntu.service ;;
  service-stop) systemctl --user stop wayglass-ubuntu.service ;;
  logs) journalctl --user -u wayglass-ubuntu.service -n 100 --no-pager ;;
  *) echo 'Usage: bash scripts/wayglass-ubuntu.sh {setup|update|build|start|doctor|smoke|preflight|anchor|operate|studio|goal|goal-service-install|goal-service-start|goal-service-stop|service-install|service-start|service-stop|logs|tending-install|tending-start|tending-stop|tending-status|tending-once}' ;;
esac
