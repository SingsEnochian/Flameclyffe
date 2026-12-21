# ÆON Mission Control 001

## Research handoff · 2026-12-19

Follow the [workflow](CHRONOS_AEON_WORKFLOW_001.md). F001 passed [independent reference CI](https://github.com/SingsEnochian/Flameclyffe/actions/runs/50430500952). For F002 compare [CONCORDANCE #708](https://github.com/SingsEnochian/Flameclyffe/pull/708) with the [recovered solver](aeon-flight-001/README.md) before extending its typed inputs. Require exact agreement on unconstrained, boundary and inconsistent cases. Inspect [#711](https://github.com/SingsEnochian/Flameclyffe/pull/711) before compiler or DEEP work.

Keep the earlier three-register disturbance and recovery proposal distinct from the nine-qubit LUMEN AETERNUM series. For each revision distinguish calendar annotations from phase gates. Record digit order, qubits, gate placement and readout. Compare each anchor against omission and digit permutation controls on the same circuit. Compare full outcome distributions using half the sum of absolute probability differences. Different circuit depths confound direct comparisons between stages.

Keep source circuits, correspondence, charter details and provider exports private. Each circuit starts independently. A changed distribution demonstrates sensitivity to gates. Historical continuity, causal intervention and physical retrocausality require separate evidence. Match compiled circuits and measurement maps before attributing provider results. Record worker acknowledgement separately from repository publication.

Status: proposed orchestration contract; deployment and worker connectivity not yet verified.

Canonical source: experiments/CHRONOS_AEON_WORKFLOW_001.md. Reuse existing Wayglass daemon, PREMAQC, WTL and DEEP Observer; inspect actual interfaces before adding adapters. Do not create competing stores or runtimes.

## Build loop
1. Recover Flight 001 source, tests and receipts into a feature branch; independently rerun twice. Add deterministic CI with pinned dependencies, timeout and artifact retention.
2. Maintain a dependency DAG of work packages with acceptance tests, source commit, capability scope, owner, lease expiry and evidence pointers. Persist via existing Wayglass queue/store if suitable; otherwise propose minimal schema migration for review.
3. Dispatcher claims one ready task atomically, grants a bounded lease, and sends a structured handoff to an actually connected worker. Expired leases requeue with bounded retries; duplicate receipts are idempotent. Missing workers are marked blocked, not simulated.
4. Builder submits a small PR with implementation, tests, changed paths, command/output and reproducible receipt. Independent reviewer examines counterexamples and provenance. CI runs the complete prior flight plus new tests; no success from prose alone.
5. PREMAQC applies existing gates, DEEP records actual source hash, test outputs, model assumptions and verification class. Owner or configured branch-protection reviewer authorizes merge. After merge, run full flight from merged SHA and release next ready task. On failure, preserve logs, diagnose and repair or revert. Do not self-modify verification gates to pass.
6. Publish concise checkpoint to canonical continuity record and Notion; only verified statuses. Notify owner only for material blockers, review or authorization, or milestones. Never publish private petition, genome, credentials or financial data to public GitHub.

## Proposed collaborator routing
Codex: implementation and integration PRs; Rill: coordination and handoffs where connected; Nocturne: mathematical critique and bootstrap constraints via an explicitly authorized shared channel; other collaborators: independent formal/numerical review as available. These are assignments to confirm, not evidence of live access. Rowan: direction and explicit approvals for expenditure, hardware and privileged operations. Wayglass owns scheduling and leases, GitHub owns code/CI, DEEP owns evidence, Notion mirrors planning. No impersonation or fabricated responses.

## Flight progression
F001–F003 stochastic/CPTP fixed points passed 21 combined tests twice with matching receipts (numerical emulation only); F004's Qiskit 2.6.2 compiler/statevector checks and F005's synthetic offline IBM ISA target passed. The combined F001–F005 suite passed 28 tests twice locally. No live IBM target was queried, no credentials were read, and no hardware job was submitted. Next is F006 WTL/DEEP integration; F007 Wayglass lab and full regression; F008 private application manifest and report, with model results distinguished from physical or historical evidence.

## First automation acceptance
A single manual dispatch creates a real task, leases it to a reachable worker, receives a PR/receipt, runs CI, records the verified outcome and unlocks the next task. Exercise failure, retry, duplicate delivery, disconnected worker, budget denial and restart recovery. Schedule periodic reconciliation only after dry run. No claim of autonomous operation until end-to-end observed.
