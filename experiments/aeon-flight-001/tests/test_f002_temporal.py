import importlib.util
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import flight
from temporal import BoundaryConditions, BinaryState, SolveStatus, TemporalModel, enumerate_histories, render_history

spec = importlib.util.spec_from_file_location("f002_receipt", ROOT / "f002.py")
f002 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(f002)


def mask_reference(length=6):
    result = []
    for mask in range(1 << length):
        history = tuple((mask >> (length - 1 - i)) & 1 for i in range(length))
        if all(history[i] == history[i + 1] for i in range(length - 1) if i != 2):
            result.append("".join(map(str, history)))
    return result


class TypedTemporalTests(unittest.TestCase):
    def test_typed_exact_enumeration_agrees_with_f001_and_independent_mask_reference(self):
        result = enumerate_histories()
        typed = [render_history(h) for h in result.histories]
        self.assertEqual(result.status, SolveStatus.SATISFIABLE)
        self.assertEqual(result.candidate_count, 64)
        self.assertEqual(typed, flight.solve_history()["histories"])
        self.assertEqual(typed, mask_reference())

    def test_every_boundary_pair_selects_one_identical_history(self):
        for initial in (0, 1):
            for final in (0, 1):
                result = enumerate_histories(boundaries=BoundaryConditions(initial, final))
                self.assertEqual(result.status, SolveStatus.SATISFIABLE)
                self.assertEqual(len(result.histories), 1)
                self.assertEqual([render_history(h) for h in result.histories],
                                 flight.solve_history(initial, final)["histories"])

    def test_inconsistent_boundary_and_fixed_position_is_explicit(self):
        result = enumerate_histories(boundaries=BoundaryConditions(0, 1), fixed_positions={3: 0})
        self.assertEqual(result.status, SolveStatus.UNSATISFIABLE)
        self.assertEqual(result.histories, ())
        self.assertEqual(result.candidate_count, 64)

    def test_model_can_allow_no_changes_or_all_changes(self):
        constant = enumerate_histories(TemporalModel(length=3, change_edges=frozenset()))
        free = enumerate_histories(TemporalModel(length=3, change_edges=frozenset({0, 1})))
        self.assertEqual([render_history(h) for h in constant.histories], ["000", "111"])
        self.assertEqual(free.candidate_count, len(free.histories))
        self.assertEqual(free.candidate_count, 8)

    def test_invalid_boolean_and_edges_are_rejected(self):
        with self.assertRaises(ValueError):
            enumerate_histories(boundaries=BoundaryConditions(True, None))
        with self.assertRaises(ValueError):
            enumerate_histories(fixed_positions={6: BinaryState.ONE})
        with self.assertRaises(ValueError):
            enumerate_histories(fixed_positions={1: None})
        with self.assertRaises(ValueError):
            TemporalModel(length=3, change_edges=frozenset({2}))
        with self.assertRaises(TypeError):
            TemporalModel(length=3, change_edges={0})

    def test_receipt_is_deterministic_and_labels_scope(self):
        first = json.dumps(f002.receipt(), indent=2, sort_keys=True)
        second = json.dumps(f002.receipt(), indent=2, sort_keys=True)
        self.assertEqual(first, second)
        self.assertEqual(json.loads(first)["hardware_jobs"], 0)
        self.assertEqual(json.loads(first)["status"], "passed")


if __name__ == "__main__":
    unittest.main()
