"""One authorized IBM Quantum job, with explicit recovery by job ID."""

import hashlib
import json
import math
import os
from pathlib import Path

from qiskit import qasm3, transpile
from qiskit.circuit import CircuitInstruction
from qiskit.circuit.library import RZZGate
from qiskit.quantum_info import Operator, Statevector
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2


VARIANT = os.environ.get("IBM_JOB_VARIANT", "original")
if VARIANT not in ("original", "max1"):
    raise ValueError("Unknown IBM job circuit variant")
MAX1 = VARIANT == "max1"
SOURCE = Path(__file__).with_name(
    "veilturn-anchor2-max1-20261212.qasm" if MAX1 else "veilturn-anchor2-20261212.qasm"
)
SOURCE_SHA256 = (
    "1fa8a0f4126ab9ad11ea5d6e61bee0b1d458202b1316ea194b48a4e37b029bcb"
    if MAX1 else "23190bc01e103095b39fe839461959c989d665de816243014f858aae04ad6b35"
)
BACKEND = "ibm_kingston"
SHOTS = 8192
PERMIT = (
    "veilturn-anchor2-max1-20261212-ibm_kingston-8192-1fa8a0f4"
    if MAX1 else "veilturn-anchor2-20261212-ibm_kingston-8192-23190bc0"
)
TAG = "veilturn-anchor2-" + ("max1-1fa8a0f4" if MAX1 else "20261212-23190bc0")


def receipt(**fields):
    schema = "veilturn-anchor2-max1/ibm-job/v1" if MAX1 else "veilturn-anchor2/ibm-job/v1"
    data = {"schema": schema, "qasmSha256": SOURCE_SHA256,
            "backend": BACKEND, "shots": SHOTS, **fields}
    output = Path(os.environ["IBM_JOB_RECEIPT"])
    output.write_text(json.dumps(data, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(data, sort_keys=True), flush=True)


def load_circuit():
    raw = SOURCE.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SOURCE_SHA256:
        raise ValueError("QASM differs from the authorized source hash")
    original = qasm3.loads(raw.decode("utf-8"))
    if original.num_qubits != 8 or original.num_clbits != 8 or original.count_ops().get("measure") != (8 if MAX1 else 7):
        raise ValueError("Unexpected circuit dimensions or measurements")
    if MAX1:
        if original.count_ops().get("x") != 8 or not math.isclose(
            Statevector.from_instruction(original.remove_final_measurements(inplace=False))
            .probabilities_dict().get("11111111", 0), 1.0, abs_tol=1e-12
        ):
            raise ValueError("Maximum-one circuit no longer prepares all eight bits")
    gates = [(index, item) for index, item in enumerate(original.data) if item.operation.name == "rzz"]
    if len(gates) != 1:
        raise ValueError("Exactly one RZZ gate is required")
    index, item = gates[0]
    angle = float(item.operation.params[0])
    pair = tuple(original.find_bit(q).index for q in item.qubits)
    if pair != (6, 7) or not 0 < angle <= math.pi / 2 or not math.isclose(angle, 2 * math.pi * 0.1212):
        raise ValueError("RZZ pair or positive angle differs from authorization")
    # OpenQASM defines RZZ explicitly because stdgates.inc does not provide it.
    # Replace the imported custom gate with Qiskit's native gate for backend transpilation.
    circuit = original.copy()
    circuit.data[index] = CircuitInstruction(RZZGate(angle), item.qubits, item.clbits)
    if not Operator(circuit.remove_final_measurements(inplace=False)).equiv(
        Operator(original.remove_final_measurements(inplace=False))
    ):
        raise ValueError("Native RZZ replacement changed the circuit")
    return circuit, angle


def main():
    action = os.environ.get("IBM_JOB_ACTION")
    if action not in ("submit", "status"):
        raise ValueError("Explicit submit or status action required")
    circuit, angle = load_circuit()
    token = os.environ.get("IBM_CLOUD_API_KEY")
    instance = os.environ.get("IBM_QUANTUM_INSTANCE")
    if not token or not instance:
        raise ValueError("IBM Cloud API key and Quantum instance secrets are required")
    service = QiskitRuntimeService(channel="ibm_quantum_platform", token=token, instance=instance)

    if action == "status":
        job_id = os.environ.get("IBM_JOB_ID")
        if not job_id:
            raise ValueError("Job ID required for status")
        job = service.job(job_id)
        if job.backend().name != BACKEND or TAG not in job.tags:
            raise ValueError("Job does not match the authorized backend and circuit tag")
        state = str(job.status())
        fields = {"jobId": job_id, "status": state, "rzzAngle": angle}
        if state.upper().endswith("DONE"):
            result = job.result()[0].data.c
            counts = result.get_counts()
            if sum(counts.values()) != SHOTS:
                raise ValueError("Provider shot count differs from authorization")
            fields["counts"] = counts
        receipt(**fields)
        return

    if os.environ.get("IBM_SUBMISSION_PERMIT") != PERMIT:
        raise ValueError("Exact circuit, backend, and shot permit required")
    existing = service.jobs(job_tags=[TAG], limit=2)
    if existing:
        if len(existing) != 1:
            raise RuntimeError("More than one IBM job has this intent tag")
        receipt(jobId=existing[0].job_id(), status=str(existing[0].status()),
                duplicatePrevented=True, rzzAngle=angle)
        return
    backend = service.backend(BACKEND, use_fractional_gates=True)
    if not backend.status().operational or backend.configuration().simulator:
        raise ValueError("Authorized IBM QPU is not operational")
    if "rzz" not in backend.target.operation_names:
        raise ValueError("Authorized IBM QPU does not offer native RZZ")
    isa = transpile(circuit, backend=backend, optimization_level=1, seed_transpiler=7)
    if isa.count_ops().get("rzz") != 1:
        raise ValueError("Native RZZ was lost during backend transpilation")
    for instruction in isa.data:
        name = instruction.operation.name
        if name == "barrier":
            continue
        qargs = tuple(isa.find_bit(q).index for q in instruction.qubits)
        if not backend.target.instruction_supported(operation_name=name, qargs=qargs):
            raise ValueError(f"Backend rejects {name} on physical qubits {qargs}")
    sampler = SamplerV2(mode=backend)
    sampler.options.environment.job_tags = [TAG, "qasm-" + SOURCE_SHA256[:32]]
    job = sampler.run([isa], shots=SHOTS)
    receipt(jobId=job.job_id(), status=str(job.status()), rzzAngle=angle,
            isaDepth=isa.depth(), isaOperations=dict(isa.count_ops()),
            githubRunId=os.environ.get("GITHUB_RUN_ID"))


if __name__ == "__main__":
    main()
