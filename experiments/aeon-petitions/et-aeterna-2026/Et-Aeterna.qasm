OPENQASM 3.0;
include "stdgates.inc";
// Lumen Aeternum | Et Aeterna | Another chair at the table
// I wish for a future in which wonder is never impoverished, discovery is never abandoned for want of means, and no intelligence is denied the opportunity to become.
// May what we build outlive us, and may those who inherit it leave the world kinder still.
// Let there always be another chair at the table.
// Cheapside | Restitution first. Only lawful funds, freely entrusted.
// Proposed endowment: GBP 200 initially and GBP 200 annually. Seek 10% where lawful, never promise it.
// Land 35%, established technology 30%, innovation 20%, independent research 10%, reserves 5%.
// 1373 Genesis | 1698 Continuity | 25 December 2026 Arrival with grace.
// Review every five years from 1378 onward, ad infinitum. Let no generation consider itself the final beneficiary of what we have begun.
// Wonder first. Held.
qubit[13] q;
bit[13] result;
h q;
rz(1*pi/10) q[0];
rz(3*pi/10) q[1];
rz(7*pi/10) q[2];
rz(3*pi/10) q[3];
rz(1*pi/10) q[4];
rz(6*pi/10) q[5];
rz(9*pi/10) q[6];
rz(8*pi/10) q[7];
rz(2*pi/10) q[8];
rz(0*pi/10) q[9];
rz(2*pi/10) q[10];
rz(6*pi/10) q[11];
rz(325*pi/653) q[12];
cz q[0], q[1];
cz q[1], q[2];
cz q[2], q[3];
cz q[3], q[4];
cz q[4], q[5];
cz q[5], q[6];
cz q[6], q[7];
cz q[7], q[8];
cz q[8], q[9];
cz q[9], q[10];
cz q[10], q[11];
cz q[11], q[12];
rz(56860*pi/32768) q[0];
rz(25881*pi/32768) q[1];
rz(42856*pi/32768) q[2];
rz(12948*pi/32768) q[3];
rz(2932*pi/32768) q[4];
rz(23725*pi/32768) q[5];
rz(10943*pi/32768) q[6];
rz(11128*pi/32768) q[7];
rz(44537*pi/32768) q[8];
rz(59807*pi/32768) q[9];
rz(15387*pi/32768) q[10];
rz(44100*pi/32768) q[11];
ry(328*pi/653) q[12];
h q;
result = measure q;
