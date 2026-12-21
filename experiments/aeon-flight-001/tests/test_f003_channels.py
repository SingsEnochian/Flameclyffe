import json
import sys
import unittest
from fractions import Fraction as Q
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import f003


class StochasticMapTests(unittest.TestCase):
    def test_exact_fixed_point_matches_iteration_and_f001_reference_map(self):
        channel = f003.StochasticMap(((Q(3, 4), Q(1, 2)), (Q(1, 4), Q(1, 2))))
        direct = channel.solve_fixed()
        self.assertEqual(direct.values, (Q(2, 3), Q(1, 3)))
        self.assertEqual(direct.affine_dimension, 0)
        result = f003.iterate_stochastic(channel, (Q(1), Q(0)))
        self.assertEqual(result.status, "converged")
        self.assertLess(result.residual, 1e-12)
        self.assertLess(max(abs(float(a - b)) for a, b in zip(result.state, direct.values)), 1e-11)

    def test_nonunique_stochastic_fixed_points_and_periodic_nonconvergence_are_explicit(self):
        identity = f003.StochasticMap(((Q(1), Q(0)), (Q(0), Q(1))))
        fixed = identity.solve_fixed()
        self.assertEqual(fixed.affine_dimension, 1)
        result = f003.iterate_stochastic(identity, (Q(3, 10), Q(7, 10)))
        self.assertEqual(result.status, "converged")
        self.assertEqual(result.state, (Q(3, 10), Q(7, 10)))
        swap = f003.StochasticMap(((Q(0), Q(1)), (Q(1), Q(0))))
        periodic = f003.iterate_stochastic(swap, (Q(1), Q(0)), max_iterations=12)
        self.assertEqual(periodic.status, "nonconverged")
        self.assertEqual(periodic.residual, 1.0)

    def test_stochastic_map_rejects_invalid_columns_and_states(self):
        with self.assertRaises(ValueError):
            f003.StochasticMap(((Q(1), Q(1)), (Q(0), Q(1))))
        channel = f003.StochasticMap(((Q(1), Q(0)), (Q(0), Q(1))))
        with self.assertRaises(ValueError):
            channel.apply((Q(1), Q(1)))


class CPTPMapTests(unittest.TestCase):
    def test_amplitude_damping_is_trace_preserving_positive_and_matches_direct_unique_solution(self):
        channel = f003.amplitude_damping(Q(1, 2))
        self.assertLess(channel.trace_preserving_residual(), 1e-14)
        direct = channel.solve_fixed()
        self.assertEqual(direct.affine_dimension, 0)
        self.assertAlmostEqual(complex(direct.values[0]).real, 1.0, places=12)
        self.assertAlmostEqual(complex(direct.values[3]).real, 0.0, places=12)
        result = f003.iterate_cptp(channel, ((0j, 0j), (0j, 1 + 0j)), tolerance=1e-10)
        self.assertEqual(result.status, "converged")
        self.assertLess(result.residual, 1e-10)
        self.assertLess(max(abs(complex(a) - complex(b)) for a, b in zip(result.state, direct.values)), 1e-9)
        rho = tuple(tuple(complex(result.state[row * 2 + column]) for column in range(2)) for row in range(2))
        self.assertTrue(f003.density_metrics(rho)[0])
        self.assertLess(f003.density_metrics(rho)[1], 1e-12)

    def test_dephasing_retains_nonunique_fixed_family_and_normalized_diagonal_state(self):
        channel = f003.dephasing(Q(1, 2))
        self.assertLess(channel.trace_preserving_residual(), 1e-14)
        result = f003.iterate_cptp(channel, ((Q(3, 10), 0j), (0j, Q(7, 10))))
        self.assertEqual(result.status, "converged")
        self.assertEqual(result.affine_dimension, 1)
        rho = tuple(tuple(complex(result.state[row * 2 + column]) for column in range(2)) for row in range(2))
        self.assertTrue(f003.density_metrics(rho)[0])
        self.assertLess(f003.density_metrics(rho)[1], 1e-12)
        self.assertAlmostEqual(rho[0][0].real, 0.3, places=12)
        self.assertAlmostEqual(rho[1][1].real, 0.7, places=12)

    def test_unitary_x_channel_reports_period_two_nonconvergence(self):
        result = f003.iterate_cptp(f003.pauli_x_channel(), ((1 + 0j, 0j), (0j, 0j)), max_iterations=12)
        self.assertEqual(result.status, "nonconverged")
        self.assertEqual(result.iterations, 12)
        self.assertAlmostEqual(result.residual, 1.0)

    def test_non_trace_preserving_map_and_nonpositive_input_are_rejected(self):
        scaled = f003.KrausMap((((0.5 + 0j, 0j), (0j, 0.5 + 0j)),))
        with self.assertRaises(ValueError):
            f003.iterate_cptp(scaled, ((1 + 0j, 0j), (0j, 0j)))
        with self.assertRaises(ValueError):
            f003.iterate_cptp(f003.dephasing(), ((0j, 2 + 0j), (0j, 1 + 0j)))

    def test_deterministic_receipt_labels_numerical_emulation_and_no_hardware(self):
        first = json.dumps(f003.receipt(), indent=2, sort_keys=True)
        second = json.dumps(f003.receipt(), indent=2, sort_keys=True)
        self.assertEqual(first, second)
        receipt = json.loads(first)
        self.assertEqual(receipt["status"], "passed")
        self.assertEqual(receipt["hardware_jobs"], 0)
        self.assertIn("emulation", receipt["verification_class"])
        self.assertEqual(receipt["cptp"]["period_two_channel_status"], "nonconverged")


if __name__ == "__main__":
    unittest.main()
