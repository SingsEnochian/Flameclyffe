# WTL-BIO-002 · Wayglass Living Scaffold (software-only)

Independent, standard-library Python prototype. It simulates a small network of
leaky integrate-and-fire neurons with stimulation, refractory periods, sparse
synaptic connectivity, and bounded causal plasticity. **It is not a CL1 replica,
not a validated neuron model, and not a biological computer.**

## Run

```bash
python experiments/wtl-bio-001/living_scaffold.py
python experiments/wtl-bio-001/living_scaffold.py --steps 200 --trials 30 --trace output/spikes.json
python -m unittest discover -s experiments/wtl-bio-001 -p 'test_*.py'
```

For measured IBM Quantum results, save *counts*, not a credential:

```json
{"counts":{"00":512,"01":512,"10":512,"11":512},"seed":42}
```

Then:

```bash
python experiments/wtl-bio-001/living_scaffold.py --counts counts.json --trace output/spikes.json
```

The count keys are classical measurement results; expanding and shuffling them
does not preserve quantum coherence, ordering, or entanglement. This adapter
does not submit IBM jobs, require IBM tokens, or contact CL1.

## What is measured

- Per-step input electrodes and synthetic spike events, with deterministic seed.
- Per-neuron activity and mean synaptic weight.
- Paired fixed-versus-plastic network controls on identical seed/input streams.

A difference in spike counts is **not** proof of learning, intelligence,
emergence, biology, or consciousness. Later work: reservoir task with train/test
split, shuffled-input control, energy normalization, temporal encoding,
retention, real-recording import, calibrated neuron models, and Living Observer
telemetry. CL1 hardware and approved biological protocols remain separate.

## References and reuse

- [Cortical Labs CL API simulator](https://github.com/Cortical-Labs/cl-sdk)
  is a useful external compatibility reference; its repository currently
  specifies CC BY-NC 4.0. No vendor implementation is copied here.
- [CL1 neural recording dataset](https://github.com/Cortical-Labs/handwritten-digit-neural-cultures)
  is approximately 142 GB and is **not** bundled or fetched automatically.
  Review dataset terms before any redistribution.
- This experiment's source is independently authored for Wayglass.

Proposed next boundary: a pluggable `stimulate/observe` protocol with adapters for
synthetic neural networks, HDF5 recording replay, and (only when permitted)
actual Cortical Labs hardware. Preserve per-event provenance and Return Engine
stop/restart anchors.
