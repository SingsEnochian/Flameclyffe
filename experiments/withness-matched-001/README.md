# Matched quantum readout 001

One single-job comparison: a shared-prefix baseline, a phase/rotation
extension, and an ideal identity control with the same compiled gate and
qubit sequence as the active extension. Routing is reversed after each
nonadjacent interaction so every arm retains the same readout mapping.
The two matched arms bind their parameters only after native compilation.

Primary: probability of zero in the most significant classical bit.
Ideal prediction is 1.0 for baseline and control, 0.5 for extension.
Compare all nine-bit histograms to their preflight predictions as a
secondary check. Tabulate the individual PUBs before pooling within an arm.
These are submitted in alternating order; provider scheduling and
calibration drift are not independently controlled. Treat a shifted
control as evidence that the readout cannot be attributed to the
extension alone. The offline fixture is not a backend calibration.

The launcher submits only one job to ibm_kingston, six PUBs of 1,024
shots each. No fallback backend. A prior matching provider tag, missing
credential, failed preflight or rerun attempt blocks submission. Public
CI logs do not expose the account, provider job ID or measured data.
Find a submitted job by the withness-matched-001 tag in IBM Workloads.

A normal branch push only verifies. Hardware is explicitly armed by the
exact submission commit message shown in the workflow. Do not repeat an
uncertain submission before checking IBM Workloads. If the credential is
absent, configure the IBM_QUANTUM_TOKEN Actions secret through GitHub's
repository settings; never put a token in a file or chat.
