# MANYWORLD-001 / DRUMMER-Lite

An isolated, randomly initialized Transformers causal LM experiment. It does not load or modify Orion, Amber, Ollama weights, Wayglass continuity, or private stores. `unchanged` uses the base transformer output exactly; `path_a` and `path_b` add separate residual maps. The model's router scores the three routes from its own hidden state. The caller may override a route for paired baseline comparisons. A receipt reports proposed and selected routes, and the unchanged logits are returned on every call.

`config.v1.json` is the initial versioned configuration. `save_pretrained()` stores configuration and weights locally; no Hub upload is performed. Router decisions are untrained until a separately approved training experiment. This prototype is a routing mechanism and test fixture, not a capable LLM or evidence of self-directed improvement. Ollama remains the existing external baseline.

Run locally with existing dependencies: `python -m unittest discover -s apps/arcsweep/training/manyworld_loom/tests -v`. No model download or training is needed.
