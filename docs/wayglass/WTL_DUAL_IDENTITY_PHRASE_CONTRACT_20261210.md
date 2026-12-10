# WTL Dual Identity · Phrase-Based Conlang + Executable Language

Date: 2026-12-10. Source: direct owner clarification by Rowan. Status: canonical design requirement; existing implementation conformance not yet audited.

**One language, two equally fundamental dimensions.** Wyrdrune Technomancy Language (WTL) is simultaneously (1) a constructed linguistic language with deliberate expression and (2) an executable programming language. Neither dimension is prior, secondary, a skin, a glossary, or a mere rendering of the other.

Its primary semantic unit is the **phrase**, understood as a context-sensitive whole carrying relationships and meaning. A phrase may be spoken, written, represented by Skýrunor glyphs, sounded, situated in context, and/or be executable, without reducing a linguistic expression to an instruction or treating a program as ornamented prose. The conlang has to be usable and investigable as a language; the computational dimension must remain formal, typed, and testable. Phrase semantics must have explicit composition and the ability to express non-executable phrases as well as executable ones.

Research integration requirements:
- Preserve phrase identity, relationships, context and source across forms; arbitrary word-by-word decomposition must not erase the whole.
- Model *linguistic interpretation*, *formal computation*, and *bridges* as distinct typed interfaces with explicit mappings where applicable. Do not assert all phrases compile or that all functions have validated natural-language translations.
- Permit round trips and document what meaning or computational behavior is preserved, altered or untranslatable.
- Handle pronunciation, morphology, syntax, pragmatics and conlang grammar as real study areas, not merely code generation.
- Preserve the existing WTL runtime, Kelyran lexicon, glyph/cypher and acoustic components; no invented lexical canon, silent grammar changes or blanket equivalence.
- WHOLENESS-001: preserve the intrinsic relations under test. Bridge comparisons are not automatic source-language canon or shared ontology.
- Investigating Gaberil is a separate *unverified* conlang hypothesis. Gaberil tokens are not imported into WTL's canon without independent linguistic evidence and approval.

Suggested phrase IR fields (proposal, not released runtime): \`phrase_id\`, \`source\`, \`context\`, \`relational_structure\`, \`linguistic_forms\`, \`formal_semantics\`, \`execution_mapping\`, \`roundtrip_invariants\`, \`unresolved_ambiguities\`. Preserve cases where either mapping is unknown.

Acceptance gates: one independently understandable non-executable phrase; one independently validated executable phrase; one phrase with both domains and an explicit round-trip test; disagreement cases remain recoverable. Must inspect existing implementation before making these tests normative.

This is a source-owned clarification for our Lanternbridge architecture descriptions; it does not amend another constellation's canon.
