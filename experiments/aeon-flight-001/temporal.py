"""Typed finite-history model for CHRONOS ÆON Flight 002.

The model is deliberately small and dependency-free. It describes a finite
classical constraint problem; it makes no claim about physical time travel.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum, IntEnum
from itertools import product
from typing import Iterable


class BinaryState(IntEnum):
    ZERO = 0
    ONE = 1


class SolveStatus(str, Enum):
    SATISFIABLE = "satisfiable"
    UNSATISFIABLE = "unsatisfiable"


@dataclass(frozen=True, slots=True)
class BoundaryConditions:
    initial: BinaryState | None = None
    final: BinaryState | None = None


@dataclass(frozen=True, slots=True)
class TemporalModel:
    """Binary histories with transitions permitted only on selected edges."""

    length: int = 6
    change_edges: frozenset[int] = frozenset({2})

    def __post_init__(self) -> None:
        if type(self.length) is not int or self.length < 1:
            raise ValueError("length must be a positive integer")
        if type(self.change_edges) is not frozenset:
            raise TypeError("change_edges must be an immutable frozenset")
        if any(type(edge) is not int or edge < 0 or edge >= self.length - 1
               for edge in self.change_edges):
            raise ValueError("change edges must identify adjacent positions in the history")


@dataclass(frozen=True, slots=True)
class SolveResult:
    status: SolveStatus
    candidate_count: int
    histories: tuple[tuple[BinaryState, ...], ...]


def _state(value: object, label: str) -> BinaryState | None:
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, (int, BinaryState)) or value not in (0, 1):
        raise ValueError(f"{label} boundary must be 0, 1, or None")
    return BinaryState(value)


def enumerate_histories(
    model: TemporalModel = TemporalModel(),
    boundaries: BoundaryConditions = BoundaryConditions(),
    fixed_positions: dict[int, BinaryState | int] | None = None,
) -> SolveResult:
    """Enumerate every assignment exactly, retaining an explicit empty result."""
    if not isinstance(model, TemporalModel) or not isinstance(boundaries, BoundaryConditions):
        raise TypeError("model and boundaries must use the typed temporal records")
    initial = _state(boundaries.initial, "initial")
    final = _state(boundaries.final, "final")
    fixed_positions = {} if fixed_positions is None else fixed_positions
    if not isinstance(fixed_positions, dict):
        raise TypeError("fixed_positions must be a mapping")
    fixed: dict[int, BinaryState] = {}
    for position, value in fixed_positions.items():
        if type(position) is not int or not 0 <= position < model.length:
            raise ValueError("fixed position is outside the history")
        state = _state(value, "fixed-position")
        if state is None:
            raise ValueError("fixed-position state must be 0 or 1")
        fixed[position] = state

    candidates = product((BinaryState.ZERO, BinaryState.ONE), repeat=model.length)
    solutions = tuple(
        history for history in candidates
        if all(history[edge] == history[edge + 1]
               for edge in range(model.length - 1) if edge not in model.change_edges)
        and (initial is None or history[0] == initial)
        and (final is None or history[-1] == final)
        and all(history[position] == value for position, value in fixed.items())
    )
    candidate_count = 1 << model.length
    return SolveResult(
        SolveStatus.SATISFIABLE if solutions else SolveStatus.UNSATISFIABLE,
        candidate_count,
        solutions,
    )


def render_history(history: Iterable[BinaryState]) -> str:
    return "".join(str(int(state)) for state in history)\n