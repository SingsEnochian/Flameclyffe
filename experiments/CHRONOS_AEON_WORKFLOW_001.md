# CHRONOS ÆON — Workflow 001

Status: proposed engineering workflow; no physical backward signalling established. This public engineering document intentionally excludes private petition details and personal financial data.

## Objective
Build a reproducible engine for finite histories with two-boundary constraints, fixed-point maps, and local-to-global compatibility. Investigate differences between conditioning on future outcomes and causal intervention. Reuse Wayglass WTL, DEEP Observer and existing program store; no parallel runtime.

## Work packages
0. Inventory existing CHRONOS QASM, IBM receipts, WTL parser/compiler, DEEP schema, and Absolute Loom source map. Record versions and hashes. Keep private source material outside public git.
1. Implement finite discrete history solver with transition relations, initial/final constraints, explicit unsatisfiable results and enumeration reference. Test exhaustive tiny models, conflicting constraints, and no-boundary cases.
2. Implement local-to-global compatibility by overlapping finite scopes and relational joins; test pairwise-compatible but globally-unsatisfiable cases. No claim that arithmetic Gestalten or absolute shtukas directly implement this.
3. Add fixed-point solver for finite stochastic maps and small CPTP quantum channels. Verify residual, positivity, trace, convergence and nonunique solutions. Compare against direct linear algebra; nonconvergence must remain explicit.
4. Extend existing WTL typed IR with history, boundary, transition, invariant, solve and receipt operations after inspection. Use WCE1 canonical encoding and deterministic fingerprints. Keep solver independent of UI. Add cross-runtime conformance vectors.
5. Experimental quantum comparison: ordinary forward circuit, final-state conditioning, fixed-point emulation, postselected variant; matched gate/shot controls where feasible. Distinguish conditional statistics from intervention statistics. Pre-register selection rules and retain all shots, including discarded outcomes. Validate exact statevector, backend ISA, simulator and hardware in order. Hardware requires owner authorization and budget checks. No postselection-as-signalling claim.
6. DEEP receipts: source hash, model version, assumptions, solver status, residual, seeds, backend/compiler version, measurement mapping, counts, uncertainty and limitations. Reproduce from manifest. Formalize finite examples in Lean without sorry/admit.
7. Integrate into Wayglass as a persistent history graph, constraint editor, solver and receipt inspector, with keyboard/reduced-motion accessibility. Reuse existing program storage and authorization.

## First PR
Small dependency-free finite solver and tests, separate from runtime/UI/database changes. Enumerate all binary histories of length six; permit state changes only between positions 2 and 3 (zero-based). Validate all four endpoint pairs, unsatisfiable fixed-transition cases, and equivalence to independent brute-force enumeration. Add pairwise local consistency counterexample: x=y, y=z, x!=z. Receipt must state classical model only. No IBM job or spending.

## Acceptance and stop conditions
No unsupported physical inference from mathematical consistency, quantum emulation, or conditioning. No historical financial record modifications or claims of asset ownership based on output. Funding and legal provenance remain independent of simulations. Preserve failures. Do not merge without tests and review. Owner approval for hardware or privileged writes. Follow existing Wayglass CI and continuity process.

## Research map
See experiments/ABSOLUTE_LOOM_001.md. Investigate established finite constraint satisfaction, contextuality sheaves, Deutsch fixed-point models and postselected models before any conjectural arithmetic analogy. Verify bibliography against original publications.
