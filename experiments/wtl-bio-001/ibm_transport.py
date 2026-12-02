"""IBM transport for Eightfold Loom. Credentials remain in Qiskit Runtime account."""
import json
import sys
from qiskit import qasm3, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2

def main():
    request = json.load(sys.stdin)
    service = QiskitRuntimeService()
    backend = service.backend(request["backend"])
    if request.get("jobId"):
        job = service.job(request["jobId"])
    else:
        circuit = qasm3.loads(request["qasm"])
        isa = transpile(circuit, backend=backend, optimization_level=1)
        job = SamplerV2(mode=backend).run([isa], shots=request["shots"])
        print(json.dumps({"jobId": job.job_id()}), flush=True)
    result = job.result()[0].data.c
    print(json.dumps({"jobId":job.job_id(),"backend":backend.name,
        "source":"ibm-runtime","counts":result.get_counts(),
        "orderedShots":result.get_bitstrings()}), flush=True)

if __name__ == "__main__":
    main()
