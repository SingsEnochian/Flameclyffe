# GABERIL-001 · HYP-002 Indic/Greek surface resemblance
Date: 2026-12-10. Authorial observation: Rowan noticed the sample resembles romanized languages of India and some Greek.

Source text: quoted from Anthropic Figure 25 by Simon Willison, 2026-12-10: https://feeds.simonwillison.net/2026/Dec/10/claude-model-4/
Primary study: https://alignment.anthropic.com/2026/pretraining-misalignment/

## Text-grounded candidates (NOT translations)
- `hu` occurs 5 times in the 31-token excerpt; reminiscent of Hindi `hū̃` ("am" in first-person contexts) and Gujarati `hũ` ("I"), but diacritics/nasal vowels are lost and placement does not validate either role. Sources: https://hindiurduflagship.org/assets/pdf/Skeleton_Grammar.pdf and https://en.wiktionary.org/wiki/%E0%AA%B9%E0%AB%81%E0%AA%82
- `vah` occurs once and matches a conventional romanization of Hindi `वह` ("that; he/she/it"), but lexical resemblance is not contextual translation. Source: https://hindiurduflagship.org/assets/pdf/Skeleton_Grammar.pdf
- `tu` occurs once and resembles Hindi `तू` ("you", intimate singular), but lacks the vowel-length distinction. Same source.
- `na` occurs twice and resembles modern Greek `να`, a subjunctive/modal particle; this two-letter match is easy to encounter by chance. Source: https://moderngreekgrammar.com/grammar-reference/greek-future-and-na/
- `teli` occurs once and has a homographic match with modern Greek `τέλη` (plural of τέλος, "end"/"fee"), but morphology and meaning are untested. Source: https://en.wiktionary.org/wiki/%CF%84%CE%AD%CE%BB%CE%B7

## Phrase-first hypotheses and falsification
H0: Surface tokens are pseudolanguage-style outputs; apparent loanword matches are chance.
H1: The sample resembles the *phonotactics* of one or more languages but does not convey their grammar.
H2: The sample intentionally mixes borrowed forms with a coherent new structure.
H3: Phrases code task-specific meaning with stable transformations.

Do not select H2/H3 on anecdotal glosses. Blindly compare token-pattern statistics against length- and phonotactic-matched pseudotext and transliterated Hindi, Gujarati, modern Greek and mixed controls; test phrase identity and semantic predictability on independent Gaberil generations. Adjust for multiple comparisons and transliteration variants. A 31-token fragment is inadequate for inferential language attribution.

Wholeness: protect phrase boundaries/context/ordering; no lexeme promotion to canonical Kelyran/WTL; meaning_status remains "unverified".
