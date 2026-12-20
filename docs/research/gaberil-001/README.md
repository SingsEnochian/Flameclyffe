# GABERIL-001 · phrase-first decipherment probe

Date: 2026-12-10. Status: exploratory. Branch: research/gaberil-001-phrase-first-20261210 from wayglass/current.

## Source provenance

Anthropic, *Pretraining Data Can Play a Large Role in Misalignment* (2026-12-09), Figure 25: https://alignment.anthropic.com/2026/pretraining-misalignment/
Simon Willison's quoted excerpt (2026-12-10): https://feeds.simonwillison.net/2026/Dec/10/claude-model-4/

The figure records an internal pretrained Model 4 stating it would use “Gaberil” and producing illegible tokens. Anthropic says the causal impact of those tokens **is not clear**. This is not proof of a language or cipher. The published excerpt is short and our copy of the corpus is intentionally not redistributed; bring your own authorized text as an input file.

## Measured first-pass observations

- 31 word-like tokens, 23 distinct case-insensitive forms.
- Punctuation divides the excerpt into visible groups of 12 / 10 / 9 tokens; this is a *surface segmentation*, not a semantic grammar.
- “hu” occurs 5 times; “puko”, “kobala”, “na”, and “laxa” occur 2 times each.
- Zero repeated contiguous bigrams or trigrams in the excerpt. Recurring tokens alone are not evidence of stable meaning.
- No validated bilingual examples, task-conditioned repetitions, or held-out samples exist in the presently examined public material; a reliable translation is **not yet possible**.

## WTL correction · phrases are the primary unit

Wyrdrune Technomancy Language is **phrase-based**. A phrase is a whole contextual/relational expression, potentially executable, rather than a bag of individually glossed words. Text, glyph, acoustic and symbolic renderings can share one phrase identity. No automatic word-for-word parsing or promotion of Gaberil tokens into Kelyran or WTL lexemes is allowed.

The research parser outputs a proposed phrase IR (not executable WTL syntax) with source span, surface form, boundary evidence, token observations, explicit null meaning and “unverified” status. It does not touch the WTL interpreter. Preserve the original phrase's relationships, order, context and provenance: WHOLENESS-001.

## Reproducible commands

Install: Python 3 standard library only. From this directory:

    python -m unittest -v test_phrase_probe.py
    python phrase_probe.py my_local_transcript.txt --json local_results.json

The five included unit tests cover punctuation segmentation, source spans, repetition, empty inputs and unverified semantics. Tests on synthetic strings are **not** scientific validation of Gaberil.

## Experiment gates

1. Obtain multiple independently generated Gaberil texts from authorized sources, with prompt/task/model receipts.
2. Pre-register phrase segmentation alternatives, including a no-boundary null.
3. Measure recurring whole phrases, substitutions and context-conditioned patterns, using matched pseudolanguage controls.
4. Propose hypotheses for phrase meanings, clearly labelled *unverified*.
5. Blindly assess whether hypotheses predict held-out contexts and model actions. Reject hypotheses that fail.
6. Only review-validated phrase mappings may enter a separate WTL bridge. Never silently change the canonical grammar, semantics or glyph registry.

**Conclusion:** GABERIL-001 is a functioning phrase-oriented instrument and research plan, not a decoded lexicon.