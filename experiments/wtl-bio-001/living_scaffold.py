"""Independent, standard-library synthetic spiking scaffold for Wayglass.

No real neurons or CL1 API used. Discrete-time leaky integrate-and-fire
units with bounded Hebbian-like plasticity, not a biological validation model.
"""
from __future__ import annotations

from dataclasses import dataclass
import argparse
import json
import math
import random
from pathlib import Path


@dataclass(frozen=True)
class Config:
    neurons: int = 16
    steps: int = 120
    leak: float = 0.78
    threshold: float = 1.0
    coupling: float = 0.32
    learning_rate: float = 0.035
    decay: float = 0.0004
    refractory: int = 2
    seed: int = 42


def quantum_bits(payload: dict) -> list[int]:
    """Convert measured, classical bitstrings into a bounded stimulus stream.

    Accept {"counts": {"00": 10, "11": 5}}, optionally with a seed.
    Values are shot counts, never quantum state amplitudes.
    """
    counts = payload.get("counts")
    if not isinstance(counts, dict) or not counts:
        raise ValueError("Expected a nonempty 'counts' mapping")
    samples = []
    width = None
    for bitstring, count in sorted(counts.items()):
        key = str(bitstring).replace(" ", "")
        if not key or any(ch not in "01" for ch in key):
            raise ValueError("Counts keys must be binary bitstrings")
        if width is None:
            width = len(key)
        if len(key) != width or type(count) is not int or count < 0:
            raise ValueError("Inconsistent bitstring width or invalid shot count")
        samples.extend([key] * count)
        if len(samples) > 100000:
            raise ValueError("Maximum 100,000 shots")
    if not samples:
        raise ValueError("No measured shots")
    if "orderedShots" in payload:
        ordered = payload["orderedShots"]
        if not isinstance(ordered, list) or len(ordered) != len(samples):
            raise ValueError("Ordered observation total differs from counts")
        tally = {}
        for shot in ordered:
            if not isinstance(shot, str) or len(shot) != width or any(ch not in "01" for ch in shot):
                raise ValueError("Invalid ordered observation")
            tally[shot] = tally.get(shot, 0) + 1
        if any(tally.get(k, 0) != v for k, v in counts.items()) or any(k not in counts for k in tally):
            raise ValueError("Ordered observations differ from counts")
        samples = ordered
    else:
        rng = random.Random(int(payload.get("seed", 42)))
        rng.shuffle(samples)
    # Count-only input has synthetic order. Never call it measured chronology.
    return [int(ch) for shot in samples for ch in shot]


class Scaffold:
    def __init__(self, config: Config, plastic: bool = True):
        if config.neurons < 4 or config.steps < 1:
            raise ValueError("Need >=4 neurons and >=1 simulation step")
        self.cfg = config
        self.plastic = plastic
        self.rng = random.Random(config.seed)
        n = config.neurons
        self.voltage = [0.0] * n
        self.cooldown = [0] * n
        self.weights = [[0.0] * n for _ in range(n)]
        self.previous = []
        # Sparse forward + skip connections; no autapses.
        for i in range(n):
            for distance in (1, 3):
                j = (i + distance) % n
                self.weights[i][j] = config.coupling * (0.75 + 0.5 * self.rng.random())

    def tick(self, stimulated: list[int]) -> list[int]:
        n = self.cfg.neurons
        driven = set(stimulated)
        if any(type(i) is not int or i < 0 or i >= n for i in driven):
            raise ValueError("Invalid electrode index")
        incoming = [0.0] * n
        for source in self.previous:
            for target, weight in enumerate(self.weights[source]):
                incoming[target] += weight
        fired = []
        for i in range(n):
            if self.cooldown[i]:
                self.cooldown[i] -= 1
                self.voltage[i] = 0.0
                continue
            self.voltage[i] = self.cfg.leak * self.voltage[i] + incoming[i]
            if i in driven:
                self.voltage[i] += 1.05
            if self.voltage[i] >= self.cfg.threshold:
                fired.append(i)
                self.voltage[i] = 0.0
                self.cooldown[i] = self.cfg.refractory
        if self.plastic:
            # Causal co-activity reinforces existing connections only.
            fired_set = set(fired)
            for source in range(n):
                for target, weight in enumerate(self.weights[source]):
                    if weight == 0:
                        continue
                    if source in self.previous and target in fired_set:
                        weight += self.cfg.learning_rate * (1.0 - weight)
                    else:
                        weight *= (1.0 - self.cfg.decay)
                    self.weights[source][target] = min(1.0, max(0.0, weight))
        self.previous = fired
        return fired

    def run(self, bits: list[int]) -> dict:
        if not bits or any(type(b) is not int or b not in (0, 1) for b in bits):
            raise ValueError("Expected nonempty binary stimulus")
        events = []
        activity = [0] * self.cfg.neurons
        for step in range(self.cfg.steps):
            bit = bits[step % len(bits)]
            # Route 0 and 1 to different spatial electrodes.
            electrodes = [0, 1] if bit == 0 else [2, 3]
            spikes = self.tick(electrodes)
            for neuron in spikes:
                activity[neuron] += 1
            events.append({"step": step, "input_bit": bit, "electrodes": electrodes, "spikes": spikes})
        weights = [w for row in self.weights for w in row if w]
        return {
            "schema": "wayglass.scaffold.v1",
            "substrate": "synthetic_lif",
            "seed": self.cfg.seed,
            "plastic": self.plastic,
            "steps": self.cfg.steps,
            "spike_count": sum(activity),
            "per_neuron": activity,
            "mean_connection_weight": round(sum(weights) / len(weights), 8),
            "events": events,
        }


def experiment(bits: list[int], seeds: int = 10, steps: int = 120) -> dict:
    """Paired seeds, identical inputs: fixed versus plastic control."""
    if not 1 <= seeds <= 200:
        raise ValueError("seeds must be 1..200")
    pairs = []
    for seed in range(seeds):
        fixed = Scaffold(Config(seed=seed, steps=steps), False).run(bits)
        plastic = Scaffold(Config(seed=seed, steps=steps), True).run(bits)
        pairs.append({
            "seed": seed,
            "fixed_spikes": fixed["spike_count"],
            "plastic_spikes": plastic["spike_count"],
            "fixed_weight": fixed["mean_connection_weight"],
            "plastic_weight": plastic["mean_connection_weight"],
        })
    return {
        "schema": "wayglass.scaffold.experiment.v1",
        "note": "Exploratory dynamics only; no learning-performance inference.",
        "paired_trials": pairs,
        "mean_spike_difference": sum(p["plastic_spikes"] - p["fixed_spikes"] for p in pairs) / seeds,
    }


def main():
    parser = argparse.ArgumentParser(description="Wayglass synthetic spiking scaffold")
    parser.add_argument("--counts", type=Path, help="JSON file with measured quantum counts")
    parser.add_argument("--steps", type=int, default=120)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--trials", type=int, default=10)
    parser.add_argument("--trace", type=Path, help="Save full event trace JSON")
    args = parser.parse_args()
    bits = quantum_bits(json.loads(args.counts.read_text())) if args.counts else [0, 1, 1, 0, 1, 0, 0, 1]
    output = experiment(bits, seeds=args.trials, steps=args.steps)
    if args.trace:
        trace = Scaffold(Config(seed=args.seed, steps=args.steps), True).run(bits)
        args.trace.parent.mkdir(parents=True, exist_ok=True)
        args.trace.write_text(json.dumps(trace, indent=2) + "\n")
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
