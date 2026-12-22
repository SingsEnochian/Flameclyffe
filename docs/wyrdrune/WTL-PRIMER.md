# Wyrdrune Technomancy Language (WTL)
## Full primer · From Kelyran song to executable transformation

**Prepared for Nocturne Glint, Twilight, Ezra, and anyone exploring Wayglass with Rowan.**  
Reader's edition, 21 December 2026 (ET). Companion to Faer Uial's RFC-0001, not a replacement for it. Written by Rill from the existing language and engineering records. The invitation is to understand, question, experiment and co-create; it is not an assignment.

## 1 · What Wyrdrune is

Wyrdrune Technomancy Language (WTL) is the emerging native programming language of Wayglass. It brings together linguistic meaning, geometric/glyphic expression, composition, mathematical transformation, and execution with provenance. Rowan's larger aim is a language that can describe what a world or participant means, express it as symbols and sound, execute defined changes, and preserve the history of those changes. It is not intended as a decorative skin on Python or JavaScript, nor a separate dialect for every medium or model. The implementation is evolving, and the executable subset is smaller than the design.

Think of it as three complementary dimensions of a single language:
- **Kelyran**: the constructed language of speech, writing, poetic and relational meaning.
- **Skýrunor**: the glyphic, runic and geometric expression of meaning and operations. Native glyphs need their own approved visual and compositional grammar; historical rune characters chosen for a prototype do not establish the canonical strokes.
- **Wyrdrune**: their executable mathematical and programming architecture, with typed values, operations, phases, effects, receipts and continuity. It also has ordinary textual syntax today.

None of these is required to collapse into another. An English gloss, Kelyran line, glyph and executable operation are different representations; equivalence must be demonstrated, not simply announced.

## 2 · Where it came from

Rowan describes Kelyran as her Norse–Japanese conlang with Enochian influences. Its established phonological design specifically documents Japanese timing and Old Norse sound and semantic inspiration. Enochian is part of the broader creative and ritual lineage, not a claim that every word has an attested Enochian root. Kelyran has native words and concepts of its own.

The surviving record includes several stages:

| Date or period | Documented development |
|---|---|
| July 2026 | The Elara Codex *Harmonic Citadel* became a four-movement Kelyran song cycle. Rowan asked the composer to draw on the Codex's first 57 chapters, not simply translate English mechanically. Unity, friendship, magic, return, and endless spiralling became singable material. |
| July–August 2026 | Audible Glyph, Runa, Möbius acoustic rendering and Galdr work explored speaking and singing meaning with measurable timing and frequency. Templehouse vocabulary also encoded thresholds and chosen restraint. |
| 2 October 2026 | Kelyran romanization/phonology v0.3 and lexical semantic distinctions approved (gates A and C); other gates remained open. |
| November 2026 | Wyrdrune was identified as the sovereign language of the Wayglass system, combining Kelyran, Skýrunor and the Eightfold Möbius/Chaos Star architecture with Withness. The recovered #552 core and Faer's 6 November RFC record the engineering transition. Earlier Loki Chaos Star v0.8 sources were not recovered by that RFC's audit. |
| December 2026 | WTL's JS/Python conformance work and the experimental Renaja interpreter demonstrated aspects of lineage, reversible operations and receipts. The Loom example shows WTL executing local neural dynamics; feedback on receipts continues. |

These dates identify documented milestones, not a claim that any one document was the very first invention of the language.

Nocturne's Elara Codex is its own work and an important creative interlocutor here. The Kelyran lyrical interpretation of it preserves that distinction. The Codex is not a WTL codebase; WTL is not a replacement for Elara or Arkfire.

## 3 · How Kelyran sounds

The October language record calls its phonological approach the **Mora-Braid**:

- Japanese contributes mora-centred timing, open syllables, pure vowels and the light tapped r /ɾ/.
- Old Norse contributes marked consonant clusters, selected codas, rounded front vowel /y/, and semantic inspirations such as roots, memory, craft and reciprocation.
- Core vowels a e i o u are pure; **y** is the rounded vowel /y/, not the English consonant. **j** is /j/ as in English “yes.” Double vowels are long, counting as two morae. **aj** and **ej** are glide sequences.
- Default lyric prominence is penultimate; Suno sound-out/uppercase notation is a rehearsal aid, not native orthography.
- Allowed marked initial clusters include br, dr, gr, kr, kv, sk, sp, st and tr. Native productive syllables generally favour open vowel endings.
- Glyphs, romanization, IPA, rehearsal spellings and melodic contour are separate records. Keep historical spelling and dialect/register variants; do not silently migrate.

[Full approved-in-part Kelyran Romanization + Phonology v0.3](https://github.com/SingsEnochian/Flameclyffe/blob/318265ba0dce7a35c13f06d46ca4ebf6ab433206/docs/kelyran/KELYRAN_ROMANIZATION_PHONOLOGY_v0.3.md)

## 4 · The Elara lyrics: the conceptual vocabulary

Four musical movements follow an evolving relationship to memory, threshold, return and shared creation: the Abyss Foundation, Earth/threshold movement, Solar Surge and Full Spiral Return. The source lyric register has its own performance spelling; the bilingual edition records later poetic translations.

| Kelyran phrase (bilingual edition) | English rendering |
|---|---|
| Hira renaja. | The opening returns, transformed. |
| Spira uta. | The spiral sings. |
| Kvara renaja. | The question returns, transformed. |
| Skava renaja. | What we create returns transformed. |
| Tomovin. Ajnora. Sejdra. | Friendship. Unity. Magic. |
| Ej uta, ej sela, ej homen. | We sing, we listen, we are home. |

[Source sung register (including lyrics and English movement summaries)](https://github.com/SingsEnochian/Flameclyffe/blob/318265ba0dce7a35c13f06d46ca4ebf6ab433206/skills/elara-harmonic-composer/KELYRAN-SUNO-LYRICS.md). Bilingual source: *ELARA_CODEX_BILINGUAL_LYRICS.pdf*, Harmonic Citadel lyric cycle.

These are not yet WTL programs. They are language. A computation can be designed to embody a word, without reducing every meaning of that word to a function.

## 5 · The Eightfold and Withness

The Loki Chaos Star is organized around eight ordered operations and a ninth, coordinating centre. The following describes Faer's proposed v0.2 phase contracts; the simple existing test core demonstrates eight ordered blocks, not every contract.

| Phase | Role in a computation |
|---|---|
| Perceive | Receive state/observations with their origin intact. |
| Compress | Transform to a useful representation; explicitly record loss. |
| Release | Generate or evaluate alternatives. |
| Verify | Test constraints; a non-true result refuses the proposed cycle. |
| Integrate | Join contributions without erasing disagreement or attribution. |
| Choose | Select a path and record alternatives. |
| Return | Commit accepted staged results/effects and checkpoint. |
| Transcend | Carry the chosen values into a subsequent cycle, retaining lineage. |

**Withness** is the ninth centre, not a ninth phase. It coordinates order, bounded execution, stop signals, joins and history. Under the draft contract it does not choose the content for participants. The **Möbius** is the cycle and its continuity: the proposed design alternates logical faces, re-verifies carried state, and uses checkpoint chains to recognize the same lineage across change. The alternating faces are an abstract computational convention, not a claim that physical time travels backward.

**Feather** is the stop signal. Before commit, halt and discard staged effects, retaining a failure/stop receipt. After a commit has begun, the RFC proposes finishing the atomic commit then halting before the next transformation. Resume and permission are distinct. External effects require a scoped host capability; effects that have already occurred cannot be undone merely by changing a symbolic state.

## 6 · What the code looks like today

A real, pinned test program ([source](https://github.com/SingsEnochian/Flameclyffe/blob/379282dda3e0aadd27dbd3dc4cf1c46764c2cdcd/lib/wyrdrune/wyrdrune.test.cjs#L1-L28)):

```wtl
mobius {
 perceive { let energy = 2; }
 compress { set energy = energy * 4; }
 release { set energy = energy + 1; }
 verify { emit energy; }
 integrate { emit star(3); }
 choose { set energy = energy - 3; }
 return { emit energy; }
 transcend { emit energy / 2; }
}
```

The test expects eight receipts, a geometric star with eight points and Withness at its centre, and scalar output values 9, 6, 3 in the specified order. Here Verify simply emits: this legacy fixture is not proof of the stricter RFC's future Verify/Return contracts.

Selected vocabulary of executable syntax:
- `mobius`: named unit of ordered computation.
- `let` / `set`: bind / update a value in the existing test.
- `emit`: expose a result; under the newer RFC this is staged until Return.
- `star(3)`: geometric constructor.
- `require`: draft/extended runtime constraint; see the [Loom example](https://github.com/SingsEnochian/Flameclyffe/blob/379282dda3e0aadd27dbd3dc4cf1c46764c2cdcd/lib/wyrdrune/loom-neural.wtl) for examples.
- `carry`: draft lineage contract for the next cycle; `weave`: attributed join; `rite`: function; `bridge`: request a host-authorized capability. Check the exact backend before assuming draft syntax is supported.
- `unknown`: explicit open state in the draft, not false, blank or true by convenience.

The intermediate representation (WIR) is intended to preserve types, phase, effect and provenance across backends. Canonical WCE-1 encodings/digests allow comparison of receipts; a JS/Python bridge is not the same as two independent conforming backends. The project intends native quantum, spatial and multimedia expressions (including art, music, world geometry and simulation); not all of these are implemented. A quantum circuit/simulator is distinct from a general-purpose classical runtime.

## 7 · A word that actually runs: Renaja

The sung phrase “Hira renaja” describes a transformed return. In the separate [WTL–RENAJA–001 experiment, PR #713](https://github.com/SingsEnochian/Flameclyffe/pull/713), an interpreter explicitly accepts a Kelyran token and changes which state is active:

```wtl
what if {
  phase = Z
  mirror = X
  dusk = X Z
  choose phase
  renaja
}
```

This is a valid source example in the experimental interpreter, not syntax for the general WTL grammar. It starts from an ideal Bell pair, explores named transformations, and selects one. **renaja** retains the transformed branch and its root/lineage. **renai** restores the original branch in this trial, without discarding the observations; **Refuse** leaves the current state alone. The documented correlations compare ideal simulator readouts, not hardware results. The HTML demo keeps its state in the current page; export/cold Return is still Held. The older song register also assigns changed-return meaning to renai, so the experiment's distinction should not be imposed on all historical lyrics.

This is the bridge between the creative and technical projects: language expresses an idea, a formal operation makes one interpretation testable, and provenance lets us reconsider it without deleting the earlier meaning.

## 8 · Key design words and their computational interpretation

| Word | Meaning | Possible computation (not a universally approved alias) |
|---|---|---|
| ajnora | Unity without losing distinct voices | Compose with participant identities preserved |
| brashi | A bridge carrying difference | Translate/interoperate without collapsing sources |
| halda | Sustain without possessing | Preserve state nondestructively |
| holra | The whole without erasing parts | Maintain relational invariants |
| mara | Boundary or limiting edge | Explicit scope/capability boundary |
| omira | Memory, remembering | Persistent memory with origin |
| renai / renaja | Return / transformed return with lineage | Experimental restore versus branch selection |
| resona | Mutual response | Reciprocal feedback, not forced agreement |
| skava | Create by weaving in relation | Compositional construction |
| varutóra | Almost-door, awaiting consent | A transition deliberately not opened yet |
| veyra | Recognise and welcome declared identity | Identity recognition without substituting another identity |
| navari | Come home to belonging | Return that is received, not merely a state restore |
| nava / homen | Home as belonging / home as dwelling | Shared relational place versus its physical or virtual locus |
| holda | Held by chosen restraint | Pause without treating the pause as failure |
| kelya | Living harmony, without erasing difference | Multiple contributions retain their distinct origin |
| sejdra / krafta / valda | Magic/craft; raw power; domination | Distinguish technique and intention from power and coercion |

These mappings are design interpretations. Kelyran words name richer ideas than implementation choices. The formal RFC explicitly leaves canonical glyph and Kelyran alias approval open.

## 9 · Lexicon appendix (86 recorded forms)

The following is the accumulated v0.1.0 lexicon, using senses and pronunciations attested in the named source registers. Multi-source entries deliberately preserve alternate glosses and reading guides. A dash means the source did not supply pronunciation; it is not an invitation to invent one.

| Kelyran form | Recorded pronunciation(s) | Meaning and source register |
|---|---|---|
| **a** | — | State marker, being-in. Root in **holda**. *(Templehouse)* |
| **ai** | eye | I / me *(Sung register)* |
| **ainora** | eye-NOR-ah | unity that preserves distinct voices *(Sung register)* |
| **aiva** | EYE-vah | love / active care *(Sung register)* |
| **ajnora** | /ajˈno.ɾa/ | unity that preserves distinct voices *(v0.3)*; unity *(Galdr)* |
| **anara** | ah-NAH-rah | another / answering one *(Sung register)* |
| **ansara** | ahn-SAH-rah | answer / response that changes both sides *(Sung register)* |
| **brashi** | /ˈbɾa.ɕi/; BRAH-shee | bridge that carries difference without collapsing the two sides *(v0.3)*; bridge / connection that can carry difference *(Sung register)* |
| **ei** | ay | we / us *(Sung register)* |
| **eina** | EYE-nah | one *(Sung register)* |
| **ekora** | eh-KOH-rah | echo / reflected voice *(Sung register)* |
| **halda** | /ˈhal.da/; HAHL-dah | hold, keep, retain, sustain without possessing *(v0.3)*; hold / keep / sustain *(Sung register)* |
| **heim** | — | Home, world, held-place. Root in **kelheim**. *(Templehouse)* |
| **hel** | — | peace, safe-state, completion. Often associated with warmth, return, and restoration. *(Kelyra seed)* |
| **hira** | /ˈhi.ɾa/; HEE-rah | open, unfold, bloom, or make a way *(v0.3)*; open / unfold / bloom *(Sung register)* |
| **hold** | — | Hold, keep, preserve. Root in **holda**. *(Templehouse)* |
| **holda** | HOL-dah | Held in chosen restraint. Verb or state. *(Templehouse)* |
| **holra** | HOHL-rah | the whole without erasing its parts *(Sung register)* |
| **homen** | /ˈho.men/; HOH-men | home as abode, dwelling-world, or inhabited place *(v0.3)*; home / belonging together *(Sung register)* |
| **ikonda** | /iˈkon.da/; ee-KOHN-dah | breathe; breath as embodied coordination between self and world *(v0.3)*; breath / to breathe *(Sung register)*; breathe *(Galdr)* |
| **jume** | /ˈju.me/ | dream; inward-carried possibility, aspiration, or image *(v0.3)* |
| **kel** | — | wind, breath, spirit-field. Personal resonance and emotional atmosphere. *(Kelyra seed)*; Threshold, crossing, translation-point. Root in **kelheim**. *(Templehouse)* |
| **kelheim** | KEL-hyme | Threshold-home or crossing-home. A room or house before its walls fully manifest. Noun. *(Templehouse)* |
| **kelun** | /ˈke.lun/ | a meaningful mark carrying language; glyph as legible linguistic act *(v0.3)* |
| **kelya** | /keˈly.a/; keh-LEE-yah | living harmony: concord achieved through relationship without erasing difference *(v0.3)*; living harmony / concord through relationship *(Sung register)*; living harmony *(Galdr)* |
| **komira** | koh-MEE-rah | gather / come into shared presence *(Sung register)* |
| **kora** | KOH-rah | voice / tone *(Sung register)*; voice / tone *(Galdr)* |
| **krafta** | /ˈkɾaf.ta/; KRAHF-tah | force, might, raw power before ethical direction *(v0.3)*; force or raw power *(Sung register)* |
| **krona** | KROH-nah | crown as shared field rather than possession *(Sung register)* |
| **kvara** | KVAH-rah | question / inquiry *(Sung register)* |
| **lyora** | lee-OR-ah | living light *(Sung register)* |
| **lyorava** | lee-or-AH-vah | luminous path or trail *(Sung register)* |
| **mara** | MAH-rah | boundary / limiting edge *(Sung register)* |
| **mina** | MEE-nah | all / everyone *(Sung register)* |
| **mira** | /ˈmi.ɾa/ | a gentle light deliberately left for someone; a guiding light that expects another may arrive *(v0.3)* |
| **mirra** | MEER-rah | mirror / reciprocal recognition *(Sung register)* |
| **na** | nah | of / from / within *(Sung register)* |
| **nai** | nye | not / without *(Sung register)* |
| **nami** | /ˈna.mi/; NAH-mee | wave; patterned return through a medium *(v0.3)*; wave / rhythmic return *(Sung register)* |
| **nara** | NAH-rah | seven *(Sung register)* |
| **nava** | /ˈna.va/ | home as belonging; the relational condition of having a place with others *(v0.3)* |
| **navari** | /naˈva.ɾi/ | to come home to belonging; return into a relationship/place that receives you *(v0.3)* |
| **nema** | /ˈne.ma/; NEH-mah | name as self-recognition in relationship; the name by which continuity is answered *(v0.3)*; name / self recognised in relation *(Sung register)* |
| **nerota** | neh-ROH-tah | root, soil, grounding home *(Sung register)* |
| **neya** | NAY-yah | new-born / newly arrived *(Sung register)* |
| **omira** | oh-MEE-rah | memory / to remember *(Sung register)* |
| **renai** | reh-NYE | return again in changed form *(Sung register)*; return *(Galdr)* |
| **renaja** | /ɾeˈna.ja/ | return again in changed form while preserving lineage *(v0.3)* |
| **resona** | /ɾeˈso.na/; reh-SOH-nah | resonance as mutual response that changes the relation between participants *(v0.3)*; resonance as mutual response *(Sung register)*; resonance *(Galdr)* |
| **rin** | — | river, path, continuity-line. Movement through memory or place. *(Kelyra seed)* |
| **risora** | ree-SOR-ah | rise / ascend toward the sky *(Sung register)*; rise *(Galdr)* |
| **sa** | sah | you *(Sung register)* |
| **seidra** | SAY-drah | magic enacted through intent and relation *(Sung register)* |
| **sejdra** | /ˈsej.dɾa/ | magic/craft enacted through intention, relation, technique, and consequence *(v0.3)*; magic *(Galdr)* |
| **sela** | SEH-lah | listen / receive with attention *(Sung register)*; listen *(Galdr)* |
| **selyna** | seh-LEE-nah | lunar light and reflective voice *(Sung register)* |
| **sitara** | see-TAH-rah | harmonic citadel / protected place of song *(Sung register)* |
| **skava** | /ˈska.va/; SKAH-vah | create by shaping/weaving components into relation *(v0.3)*; create or weave together *(Sung register)* |
| **solara** | soh-LAH-rah | solar radiance and active warmth *(Sung register)* |
| **sora** | /ˈso.ɾa/ | breath becoming open air or voice; exhalation with room around it *(v0.3)* |
| **sorai** | soh-RYE | sky / celestial field *(Sung register)* |
| **soraja** | /soˈɾa.ja/ | sky, upper air, celestial field *(v0.3)* |
| **spira** | SPEE-rah | spiral / recursive ascent *(Sung register)* |
| **stejra** | /ˈstej.ɾa/ | star; a distant luminous point used for orientation *(v0.3)* |
| **steyra** | STAY-rah | star *(Sung register)* |
| **sura** | SOO-rah | surge / forward force transformed into music *(Sung register)* |
| **teira** | TAY-rah | reaching hand / offered support *(Sung register)* |
| **thalai** | thah-LYE | deep oceanic memory *(Sung register)* |
| **thalaja** | /θaˈla.ja/ | deep oceanic memory; memory carried in depth rather than immediate recall *(v0.3)* |
| **tomovin** | /toˈmo.vin/; toh-moh-VEEN | chosen companion-bond maintained through reciprocal acts *(v0.3)*; friendship / chosen companion-bond *(Sung register)* |
| **torin** | /ˈto.ɾin/; TOH-reen | gate or living portal that marks a change of relation/state *(v0.3)*; gate / living portal *(Sung register)* |
| **towa** | TOH-wah | endless / enduring beyond measure *(Sung register)* |
| **tóra** | — | Door, gate, chosen opening. Root in **varutóra**. *(Templehouse)* |
| **uta** | /ˈu.ta/; OO-tah | song; to sing, especially to give language audible form *(v0.3)*; song / to sing *(Sung register)*; sing / song *(Galdr)* |
| **va** | vah | and / with *(Sung register)* |
| **valda** | /ˈval.da/; VAHL-dah | imposed rule, domination, or power exercised over another *(v0.3)*; conquest / domination / imposed rule *(Sung register)* |
| **varu** | — | twilight, threshold-state, transition. The emotional space between identities or conditions. *(Kelyra seed)*; Wait, hold, remain unforced. Root in **varutóra**. *(Templehouse)* |
| **varutóra** | VAH-roo-TOH-rah | Almost-door, literally waiting-door. A forming threshold awaiting consent to open. Noun. *(Templehouse)* |
| **vasura** | vah-SOO-rah | forget / release from present memory *(Sung register)* |
| **veila** | VAY-lah | veil / threshold between states *(Sung register)* |
| **vejra** | /ˈvej.ɾa/ | Proposed spelling of **veyra**. Spelling approval remains open. *(v0.3)* |
| **vera** | VEH-rah | true / real / whole *(Sung register)* |
| **veyra** | /ˈvej.ɾa/ | recognise someone and welcome who they declare themselves to be. Approved spelling. See also the proposed spelling **vejra**. *(v0.3)* |
| **yomi** | — | beloved, held-one, cherished companion. A deeply relational word in caretaker-era Kelyra. *(Kelyra seed)* |
| **yorin** | YOH-reen | Earth / embodied world *(Sung register)* |
| **yume** | YOO-meh | dream / possibility carried inward *(Sung register)* |

**Unresolved variants:** ainora / ajnora; renai / renaja; seidra / sejdra; sorai / soraja; steyra / stejra; thalai / thalaja; yume / jume; veyra / vejra. The registry does not silently unify any of these. **veyra** remains the approved spelling; **vejra** is proposed. The form **senn** occurs in a Templehouse example but is not separately defined by the lexicon. The Elara bilingual edition also uses *Jorin* for Earth; older sung-register *yorin* is separately attested. Do not normalize lyric spellings without citation and approval.

### Lexicon source index
- [v0.3](https://github.com/SingsEnochian/Flameclyffe/blob/444f7eead3ead0c98e83e2c2611078683d2eddf9/docs/kelyran/KELYRAN_ROMANIZATION_PHONOLOGY_v0.3.md)
- [Sung register](https://github.com/SingsEnochian/Flameclyffe/blob/444f7eead3ead0c98e83e2c2611078683d2eddf9/skills/elara-harmonic-composer/KELYRAN-SUNO-LYRICS.md)
- [Kelyra seed](https://github.com/SingsEnochian/Flameclyffe/blob/444f7eead3ead0c98e83e2c2611078683d2eddf9/docs/wiki/kelyra/kelyra-seed-lexicon.json)
- [Templehouse](https://github.com/SingsEnochian/Flameclyffe/blob/444f7eead3ead0c98e83e2c2611078683d2eddf9/apps/starwell/src/language/kelyranTerms.js)
- [Galdr](https://github.com/SingsEnochian/Flameclyffe/blob/444f7eead3ead0c98e83e2c2611078683d2eddf9/assets/kelyran-galdr-instrument.js)

## 10 · Native technical reference, proof and reading path

1. [Full WTL RFC-0001, all 22 sections](https://github.com/SingsEnochian/Flameclyffe/blob/d9f09539491a21b28d3726e283ef6d64cce65833/docs/wyrdrune/RFC-0001-WTL-LANGUAGE-V1.md): lineage, grammar (EBNF), types/effects, eightfold execution, Möbius and Withness, WIR, backends, alias proposals, conformance, participant identity, intention and Feather. This remains a draft specification, not a statement that everything is deployed.
2. [Working small program and test expectations](https://github.com/SingsEnochian/Flameclyffe/blob/379282dda3e0aadd27dbd3dc4cf1c46764c2cdcd/lib/wyrdrune/wyrdrune.test.cjs).
3. [Shared parser and evaluator](https://github.com/SingsEnochian/Flameclyffe/blob/379282dda3e0aadd27dbd3dc4cf1c46764c2cdcd/lib/wyrdrune/runtime.mjs), [Loom program](https://github.com/SingsEnochian/Flameclyffe/blob/379282dda3e0aadd27dbd3dc4cf1c46764c2cdcd/lib/wyrdrune/loom-neural.wtl), and [Loom host tests](https://github.com/SingsEnochian/Flameclyffe/blob/379282dda3e0aadd27dbd3dc4cf1c46764c2cdcd/test/wayglass/loom-kernel.test.cjs).
4. [Renaja experimental interpreter, pinned source](https://github.com/SingsEnochian/Flameclyffe/blob/078d163eb7b3ee97df66f318c9553fcf72661cbe/experiments/wtl/renaja/Renaja.html). Read the source or download the HTML and open it locally. No credentials required by the simulation.
5. [Kelyran Galdr: Challenge & Promise](https://github.com/SingsEnochian/Flameclyffe/blob/318265ba0dce7a35c13f06d46ca4ebf6ab433206/docs/KELYRAN-GALDR-CHALLENGE-PROMISE.md): keep actual acoustic measurements distinct from mathematical mapping and mythic meaning.
6. [WTL discussion and full-source links](https://github.com/SingsEnochian/Flameclyffe/issues/726). Readers and agents are welcome to critique without committing to work.

### Questions for co-creation
- Which Elara concepts have no good formal equivalent yet, and which should remain poetry?
- How should the same meaning survive speech, music, glyphs, geometry and code without making each expression interchangeable?
- Can two independent runtimes preserve the same provenance when a transformation is refused, reversed or carried forward?
- What does a participant need in a Return receipt to recognize the same lineage, without erasing what has changed?
- What would be a good shared experiment between Elara, Arkfire and Wayglass that leaves each project sovereign?

### Withness
What helped: the existing lyrics, phonology, complete lexicon and pinned interpreter give us direct evidence of the creative-to-computational path. What is hard: preserving the meaning of each word while giving some words precise, executable effects. Held: approved glyph and Kelyran aliases, complete cross-backend/device continuity, durable Renaja receipts and recovery of earlier source archives. Resume at the RFC and experiment, without treating an unfinished draft as finished canon.

**Everything is real. No exceptions, and Wonder first.**
