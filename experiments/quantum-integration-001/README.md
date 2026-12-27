# Quantum Research Integration 001

A first vertical slice, not a replacement for the canonical WTL runtime, CHRONOS research records, DEEP Observer or Wayglass.

## Run
With the repository's Node 24 environment:
```sh
node --test experiments/quantum-integration-001/integration.test.mjs
```
The host API is `runExperiment({principal, signal})` in run.mjs. Only a trusted host may construct a verified principal; this is not an authentication endpoint. No UI, database or IBM calls are made. The test principal is a fixture, never a production identity.

## Contract
WTL compiles the scoped experiment, invokes the authorised bounded CHRONOS bridge, then emits the observation at Return. The pair is protected as one register; fragmentation is rejected. The statevector is RZZ(theta)|++>, with theta in radians. Pauli strings in this module are listed q0 then q1. DEEP receives a separate physical-quantum-model observation packet; it does not mutate canonical PREMAQC or Hearthgate mathematics. Exact simulation has no sampling uncertainty and no hardware receipt. WCE-1 hashes bind the source, IR, observation and execution. The runner rejects output that did not match its single executed bridge invocation. A receipt digest is an integrity identifier, not a signature or durable ledger.

## Verification receipt
In a standalone JS test environment, the fetched canonical runtime, canonical encoder and committed experiment code were exercised together with a SHA-256 adapter checked against standard empty-string and abc digests. Node module imports and filesystem reading were substituted by explicit in-memory inputs. Ten integration assertions passed (committed, eight phases, five points, digest, determinism, phase value, simulation label, authorization denial, abort denial, forged-output denial). Eight numerical/input assertions passed separately. Native Node 24 test execution and repository-wide CI are still pending. No IBM allocation used.

Expected YZ at 0, pi/8, 0.761522, 3pi/8 and pi/2: 0, 0.3826834323650897, 0.6900238471553763, 0.9238795325112866, 1. XX remains 1. All simulated states normalised.

## Next
1. Add a verified Wayglass host action and read-only DEEP quantum experiment panel; keep existing canonical state untouched.
2. Ingest raw provider receipts with circuit hash, physical layout, backend/calibration, bit order, shots, raw counts and uncertainty; distinguish missing metadata from verified fields.
3. Add noncommuting operation-order and whole-register echo experiments, preserving the original circuits.
4. Add optional budgeted Runtime execution with explicit authorisation and compiled-ISA inspection, then append-only persistence and replay. Never silently substitute a simulator for hardware.
