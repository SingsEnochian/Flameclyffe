import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import f004


class ControlledCompilerTests(unittest.TestCase):
    def test_statevector_has_exactly_four_reference_histories(self):
        source, compiled, source_probs, compiled_probs = f004.compiled_reference()
        expected = {"000000": 0.25, "000111": 0.25, "111000": 0.25, "111111": 0.25}
        self.assertEqual(source.num_qubits, 6)
        self.assertEqual(source_probs, expected)
        self.assertEqual(compiled_probs, expected)
        self.assertEqual(set(compiled_prob for compiled_prob in compiled_probs.values()), {0.25})

    def test_each_initial_final_pair_selects_one_history(self):
        selected = f004.boundary_selection(f004.chronological_probabilities(f004.history_circuit()))
        self.assertEqual(set(selected), {"00", "01", "10", "11"})
        self.assertEqual({key: list(value) for key, value in selected.items()}, {
            "00": ["000000"], "01": ["000111"], "10": ["111000"], "11": ["111111"]
        })

    def test_measurement_export_and_deterministic_receipt(self):
        measured = f004.history_circuit(measure=True)
        self.assertEqual(measured.num_clbits, 6)
        self.assertEqual([(item.qubits[0]._index, item.clbits[0]._index) for item in measured.data[-6:]],
                         [(i, i) for i in range(6)])
        one, two = f004.receipt(), f004.receipt()
        self.assertEqual(one, two)
        self.assertEqual(one["status"], "passed")
        self.assertEqual(one["hardware_jobs"], 0)

    def test_probabilities_reject_measured_circuit(self):
        with self.assertRaises(ValueError):
            f004.chronological_probabilities(f004.history_circuit(measure=True))


if __name__ == "__main__":
    unittest.main()
