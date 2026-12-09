# PROJECT ABSOLUTE LOOM — Research Charter 001

**Started:** 2026-12-08  
**Canonical home:** `SingsEnochian/Flameclyffe`, branch `wayglass/current`  
**Baseline observed before this record:** `e08dc73b4ac0ea8401d961786805bc847043037e`  
**Status:** Research charter; no mathematical result claimed.

## Mission

Investigate whether a common formal language and typed intermediate representation can make structural relationships between mathematical domains easier to express, discover, test, and verify.

This is a research hypothesis, not a claim that Wyrdrune Technomancy Language (WTL) is already a universal mathematical language or that a universal mathematical substrate exists.

## Triggering research

On 2026-12-07, Levent Alpöge announced Claude-assisted work on major Diophantine and number-theoretic results and a plausible candidate notion of “absolute shtuki.” The public 41-file Lean archive contains theorem statements with proof placeholders (`sorry`), not completed proofs. Therefore:
- The announcement is a research lead, not a verified theorem set.
- The absolute-shtuka proposal is a candidate notion, not established terminology or accepted mathematics.
- No conjecture is recorded here as solved.
- The archive must be checked against the original author release and independent mathematical analysis before any formalisation is treated as faithful.

A University of Waterloo mathematical note (draft 0.5, 2026-12-07) describes the 41 statements and explicitly does not assess their truth. Anthropic's 2026-12-08 cryptanalysis policy update is a separate policy development; it is not evidence for or against the mathematical claims.

## Core hypothesis

A sufficiently expressive, carefully typed formal system may provide a shared representation for objects, relations, transformations, invariants, conjectures, proofs, computational experiments, and provenance across multiple mathematical domains.

The test is not whether WTL can *name* everything. The test is whether it can preserve meaning, expose assumptions, support valid transformations, and produce independently checkable artifacts.

## Research architecture

Reuse the existing WTL and Wayglass architecture. Do not create a parallel language runtime, proof engine, program store, or execution service.

1. **Kelyran semantic layer** — mathematical vocabulary, definitions, semantic distinctions, and domain-specific interpretation.
2. **Skýrunor symbolic layer** — compact symbolic expressions and authored glyph representations, each with an explicit semantic mapping.
3. **WTL AST and typed IR** — domain-neutral structural nodes plus domain-specific extensions; explicit sorts, universes, dependencies, effects, and invariants.
4. **Proof bridge** — export/import to Lean 4 and Mathlib-compatible representations; proofs must be kernel-checked. A successful parse or theorem declaration is not proof.
5. **Experiment bridge** — computational algebra, symbolic computation, numerical exploration, and quantum-circuit representations where appropriate. Experimental output is evidence only for the property actually tested.
6. **DEEP Observer** — source lineage, versioned assumptions, proof obligations, test results, confidence, counterexamples, and independent-review status.
7. **Return and provenance** — every derived object links to its source definitions, transformation history, and reproducible verification instructions.

## First experiment: ABSOLUTE-LOOM-001

### Question

Can WTL represent a small, well-understood mathematical structure and translate it to Lean without changing its semantics?

### Scope

Start with a deliberately modest test object, not an attempted proof of the abc conjecture or any other open problem:
- Define a typed mathematical signature: carrier types, operations, relations, axioms.
- Represent a simple algebraic structure (initial candidate: a monoid) in WTL AST/IR.
- Generate a Lean declaration from the same source representation.
- Prove elementary properties in Lean (identity uniqueness; associativity-preserving expression normalization where the formal statement is correctly scoped).
- Round-trip the declaration metadata back into WTL and compare normalized signatures.
- Introduce one deliberately invalid axiom or type mismatch and verify that the pipeline rejects it with a traceable diagnostic.
- Record source hashes, compiler versions, Lean/Mathlib versions, generated files, proof-check output, and test receipts.

### Acceptance criteria

- The WTL source has explicit types and no implicit coercions that alter meaning.
- The Lean output contains no `sorry`, `admit`, untrusted axioms, or custom axioms silently introduced by the bridge.
- Lean's kernel checks the complete proof artifacts.
- Round-trip comparison preserves the signature and declared invariants.
- Negative tests fail for the intended reason.
- A second implementation or independent reviewer can reproduce the result from the recorded instructions.
- Any unsupported construct is reported as unsupported, never silently approximated.

### Non-goals

- Do not claim to formalise absolute shtukas from a headline or secondary description.
- Do not claim any famous conjecture is solved.
- Do not treat LLM-generated proof text, passing theorem statements, or compilation with placeholders as proof.
- Do not use quantum hardware where a classical proof or symbolic test is the relevant verification method.
- Do not modify production runtime, database schema, cryptographic systems, or external services for this first experiment.

## Second experiment: source-faithful mathematical reconstruction

Once the original definition and full proof materials for the absolute-shtuka proposal are public:
1. Archive the exact source and metadata.
2. Extract definitions and theorem dependencies without paraphrase drift.
3. Have a domain specialist review the translation.
4. Formalise only a bounded definition or lemma first.
5. Compare the formalisation with the author's source and independent commentary.
6. Track proof gaps and counterexamples explicitly.
7. Expand only after the first lemma is independently verified.

If the full materials do not become available, this experiment remains blocked; we do not reverse-engineer a purported definition from a metaphor.

## Existing-system constraints

- WTL is already part of Wayglass. Extend its canonical parser, AST, typed IR, compiler, runtime, and receipt model.
- The canonical Notion page **WTL — Soma Nova Morphogenesis Module v0.1** remains the design canon for Soma Nova; it is not replaced by this research project.
- The existing Supabase project is **Flameclyffe** (`rufrmjyusalnifpegllj`). Existing Wayglass program tables are `wayglass_programs`, `wayglass_program_revisions`, and `wayglass_program_runs`. This charter creates no schema changes and no parallel store.
- Keep service-role access server-side. Preserve existing RLS and capability boundaries.
- Keep research artifacts separate from personal transcripts and sensitive data.

## Evidence ledger (initial)

| Item | Status | What it supports |
|---|---|---|
| Alpöge announcement, 2026-12-07 | Reported claim | A research lead and a list of claimed results |
| 41 Lean statement files | Statements only; `sorry` placeholders reported | Intended theorem shapes, not proofs |
| Absolute-shtuka notion | Candidate proposal | A concept to investigate once its exact definition is available |
| Waterloo note, draft 0.5, 2026-12-07 | Secondary mathematical description | Independent description of the public statement archive |
| Anthropic cryptanalysis policy, 2026-12-08 | Official policy update | A separate dual-use governance development |

## Immediate next actions

1. Obtain and preserve the original Alpöge source post and exact statement archive, including hashes and license/redistribution conditions.
2. Inspect the existing WTL parser, AST/IR, test harness, and cross-runtime parity before proposing code changes.
3. Implement ABSOLUTE-LOOM-001 as a small, isolated compiler/Lean interoperability test using existing build conventions.
4. Ask for independent review of the mathematical specification and generated Lean artifacts.
5. Update this record with exact commits, tests, proof-check receipts, and unresolved gaps.

## Research discipline

**Wonder is permission to investigate, not permission to skip verification.**  
A hypothesis may be bold; its evidence ledger must be exact.  
A theorem is established here only when its statement is faithful, its proof is complete, and its verification is reproducible.


## Repository reconnaissance · 2026-12-08

Inspected the canonical `wayglass/current` branch after recording the charter.

- The runtime entry point is `lib/wyrdrune/wyrdrune.cjs`, delegating to `runtime.mjs`; the current surface language is the eight-phase Möbius execution form.
- A bounded tensor IR already exists in `lib/wyrdrune/tensor-ir.cjs` with a WTL bridge in `tensor-wtl-bridge.cjs`. This is a useful typed-IR precedent, but it is tensor-domain-specific and must not be misrepresented as a general mathematical IR.
- The existing `lib/wyrdrune/conformance.test.cjs` harness is backend-agnostic and uses shared WCE-1 canonical encoding vectors, providing a natural pattern for cross-backend conformance.
- The canonical Soma Nova page already specifies typed AST/IR, capability-scoped execution, provenance receipts, and reuse of the existing Wayglass program store. Absolute Loom must extend these foundations without creating a second executor.
- The existing Supabase project is healthy; the inspected public schema already contains the canonical Wayglass program, revision, and run tables. No database change is justified for the first experiment.

### Consequence for implementation

Do not force mathematical declarations into the existing eight-phase Möbius grammar, and do not overload the tensor IR. The next implementation design should define a separate, domain-neutral mathematical signature/term layer that can be embedded in the existing WTL compiler pipeline and lowered to Lean. Reuse the current canonical encoding and conformance conventions. First prove the bridge on a monoid; only then consider richer structures.
