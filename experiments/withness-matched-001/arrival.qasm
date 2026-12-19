OPENQASM 3.0;
include "stdgates.inc";


qubit[9] q;
bit[9] result;


h q;
barrier q;


rz(pi/10) q[0];
rz(3*pi/10) q[3];
rz(7*pi/10) q[4];
rz(3*pi/10) q[7];

barrier q;


ry(pi/8) q[1];
rz(pi/8) q[1];

ry(pi/13) q[2];
rz(pi/13) q[2];

barrier q;


cz q[0], q[3];
cz q[3], q[6];
cz q[6], q[1];
cz q[1], q[4];
cz q[4], q[7];
cz q[7], q[2];
cz q[2], q[5];
cz q[5], q[0];

barrier q;


cx q[0], q[3];
cx q[3], q[4];
cx q[4], q[6];
cx q[6], q[7];

ry(pi/4) q[4];
ry(pi/6) q[7];

barrier q;


cz q[1], q[5];
cz q[2], q[5];

ry(pi/4) q[5];

barrier q;


rx(pi/4) q[6];
ry(pi/4) q[7];

cz q[4], q[6];
cz q[4], q[7];
cz q[6], q[7];

barrier q;


rz(pi/8) q[1];
rz(pi/13) q[2];

barrier q;


cz q[0], q[8];
cz q[1], q[8];
cz q[2], q[8];
cz q[3], q[8];
cz q[4], q[8];
cz q[5], q[8];
cz q[6], q[8];
cz q[7], q[8];

ry(pi/4) q[8];

barrier q;


h q;
result = measure q;

