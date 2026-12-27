OPENQASM 3.0;
include "stdgates.inc";

// CHRONOS-FOUNDATION-001 | Astra 6.3 review | date-index phase comparison
// One circuit, three logical triangles on nine qubits. The reference simulation
// uses 4096 paired shots; the authorized Kingston hardware run uses 8192.
// Retain the three register values per shot.
// Read each register as [2][1][0]. In a combined Qiskit counts string the
// registers appear control shuffled original, each in [2][1][0] order.
// A uses inclusive indices 1,10,48 from 2026-12-12, 2026-12-21, 2027-01-28.
// B rotates those indices left by one edge. C sets all three angles to zero.
// The dates are carried by the three phase angles. Gate decomposition implements
// exp(-i theta ZZ / 2). For native IBM fractional RZZ, convert the imported
// CX-RZ-CX definition to Qiskit's RZZGate, load use_fractional_gates=True,
// transpile for the selected backend, and inspect the submitted ISA.
gate rzz(theta) a, b {
  cx a, b;
  rz(theta) b;
  cx a, b;
}

qubit[3] qa;
qubit[3] qb;
qubit[3] qc;
bit[3] original;
bit[3] shuffled;
bit[3] control;

// A | Original Foundation, preserving edge order and X-basis readout.
h qa[0];
h qa[1];
h qa[2];
rzz(pi/96) qa[0], qa[1];
rzz(5*pi/48) qa[1], qa[2];
rzz(pi/2) qa[2], qa[0];
h qa[0];
h qa[1];
h qa[2];

// B | Cyclic permutation. Compare labelled strings, not just parity.
h qb[0];
h qb[1];
h qb[2];
rzz(5*pi/48) qb[0], qb[1];
rzz(pi/2) qb[1], qb[2];
rzz(pi/96) qb[2], qb[0];
h qb[0];
h qb[1];
h qb[2];

// C | Zero-angle reference with ideal output 000. For IBM native execution,
// compile away the zero-angle gates. A matched-depth control can be added as
// a separate arm with its own physical schedule.
h qc[0];
h qc[1];
h qc[2];
rzz(0) qc[0], qc[1];
rzz(0) qc[1], qc[2];
rzz(0) qc[2], qc[0];
h qc[0];
h qc[1];
h qc[2];

original = measure qa;
shuffled = measure qb;
control = measure qc;

// Review checks: all ideal outcomes have even parity. C returns 000.
// The cyclic relabelling A(q2 q1 q0) -> B(q0 q2 q1) maps the leading 101
// to 110. Compare both labelled and aligned outcomes; retain shot pairing.
// For hardware runs record layout, routing, depth, calibration and cross-talk.
// Qiskit 2.6.3 StatevectorSampler, seed 12122026, 4096 joint shots.
// String     000    011    101    110    (all others zero)
// original  2026     58   1956     56
// shuffled  1963     69     58   2006
// control   4096      0      0      0
// Exact A probabilities: .48660578, .01339422, .48660578, .01339422.
// Exact B interchanges the final two entries. C has unit mass at 000.
