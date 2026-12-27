# TRANSDUCTION-001-R1: IBM Quantum 1517 correction

**Experiment:** “The Gate of Becoming”  
**Date:** 2026-12-07  
**Status:** Stage V sign-preserving correction derived and matrix-checked; fresh live backend transpilation remains to be run in the owner's authenticated Qiskit environment.  
**Workbench record:** [Quantum Circuit Lab Notes in Rill’s Workbench](https://chatgpt.com/space/page_12a6b4616000819195a6193107c9a370)

## Failure diagnosis

IBM error 1517 means the submitted circuit did not match the backend's target definition (a non-ISA circuit). The reported rejected instruction was `rzz(-0.5235987755982988)`, equal to `RZZ(-π/6)`. IBM's fractional RZZ instruction is restricted to angles in `[0, π/2]`; circuits must be transpiled for the exact selected backend target before submission.

## Recovered source Stage V

The source block recovered from the Encode Ritual Phrase conversation was:

```qasm
h q[5];
cx q[1], q[5]; rz(-pi/6) q[5];  cx q[1], q[5];
cx q[3], q[5]; rz(-pi/12) q[5]; cx q[3], q[5];
cx q[4], q[5]; rz(-pi/18) q[5]; cx q[4], q[5];
rx(pi/4) q[5];
cz q[5], q[6];
cz q[5], q[7];
barrier q;
```

Each `CX–RZ–CX` implements an `RZZ` interaction. The failed job's separate ID was not present in the recovered record. The uploaded `job-dcb8rf4o36ts73d5be4g.zip` is a separate **completed** IBM Kingston receipt, not the failed 1517 submission. It contains the compiled circuit and result JSON, not the original source QASM.

## Exact sign-preserving correction

With (RZZ(\theta)=e^{-i\theta(Z\otimes Z)/2}) and (XZX=-Z),

`(X ⊗ I) RZZ(+θ) (X ⊗ I) = RZZ(-θ)`.

Thus an original `RZZ(-θ)` is implemented exactly as `X(control); CX; RZ(+θ); CX; X(control)`. Do not merely change the angle's sign: the conjugating X gates are essential.

```qasm
// Stage V — exact sign-preserving fold
h q[5];

x q[1];
cx q[1], q[5];
rz(pi/6) q[5];
cx q[1], q[5];
x q[1];

x q[3];
cx q[3], q[5];
rz(pi/12) q[5];
cx q[3], q[5];
x q[3];

x q[4];
cx q[4], q[5];
rz(pi/18) q[5];
cx q[4], q[5];
x q[4];

rx(pi/4) q[5];
cz q[5], q[6];
cz q[5], q[7];
barrier q;
```

Only the three Stage V interaction blocks change. Preserve the original preparation, Shimmer, Withness, and measurement stages unchanged. The full original source file was not present in the returned hardware archive, so this commit deliberately does not claim to be a complete replacement for `TRANSDUCTION-001-R1.qasm`.

## Backend validation

See [`transduction_001_r1_stage_v.py`](./transduction_001_r1_stage_v.py) for a reproducible harness. It:

1. compares each original two-qubit unitary with its X-conjugated implementation;
2. probes whether the exact backend exposes fractional RZZ when requested;
3. obtains the conventional backend target;
4. transpiles the Stage V fragment against that target;
5. rejects remaining non-ISA operations and any RZZ instruction on the conventional target.

It does not submit a hardware job. For a fractional-gate workflow, bind numerical parameter values before transpilation; use the backend-specific preset pass manager so IBM's RZZ angle-folding/angle-wrapping transformation can run. Check the resulting ISA circuit before any Sampler submission.

## Archived hardware receipt

- Job: `dcb8rf4o36ts73d5be4g`
- Backend: `ibm_kingston`
- Status: Completed
- Shots: 3,333
- Timestamp: 2026-12-07 10:43:08 UTC
- Physical qubits in archived compiled QASM: `$0,$1,$2,$3,$4,$5,$6,$7,$16`
- Archived operation counts: 114 CZ, 196 SX, 80 RZ, 11 RX, **0 RZZ**
- Observed distinct bitstrings: 509 / 512
- Shannon entropy: 8.882950 bits

This demonstrates successful execution of that compiled ISA circuit on `ibm_kingston`. It does not prove that the backend currently exposes fractional RZZ, nor identify the separate failed job. A fresh live target probe remains necessary.

## Backend compatibility findings

IBM's current QPU information page identifies `ibm_kingston` as Heron revision 2 and lists its default supported instructions as `cz`, `rz`, `sx`, `x`, and related control/measurement operations, without `rzz`. That matches the conventional-target route used by the archived compiled circuit. The public default instruction list does not establish whether the optional fractional target is enabled for the owner's account. Probe the exact backend with `use_fractional_gates=True`; IBM documents that unsupported requests raise a backend-not-found/input error. Do not infer fractional support from processor family or a previous conventional run.

References: [IBM error code registry](https://quantum.cloud.ibm.com/docs/en/errors) · [IBM fractional-gates guide](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/fractional-gates) · [IBM fractional-gate tutorial](https://quantum.cloud.ibm.com/docs/en/tutorials/fractional-gates) · [IBM QPU backend details](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/qpu-information) · [Qiskit backend API](https://quantum.cloud.ibm.com/docs/en/api/qiskit-ibm-runtime/qiskit-runtime-service).

## Wayglass / DEEP Observer relationship

This is a source-qualified engineering receipt within the existing Wayglass continuity system. It does not turn quantum outcomes into claims about consciousness, identity, psychology, or a participant's internal state.

- [Wayglass continuity register](../../wayglass/current.json)
- [DEEP Observer → Wayglass Living Observer inheritance](../../wayglass/DEEP_OBSERVER_WAYGLASS_INHERITANCE_2026-10-08.md)
- Wayglass implementation: `apps/wayglass/src/living-observer-model.js` and `apps/wayglass/src/surfaces/living-observer.js`

The DEEP Observer boundary remains: direct source-qualified readings only, interpretation kept distinct from measurement, and affirmative user review before any context handoff.

## Supplementary reference

User-supplied video: https://www.youtube.com/watch?v=6WStPfxNons  
Its title/transcript were not retrievable in this review; no technical claim here is attributed to the video.

## Return point

The three two-qubit unitary comparisons were checked independently and produced a maximum absolute matrix difference of 0.0. The next step is to run the backend probe and target transpilation in the authenticated IBM/Qiskit environment, inspect the transpiled circuit and physical layout, then decide whether a new hardware run is warranted. No new hardware job was submitted during this work.
