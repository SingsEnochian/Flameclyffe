# WTL Blood adoption 001 — explicit effects and finite verification

Date: 2026-12-26. Target: canonical `wayglass/current`.
Source: [Blood README](https://github.com/anomalyco/blood) and [language site](https://blood-lang.org/), inspected 2026-12-26; upstream MIT, pre-alpha. This is an independently implemented adaptation of ideas, not an import of Blood code or a claim of compatibility.

## Purpose

Wayglass is the ship. Improve its ability to execute attributable, bounded operations, test a return contract, and identify exactly where a proposed computational transition breaks that contract. Preserve WTL syntax, eightfold phases, participant sovereignty, the canonical IR and portable Node/browser interpreter.

## Adopted in this increment

- `inspectEffects(ir)` inventories possible bridge and media-realisation routes and their unit/phase/statement locations. Both conditional branches are conservatively included. A dynamic route is explicit, not guessed.
- `compile(source,{effectScope:[['clock','read']]})` optionally checks that a programme's host routes belong to a finite declared scope. The existing IR schema and source hash are unchanged. Scopes are host decision data, not grants contained in source.
- `execute(ir,{effectScope,principal,bridges})` independently checks the supplied scope before any execution. It snapshots the IR, copies the allowed route set, checks the actual dispatch against it, and requires an own-property handler in scoped mode. Existing host authorisation and Feather checks remain in place. Pure media descriptors are not host effects. Compile-time checking is advisory if callers subsequently omit the execution scope: production callers must explicitly opt in at their verified authority boundary.
- Injected deterministic services enable replay without external calls. This is a test technique, not a claim that real services are deterministic.
- `verifyFinite({states, initial, transitions, invariant, maxStates})` breadth-first checks a supplied finite graph. Exhaustion proves the invariant only for that graph; a violation returns a shortest transition trace; budget exhaustion is inconclusive. It does not extract a model from arbitrary WTL or prove the ship implementation, the physical world, or participant identity.

## Acceptance and evidence

Run:
```sh
node --test lib/wyrdrune/effect-contract.test.cjs lib/wyrdrune/wyrdrune.test.cjs lib/wyrdrune/conformance.test.cjs
```

Tests cover nested branches, rejected routes before host calls, authority independent of scope, deterministic injected responses, dynamic routes, operator and phase restrictions, inherited handlers, snapshots, shortest counterexamples, exhausted budgets, and a small explicit Feather/Return model.

The existing L0 conformance contract remains unchanged; L1/L2 fixtures are still TODO where that harness does not claim them. No production service, provider, participant record, or Supabase schema is modified. No Blood compiler, production cryptography or external executable is installed. The new opt-in effect contract is JavaScript-only in this increment; Python backend parity for it is unverified and not claimed. Full frontend/host builds and iPad execution require integration CI/device testing before promotion.

## Next increments, deliberately not claimed yet

1. Refined numeric domain types and proof obligations at the canonical IR boundary; preserve unknown values and backend parity.
2. Dependency-aware incremental checking, keyed by canonical source/IR and compiler version; invalidate transitive dependents and avoid caching external-effect results. Benchmark against current WTL rather than importing upstream speed claims.
3. Model extraction for Lawsmith/Return, plus explicit deterministic adapters and negative invariants attached to existing verification receipts. No automated constitutional promotion.
4. An optional pinned Blood code-generation experiment for a pure subset; require semantic parity with JavaScript/Python and a browser-compatible WASM artifact before widening it. No mandatory Blood dependency. Its current ownership checker gaps, unstable interfaces and unaudited security libraries preclude relying on it as a production trust boundary.
