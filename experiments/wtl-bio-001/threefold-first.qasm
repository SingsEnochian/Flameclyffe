OPENQASM 3.0;
include "stdgates.inc";
qubit[3] q;
bit[3] c;
ry(1.570796326795) q[0];
h q[1];
cx q[0], q[2];
cx q[1], q[2];
c = measure q;
