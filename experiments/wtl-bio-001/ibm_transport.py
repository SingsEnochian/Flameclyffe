"""IBM transport. Never reads or prints credential values; uses Qiskit's account store."""
import base64
import hashlib
import io
import json
import os
import sys
import zipfile
from dataclasses import asdict, is_dataclass
from importlib.metadata import version

from qiskit import QuantumCircuit, qasm3, qpy, transpile
from qiskit.primitives.containers import BitArray
from qiskit.quantum_info import Operator
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2, RuntimeEncoder


class EvidenceEncoder(RuntimeEncoder):
    def default(self, obj):
        if is_dataclass(obj):
            return {"__type__": type(obj).__module__ + "." + type(obj).__name__, "fields": asdict(obj)}
        return super().default(obj)


def service_from_account():
    options = {}
    if os.environ.get("LOOM_QISKIT_ACCOUNT_FILE"):
        options["filename"] = os.environ["LOOM_QISKIT_ACCOUNT_FILE"]
    if os.environ.get("LOOM_QISKIT_ACCOUNT_NAME"):
        options["name"] = os.environ["LOOM_QISKIT_ACCOUNT_NAME"]
    return QiskitRuntimeService(**options)


def validate(request):
    if request.get("mode") not in ("local", "submit", "recover", "backends", "import-composer"):
        raise ValueError("Explicit transport mode required")
    if request["mode"] == "backends":
        return
    if type(request.get("shots")) is not int or not 1 <= request["shots"] <= 100000:
        raise ValueError("Invalid shot budget")
    if not isinstance(request.get("qasm"), str):
        raise ValueError("Original OpenQASM required")
    if request["mode"] != "local" and (
        not isinstance(request.get("intentId"), str)
        or not request["intentId"].startswith("loom-")
    ):
        raise ValueError("Durable encounter intent required")


def tags_for(request):
    return [request["intentId"], "qasm-" + hashlib.sha256(request["qasm"].encode()).hexdigest()[:32]]


def import_composer_archive(request):
    """Read an owner-downloaded provider archive; never submit a replacement job."""
    from qiskit_ibm_runtime.decoders.executor.decoder import ExecutorResultDecoder
    archive = request["archive"]
    job_id = request["jobId"]
    with zipfile.ZipFile(archive) as z:
        info_raw = z.read("job-" + job_id + "-info.json")
        result_raw = z.read("job-" + job_id + "-result.json")
    info = json.loads(info_raw)
    if info["id"] != job_id or info["backend"] != request["backend"] or info["status"].lower() not in ("completed", "done"):
        raise ValueError("Archive identity, backend or completion mismatch")
    if request["intentId"] not in info.get("tags", []):
        raise ValueError("Archive does not carry the original encounter intent tag")
    program = info["params"]["quantum_program"]
    if program["shots"] != request["shots"] or len(program["circuits"]["data"]) != 1:
        raise ValueError("Archive does not match the authorised shot/circuit budget")
    original = qasm3.loads(request["qasm"])
    submitted_qasm = program["circuits"]["data"][0]
    submitted = qasm3.loads(submitted_qasm)
    # Reindex physical wires by their measured classical bits. Prove full unitary
    # equivalence, not just agreement on one input distribution or a proxy score.
    mapping = {}
    for inst in submitted.data:
        if inst.operation.name == "measure":
            mapping[inst.qubits[0]] = submitted.find_bit(inst.clbits[0]).index
    if len(mapping) != original.num_qubits or set(mapping.values()) != set(range(original.num_qubits)):
        raise ValueError("Unexpected hardware measurement mapping")
    logical = QuantumCircuit(original.num_qubits)
    for inst in submitted.data:
        if inst.operation.name in ("measure", "barrier"):
            continue
        if inst.clbits or any(q not in mapping for q in inst.qubits):
            raise ValueError("Hardware circuit needs an explicitly reviewed ancilla/control mapping")
        logical.append(inst.operation, [mapping[q] for q in inst.qubits])
    if not Operator(logical).equiv(Operator(original.remove_final_measurements(inplace=False)), atol=1e-8):
        raise ValueError("Hardware circuit differs from prepared Loom circuit")
    decoded = ExecutorResultDecoder.decode(result_raw.decode())
    if len(decoded) != 1 or set(decoded[0]) != {"c"}:
        raise ValueError("Expected one item with c measurements")
    bits = BitArray.from_bool_array(decoded[0]["c"], order="little")
    ordered = bits.get_bitstrings()
    if bits.num_bits != original.num_clbits or len(ordered) != request["shots"]:
        raise ValueError("Archive register width/shot count mismatch")
    return {"type": "measurement", "jobId": job_id, "backend": info["backend"], "source": "ibm-runtime",
        "counts": bits.get_counts(), "orderedShots": ordered,
        "transport": {"kind": "ibm-composer-executor-owner-session", "qiskit": version("qiskit"),
            "qiskit_ibm_runtime": version("qiskit-ibm-runtime"),
            "qasmSha256": hashlib.sha256(request["qasm"].encode()).hexdigest(),
            "providerInfoSha256": hashlib.sha256(info_raw).hexdigest(),
            "providerResultSha256": hashlib.sha256(result_raw).hexdigest(),
            "submittedQasm": submitted_qasm, "unitaryEquivalent": True,
            "providerInfo": info, "resultMetadata": json.loads(result_raw)["metadata"],
            "bitOrder": "Official IBM Executor decoder; BitArray little-endian conversion; provider returned shot order"}}


def execute(request, emit, service=None):
    validate(request)
    mode = request["mode"]
    if mode == "import-composer":
        return import_composer_archive(request)
    if mode == "backends":
        service = service or service_from_account()
        backends = service.backends(operational=True, simulator=False, min_num_qubits=3)
        return {"type": "backends", "backends": [
            {"name": b.name, "qubits": b.num_qubits, "pendingJobs": b.status().pending_jobs}
            for b in backends
        ]}
    circuit = qasm3.loads(request["qasm"])
    if len(circuit.cregs) != 1 or circuit.cregs[0].name != "c":
        raise ValueError("Expected measured c register")
    if mode == "local":
        from qiskit.providers.fake_provider import GenericBackendV2
        backend = GenericBackendV2(circuit.num_qubits, seed=7)
        isa = transpile(circuit, backend=backend, optimization_level=1, seed_transpiler=7)
        sampler = SamplerV2(mode=backend)
        job = sampler.run([isa], shots=request["shots"])
        source = "local-control"
    else:
        service = service or service_from_account()
        tags = tags_for(request)
        if request.get("jobId"):
            job = service.job(request["jobId"])
        elif mode == "recover":
            matches = service.jobs(job_tags=tags, limit=2)
            if len(matches) != 1:
                raise RuntimeError("Ambiguous submission: expected exactly one tagged job; no resubmission")
            job = matches[0]
        else:
            # Defensive duplicate guard; the runner also holds a checkpoint lock.
            if service.jobs(job_tags=tags, limit=1):
                raise RuntimeError("Intent already has a provider job; recover it")
            backend = service.backend(request["backend"])
            if backend.configuration().simulator or not backend.status().operational:
                raise ValueError("An operational IBM QPU is required")
            isa = transpile(circuit, backend=backend, optimization_level=1, seed_transpiler=7)
            sampler = SamplerV2(mode=backend)
            sampler.options.environment.job_tags = tags
            job = sampler.run([isa], shots=request["shots"])
            emit({"type": "job", "jobId": job.job_id()})
        backend = job.backend()
        if backend.name != request["backend"] or not set(tags).issubset(set(job.tags)):
            raise ValueError("Recovered job does not match original backend/circuit intent")
        # The submitted ISA is recoverable from the provider PUB rather than regenerated.
        pub = job.inputs["pubs"][0]
        isa = pub.circuit if hasattr(pub, "circuit") else pub[0]
        source = "ibm-runtime"
    primitive_result = job.result()
    result = primitive_result[0].data.c
    ordered = result.get_bitstrings()
    counts = result.get_counts()
    if len(ordered) != request["shots"] or sum(counts.values()) != request["shots"]:
        raise ValueError("Provider shot total differs from authorised budget")
    payload = io.BytesIO()
    qpy.dump(isa, payload)
    return {
        "type": "measurement", "jobId": job.job_id(), "backend": backend.name,
        "source": source, "counts": counts, "orderedShots": ordered,
        "transport": {
            "qiskit": version("qiskit"), "qiskit_ibm_runtime": version("qiskit-ibm-runtime"),
            "qasmSha256": hashlib.sha256(request["qasm"].encode()).hexdigest(),
            "isaQpyBase64": base64.b64encode(payload.getvalue()).decode(),
            "isaDepth": isa.depth(), "isaOperations": dict(isa.count_ops()),
            "metadata": primitive_result[0].metadata,
            "resultMetadata": primitive_result.metadata,
            "bitOrder": "Qiskit c[n-1]...c[0]; provider returned shot order",
        },
    }


def main():
    def emit(event):
        print(json.dumps(event, cls=EvidenceEncoder), flush=True)
    emit(execute(json.loads(sys.stdin.buffer.read().decode("utf-8-sig")), emit))


if __name__ == "__main__":
    main()
