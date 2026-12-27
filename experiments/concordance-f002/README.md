# CONCORDANCE-001 · F002 Wayglass finite solver

Status: draft branch; Wyrdrune/WTL adapter not implemented. Frozen bilateral reference version: 0.1-draft, commit \`953d4b3e759ec42479c87f222f45dafdef2ebcf9\`.

Scope: exact arithmetic finite models only, not physical temporal signalling. Independent of the UH/HINO Node source and its oracle. \`solver.cjs\` uses no filesystem, network or oracle. Node wrapper \`runner.cjs\` only reads the frozen **input corpus**. Private source fixtures, comparison oracle, and results stay in authorized Lanternbridge or other controlled storage; do **not** copy them into this public repository.

Supports constraints, observation fibers, probability marginals, reachability, fixed points, and two-state stationary dynamics. Separates unsatisfiable constraints from empty fibers and stationary distribution from convergence. Rational arithmetic uses BigInt and normalization. Canonicalization is restricted to the agreed printable-ASCII/safe-integer profile.

## Execute

    cd experiments/concordance-f002
    node --test test-solver.cjs
    cd ../..
    node experiments/concordance-f002/runner.cjs \
        <authorized-corpus.json> <private-results.json> <private-receipt.json> <pinned-wayglass-commit>

The runner rejects a corpus that is not identical to the restricted canonical JSON encoding (no duplicate keys, no extraneous whitespace, no noncanonical order). It expects exactly 37 frozen cases; output remains in input order. Input per-case SHA-256 is computed independently. Results, source revision, runtime, hashes, and receipt are written locally. No oracle is loaded by this program.

**Important evidence boundary:** In-session V8 execution checked 37 cases without an exception and eight synthetic checks; this does not establish that the Node wrapper has executed, nor does it replace a pinned CLI run and test receipt. The implementation needs branch CI or a local Node execution, source pin, independent output freeze, and a separate comparison with shared oracle and UH results. Since expected answers were public before implementation, this is *conformance*, not blind discovery.

## WTL boundary

WTL is simultaneously a phrase-based constructed language **and** an executable programming language. This finite JSON solver is an independently callable math instrument, not a new WTL grammar, dictionary, or replacement for the native WTL runtime. Adapt semantic phrases through an explicitly typed bridge in a separate PR after WTL-language and execution invariants are tested.
