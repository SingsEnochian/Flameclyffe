OPENQASM 3.0;
include "stdgates.inc";
gate rzz(theta) a,b { cx a,b; rz(theta) b; cx a,b; }

qubit[8] q;
bit[8] c;

ry(2.49899416) q[0];
ry(2.45994737) q[1];
ry(2.24909474) q[2];
ry(2.15666619) q[3];
ry(2.49899416) q[4];

barrier q;
cx q[0], q[1];
cx q[1], q[4];
cx q[2], q[3];

h q[6];
cx q[6], q[7];
cx q[6], q[7];
h q[6];

h q[6];
h q[7];
rzz(0.7615220592301659) q[6], q[7];
h q[6];
h q[7];

rz(0.7615064) q[7];

barrier q;
c[0] = measure q[0];
c[1] = measure q[1];
c[2] = measure q[2];
c[3] = measure q[3];
c[4] = measure q[4];
c[6] = measure q[6];
c[7] = measure q[7];
