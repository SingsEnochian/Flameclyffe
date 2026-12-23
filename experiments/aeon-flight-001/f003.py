"""F003 exact stochastic and small CPTP fixed-point references.

This module is a finite numerical/mathematical reference, not a physical
temporal-channel experiment. It has no provider or runtime integration.
"""
from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
import hashlib
import json
from math import isfinite, sqrt
from pathlib import Path
from typing import Sequence

ComplexMatrix = tuple[tuple[complex, ...], ...]
Density = tuple[tuple[complex, complex], tuple[complex, complex]]


@dataclass(frozen=True, slots=True)
class LinearSolution:
    values: tuple[object, ...]
    affine_dimension: int


def _linear_solve(matrix: Sequence[Sequence[object]], rhs: Sequence[object], *, tolerance: float = 0.0) -> LinearSolution:
    if len(matrix) != len(rhs) or not matrix:
        raise ValueError("linear system must have matching nonempty rows and rhs")
    width = len(matrix[0])
    if width == 0 or any(len(row) != width for row in matrix):
        raise ValueError("linear system must be rectangular with nonempty rows")
    rows = [list(row) + [value] for row, value in zip(matrix, rhs)]
    pivots: list[int] = []

    def zero(value: object) -> bool:
        return abs(value) <= tolerance if tolerance else value == 0

    pivot_row = 0
    for column in range(width):
        found = next((r for r in range(pivot_row, len(rows)) if not zero(rows[r][column])), None)
        if found is None:
            continue
        rows[pivot_row], rows[found] = rows[found], rows[pivot_row]
        divisor = rows[pivot_row][column]
        rows[pivot_row] = [value / divisor for value in rows[pivot_row]]
        for r in range(len(rows)):
            if r != pivot_row and not zero(rows[r][column]):
                factor = rows[r][column]
                rows[r] = [a - factor * b for a, b in zip(rows[r], rows[pivot_row])]
        pivots.append(column)
        pivot_row += 1
        if pivot_row == len(rows):
            break
    for row in rows:
        if all(zero(value) for value in row[:width]) and not zero(row[width]):
            raise ValueError("linear system is inconsistent")
    values: list[object] = [0 for _ in range(width)]
    for r, column in enumerate(pivots):
        values[column] = rows[r][width]
    return LinearSolution(tuple(values), width - len(pivots))


@dataclass(frozen=True, slots=True)
class StochasticMap:
    """Column-stochastic transition matrix: matrix[i][j] is j -> i."""

    matrix: tuple[tuple[Fraction, ...], ...]

    def __post_init__(self) -> None:
        size = len(self.matrix)
        if size < 1 or any(len(row) != size for row in self.matrix):
            raise ValueError("transition matrix must be nonempty and square")
        for column in range(size):
            entries = [self.matrix[row][column] for row in range(size)]
            if any(value < 0 for value in entries) or sum(entries, Fraction(0)) != 1:
                raise ValueError("each transition column must be nonnegative and sum exactly to one")

    def apply(self, state: Sequence[Fraction]) -> tuple[Fraction, ...]:
        if len(state) != len(self.matrix) or any(value < 0 for value in state) or sum(state) != 1:
            raise ValueError("input must be a normalized probability vector")
        return tuple(sum((self.matrix[row][column] * state[column] for column in range(len(state))), Fraction(0))
                     for row in range(len(state)))

    def solve_fixed(self) -> LinearSolution:
        size = len(self.matrix)
        equations = [[self.matrix[row][column] - (1 if row == column else 0)
                      for column in range(size)] for row in range(size)]
        equations.append([Fraction(1) for _ in range(size)])
        rhs = [Fraction(0) for _ in range(size)] + [Fraction(1)]
        return _linear_solve(equations, rhs)


@dataclass(frozen=True, slots=True)
class IterationResult:
    status: str
    state: tuple[object, ...]
    iterations: int
    residual: float
    affine_dimension: int


def iterate_stochastic(transition: StochasticMap, initial: Sequence[Fraction], *, max_iterations: int = 1000,
                       tolerance: float = 1e-12) -> IterationResult:
    if type(max_iterations) is not int or max_iterations < 1 or not isfinite(tolerance) or tolerance < 0:
        raise ValueError("invalid iteration controls")
    direct = transition.solve_fixed()
    state = tuple(initial)
    residual = float("inf")
    for iteration in range(1, max_iterations + 1):
        next_state = transition.apply(state)
        residual = max(abs(float(a - b)) for a, b in zip(next_state, state))
        state = next_state
        if residual <= tolerance:
            return IterationResult("converged", state, iteration, residual, direct.affine_dimension)
    return IterationResult("nonconverged", state, max_iterations, residual, direct.affine_dimension)


def _dagger(matrix: ComplexMatrix) -> ComplexMatrix:
    return tuple(tuple(matrix[row][column].conjugate() for row in range(len(matrix)))
                 for column in range(len(matrix)))


def _matmul(left: ComplexMatrix, right: ComplexMatrix) -> ComplexMatrix:
    return tuple(tuple(sum((left[i][k] * right[k][j] for k in range(len(right))), 0j)
                        for j in range(len(right[0]))) for i in range(len(left)))


@dataclass(frozen=True, slots=True)
class KrausMap:
    operators: tuple[ComplexMatrix, ...]

    def __post_init__(self) -> None:
        if not self.operators:
            raise ValueError("at least one Kraus operator is required")
        if any(len(op) != 2 or any(len(row) != 2 for row in op) for op in self.operators):
            raise ValueError("F003 supports one-qubit 2 by 2 Kraus operators")

    def apply(self, rho: Density) -> Density:
        result = [[0j, 0j], [0j, 0j]]
        for operator in self.operators:
            product = _matmul(_matmul(operator, rho), _dagger(operator))
            for row in range(2):
                for column in range(2):
                    result[row][column] += product[row][column]
        return (tuple(result[0]), tuple(result[1]))  # type: ignore[return-value]

    def trace_preserving_residual(self) -> float:
        total = [[0j, 0j], [0j, 0j]]
        for operator in self.operators:
            product = _matmul(_dagger(operator), operator)
            for row in range(2):
                for column in range(2):
                    total[row][column] += product[row][column]
        return max(abs(total[0][0] - 1), abs(total[1][1] - 1), abs(total[0][1]), abs(total[1][0]))

    def _superoperator(self) -> tuple[tuple[complex, ...], ...]:
        basis = (
            ((1 + 0j, 0j), (0j, 0j)), ((0j, 1 + 0j), (0j, 0j)),
            ((0j, 0j), (1 + 0j, 0j)), ((0j, 0j), (0j, 1 + 0j)),
        )
        columns = [tuple(value for row in self.apply(item) for value in row) for item in basis]
        return tuple(tuple(columns[column][row] for column in range(4)) for row in range(4))

    def solve_fixed(self) -> LinearSolution:
        superop = self._superoperator()
        equations = [[superop[row][column] - (1 if row == column else 0) for column in range(4)]
                     for row in range(4)]
        equations.append([1 + 0j, 0j, 0j, 1 + 0j])
        return _linear_solve(equations, [0j, 0j, 0j, 0j, 1 + 0j], tolerance=1e-12)


def density_metrics(rho: Density) -> tuple[bool, float, float]:
    trace = rho[0][0] + rho[1][1]
    hermitian_error = max(abs(rho[0][0] - rho[0][0].conjugate()), abs(rho[1][1] - rho[1][1].conjugate()),
                          abs(rho[0][1] - rho[1][0].conjugate()))
    discriminant = (rho[0][0].real - rho[1][1].real) ** 2 + 4 * abs(rho[0][1]) ** 2
    minimum_eigenvalue = (trace.real - sqrt(max(0.0, discriminant))) / 2
    positivity = hermitian_error <= 1e-10 and minimum_eigenvalue >= -1e-10
    return positivity, abs(trace - 1), minimum_eigenvalue


def iterate_cptp(channel: KrausMap, initial: Density, *, max_iterations: int = 1000,
                 tolerance: float = 1e-12) -> IterationResult:
    if channel.trace_preserving_residual() > 1e-10:
        raise ValueError("Kraus operators do not define a trace-preserving map")
    if not density_metrics(initial)[0]:
        raise ValueError("input is not a positive density matrix")
    if type(max_iterations) is not int or max_iterations < 1 or not isfinite(tolerance) or tolerance < 0:
        raise ValueError("invalid iteration controls")
    direct = channel.solve_fixed()
    rho = initial
    residual = float("inf")
    for iteration in range(1, max_iterations + 1):
        next_rho = channel.apply(rho)
        residual = max(abs(next_rho[row][column] - rho[row][column]) for row in range(2) for column in range(2))
        if not density_metrics(next_rho)[0]:
            raise ArithmeticError("CPTP iteration lost positivity")
        rho = next_rho
        if residual <= tolerance:
            flattened = tuple(value for row in rho for value in row)
            return IterationResult("converged", flattened, iteration, float(residual), direct.affine_dimension)
    flattened = tuple(value for row in rho for value in row)
    return IterationResult("nonconverged", flattened, max_iterations, float(residual), direct.affine_dimension)


def amplitude_damping(probability: Fraction = Fraction(1, 2)) -> KrausMap:
    if not 0 <= probability <= 1:
        raise ValueError("damping probability must lie in [0,1]")
    gamma = float(probability)
    return KrausMap((
        ((1 + 0j, 0j), (0j, sqrt(1 - gamma) + 0j)),
        ((0j, sqrt(gamma) + 0j), (0j, 0j)),
    ))


def dephasing(probability: Fraction = Fraction(1, 2)) -> KrausMap:
    if not 0 <= probability <= 1:
        raise ValueError("dephasing probability must lie in [0,1]")
    keep, flip = sqrt(1 - float(probability)), sqrt(float(probability))
    return KrausMap((
        ((keep + 0j, 0j), (0j, keep + 0j)),
        ((flip + 0j, 0j), (0j, -flip + 0j)),
    ))


def pauli_x_channel() -> KrausMap:
    return KrausMap((((0j, 1 + 0j), (1 + 0j, 0j)),))


def _density_json(state: Sequence[object]) -> list[list[list[float]]]:
    return [[[complex(state[row * 2 + column]).real, complex(state[row * 2 + column]).imag]
             for column in range(2)] for row in range(2)]


def receipt() -> dict:
    transition = StochasticMap(((Fraction(3, 4), Fraction(1, 2)),
                                (Fraction(1, 4), Fraction(1, 2))))
    stochastic_fixed = transition.solve_fixed()
    stochastic_run = iterate_stochastic(transition, (Fraction(1), Fraction(0)))
    damping = amplitude_damping()
    damping_fixed = damping.solve_fixed()
    damping_run = iterate_cptp(damping, ((0j, 0j), (0j, 1 + 0j)))
    dephase = dephasing()
    dephase_run = iterate_cptp(dephase, ((Fraction(3, 10), 0j), (0j, Fraction(7, 10))))
    cycle_run = iterate_cptp(pauli_x_channel(), ((1 + 0j, 0j), (0j, 0j)), max_iterations=12)
    source = Path(__file__).resolve()
    source_hash = hashlib.sha256(source.read_bytes().replace(b"\r\n", b"\n")).hexdigest()
    return {
        "id": "AEON-FLIGHT-003",
        "status": "passed" if stochastic_run.status == "converged" and damping_run.status == "converged"
                  and dephase_run.status == "converged" and cycle_run.status == "nonconverged" else "failed",
        "stochastic": {
            "model": "exact two-state column-stochastic map",
            "fixed_point": [str(value) for value in stochastic_fixed.values],
            "normalized_fixed_set_dimension": stochastic_fixed.affine_dimension,
            "iteration_status": stochastic_run.status,
            "iterations": stochastic_run.iterations,
            "residual": stochastic_run.residual,
        },
        "cptp": {
            "amplitude_damping_probability": "1/2",
            "trace_preserving_residual": damping.trace_preserving_residual(),
            "direct_fixed_point": _density_json(damping_fixed.values),
            "normalized_fixed_set_dimension": damping_fixed.affine_dimension,
            "iteration_status": damping_run.status,
            "iterations": damping_run.iterations,
            "residual": damping_run.residual,
            "dephasing_fixed_set_dimension": dephase_run.affine_dimension,
            "dephasing_iteration_status": dephase_run.status,
            "period_two_channel_status": cycle_run.status,
            "period_two_residual": cycle_run.residual,
        },
        "verification_class": "exact rational stochastic algebra and numerical one-qubit Kraus-map emulation",
        "physical_inference": "not evaluated",
        "hardware_jobs": 0,
        "source_sha256": source_hash,
    }


if __name__ == "__main__":
    print(json.dumps(receipt(), indent=2, sort_keys=True))

