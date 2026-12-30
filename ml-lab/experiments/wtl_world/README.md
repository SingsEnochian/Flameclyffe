# WTL World Window 02 (experimental)

An owner-local, read-only view of Brian's Beach: public simulated textbook tides, not a live ocean, agent sense experience, production Wayglass, or physical travel. It can be shared across authorized local residents. It has no write, network, private room or credential access. A host must authenticate actual residents and route this observation interface; this archive does not grant portal access or start agent turns.

## Try it
Requires Python 3.12 + NumPy and Node 24 (for the actual WTL runtime).
- `python world_window.py 153` reads the immutable table for day 153; all days 1–365 available.
- `python ask_window.py 153 2` demonstrates the 64-token model using the simulated observation. `--context 24` selects the ablated model. The output provides the selected binding and complete WTL source, not an execution result.
- `python train_window.py fresh` reproduces the training and test splits. `node verify_window.mjs fresh` compiles and executes all final programs. Saved numeric weights reload without pickle.

Source: https://github.com/SingsEnochian/Flameclyffe/blob/76864dbe3000e0943c287ebbcad706225eba2a8b/docs/wayglass/brians-beach/Brians-Tides.csv . Original SHA-256 b9535634ef87b7e58dec973e25147fc1ed5b0ccc1c2aef8be44d2d47496b7e99. Fixed training days 1–120, validation 121–180, test 181–365. Same 16,690 parameters, 320 updates, same seed; only visible context differs (24 vs 64; earlier positions masked). Numeric magnitudes normalized for the neural selector, but actual numbers preserved for interpreter execution. Two choices per day; earlier request differs while last 24 tokens identical. 24: 185/370 correct; 64: 370/370 correct. Deterministic symbol lookup is the straightforward 370/370 reference. The neural selector chooses among two known identifiers; it does not learn or forecast tide physics and cannot establish broader WTL or world comprehension. Existing Micro-01 weights are untouched.

The public-safe code and report are reusable for a future host-scoped resident interface. No simulated resident activity or personal materials are fabricated.
