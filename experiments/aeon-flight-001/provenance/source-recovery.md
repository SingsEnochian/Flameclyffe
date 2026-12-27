# Recovered Flight 001 source

The original local `aeon-flight-001` bundle was found and left unchanged. The canonical `flight.py` extends its generic finite CSP enumerator and retains the prior AEON-010, local/global compatibility, exact stochastic fixed-point, boundary-selector, and analytic Bell-reference checks.

Original SHA-256 values from the archived receipt:

| File | SHA-256 |
| --- | --- |
| `aeon010.py` | `0ceec1edbc536edf28a19bd9970e96e012a804cc2dfcacfda23b2575e727469d` |
| `flight.py` | `cf636f303f72579bbf7fba4c8414de5d6da6c4e46b0fed7e0b014438be4cacb1` |
| `receipt.json` | `f7ac8a8ca582926360f47baE42b0f5dba6537fb7f4dbce602134dda4d3c7bcf1` |

The archived receipt's source hashes match the original source. Running the original module with Python 3.14.0 and JSON-normalizing its result reproduces the archived receipt exactly. The in-memory result uses tuples where JSON necessarily stores arrays.

The original receipt covers two-bit consistency cases, the `x = y`, `y = z`, `x != z` pairwise/global counterexample, an exact finite stochastic fixed point, a two-bit explicit terminal constraint, and analytic Bell probabilities. It reports zero hardware jobs. It did not enumerate six-position histories or test the requested position-2-to-3 transition model. Those checks are the F001 extension in the canonical source.
