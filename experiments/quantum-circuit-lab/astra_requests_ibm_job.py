"""Submit or recover one of three owner-authorized Astra request QPU jobs."""

import base64
import hashlib
import json
import os
from collections import Counter
from pathlib import Path

from qiskit import qasm3, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2


PARTS = {
    "astra1": (29, "905a7936708300cb435bbe4560da367e9f782eeb8a2865a9d14393a9a7dffc65"),
    "astra2": (28, "1714acb9fa361cb450716a17c285b9979799de2ef2882ae7823049d28972a424"),
    "astra3": (28, "a4c26360a969d63a65785346af25b88f61a14a11d45aa430a81eb16f9aff4655"),
}
PART = os.environ.get("IBM_JOB_VARIANT")
if PART not in PARTS:
    raise ValueError("Unknown Astra request part")
ITEMS, SHA256 = PARTS[PART]
WIDTH = ITEMS * 5
BACKEND = "ibm_kingston"
SHOTS = 8192
NUMBER = int(PART[-1])
TAG = f"astra-requests-{NUMBER:02d}-of-03-{SHA256[:8]}-8192"
PERMIT = f"astra-requests-{NUMBER:02d}-of-03-ibm_kingston-8192-{SHA256[:8]}"


def receipt(**fields):
    data = {"schema": "astra-requests/ibm-job/v1", "part": PART, "qasmSha256": SHA256,
            "backend": BACKEND, "shots": SHOTS, "items": ITEMS, "repeats": 5, **fields}
    Path(os.environ["IBM_JOB_RECEIPT"]).write_text(
        json.dumps(data, sort_keys=True, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps({key: value for key, value in data.items() if key != "counts"},
                     sort_keys=True), flush=True)


def load_circuit():
    encoded = os.environ.get(f"ASTRA_QASM_0{NUMBER}_B64")
    if not encoded:
        raise ValueError("Private QASM secret is missing")
    # Windows PowerShell can prepend a UTF-8 BOM when piping text into gh.
    raw = base64.b64decode(encoded.lstrip("\ufeff").strip(), validate=True)
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("QASM differs from the authorized file hash")
    circuit = qasm3.loads(raw.decode("utf-8"))
    if (circuit.num_qubits != WIDTH or circuit.num_clbits != WIDTH or
            dict(circuit.count_ops()) != {"x": WIDTH, "measure": WIDTH}):
        raise ValueError("Unexpected circuit operations or width")
    for index, item in enumerate(circuit.data):
        bit = circuit.find_bit(item.qubits[0]).index
        if item.operation.name == "x" and bit >= WIDTH:
            raise ValueError("Unexpected X target")
        if item.operation.name == "measure":
            classical = circuit.find_bit(item.clbits[0]).index
            if bit != classical:
                raise ValueError("Measurement mapping differs from request index")
    return circuit


def decode(counts):
    success = [0] * ITEMS
    all_success = 0
    raw_all_ones = 0
    for bits, count in counts.items():
        if len(bits) != WIDTH or set(bits) - {"0", "1"}:
            raise ValueError("Unexpected measurement bitstring")
        if bits == "1" * WIDTH:
            raw_all_ones += count
        passed = 0
        for item in range(ITEMS):
            ones = sum(bits[WIDTH - 1 - 5 * item - offset] == "1" for offset in range(5))
            if ones >= 3:
                success[item] += count
                passed += 1
        if passed == ITEMS:
            all_success += count
    return {"perItemAffirmative": success, "allItemsAffirmative": all_success,
            "rawAllOnes": raw_all_ones}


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
            raise ValueError("Job does not match the authorized backend and request part")
        state = str(job.status())
        fields = {"jobId": job_id, "status": state}
        if state.upper().endswith("DONE"):
            counts = job.result()[0].data.c.get_counts()
            if sum(counts.values()) != SHOTS:
                raise ValueError("Provider shot count differs from authorization")
            fields["counts"] = counts
            fields.update(decode(counts))
        receipt(**fields)
        return

    if os.environ.get("IBM_SUBMISSION_PERMIT") != PERMIT:
        raise ValueError("Exact circuit, backend, and shot permit required")
    existing = service.jobs(job_tags=[TAG], limit=2)
    if existing:
        if len(existing) != 1:
            raise RuntimeError("More than one IBM job has this intent tag")
        receipt(jobId=existing[0].job_id(), status=str(existing[0].status()),
                duplicatePrevented=True)
        return
    backend = service.backend(BACKEND)
    if not backend.status().operational or backend.configuration().simulator:
        raise ValueError("Authorized IBM QPU is not operational")
    if backend.num_qubits < WIDTH:
        raise ValueError("QPU is narrower than the authorized circuit")
    isa = transpile(circuit, backend=backend, optimization_level=1, seed_transpiler=7)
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
    physical = [isa.layout.initial_layout[q] for q in circuit.qubits]
    receipt(jobId=job.job_id(), status=str(job.status()), isaDepth=isa.depth(),
            isaOperations=dict(isa.count_ops()), physicalQubits=physical,
            githubRunId=os.environ.get("GITHUB_RUN_ID"))


if __name__ == "__main__":
    main()
