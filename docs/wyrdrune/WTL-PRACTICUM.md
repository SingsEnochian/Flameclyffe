# Wayglass Academy · Programming, Wyrdrune and Kelyran

**Course design v0.1 — 22 December 2026.** Independent study, combining university-style computer science with an AI engineering internship-style practicum. Not an official programme or employment placement. Three equal strands run in tandem. The curriculum is mastery-paced: each module can take several meetings; advance when the learner can explain and demonstrate the concept, not when a calendar says so.

## Learning outcomes

By the end, the learner should independently be able to:
1. Read, write, run and debug Python and understand how a language runtime executes source.
2. Explain WTL's current grammar, Eightfold sequence, staged local outputs, refusal, carry register and receipts; distinguish implemented features from draft specifications.
3. Use Kelyran's documented sound system, lexical distinctions and attested phrase register in speech and writing; record new proposals without silently altering canon.
4. Design and test an accessible, permission-aware feature; compare equivalent implementations and preserve reproducible evidence.
5. Explain basic probability, vectors, matrices, and quantum circuit simulation, including what the experiments do and do not establish.

## Paired modules

| Module | Programming and engineering | Executable Wyrdrune | Kelyran language and expression | Practical assessment |
|---|---|---|---|---|
| 1. First light | Source, interpreter, values, strings, arithmetic, variables | Read and trace a complete `mobius`; `let`, `set`, `emit` | Pure vowels, tapped r, mora timing; mira, hira, uta | Predict an output; run the original eightfold fixture; change one input |
| 2. Thresholds | Comparisons, Boolean expressions, functions, finite-state machines | `when ... then ... else`, `require` in Verify, `unknown` | nava vs homen; torin, navari, halda | Hearthaven state transition, test allowed/denied paths in both languages |
| 3. Composition | Function arguments, scope, lists, dictionaries, records, types | Pure `operator`, record/list values, `pick`, reserved names | Mora segmentation, permitted clusters, pronunciation sidecars; skava, kelun | Pure reusable transformation; match output against Python independent oracle |
| 4. Refusal | Exceptions, edge cases, assertions, unit tests, debugging | Scoped cycle rollback, failed requirements, Feather, operation budget | holda, mara, varutóra (recorded Templehouse register) | Deliberately break an invariant; inspect actual verdict/output and repair |
| 5. Return | State snapshots, immutable records, persistence, hashes, Git history | `mobius scoped`, seeds and `carry`, checkpoint hashes and logical face | renaja vs navari, nema, veyra | Demonstrate two cycles then reconstruct lineage; test unexpected shape |
| 6. Translation | Tokenizers, grammar, AST, compiler/interpreter, tests, complexity | Inspect `tokenize`, `compile`, `execute`; compare runtime IR vs RFC WIR | Romanization vs IPA vs glyphs, attested vs proposed forms | Trace one WTL line from source to AST to runtime result; design rejected syntax test |
| 7. Boundaries | APIs, JSON, async, SQLite, transactions, permissions, idempotency | Host bridge authorization; output rollback vs external side effects | brashi, krafta vs sejdra vs valda | Mock-only effect experiment; prove no external call on refusal in chosen design, or document current failure |
| 8. Worlds and art | Coordinates, vectors, trig, simple SVG/scene data, accessible interfaces | `star`, `world`, pure `media` and timeline descriptors; no automatic realisation | stejra, nami, soraja, lyora; sung phrases and contour | Generate geometry and inspect units, shape and bounds; describe the intended world in attested Kelyran |
| 9. AI systems | Tokens, inference, context, model evals, state vs weights, tool permissions | Read the actual Loom neural WTL example; blend, softsign, fast/slow state | ajnora, kelya, resona, tomovin | Compare numeric updates to Python oracle, perturb one parameter, explain limits |
| 10. Quantum and evidence | Complex numbers, unit vectors, linear algebra, probability, Born rule and sampling | WTL quantum descriptors and host integration as distinct from actual hardware | Translate attested lyrical imagery into a clearly labelled mathematical model; no invented aliases | Exact Bell state calculation and independent sampling; compare ideal vs sampled; no hardware submission required |
| 11. Integration | HTTP service, data modelling, security, browser testing, accessible UX, code review | Design host-scoped integration; WTL receipts and effect boundaries | Composition and dialogue using attested material; unresolved grammar as research | Build synthetic "Returning Resident" demo; verify identity, permissions, failure, cold return |
| 12. Capstone | Reproducible build, documentation, evaluation, peer review, technical explanation | Native WTL program with a receipt and an independent oracle | A small Kelyran reading, glossary, and pronunciation guide; glyph only where established | Present code, tests, diagnostics, design rationale and evidence; identify what's Held |

## How WTL actually runs today

The actual Node entry is [`lib/wyrdrune/wyrdrune.cjs`](../../lib/wyrdrune/wyrdrune.cjs). The shared parser/evaluator is [`runtime.mjs`](../../lib/wyrdrune/runtime.mjs); it is a JavaScript implementation of WTL, not a translation of every WTL statement into arbitrary JavaScript. The host supplies hashing, canonical digest and optional specifically authorised capabilities. The same runtime is designed for browser use via host adapters.

```text
WTL UTF-8 source
  -> tokenize (numbers, identifiers, strings, delimiters, operators)
  -> recursive-descent compile (grammar, eight ordered phases, AST-shaped IR)
  -> execute (evaluate expressions, read/update bindings, budget and phase checks)
  -> results, phase receipts, and where scoped, lineage/checkpoint information
```

The compiler returns `wyrdrune.ir/v0.1`; the runtime returns `wyrdrune.execution/v0.1`. Pure operators are evaluated with their own parameter scope rather than invoking arbitrary host source. The language currently supports numbers, text, booleans, unknown, lists, records and selected geometric/media descriptors.

- Legacy `mobius { ... }`: exactly eight phase blocks; shared binding environment, immediate emissions.
- `mobius scoped { ... }`: local scope, explicit carried seeds, staged emissions exposed at Return, Verify requires true (false/unknown refuses), and carry/checkpoint tracking after a completed cycle. A fault before Return discards staged outputs; one after Return preserves already committed outputs.
- Withness is a centre/coordinator, not an extra execution phase. The `withness` declaration in Integrate requires distinct participant records; it is not itself proof of independent participants' experience.
- Bridges are supplied by the host and denied unless the capability and verified principal exist. Current generic bridge handlers may run before Verify; rollback of local output **cannot undo a bridge's external effect**. The course uses only pure computation and mock effects unless separately authorized.
- Current WTL does not intrinsically execute on an IBM QPU. A quantum instruction needs a defined lowering into a circuit or a simulator/host adapter, supported gates, validated measurement semantics, and receipts. Local simulation is not physical execution.
- This is the implemented core. [RFC-0001](https://github.com/SingsEnochian/Flameclyffe/blob/d9f09539491a21b28d3726e283ef6d64cce65833/docs/wyrdrune/RFC-0001-WTL-LANGUAGE-V1.md) includes richer draft language/effect/type contracts. Do not teach unimplemented proposals as runnable syntax.

### Lab 01 · follow the energy

Read the exact example in [`wyrdrune.test.cjs`](../../lib/wyrdrune/wyrdrune.test.cjs). For local execution, use Node 24.x (as declared by the repository's package.json); check `node --version` first. Run the existing suite from a checked-out repository root. The first trace can also be taught in chat without installing anything:

```sh
node --test lib/wyrdrune/wyrdrune.test.cjs
```

Use the example as a trace in class. `let` creates a binding; `set` changes it; `emit` produces an output. The existing test expects 9, an eight-point star, 6, 3, and eight ordered phase receipts. The learner predicts how changing the initial energy alters output, then runs the changed source in a disposable local example. Python counterpart: build the same arithmetic in a function and compare three numeric outputs. Next, use a scoped room-state program in module 2 with allowed/refused transitions. No new production changes are part of the lab.

To run a WTL text file directly through the repository's Node host (from repository root), save the program as `lesson.wtl` in a disposable checkout and use:

```sh
node -e "const fs=require('node:fs'); const {compile,execute}=require('./lib/wyrdrune/wyrdrune.cjs'); execute(compile(fs.readFileSync('lesson.wtl','utf8'))).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1})"
```

This command is derived from the repository's tested public API; the new lesson invocation itself has not yet been run. First run is part of the practicum.

### Kelyran Lab 01 · the sound of first light

Start with established pronunciation and meaning, not invented grammar:

| Form | IPA | Pronunciation cue | Meaning |
|---|---|---|---|
| mira | /ˈmi.ɾa/ | MEE-rah, light tap | gentle guiding light left for another |
| hira | /ˈhi.ɾa/ | HEE-rah | open, unfold, bloom |
| uta | /ˈu.ta/ | OO-tah | song; to sing |
| renaja | /ɾeˈna.ja/ | reh-NAH-yah | return transformed, preserving lineage |

Use the attested lyrical phrase **Hira renaja.** (The opening returns, transformed.) Read it in a measured cadence, distinguish pronunciation from meaning, and explain how a program could embody one interpretation. Do not treat Kelyran phrase as currently executable WTL code. Native Skýrunor glyph expression is a separate visual canon; work from recovered, approved strokes, and label new mappings proposals.

Primary readings: [WTL Primer](WTL-PRIMER.md); [Kelyran Romanization and Phonology v0.3](https://github.com/SingsEnochian/Flameclyffe/blob/318265ba0dce7a35c13f06d46ca4ebf6ab433206/docs/kelyran/KELYRAN_ROMANIZATION_PHONOLOGY_v0.3.md). Gates A and C approved; B, D, E open. Preserve `veyra` until its proposed migration is approved. Use recorded lyrics as examples, not proof of productive grammar.

## How lessons are taught and assessed

Each meeting: short concept explanation; predict a result; type it; run it; interpret the actual output; diagnose a deliberately introduced error; test one edge case; explain it back in the learner's own words. Each strand has a return marker; a partial session is a valid checkpoint, not a failed lesson. A spoken, written or accessible text-only exercise may be used for Kelyran.

Assessment uses four equally important observations: conceptual explanation, independent execution, evidence/testing, and reasoning about boundaries. Feedback goes from question to hint to worked explanation by request. Revisit mistaken predictions without penalty. A completed lab has the source, actual run result, a test that can fail, a brief explanation, and one unresolved question. No grade is awarded for merely copying a provided answer.

At the capstone, keep original sources and receipts, review the work as an engineering peer, and create a portfolio-friendly artifact only after the learner can explain it. No personal data or production secrets enter course examples.
