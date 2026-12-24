"""F004 controlled Qiskit compiler and exact statevector reference."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import Statevector


def history_circuit(*, measure: bool = False) -> QuantumCircuit:
    """Encode the four valid histories with one branch bit per constant block."""
    circuit = QuantumCircuit(6, 6 if measure else 0, name="aeon_history_f004")
    circuit.h(0)
    circuit.h(3)
    for target in (1, 2):
        circuit.cx(0, target)
    for target in (4, 5):
        circuit.cx(3, target)
    if measure:
        for position in range(6):
            circuit.measure(position, position)
    return circuit


def chronological_probabilities(circuit: QuantumCircuit) -> dict[str, float]:
    if circuit.num_clbits:
        raise ValueError("statevector circuit must not contain measurements")
    return {bits[::-1]: round(float(probability), 14)
            for bits, probability in Statevector.from_instruction(circuit).probabilities_dict().items()
            if probability > 1e-12}


def boundary_selection(probabilities: dict[str, float]) -> dict[str, dict[str, float]]:
    selected: dict[str, dict[str, float]] = {}
    for initial in "01":
        for final in "01":
            key = initial + final
            selected[key] = {history: probability for history, probability in sorted(probabilities.items())
                             if history[0] == initial and history[-1] == final}
    return selected


def compiled_reference() -> tuple[QuantumCircuit, QuantumCircuit, dict[str, float], dict[str, float]]:
    source = history_circuit()
    compiled = transpile(source, basis_gates=["h", "cx", "x"], optimization_level=1, seed_transpiler=7)
    return source, compiled, chronological_probabilities(source), chronological_probabilities(compiled)


def receipt() -> dict:
    source, compiled, source_probs, compiled_probs = compiled_reference()
    expected = {"000000": 0.25, "000111": 0.25, "111000": 0.25, "111111": 0.25}
    source_hash = hashlib.sha256(Path(__file__).read_bytes().replace(b"\r\n", b"\n")).hexdigest()
    qasm = compiled.qasm() if hasattr(compiled, "qasm") else None
    if qasm is None:
        from qiskit import qasm2
        qasm = qasm2.dumps(compiled)
    qasm_hash = hashlib.sha256(qasm.encode()).hexdigest()
    passed = source_probs == expected and compiled_probs == expected
    return {
        "id": "AEON-FLIGHT-004",
        "status": "passed" if passed else "failed",
        "model": "uniform coherent superposition of the four F001 finite histories",
        "source_probabilities": source_probs,
        "compiled_probabilities": compiled_probs,
        "boundary_selection": boundary_selection(compiled_probs),
        "basis_gates": sorted({instruction.operation.name for instruction in compiled.data}),
        "source_circuit_sha256": source_hash,
        "qasm_sha256": qasm_hash,
        "verification_class": "exact statevector computational emulation; no physical inference",
        "hardware_jobs": 0,
    }


if __name__ == "__main__":
    print(json.dumps(receipt(), indent=2, sort_keys=True))
