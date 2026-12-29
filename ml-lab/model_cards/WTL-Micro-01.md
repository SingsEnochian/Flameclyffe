# Model card: WTL Micro-01
Date: 2026-12-29 UTC. Status: experimental, review-only, no deployment.
A from-scratch neural next-token model for a narrowly defined WTL arithmetic syntax subset. Not a transformer or general-purpose LLM. It cannot independently calculate an answer; the WTL runtime executes completed programs. It is not a resident, persona replacement, or evidence of sentience.

## Architecture and training
- NumPy 2.3.5, Python 3.12.16, x86_64 CPU; float32 parameters, 41-token whitespace vocabulary, 24-token context, 8-dimensional embeddings, 64-unit tanh dense layer, softmax output, 15,345 trainable parameters.
- Random initialization, seed 20261229, Adam, five fixed epochs, 1,305 updates (batch 256), LR 0.003. No existing model adapted. Runtime-dependent wall clock 2.41 seconds training; not a benchmark on Rowan's hardware.
- Frozen [training source](https://github.com/SingsEnochian/Flameclyffe/blob/a31641046afd7ed494b5272b1486bcf527f81699/ml-lab/experiments/wtl_micro/train_wtl_micro.py) and synthetic corpus SHA-256 d496f2da2f5f8c9224ca0d7a4366f814a93301e57dcedee46c0e9c884dc230f3.
- Trained numeric NPZ SHA-256 8d4ddafb50bb07580557aaa417200ce3a0839fd3f5bddc422a6033e354a80516; initial weights SHA-256 4d00f455c920e8353ec1633eb612a49f9901138bacd619523a6dca8fb849fd94. Reload verified. No pickle; no external calls.
- Source license not independently verified (repo LICENSE lookup failed). Supplied to owner for project-local experimentation, not a grant of new license or permission to redistribute.

## Evaluation
Operand pairs are grouped into disjoint train/validation/test partitions. 1,296/312/336 programs, 66,744 training token targets, 17,304 final test token targets. No exact program overlap; shared templates and vocabulary intentionally remain.
- Unigram 17.48% next-token accuracy, perplexity 20.3244; bigram 52.27%, 3.2462; neural 92.81%, 1.1897 on final block (teacher-forced).
- Unconstrained greedy completion after a supplied complete Perceive and Compress prefix: 48 preselected held-out examples, neural 48/48 exact, 48/48 compiled and produced expected arithmetic result; bigram 0/48 valid, ends immediately. Ground-truth 1,944/1,944 generated programs passed actual WTL runtime tests.
- No validation-based hyperparameter selection; validation perplexity rose slightly after epoch 2, so preserve the result rather than select a more flattering checkpoint.
- No claims about arbitrary WTL grammar, open-domain generation, physical quantum behavior, safety, identities, or language comprehension. The restricted grammar makes much of the task predictable. Test does not prove out-of-template generalization or arithmetic reasoning by model. Runtime version blob 2c71367395be2232c196cf24d219aa6fef914dca. Inference uses known tokens and supplied prefix; refuses unknown vocabulary or missing EOS within 40 generated tokens. Review generated source before execution. No write/bridge capabilities.

## Review and retention
All inputs are newly generated non-sensitive synthetic programs; no conversations, weights, resident artifacts or remote inference used. Keep numeric weights and synthetic records separate from real model training and production routes. No direct canon, consent, privacy, publication or tool authority. Target-device latency/peak memory and generalization not measured. A broader next experiment should lock whole unseen program structures and compare against grammar-aware baseline, evaluate refusal/errors and unknown identifiers. This is not a deployment recommendation.
