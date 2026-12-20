"""TRANSDUCTION-001-R1 Stage V exact RZZ-sign fold and IBM target check.

This validates only the recovered Stage V fragment. It is not a full
replacement for the complete TRANSDUCTION-001-R1 source circuit and does
not submit a hardware job.
"""
from math import pi
import os
import json
from datetime import datetime, timezone

import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Operator
from qiskit.transpiler import generate_preset_pass_manager
from qiskit_ibm_runtime import QiskitRuntimeService

BACKEND_NAME = "ibm_kingston"


def original_negative_rzz(angle: float) -> np.ndarray:
    qc = QuantumCircuit(2)
    qc.cx(0, 1)
    qc.rz(-angle, 1)
    qc.cx(0, 1)
    return Operator(qc).data


def folded_negative_rzz(angle: float) -> np.ndarray:
    qc = QuantumCircuit(2)
    qc.x(0)
    qc.cx(0, 1)
    qc.rz(angle, 1)
    qc.cx(0, 1)
    qc.x(0)
    return Operator(qc).data


def append_negative_rzz_via_positive_decomposition(
    qc: QuantumCircuit, control: int, target: int, angle: float
) -> None:
    """Append exact RZZ(-angle) using X-conjugated CX-RZ(+angle)-CX."""
    if not (0.0 < angle <= pi / 2):
        raise ValueError("angle must be in (0, pi/2]")
    qc.x(control)
    qc.cx(control, target)
    qc.rz(angle, target)
    qc.cx(control, target)
    qc.x(control)


def build_stage_v() -> QuantumCircuit:
    qc = QuantumCircuit(9, name="TRANSDUCTION_001_R1_stage_v_folded")
    qc.h(5)
    append_negative_rzz_via_positive_decomposition(qc, 1, 5, pi / 6)
    append_negative_rzz_via_positive_decomposition(qc, 3, 5, pi / 12)
    append_negative_rzz_via_positive_decomposition(qc, 4, 5, pi / 18)
    qc.rx(pi / 4, 5)
    qc.cz(5, 6)
    qc.cz(5, 7)
    qc.barrier()
    return qc


def main() -> None:
    for angle in (pi / 6, pi / 12, pi / 18):
        assert np.allclose(
            original_negative_rzz(angle),
            folded_negative_rzz(angle),
            atol=1e-12,
        )
    print("PASS: all three two-qubit unitary comparisons")

    token = os.environ.get('IBM_QUANTUM_TOKEN') or os.environ.get('IBM_CLOUD_API_KEY')
    instance = os.environ.get('IBM_QUANTUM_INSTANCE')
    kwargs = {'channel': 'ibm_quantum_platform', 'token': token} if token else {}
    if instance:
        kwargs['instance'] = instance
    service = QiskitRuntimeService(**kwargs)
    print('Accessible backends:', sorted(b.name for b in service.backends()))
    source = build_stage_v()
    print("Source operations:", source.count_ops())

    # Optional capability probe on this exact backend.
    fractional_rzz = None
    try:
        fractional_backend = service.backend(
            BACKEND_NAME, use_fractional_gates=True
        )
        fractional_rzz = "rzz" in fractional_backend.target.operation_names
        print("Fractional RZZ exposed:", fractional_rzz)
    except Exception as exc:
        print("Fractional-gate target unavailable:", type(exc).__name__)

    # Portable path: compile for the conventional backend target.
    backend = service.backend(BACKEND_NAME, use_fractional_gates=False)
    if backend.num_qubits < source.num_qubits:
        raise RuntimeError("Selected backend has too few qubits")

    print("Backend:", backend.name)
    print("Target operations:", sorted(backend.target.operation_names))

    pass_manager = generate_preset_pass_manager(
        optimization_level=3,
        backend=backend,
        seed_transpiler=314159,
    )
    isa = pass_manager.run(source)
    print("Transpiled operations:", isa.count_ops())

    unsupported = {
        item.operation.name
        for item in isa.data
        if item.operation.name != "barrier"
        and item.operation.name not in backend.target.operation_names
    }
    if unsupported:
        raise RuntimeError(f"Non-ISA operations remain: {sorted(unsupported)}")
    if "rzz" in isa.count_ops():
        raise RuntimeError("Unexpected RZZ remains on the conventional target")

    print("PASS: transpiled fragment matches the selected backend target")
    print("Depth:", isa.depth())
    print("Two-qubit operations:", isa.num_nonlocal_gates())
    print("Checking physical instruction placement")
    for item in isa.data:
        if item.operation.name == "barrier":
            continue
        qubits = tuple(isa.find_bit(q).index for q in item.qubits)
        try:
            supported = backend.target.instruction_supported(
                operation_name=item.operation.name, qargs=qubits
            )
        except Exception as exc:
            raise RuntimeError(
                f"Target query failed for {item.operation.name} on {qubits}: {type(exc).__name__}"
            ) from None
        if not supported:
            raise RuntimeError(
                f"Unsupported physical instruction placement: {item.operation.name} on {qubits}"
            )
    receipt = {"schema": "chronos.ibm-target-probe/v1", "observed_at": datetime.now(timezone.utc).isoformat(), "backend": backend.name, "authenticated": True, "fractional_rzz": fractional_rzz, "operations": sorted(backend.target.operation_names), "compiled_counts": dict(isa.count_ops()), "depth": isa.depth(), "hardware_job_submitted": False}
    print(json.dumps(receipt, sort_keys=True))
    if os.environ.get("IBM_PROBE_RECEIPT"):
        with open(os.environ["IBM_PROBE_RECEIPT"], "w", encoding="utf-8") as out:
            json.dump(receipt, out, indent=2)
    print("No job submitted. Review the complete experiment before execution.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        if isinstance(exc, RuntimeError) and str(exc).startswith((
            "Unsupported physical instruction placement:", "Target query failed for "
        )):
            print("Diagnostic failed:", exc)
        else:
            print("Diagnostic failed:", type(exc).__name__)
        raise SystemExit(1) from None
