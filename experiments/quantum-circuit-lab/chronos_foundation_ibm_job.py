"""Submit or recover the owner-authorized CHRONOS Foundation hardware run."""

import hashlib
import json
import math
import os
from collections import Counter
from pathlib import Path

from qiskit import qasm3, transpile
from qiskit.circuit import CircuitInstruction
from qiskit.circuit.library import RZZGate
from qiskit.quantum_info import Operator
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2


SOURCE = Path(__file__).with_name("chronos-foundation-001-20261212.qasm")
SHA256 = "3eb6cd68b0320910028016fb9f72cea4074309cf5e221c5c79ce2875aff9eec1"
BACKEND = "ibm_kingston"
SHOTS = 8192
TAG = "chronos-foundation-001-3eb6cd68-8192"
PERMIT = "chronos-foundation-001-ibm_kingston-8192-3eb6cd68"


def receipt(**fields):
    data = {"schema": "chronos-foundation-001/ibm-job/v1", "qasmSha256": SHA256,
            "backend": BACKEND, "shots": SHOTS, **fields}
    path = Path(os.environ["IBM_JOB_RECEIPT"])
    path.write_text(json.dumps(data, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: value for key, value in data.items()
                      if key not in ("shotRecords", "jointCounts")}, sort_keys=True), flush=True)


def load_circuit():
    raw = SOURCE.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("QASM differs from the owner-authorized source")
    original = qasm3.loads(raw.decode("utf-8"))
    if original.num_qubits != 9 or original.num_clbits != 9 or original.count_ops().get("measure") != 9:
        raise ValueError("Unexpected circuit dimensions or measurements")
    expected = [math.pi / 96, 5 * math.pi / 48, math.pi / 2,
                5 * math.pi / 48, math.pi / 2, math.pi / 96, 0, 0, 0]
    gates = [(i, item) for i, item in enumerate(original.data) if item.operation.name == "rzz"]
    if len(gates) != len(expected):
        raise ValueError("Unexpected RZZ gate count")
    circuit = original.copy()
    for (index, item), angle in zip(gates, expected):
        if not math.isclose(float(item.operation.params[0]), angle, abs_tol=1e-12):
            raise ValueError("RZZ phase differs from reviewed circuit")
        if angle:
            circuit.data[index] = CircuitInstruction(RZZGate(angle), item.qubits, item.clbits)
    # The zero-angle control gates are identities; remove them before native transpilation.
    circuit.data = [item for item in circuit.data
                    if item.operation.name != "rzz" or float(item.operation.params[0]) != 0]
    if not Operator(circuit.remove_final_measurements(inplace=False)).equiv(
        Operator(original.remove_final_measurements(inplace=False))
    ):
        raise ValueError("Native RZZ conversion changed the circuit")
    return circuit


def main():
    action = os.environ.get("IBM_JOB_ACTION")
    if action not in ("submit", "status"):
        raise ValueError("Explicit submit or status action required")
    circuit = load_circuit()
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
        fields = {"jobId": job_id, "status": state}
        if state.upper().endswith("DONE"):
            data = job.result()[0].data
            strings = {name: getattr(data, name).get_bitstrings()
                       for name in ("original", "shuffled", "control")}
            if any(len(bits) != SHOTS for bits in strings.values()):
                raise ValueError("Provider shot count differs from authorization")
            fields["counts"] = {name: dict(Counter(bits)) for name, bits in strings.items()}
            records = [" ".join((c, s, o)) for c, s, o in zip(
                strings["control"], strings["shuffled"], strings["original"]
            )]
            fields["shotRecords"] = records
            fields["jointCounts"] = dict(Counter(records))
            fields["jointOrder"] = "control shuffled original"
            fields["shotOrder"] = "Qiskit sampler array order"
        receipt(**fields)
        return

    if os.environ.get("IBM_SUBMISSION_PERMIT") != PERMIT:
        raise ValueError("Exact circuit, backend, and shot permit required")
    existing = service.jobs(job_tags=[TAG], limit=2)
    if existing:
        if len(existing) != 1:
            raise RuntimeError("More than one IBM job has this intent tag")
        receipt(jobId=existing[0].job_id(), status=str(existing[0].status()), duplicatePrevented=True)
        return
    backend = service.backend(BACKEND, use_fractional_gates=True)
    if not backend.status().operational or backend.configuration().simulator:
        raise ValueError("Authorized IBM QPU is not operational")
    if "rzz" not in backend.target.operation_names:
        raise ValueError("Authorized IBM QPU does not offer native RZZ")
    isa = transpile(circuit, backend=backend, optimization_level=1, seed_transpiler=7)
    if isa.count_ops().get("rzz") != 6:
        raise ValueError("Six native positive RZZ gates were not retained")
    for instruction in isa.data:
        name = instruction.operation.name
        if name == "barrier":
            continue
        qargs = tuple(isa.find_bit(q).index for q in instruction.qubits)
        if not backend.target.instruction_supported(operation_name=name, qargs=qargs):
            raise ValueError(f"Backend rejects {name} on physical qubits {qargs}")
    sampler = SamplerV2(mode=backend)
    sampler.options.environment.job_tags = [TAG, "qasm-" + SHA256[:32]]
    job = sampler.run([isa], shots=SHOTS)
    receipt(jobId=job.job_id(), status=str(job.status()), isaDepth=isa.depth(),
            isaOperations=dict(isa.count_ops()),
            layout=str(isa.layout), githubRunId=os.environ.get("GITHUB_RUN_ID"))


if __name__ == "__main__":
    main()
