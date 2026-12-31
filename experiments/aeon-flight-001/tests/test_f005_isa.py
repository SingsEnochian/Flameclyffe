import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import f005

class OfflineIsaTests(unittest.TestCase):
    def test_supported_compilation_preserves_ideal_state(self):
        receipt, _ = f005.validate()
        self.assertEqual(receipt["status"], "passed")
        self.assertEqual(receipt["unsupported_operations"], [])
        self.assertAlmostEqual(receipt["ideal_state_overlap"], 1.0, places=10)
        self.assertEqual(receipt["hardware_jobs"], 0)
        self.assertFalse(receipt["provider_credentials_read"])

    def test_measurements_preserve_six_bit_map_and_probabilities(self):
        receipt, measured = f005.validate()
        self.assertEqual(sorted(item["qubit"] for item in receipt["measurement_map"]), list(range(6)))
        self.assertEqual(sorted(item["classical_bit"] for item in receipt["measurement_map"]), list(range(6)))
        self.assertEqual(sum(item.operation.name == "measure" for item in measured.data), 6)
        self.assertEqual(receipt["compiled_probabilities"], {"000000":.25,"000111":.25,"111000":.25,"111111":.25})

    def test_proxy_and_receipt_are_deterministic_and_not_live(self):
        one, _ = f005.validate()
        two, _ = f005.validate()
        self.assertEqual(one, two)
        self.assertIn("synthetic", one["target_fixture"])
        self.assertIn("not a live IBM", one["verification_class"])

if __name__ == "__main__":
    unittest.main()
