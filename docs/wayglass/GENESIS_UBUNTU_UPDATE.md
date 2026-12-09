# Genesis Ubuntu candidate update

Use Node 24 and npm 11, Git, and native build prerequisites (build-essential, python3, pkg-config) on Ubuntu. From the existing repository, fetch the candidate branch and invoke the script without changing the current checkout:

```bash
git fetch origin codex/genesis-engine-v01:refs/remotes/origin/codex/genesis-engine-v01
 git show origin/codex/genesis-engine-v01:scripts/wayglass-ubuntu-update.sh | bash -s -- origin/codex/genesis-engine-v01
```

The separate detached worktree is prepared under ~/.local/share/wayglass-candidates/<commit>. Review output before activation. Stop the old host and Loom writer explicitly before switching; preserve the original private data directory and credentials, and do not open the same store concurrently. Keep the previous installation available for rollback. Existing origin and archived native kernel bytes remain authoritative. No automatic migration or service replacement is attempted. The existing Loom CLI now supports `npm run wayglass:loom -- genesis OWNER_DIRECTORY 8` from the candidate, while the owner runtime is stopped. It writes an isolated experiment receipt anchored to the existing native checkpoint; it does not replace the owner ecology. No hardware submission. The bridge does not yet feed experimental state back into native cell development into native cell development. The authenticated Hearthgate route and shared Loom panel expose explicit experiments; a static web deployment needs access to that existing authenticated host. A missing host is reported rather than simulated.

## Windows and web

The existing Windows installer workflow runs the Genesis tests and requires both staged native modules. The existing Vercel build runs the same tests and includes the shared Loom panel. No public owner-store endpoint or new provider is created. Build and validate all targets from one commit before promotion; keep private data outside public artifacts. The Windows artifact remains unsigned under the existing workflow. No deployment or release tag is created by this change.

## Local cognition access

Default and automatic character inference use local Ollama. Ship voice retains its dedicated local seat. No provider API key, purchased token balance, subscription, or cloud fallback is required for the local route. Local model installation, available memory and the existing House owner authentication remain necessary where applicable. Model context and per-response generation limits are technical constraints, not purchased credits. Explicit external providers retain their own credentials and billing. Browser clients must use the existing authenticated owner host, not expose Ollama directly to the internet.

## Passwordless local conversation

The local launcher enables WAYGLASS_PASSWORDLESS_LOCAL=1. Only direct localhost local-model/ship conversation and a filtered local catalogue use this mode. Do not enable it on a public or tunnel-shared host unless the ingress is independently isolated. No House credential or Supabase login is required on this path; private stored checkpoint retrieval and remote owner operations still use existing authorization. The Watercolour conversation surface no longer contains a House Steward password dialog. Existing desktop hosts not started by the local launcher need explicit local-only configuration; trusted remote session replacement is not yet implemented.
