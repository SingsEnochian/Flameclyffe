"""Run with python -m unittest discover -s experiments/wtl-bio-001 -p 'test_*.py'."""
import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("living_scaffold", pathlib.Path(__file__).with_name("living_scaffold.py"))
m = importlib.util.module_from_spec(spec)
import sys
sys.modules[spec.name] = m
spec.loader.exec_module(m)


class LivingScaffoldTests(unittest.TestCase):
    def test_deterministic_trace(self):
        cfg = m.Config(seed=9, steps=40)
        a = m.Scaffold(cfg).run([0, 1])
        b = m.Scaffold(cfg).run([0, 1])
        self.assertEqual(a, b)
        self.assertEqual(len(a["events"]), 40)
        self.assertEqual(sum(a["per_neuron"]), a["spike_count"])

    def test_fixed_weights_stay_fixed(self):
        cfg = m.Config(seed=3, steps=40)
        network = m.Scaffold(cfg, plastic=False)
        before = [row[:] for row in network.weights]
        network.run([0, 1, 1])
        self.assertEqual(before, network.weights)

    def test_plasticity_changes_weights(self):
        cfg = m.Config(seed=3, steps=40)
        network = m.Scaffold(cfg, plastic=True)
        before = [row[:] for row in network.weights]
        network.run([0, 1, 1])
        self.assertNotEqual(before, network.weights)
        self.assertTrue(all(0 <= v <= 1 for row in network.weights for v in row))

    def test_quantum_counts_expansion(self):
        a = m.quantum_bits({"counts": {"01": 2, "10": 1}, "seed": 8})
        self.assertEqual(len(a), 6)
        self.assertEqual(sum(a), 3)
        self.assertEqual(a, m.quantum_bits({"counts": {"10": 1, "01": 2}, "seed": 8}))

    def test_invalid_counts_rejected(self):
        for counts in ({}, {"0x": 1}, {"01": -1}, {"0": 1, "11": 2}, {"10": 0}):
            with self.subTest(counts=counts):
                with self.assertRaises(ValueError):
                    m.quantum_bits({"counts": counts})

    def test_ordered_measurements_are_not_shuffled(self):
        self.assertEqual(m.quantum_bits({"counts": {"01": 1, "10": 1}, "orderedShots": ["10", "01"]}), [1, 0, 0, 1])
        with self.assertRaises(ValueError):
            m.quantum_bits({"counts": {"01": 1, "10": 1}, "orderedShots": ["01", "01"]})

    def test_paired_trials(self):
        result = m.experiment([0, 1], seeds=3, steps=20)
        self.assertEqual(len(result["paired_trials"]), 3)
        self.assertTrue(all(x["fixed_weight"] != x["plastic_weight"] for x in result["paired_trials"]))


if __name__ == "__main__":
    unittest.main()
