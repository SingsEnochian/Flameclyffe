"""F005 offline ISA validation using Qiskit's generic backend target only."""
from __future__ import annotations
import hashlib, json
from pathlib import Path
from qiskit import qasm2, transpile
from qiskit.providers.fake_provider import GenericBackendV2
from qiskit.quantum_info import Statevector
from f004 import history_circuit, chronological_probabilities

def offline_target():
    """Synthetic six-qubit ISA proxy. Never connects to IBM."""
    return GenericBackendV2(6, basis_gates=["cz", "rz", "sx", "x"],
        coupling_map=[[0,1],[1,2],[2,3],[3,4],[4,5]], seed=7, noise_info=False)

def measurement_map(circuit):
    return [{"qubit": circuit.find_bit(item.qubits[0]).index,
             "classical_bit": circuit.find_bit(item.clbits[0]).index}
            for item in circuit.data if item.operation.name == "measure"]

def validate():
    backend = offline_target()
    source = history_circuit()
    compiled = transpile(source, backend=backend, optimization_level=1, seed_transpiler=7)
    measured = transpile(history_circuit(measure=True), backend=backend, optimization_level=1, seed_transpiler=7)
    allowed = set(backend.target.operation_names)
    operations = {item.operation.name for item in compiled.data}
    unsupported = sorted(operations - allowed)
    overlap = abs(complex(Statevector.from_instruction(source).data.conj() @ Statevector.from_instruction(compiled).data))
    probs = chronological_probabilities(compiled)
    mapping = measurement_map(measured)
    expected = {"000000": .25, "000111": .25, "111000": .25, "111111": .25}
    routed_map_is_bijection = (len(mapping) == 6 and
        sorted(item["qubit"] for item in mapping) == list(range(6)) and
        sorted(item["classical_bit"] for item in mapping) == list(range(6)))
    passed = (not unsupported and abs(overlap-1) < 1e-10 and probs == expected and
        routed_map_is_bijection and
        all(item.operation.name == "measure" or item.operation.name in allowed for item in measured.data))
    qasm = qasm2.dumps(measured)
    source_hash = hashlib.sha256(Path(__file__).read_bytes().replace(b"\r\n", b"\n")).hexdigest()
    return ({"id":"AEON-FLIGHT-005", "status":"passed" if passed else "failed",
        "target_fixture":"synthetic six-qubit Kingston-family ISA proxy", "target_backend_class":"GenericBackendV2",
        "basis_gates":sorted(allowed), "coupling_edges":[[0,1],[1,2],[2,3],[3,4],[4,5]],
        "compiled_operations":sorted(operations), "unsupported_operations":unsupported,
        "ideal_state_overlap":overlap, "compiled_probabilities":probs, "measurement_map":mapping,
        "measured_qasm_sha256":hashlib.sha256(qasm.encode()).hexdigest(), "source_sha256":source_hash,
        "verification_class":"offline ISA transpilation and exact unitary emulation; target is not a live IBM backend",
        "provider_credentials_read":False, "hardware_jobs":0, "physical_inference":"not evaluated"}, measured)

if __name__ == "__main__":
    result, _ = validate()
    print(json.dumps(result, indent=2, sort_keys=True))
