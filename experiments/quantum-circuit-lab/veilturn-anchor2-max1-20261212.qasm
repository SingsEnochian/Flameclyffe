OPENQASM 3.0;
include "stdgates.inc";
gate rzz(theta) a,b { cx a,b; rz(theta) b; cx a,b; }

qubit[8] q;
bit[8] c;

// A positive fractional RZZ on the q6-q7 pair, preserved from Anchor 2.
// On the prepared |00> pair this contributes phase, not a bit flip.
rzz(0.7615220592301659) q[6], q[7];

// Prepare every measured bit as 1, including the previously unused q5.
x q[0];
x q[1];
x q[2];
x q[3];
x q[4];
x q[5];
x q[6];
x q[7];

c = measure q;
