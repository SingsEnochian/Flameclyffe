"""Verify the matched circuits offline, or submit exactly one bounded IBM job."""
import json
import os
from collections import deque
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, qasm3
from qiskit.circuit import Parameter
from qiskit.providers.fake_provider import GenericBackendV2
from qiskit.quantum_info import Statevector
from qiskit.transpiler import generate_preset_pass_manager

ROOT = Path(__file__).resolve().parent
ORDER = ("continuity", "arrival", "control", "arrival", "control", "continuity")
SHOTS = 1024  # each condition occurs twice in the single job
PHYSICAL = [9, 11, 10, 18, 13, 12, 19, 15, 14]
LABEL = "withness-matched-001"


def ideal(circuit):
    return Statevector.from_instruction(circuit.remove_final_measurements(inplace=False)).probabilities()


def verify(actual, expected, label):
    if not np.allclose(actual, expected, atol=1e-10, rtol=0):
        raise ValueError(f"{label}: ideal distribution mismatch")


def adjacency(backend, layout):
    links = {i: set() for i in range(9)}
    inverse = {p: i for i, p in enumerate(layout)}
    for a, b in backend.coupling_map.get_edges():
        if a in inverse and b in inverse:
            links[inverse[a]].add(inverse[b])
            links[inverse[b]].add(inverse[a])
    return links


def path(links, a, b):
    q = deque([(a,)])
    seen = {a}
    while q:
        p = q.popleft()
        if p[-1] == b:
            return p
        for x in sorted(links[p[-1]] - seen):
            seen.add(x)
            q.append(p + (x,))
    raise ValueError("Chosen layout is disconnected; no job submitted")


def route(circuit, links):
    result = circuit.copy_empty_like()
    for op in circuit.data:
        ix = [circuit.find_bit(q).index for q in op.qubits]
        cb = [circuit.find_bit(b).index for b in op.clbits]
        if len(ix) == 2 and op.operation.name != "barrier":
            p = path(links, *ix)
            swaps = list(zip(p[:-2], p[1:-1]))
            for a, b in swaps:
                result.swap(a, b)
            result.append(op.operation, [p[-2], p[-1]], cb)
            for a, b in reversed(swaps):
                result.swap(a, b)
        else:
            result.append(op.operation, ix, cb)
    return result


def native_view(circuit, layout):
    compact = QuantumCircuit(9)
    by_phys = {p: i for i, p in enumerate(layout)}
    measured = {}
    fingerprint = []
    for op in circuit.data:
        name = op.operation.name
        if name == "barrier":
            continue
        pq = tuple(circuit.find_bit(q).index for q in op.qubits)
        if any(p not in by_phys for p in pq):
            raise ValueError("Compilation used a physical qubit outside the fixed layout")
        if name == "measure":
            measured[circuit.find_bit(op.clbits[0]).index] = pq[0]
        else:
            compact.append(op.operation, [by_phys[p] for p in pq])
            fingerprint.append((name, pq))
    if measured != dict(enumerate(layout)):
        raise ValueError("Compiled measurement maps differ from the intended fixed layout")
    return Statevector.from_instruction(compact).probabilities(), fingerprint


def prepare(backend, layout):
    arrival = qasm3.load(ROOT / "arrival.qasm")
    continuity = qasm3.load(ROOT / "continuity.qasm")
    phase, tilt = Parameter("phase"), Parameter("tilt")
    template = arrival.copy_empty_like()
    bars = 0
    for op in arrival.data:
        name = op.operation.name
        if name == "barrier":
            bars += 1
        ix = [arrival.find_bit(q).index for q in op.qubits]
        cb = [arrival.find_bit(b).index for b in op.clbits]
        if bars == 8 and name == "cz":
            a, b = ix
            # CP(phi) as a fixed two-CX skeleton, even when phi is zero.
            template.p(phase / 2, a)
            template.cx(a, b)
            template.p(-phase / 2, b)
            template.cx(a, b)
            template.p(phase / 2, b)
        elif bars == 8 and name == "ry":
            template.ry(tilt, ix[0])
        else:
            template.append(op.operation, ix, cb)
    if bars != 9 or set(template.parameters) != {phase, tilt}:
        raise ValueError("Unexpected anchor block boundary")
    original = {"continuity": ideal(continuity), "arrival": ideal(arrival)}
    original["control"] = original["continuity"]
    links = adjacency(backend, layout)
    pm = generate_preset_pass_manager(
        backend=backend, initial_layout=layout, optimization_level=1,
        seed_transpiler=24, routing_method="none")
    c = pm.run(route(continuity, links))
    routed_template = pm.run(route(template, links))
    circuits = {
        "continuity": c,
        "arrival": routed_template.assign_parameters({phase: np.pi, tilt: np.pi/4}),
        "control": routed_template.assign_parameters({phase: 0, tilt: 0}),
    }
    report, shapes = {}, {}
    for k, circ in circuits.items():
        prediction, shapes[k] = native_view(circ, layout)
        verify(prediction, original[k], k)
        report[k] = {"high_bit_zero_ideal": float(prediction[:256].sum()),
                     "native_depth": circ.depth(),
                     "entangling_gates": sum(len(q) == 2 for _, q in shapes[k])}
    if shapes["arrival"] != shapes["control"]:
        raise ValueError("Arrival and control do not share the same native gate/qubit skeleton")
    if report["control"]["entangling_gates"] <= report["continuity"]["entangling_gates"]:
        raise ValueError("Matched control padding was eliminated")
    if report["control"]["high_bit_zero_ideal"] - report["arrival"]["high_bit_zero_ideal"] < 0.25:
        raise ValueError("Pre-registered readout contrast missing")
    if report["arrival"]["entangling_gates"] > 400:
        raise ValueError("Compiled experiment exceeds conservative gate cap")
    return circuits, report


def main():
    # Portable topology fixture, not a Kingston calibration snapshot.
    fixture = GenericBackendV2(9, basis_gates=["id", "rz", "sx", "x", "cz"],
                               coupling_map=[edge for a, b in ((0,2),(1,2),(1,3),(1,5),(4,5),(4,8),(6,7),(7,8))
                                             for edge in ((a,b),(b,a))],
                               noise_info=False, seed=24)
    _, report = prepare(fixture, list(range(9)))
    print("OFFLINE", json.dumps(report, sort_keys=True))
    mode = os.environ.get("WITHNESS_MODE")
    if mode not in ("submit", "preflight"):
        return
    if not os.environ.get("IBM_JOB_TOKEN"):
        print("BLOCKED: no IBM Quantum credential configured; zero jobs submitted")
        raise SystemExit(2)
    # Keep the token, IBM instance and provider job identifiers out of public logs.
    from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2
    try:
        kw = {"channel": "ibm_quantum_platform", "token": os.environ["IBM_JOB_TOKEN"]}
        if os.environ.get("IBM_JOB_INSTANCE"):
            kw["instance"] = os.environ["IBM_JOB_INSTANCE"]
        service = QiskitRuntimeService(**kw)
        existing = service.jobs(limit=1, job_tags=[LABEL])
        if existing:
            print("BLOCKED: tagged IBM workload already exists; no duplicate submitted")
            raise SystemExit(3)
        backend = service.backend("ibm_kingston")
        circuits, report = prepare(backend, PHYSICAL)
    except Exception as exc:
        print(f"BLOCKED: Kingston preflight failed ({type(exc).__name__}); zero jobs submitted")
        raise SystemExit(4) from None
    print("KINGSTON PRECHECK", json.dumps(report, sort_keys=True))
    if mode != "submit":
        print("Preflight complete. Zero jobs submitted.")
        return
    sampler = SamplerV2(mode=backend)
    sampler.options.environment.job_tags = [LABEL]
    sampler.options.twirling.enable_gates = False
    sampler.options.twirling.enable_measure = False
    try:
        job = sampler.run([circuits[name] for name in ORDER], shots=SHOTS)
        if not job.job_id():
            raise RuntimeError("Missing provider job id")
    except Exception as exc:
        print(f"UNCONFIRMED: IBM submission ({type(exc).__name__}); inspect tag before any retry")
        raise SystemExit(5) from None
    print(f"IBM ACCEPTED: one Kingston job; authenticate in IBM Workloads and filter for {LABEL}")


if __name__ == "__main__":
    main()
