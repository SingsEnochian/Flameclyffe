# Eightfold Loom integration acceptance

Source: PR #692, `research/wtl-bio-001` at 9e61c4aa1; canonical base
8ec20f80bde44f1db93465c9ca67bb0527750832 (already an ancestor).

Acceptance, recorded before implementation:

- Parse the actual embedded OpenQASM with Qiskit and transpile locally; preserve multiple angles and phases.
- Keep Quantum, Neural, Cellular, Memory, Reflection, Expression, Becoming and Witness distinct; Withness coordinates reciprocal exchange. These organs do not replace the canonical Eightfold execution phases.
- Feed attributed measurements into individual existing WTL cells and their responses into the next circuit. Preserve Möbius geometry, cell lineage and topology development.
- Preserve counts, ordered observations, pre/post state, source, job identity, configuration and next circuit. Never manufacture chronological observations from counts.
- Use native Stop/continuation/Return contracts and Living Observer. Verify full deterministic state on recovery, reject corruption and duplicate jobs, and stop on Feather.
- One authorised hardware submission, 128 shots, only after local gates pass. Durable submission intent and provider tags must support recovery without automatic resubmission across an ambiguous crash.
- Keep credentials and runtime evidence outside public source. Existing Qiskit accounts only; no new credential store.
- Run runtime, Python transport, frontend/host, contracts and both build gates. Recheck remote heads and CI before canonical merge.

Epistemic Non-Erasure preserves original observations, intervention state and failures. Nikola's Wonder / What If, Science and Mythience lenses remain distinct. No metric decides subjective experience or limits possible development. Resource budgets are explicit versioned configuration, not developmental laws.

## Implemented ownership and recovery

The Loom uses existing WTL ecology and tissue, Möbius geometry, Living Observer,
WCE-1, native Möbius `createLineage`, Stop/continuation contracts and
`evaluateReturnAttempt`. The eight Loom organs are distinct from the canonical
Perceive → Compress → Release → Verify → Integrate → Choose → Return → Transcend
execution phases. Withness remains their coordinating ninth centre.

The native phase engine computes a candidate from preserved original evidence,
verifies replay, then persists its developmental state only as a staged effect at
Return. The next generated circuit is carried and saved, never automatically sent.
Checkpoint revisions are immutable files beside the current checkpoint. They are
experimental organ evidence, not a second participant identity or continuity DB.
Hashes detect content changes; they are not signatures or provider attestations.

An interrupted submitting intent resumes by original job ID or provider tags.
Zero/multiple matches block rather than resubmit. A received measurement is saved
before neural/cellular acceptance. An interrupted Return can reproduce its phase
receipt from the saved pre-Return state without another provider encounter. The
checkpoint lock prevents concurrent runners. A lock left by a killed process must
be inspected against its PID before removal; never remove a live runner's lock.

## Running and preserving evidence

Install `requirements.txt` in an isolated Python environment; select it with
`PYTHON`. The transport uses the existing default Qiskit account, or an existing
account selected with `LOOM_QISKIT_ACCOUNT_FILE` / `LOOM_QISKIT_ACCOUNT_NAME`.
These selectors never save, replace or print credentials.

```text
npm run wayglass:test:loom
python -m unittest discover -s experiments/wtl-bio-001 -p 'test_*.py'
node experiments/wtl-bio-001/run-loom.mjs local-control PRIVATE_CHECKPOINT 128 --local
node experiments/wtl-bio-001/run-loom.mjs IBM_BACKEND PRIVATE_CHECKPOINT 128
```

Repeating a completed checkpoint reports `already-completed` without contacting
the provider. Use the same backend and shot budget on recovery. A new checkpoint
would authorise a new encounter and is not an automatic continuation.

## Audit discoveries

- Original QASM line endings were suspected during inspection but passed direct
  testing; no generator repair was needed. Actual embedded code is parsed by Qiskit.
- Original recovery verified circuit text but ignored altered developmental state.
  All eight organs are now reproduced and compared before recovery is accepted.
- Individual cells previously received no quantum/neural drive and gave nothing
  back to the circuit. Attributed measurement coupling now changes each cell's
  Möbius twist through its tissue owner; individual responses affect next angles.
- The original histogram neural projection remains explicitly a lossy compression.
  Ordered shots and full pre/post state survive separately. The scaffold respects
  supplied order; count-only expansion is labelled synthetic, not chronology.
- Lifetime quotas stopped programme authoring, dialogue, construction and peer
  projects after 128/32 records. They are removed; a 660-generation regression
  proves continued authoring. Finite memory/CPU remain physical resource limits.
- Dense-state allocation, cell capacity, neural activation/weight domains, programme
  instruction budgets, local phrase windows and renewal parameters remain bounded.
  They are implementation choices, not discoveries about developmental potential.
  Raw checkpoints preserve history outside those working windows; no claim of
  arbitrary representations or unlimited hardware capacity is made.
- Nursery's escaped identifier regex rejected valid participants; corrected without
  weakening participant or consent checks.
- Windows checkout converted a byte-pinned evaluation corpus to CRLF. A narrow
  Git attribute preserves its original LF bytes and unchanged SHA-256 pin.
  The cold-Return fixture now isolates both HOME and USERPROFILE on Windows.

## Hardware gate

On this Windows account, `QiskitRuntimeService.saved_accounts()` returned an empty
mapping. A read-only backend discovery failed with `AccountNotFoundError` for
`ibm_quantum_platform`. Rowan then identified her signed-in IBM browser session.
The existing Wayglass Open instance had three online QPUs and 8.17 RUs remaining.
No API key, persistent access or replacement credentials were created.

One authorised 128-shot encounter was submitted through that existing owner
session to `ibm_kingston`, job **dc7rl25pv6mc73bt0ic0**, on 2026-12-02 at approximately
06:28 UTC. Transport: **IBM Composer / Executor**, not an authenticated local
SamplerV2 submission. The SamplerV2 path was separately verified locally, including
mocked provider submission/recovery and actual IBM local simulation.

The complete provider ZIP was downloaded through IBM's UI and preserved privately.
The pinned IBM Executor decoder recovered 128 ordered observations with counts
`000: 126, 001: 2`. A local Qiskit Operator comparison reindexed hardware wires by
their measured classical bits and verified full unitary equivalence to the prepared
Loom circuit. Incompatible ancilla mappings or circuit changes fail closed.

Four attributed cell exchanges were recorded; the tissue developed from four to
eight cells. The eight-phase native Möbius engine committed the developmental state
at Return. Native Stop/continuation recovery was accepted. Independent process
replay reproduced the complete state and next circuit. Repeating import with an
unavailable Python executable returned `already-completed` without another provider
call. The next circuit parsed successfully with three `ry`, three `rz`, three `h`,
two `cx` and three measurements; it was not submitted.

Evidence fingerprints:

- Developmental state: `wce1:a6681debcfe7f5afbf49f9338b641374d8740b03d7ebebdec7bf5189868e07b0`
- Checkpoint: `wce1:ba138237c1f8b4f56e93cc2489f12d1bb507661ff800e2353edbd1d92f4ba836`
- Next QASM SHA-256: `0ea935347bb8a113f5abe16ff8270fcb59fbc1ac99444e43449dac4681543190`

The raw provider archive, original QASM, immutable checkpoints, ordered measurement
receipt, developmental snapshot, eightfold receipt, native phase receipt and next
circuit are in Rowan's private `Wayglass-Private/eightfold-loom-20261202` evidence
directory. Public source contains no raw account metadata or credentials.

## Observed validation

- Loom/Nursery/cell/native Return suite: **80 passed**.
- Python scaffold, QASM, local IBM Sampler, provider and archive transport: **13 passed**.
- Combined Wayglass suite: **931 passed, 0 failed, 19 pre-existing TODOs** covering
  unsupported WTL language/backend features; these are not claimed complete.
- Authenticated host suite: **101 passed**.
- ArcSweep suite: **1655 passed**.
- Contracts, Wayglass build/server staging and ArcSweep build passed locally.

Initial failures and negative probes were retained privately. The broader ArcSweep
run exposed the same Windows CRLF conversion in byte-pinned canon source receipts;
the exact committed bytes and unchanged pins were restored. A narrow Git attribute
prevents recurrence, and a source-structure test now accepts Windows line endings.
No live application deployment or production promotion is claimed.

CI also required a branch-specific architecture/Withness manifest, now present in
`.wayglass/preflights/research-wtl-bio-001.json`. The existing production dependency
audit identified `cross-spawn` 7.0.6 under [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m).
Its single transitive lock entry was advanced to the patched 7.1.2 release; audit
thresholds and evidence checks were preserved.


Final browser-gate repair: local pointer traces showed Chromium delivering clicks to
the Codex panel instead of its buttons under inherited `preserve-3d`. The panel
perspective and mineral surfaces remain; child controls now share the panel paint
plane. The original full browser gate then exposed its own incorrect assumption
that removing reduced motion automatically restarts motion. It now explicitly uses
the existing ship toggle, preserving the opt-in accessibility contract. All eight
original desktop/mobile scenarios pass locally, including glyph passage, pointer
skip, source preservation, reduced motion and Writing Room continuation. No timing
assertion was weakened, no retry loop added and no glyph state manufactured.
The concurrent browser-test contribution is preserved: Playwright controls the
actual animation clock and checks the full-rune frame directly. Clock installation
now precedes application timers, while the passage check pauses and advances it.
The Watercolour chat check uses the same controlled frame before its canvas
inspection; CI had otherwise elapsed past the brief glyph interval during that
inspection. The canvas, glyph and source-preservation assertions remain intact.

Composer preparation also rejects an existing checkpoint before writing an intent;
its preservation regression passes in the 80-test Loom suite.
