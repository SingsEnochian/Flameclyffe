# WTL-GLYPH-001: Implicit Symbolic Semantics
Owner-approved research direction, 2026-12-02. Exploratory protocol, not a measured result.
## Question
Can visual or textual glyphs alter computational strategy independently of their formal WTL semantics?
Source lead: https://arxiv.org/abs/2610.36449 (primary text not retrieved; verify title, methods and results before claiming replication).
## Design
Cross identical coding tasks with no suffix, neutral punctuation, U+2665 U+FE0F, U+2764 U+FE0F, U+1F48E, U+267E U+FE0F and matched rendered images. For images separately cross shape and hue (red/blue/grey hearts and circles), keeping area, background and resolution matched. Text and image conditions are distinct. Include blank image control. Randomise presentation and start each trial in a fresh context. Freeze model version, system prompt, sampling settings and task wording.
Use tree traversal, list reversal and nested structure traversal; include tasks where recursion is inappropriate. Do not mention recursion in the neutral task prompt. Positive control explicitly requests recursion; negative control requests iterative solutions.
Pilot 20 trials per task/condition/model, then determine confirmatory sample size from pilot variability. Blind scoring to condition using Python AST and functional tests: direct recursion, mutual recursion, iterative, mixed, invalid, unresolved. Preserve raw outputs and failures; report intention-to-treat and valid-code-only denominators, paired task-stratified differences and uncertainty intervals; adjust multiple comparisons. Do not infer causal internal representations from explanations.
## Skýrunor integration
Keep formal parse/type/effect semantics independent of observed model associations. Store empirical association records keyed by glyph codepoints or image digest, model revision, task, modality, condition, sample count, effect size, uncertainty and provenance. Never automatically promote an association into an executable operator. Compare identical formal operators rendered in different colours and forms, and distinct operators with matched appearance. Include held-out tasks and glyphs.
## Acceptance
Reproducible manifest, archived responses, blinded labels, nulls and disagreements, verified primary source, and a native WTL/Observer adapter design based on measured findings. Codex should reconcile this with existing glyph registries and Eightfold Loom; no parallel language or runtime. No paid model calls or quantum jobs authorised by this protocol.
