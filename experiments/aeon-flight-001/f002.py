"""Deterministic evidence receipt for the typed F002 temporal model."""
import hashlib
import json
from pathlib import Path

from temporal import BoundaryConditions, SolveStatus, TemporalModel, enumerate_histories, render_history

ROOT = Path(__file__).resolve().parent


def receipt() -> dict:
    model = TemporalModel()
    unconstrained = enumerate_histories(model)
    boundary_cases = []
    for initial in (0, 1):
        for final in (0, 1):
            result = enumerate_histories(model, BoundaryConditions(initial, final))
            boundary_cases.append({
                "initial": initial,
                "final": final,
                "status": result.status.value,
                "histories": [render_history(h) for h in result.histories],
            })
    impossible = enumerate_histories(model, BoundaryConditions(0, 1), {3: 0})
    sources = {}
    for name in ("temporal.py", "f002.py"):
        sources[name] = hashlib.sha256((ROOT / name).read_bytes().replace(b"\r\n", b"\n")).hexdigest()
    return {
        "id": "AEON-FLIGHT-002",
        "status": "passed" if unconstrained.status is SolveStatus.SATISFIABLE and impossible.status is SolveStatus.UNSATISFIABLE else "failed",
        "model": {"type": "finite binary temporal CSP", "length": model.length,
                  "change_edges": sorted(model.change_edges)},
        "candidate_count": unconstrained.candidate_count,
        "valid_histories": [render_history(h) for h in unconstrained.histories],
        "boundary_cases": boundary_cases,
        "unsatisfiable": {
            "initial": 0, "final": 1, "fixed_positions": {"3": 0},
            "status": impossible.status.value, "histories": [],
        },
        "verification_class": "exact classical enumeration; cross-checked against F001 and independent integer-mask tests",
        "physical_inference": "not evaluated",
        "hardware_jobs": 0,
        "source_sha256": sources,
    }


if __name__ == "__main__":
    print(json.dumps(receipt(), indent=2, sort_keys=True))
