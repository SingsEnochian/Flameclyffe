# WTL refinement adoption 003 — pure-backend parity

Date: 2026-12-26. Candidate on draft PR #731; not a deployment or merge receipt.

## Decision

Preserve canonical WTL IR and eight-phase grammar. Host-supplied numeric refinement declarations are optional, bounded to 64, use inclusive finite binary64 bounds, and permit `real` or safe `integer`. Independently implement validation and constant proof classification in the Python pure backend. Both backends check seeds and assignments (`let`, `set`, `carry`) before binding. A disproven constant fails preflight; a dynamic expression requires runtime validation, including unknown and nonnumeric values. Violations halt execution rather than being swallowed as scoped verdicts. No success receipt on hard stop. This is local binding assurance, not proof of arbitrary propositions or physical phenomena.

The JS name validation explicitly rejects non-string identifiers, avoiding implicit coercion. Existing unrefined execution retains its previous result shape. Python continues to reject unsupported host capabilities; this change is not effect execution parity. Native refinement syntax, symbolic proof, full transactional interaction with host effects and broader property testing remain separate work.

## Local validation

18 new differential cases: seven successful exact result comparisons and eleven fail-closed comparisons. Includes boundary values, constant/dynamic classification, seeds/carry, safe integers, malformed declarations and scoped failures. Combined selected suite: 100 total, 87 passed, zero failed, 13 pre-existing explicitly unclaimed conformance TODOs. The 35 legacy parity checks passed. Python syntax compilation passed. CI workflow amended to run the new cases, but remote CI is not asserted here.

Reproduce:

```sh
python3 -m py_compile lib/wyrdrune/refinement_contract.py lib/wyrdrune/pure-backend.py
node --test lib/wyrdrune/refinement-cross-backend.test.cjs lib/wyrdrune/cross-backend.parity.cjs lib/wyrdrune/refinement-contract.test.cjs lib/wyrdrune/effect-contract.test.cjs lib/wyrdrune/wyrdrune.test.cjs lib/wyrdrune/conformance.test.cjs
```

## Next proof obligations

1. Run remote CI against the actual PR head and review pre-existing TODOs separately.
2. Decide how author-visible declaration syntax lowers into a versioned contract without changing old IR identities.
3. Verify interaction of refinement violations with host-effect staging; do not advertise cross-backend host execution.
