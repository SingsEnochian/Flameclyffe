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
