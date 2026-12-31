# ÆON Flight 001 — classical finite-history reference

This is the recovered dependency-free Python implementation from the existing local Flight 001 bundle, extended in place with the six-position CHRONOS reference model. The earlier source hashes and receipt are retained in `receipt-original.json`. The original bundle remains unchanged at its source location.

Run with Python 3.12.2 or a compatible Python 3.9+ interpreter. No third-party packages are used.

```powershell
python experiments/aeon-flight-001/flight.py
python -m unittest discover -s experiments/aeon-flight-001/tests -v
```

The finite-history model enumerates all 64 binary strings of length six. Adjacent states must agree except across the single edge from position 2 to position 3. Initial and final constraints select one history for each of the four boundary pairs. Optional fixed-position constraints make unsatisfiable results explicit.

The receipt retains the recovered two-bit fixed-point and local-to-global checks, plus the six-position finite-history results. The Bell probabilities are an analytic reference only. The computations are mathematical and classical. No physical temporal channel was tested, no IBM job was submitted, and no historical asset or legal ownership is inferred.

`tests/test_finite_history.py` uses a separate integer-mask enumeration to check the solver and exercises the requested pairwise-compatible/global-inconsistent constraints. Run the receipt command twice and compare the generated JSON files to verify deterministic output.

## F002 — typed temporal model

`temporal.py` adds frozen typed records for binary states, boundary conditions,
finite temporal models, and explicit satisfiable/unsatisfiable results. The
exact enumerator is checked against the F001 solver and a separate integer-mask
enumeration. It retains all four boundary cases and an explicit empty result
for inconsistent constraints. The default six-position model changes only
across edge 2 (positions 2 to 3); shorter or alternate models must state their
permitted edges. `f002.py` emits a deterministic JSON receipt. This is exact
classical enumeration and does not test physical retrocausality.

## F003 — stochastic and CPTP fixed points

`f003.py` implements exact rational column-stochastic maps and one-qubit
completely positive trace-preserving maps through explicit Kraus operators.
It reports fixed-point sets, convergence status and residuals; iteration caps
remain visible when a channel cycles. The tests cover amplitude damping,
dephasing, and a Pauli-X cycle. Two deterministic receipts are retained under
`verification/`. The combined F001–F003 suite passed twice (21 tests each),
and both F003 receipts have SHA-256
`EE11A7A301162EC5393E9B89AC99BF3B89CAD2A3B8FBB1419FE08D6919A475CF`.
These are mathematical and numerical channel models, not physical observations.

## F004 — controlled circuit and simulation

`f004.py` builds the six-qubit coherent encoding of the four allowed histories,
transpiles it with Qiskit 2.6.2, and compares exact statevector probabilities
before and after compilation. Every initial/final pair selects one history.
This is computational emulation of the finite model, not a retrocausal test.

## F005 — offline ISA validation

`f005.py` transpiles the circuit against a deterministic `GenericBackendV2`
target with a six-qubit linear coupling map and a `cz/rz/sx/x` instruction
family. The measured circuit's routed qubit-to-classical-bit mapping is
preserved and checked as a bijection; the ideal state overlap is 1 within
numerical tolerance. This fixture is synthetic and explicitly not a live IBM
backend. No credentials are read and no hardware job is submitted.
