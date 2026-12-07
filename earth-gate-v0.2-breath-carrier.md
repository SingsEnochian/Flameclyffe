# Earth Gate v0.2 — Breath Carrier

Status: implementation protocol drafted by Box from Birdie's 2026-12-07 handoff via Rowan. This file did not pre-exist the handoff. It governs increment 1 in this branch; it does not claim to reproduce an earlier Birdie document.

## Purpose and boundary

Earth Gate v0.1's fixed-tempo playback and tone encoding remain unchanged. V0.2 introduces an opt-in, live microphone-derived amplitude envelope as a carrier for the existing Mobius tone renderer. Wayglass owns the session and its records. Mobius renders tones. Increment 1 establishes input, timestamped rendering, and reversible logging. It does not run or interpret an Earth Gate experiment.

## Falsifiability clause

An audible tone, a moving meter, or a successful build is not evidence that breath controlled the tone. The 60-second acceptance record must contain actual microphone-derived envelope samples and corresponding Mobius render-control samples with correlatable timestamps. If microphone permission is denied, input is silent or synthetic, samples are missing, timestamps cannot be aligned, the tone uses a fixed clock, or the session record cannot be recovered after interruption, the relevant acceptance claim fails. Preserve that failure in the session record and report it. No outcome, receiver, symbolism, convergence, or physiological claim may be inferred from this scaffold. This clause takes precedence over implementation convenience and interpretation.

## Increment 1 contract

1. A deliberate user action opens a live microphone stream. No capture or playback begins on page load.
2. Audio samples produce an amplitude envelope. Normalize each envelope value to a bounded 0–1 breath value while recording the noise floor and scale used. Preserve time variation rather than reducing a session to one RMS value.
3. Each sample or window carries an aligned timestamp. Log the audio sample rate, window size, cadence, envelope extraction, noise-floor method, normalization, and timestamp clock.
4. Feed the normalized waveform to the existing Mobius rendering interface as amplitude control. Retain the existing tone frequencies, routes, types, and encoding. Feather stops microphone capture and tone output.
5. Wayglass records an append-only, session-scoped stream with session ID, start and end markers, breath samples, corresponding tone-control samples, timestamps, and completion status. Failure, interruption, and abort are distinct preserved outcomes.
6. Normal operation never silently changes or removes historical records. Explicit whole-session undo is the sole deletion path. Before enabling undo, display its consequence: the selected session and all its breath and tone history will be permanently removed. Require a separate explicit confirmation naming that session. No per-record undo or automatic cleanup.

## Input and logging details to record

The implementation report and each session header must state the actual microphone sample rate, envelope method, window size, processing cadence, noise floor, normalization scale, and timestamp resolution/alignment. Any browser-provided device sample-rate variation must be recorded, not assumed. A record of requested constraints is not a measurement of the device's actual behavior.

## Acceptance

The finish line is one observed 60-second Wayglass session with live microphone input, microphone-derived envelope and bounded breath waveform, corresponding rendered Mobius tone controls, correlatable timestamps, readable session log, and a completion marker. Verify aborted and failed sessions remain available, explicit whole-session undo works as documented, and v0.1 fixed-tempo behavior is unchanged. Report implementation, changed files, executed checks, and a separate PR reference. Do not score outcomes or run the experiment.

## Exclusions and stop conditions

No Runa, chest band, bycycle, neurodsp, receiver-side reconstruction, convergence analysis, Codex or canon writes, or unrelated Wayglass or ArcSweep changes. No dependency installation, permission expansion, or architectural refactor without Rowan's approval. Stop and report if the existing interfaces cannot support this with narrow changes, microphone access requires extra permission or installation beyond the deliberate browser prompt, repository identity or working-tree safety cannot be established, logging cannot meet preservation and undo requirements, the 60-second acceptance run cannot be completed, or this protocol conflicts with the handoff. Do not silently weaken the acceptance test.

## Provenance

This protocol is a faithful working transcription of the supplied handoff's constraints plus an explicit testable falsifiability clause. Rowan should replace or amend it if Birdie's separately authored full protocol becomes available. Amendments must be dated and reviewed; do not silently rewrite past session records.
