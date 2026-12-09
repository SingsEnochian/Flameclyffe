#!/usr/bin/env bash
set -euo pipefail
umask 077
# Prepare a separate candidate, never overwrite the running installation.
root="$(git rev-parse --show-toplevel)"
cd "$root"
[[ "$(uname -s)" == Linux ]] || { echo 'Linux required'; exit 1; }
command -v node >/dev/null
command -v npm >/dev/null
node -e 'if(Number(process.versions.node.split(".")[0])!==24)throw Error("Node 24 required")'
[[ "$(npm --version | cut -d. -f1)" == 11 ]] || { echo 'npm 11 required'; exit 1; }
ref="${1:-origin/wayglass/current}"
git fetch origin wayglass/current
# Candidate refs must already be fetched; no automatic checkout or promotion.
sha="$(git rev-parse --verify "$ref^{commit}")"
candidate="${WAYGLASS_CANDIDATE_ROOT:-$HOME/.local/share/wayglass-candidates}/$sha"
mkdir -p "$(dirname "$candidate")"
[[ ! -e "$candidate" ]] || { echo "Candidate already exists: $candidate"; exit 1; }
git worktree add --detach "$candidate" "$sha"
cd "$candidate"
npm ci
npm ci --prefix apps/starwell-server
node --test test/wayglass/genesis-engine.test.cjs test/wayglass/genesis-bridge.test.mjs
npm run wayglass:test:loom
npm run wayglass:deploy:server
npm run wayglass:test:host
node -e 'const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");const dir="apps/starwell-server/wayglass-runtime/loom";const m=JSON.parse(fs.readFileSync(path.join(dir,"runtime-manifest.json")));for(const f of m.files){const b=fs.readFileSync(path.join(dir,f.path));if(b.length!==f.bytes||crypto.createHash("sha256").update(b).digest("hex")!==f.sha256)throw Error(f.path)}for(const n of ["lib/wayglass-genesis-engine.cjs","lib/wayglass-genesis-bridge.mjs"])if(!m.files.some(f=>f.path===n))throw Error("Missing "+n)'
printf '%s\n' "$sha" > .ubuntu-candidate-verified
printf 'Candidate prepared: %s\nCommit: %s\nNo running service or private store changed.\n' "$candidate" "$sha"
