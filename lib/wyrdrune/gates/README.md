# Quantum Petition Altar 002
Open Quantum-Petition-Altar.html in a JavaScript-enabled browser with Web Crypto. Use X or Y to see phase effects. Feather clears results while keeping the form. JSON contains your original words. Files remain local until you share them. Code exports are for the WTL runtime with the altar adapter or OpenQASM 3 respectively.

Run python pack.py here to inline the sibling WTL runtime and gates.mjs. Run node test.mjs then python check.py optionally followed by the path to AEON-audit.zip as a check.py argument. Tested Node 24, Qiskit 2.6.3 with qiskit-qasm3-import 0.6.0. Node uses a simulated DOM. See verification.txt for the signed-off numerical scope.

The altar is a new three-qubit design. Equal relative intervals give the same coupling. The first three SHA-256 bytes of the UTF-8 petition specify 3 phase rotations. Collisions are possible. q0 is Genesis. No noise model, physical transmission or remote calls. Local JS Float64 register supports 1–22 wires with optional single control and adjoints. Custom 2x2 unitaries are local only. Standard named gates export to QASM. CPU only. No production route installed.
