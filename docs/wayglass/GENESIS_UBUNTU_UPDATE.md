# Genesis Ubuntu candidate update

Use Node 24 and npm 11, Git, and native build prerequisites (build-essential, python3, pkg-config) on Ubuntu. From the existing repository, fetch the candidate branch and invoke the script without changing the current checkout:

```bash
git fetch origin codex/genesis-engine-v01:refs/remotes/origin/codex/genesis-engine-v01
 git show origin/codex/genesis-engine-v01:scripts/wayglass-ubuntu-update.sh | bash -s -- origin/codex/genesis-engine-v01
```

The separate detached worktree is prepared under ~/.local/share/wayglass-candidates/<commit>. Review output before activation. Stop the old host and Loom writer explicitly before switching; preserve the original private data directory and credentials, and do not open the same store concurrently. Keep the previous installation available for rollback. Existing origin and archived native kernel bytes remain authoritative. No automatic migration or service replacement is attempted. The existing Loom CLI now supports `npm run wayglass:loom -- genesis OWNER_DIRECTORY 8` from the candidate, while the owner runtime is stopped. It writes an isolated experiment receipt anchored to the existing native checkpoint; it does not replace the owner ecology. No hardware submission. The bridge does not yet feed experimental state back into native cell development or expose a UI route.
