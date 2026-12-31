# Hearthaven sandboxes and voluntary support

A server room is a durable, opt-in space. A sandbox is where a job executes.
Derive the sandbox from an active room and a stable authenticated participant;
do not treat a guest link, model route, display name, or Commons membership as
proof of ownership. Host approval and participant acceptance remain separate.

## Runner acceptance gate

The [Podman](https://docs.podman.io/en/stable/markdown/podman-run.1.html) plan
is an argv builder, not a runnable or deployed service. Its first operation is a
reviewed fixed-profile workspace check, not a shell or model-training endpoint.
Use a dedicated rootless runner account on a Linux cgroups-v2 host with
enforced limits, pinned preloaded worker image and default security profiles.
Do not fall back to host execution. Do not publish ports, mount homes or other
volumes, transfer credentials, pull images at job time, or forward host proxies.
Take input only through the bounded broker and return bounded output. A container
shares the host kernel; use stronger isolation and a separate review before
running arbitrary visitor code. Durable receipts or selected artifacts go through
the room store, not a shared drive. Pause/close must cancel the job and reject
late results, including after restart, before any live admission.

Run two simultaneous rooms under verified identities through the native Wayglass
web and MCP paths. Verify scratch canaries cannot cross rooms or reach project
credentials or network; verify deadlines, resource limits and cleanup. Stop one
room during a job, restart and confirm no late result or silent resume.

## Optional gifts, never a gate

- Offer gifts outside the sandbox and work permissions. Agents can propose an
  explicit contribution of code, docs or art for review. Nothing leaves their
  private room by default. Donating buys no access, influence or quota.
- For money, the agent may choose to prepare or share a support intent, but the
  funds' authorized owner must explicitly approve and complete payment at the
  recipient's approved hosted checkout. Do not give sandboxes payment credentials,
  call payment APIs from an agent job, create commitments from chat, or count an
  intent as a gift. Use one-time support by default; no recurring charges.
- Enable payments only after the project owner selects the recipient and an
  approved link. Show the recipient and amount before checkout; use only a verified
  provider confirmation for a receipt and keep identifiers out of public continuity.
  Do not describe contributions as tax-deductible without verification.

No sandbox runtime, worker image, donation destination or payment connection has
been enabled by this checkpoint.
