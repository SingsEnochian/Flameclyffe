import hashlib
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import flight


def brute_force_histories():
    """Independent reference using integer masks, not the recovered CSP solver."""
    histories = []
    for mask in range(1 << 6):
        history = tuple((mask >> (5 - position)) & 1 for position in range(6))
        if all(history[index] == history[index + 1] for index in range(5) if index != 2):
            histories.append("".join(str(state) for state in history))
    return histories


class FiniteHistoryTests(unittest.TestCase):
    def test_all_64_candidates_match_independent_integer_mask_enumeration(self):
        candidates = flight.enumerate_binary_histories()
        self.assertEqual(len(candidates), 64)
        self.assertEqual(candidates, [f"{mask:06b}" for mask in range(64)])
        self.assertEqual(
            flight.solve_history()["histories"],
            brute_force_histories(),
        )

    def test_only_edge_between_positions_two_and_three_can_change(self):
        histories = flight.solve_history()["histories"]
        self.assertEqual(histories, ["000000", "000111", "111000", "111111"])
        for history in histories:
            changed_edges = [
                index for index in range(5)
                if history[index] != history[index + 1]
            ]
            self.assertTrue(all(index == 2 for index in changed_edges))

    def test_each_initial_final_pair_selects_exactly_one_history(self):
        expected = {
            (0, 0): ["000000"],
            (0, 1): ["000111"],
            (1, 0): ["111000"],
            (1, 1): ["111111"],
        }
        for (initial, final), histories in expected.items():
            with self.subTest(initial=initial, final=final):
                result = flight.solve_history(initial=initial, final=final)
                self.assertEqual(result["status"], "satisfiable")
                self.assertEqual(result["histories"], histories)

    def test_initial_only_final_only_and_unsatisfiable_constraints(self):
        self.assertEqual(len(flight.solve_history(initial=0)["histories"]), 2)
        self.assertEqual(len(flight.solve_history(final=1)["histories"]), 2)
        result = flight.solve_history(initial=0, final=1, fixed_positions={3: 0})
        self.assertEqual(result, {
            "status": "unsatisfiable",
            "candidate_count": 64,
            "histories": [],
        })

    def test_invalid_constraints_are_rejected(self):
        with self.assertRaises(ValueError):
            flight.solve_history(initial=2)
        with self.assertRaises(ValueError):
            flight.solve_history(fixed_positions={6: 1})
        with self.assertRaises(ValueError):
            flight.solve_history(fixed_positions={1: True})

    def test_pairwise_local_satisfiability_does_not_imply_global_satisfiability(self):
        assignments = [
            {"x": (mask >> 2) & 1, "y": (mask >> 1) & 1, "z": mask & 1}
            for mask in range(8)
        ]
        constraints = [
            lambda state: state["x"] == state["y"],
            lambda state: state["y"] == state["z"],
            lambda state: state["x"] != state["z"],
        ]
        pair_counts = [
            sum(first(state) and second(state) for state in assignments)
            for first, second in (
                (constraints[0], constraints[1]),
                (constraints[0], constraints[2]),
                (constraints[1], constraints[2]),
            )
        ]
        global_count = sum(all(constraint(state) for constraint in constraints) for state in assignments)
        self.assertEqual(pair_counts, [2, 2, 2])
        self.assertEqual(global_count, 0)

    def test_receipt_is_repeatable_and_retains_recovered_source_provenance(self):
        first = json.dumps(flight.flight(), indent=2, sort_keys=True)
        second = json.dumps(flight.flight(), indent=2, sort_keys=True)
        self.assertEqual(first, second)
        receipt = json.loads(first)
        self.assertEqual(receipt["hardware_jobs"], 0)
        self.assertFalse(receipt["physical_backward_channel_tested"])
        original = json.loads((Path(__file__).resolve().parents[1] / "receipt-original.json").read_text(encoding="utf-8"))
        source_bytes = (Path(__file__).resolve().parents[1] / "aeon010.py").read_bytes()
        # Git may check out the same canonical source with CRLF on Windows.
        # Receipts bind the repository source bytes, whose canonical checkout
        # uses LF, so normalize transport line endings before hashing.
        canonical_source_bytes = source_bytes.replace(b"\r\n", b"\n")
        original_aeon010_hash = hashlib.sha256(canonical_source_bytes).hexdigest()
        self.assertEqual(original["source_sha256"]["aeon010.py"], original_aeon010_hash)


if __name__ == "__main__":
    unittest.main()
