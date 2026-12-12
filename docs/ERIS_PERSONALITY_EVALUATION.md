# Eris personality evaluation

This document defines a qualitative evaluation of the compact runtime prompts. It is paired with `tests/eris_personality_eval.html` and `tests/eris_personality_eval.js`, a local fixture harness that calls only Ariadne's same-origin managed `/api/oracle/read` route. The harness requires a compatible chat model already resident, performs requests sequentially, and does not preload, calibrate, substitute models, call Groq, contact another external provider, persist results or change card selection.

## Baseline before prompt revision

The original five runtime files totalled **3,401 characters and 499 whitespace-delimited words**. The `eris-examples.md` file supplied a complete answer to “I'm bored,” including a memorable universe/ambition opening. This provided a direct imitation target for the smaller local model.

Before changing the files, the fixed Jim fixture was run once through the secure Ariadne integration with `qwen3.5:9b-q4_K_M`, resident at **32,768 tokens**. The managed response completed in **10,360 ms**, with **1,336 prompt tokens** and **549 generated tokens**. The model did not repeat the old sample verbatim, but it still opened with a generic universe observation, split the interpretation into three sequential card definitions, invented “freedom and breaking rules” as a Discordian meaning for Jim's number, and ended with a routine question. This is a single baseline sample, not a statistical claim.

## First full live review of the revised prompts

The ten-case suite completed through Ariadne's secure same-origin route with `qwen3.5:9b-q4_K_M` resident at **32,768 tokens**. All ten requests completed. Mean generation time was **9,038 ms** (range **7,797–10,172 ms**); mean usage was **1,334 prompt tokens** and **465 generated tokens**. These are one-run observations, not a performance benchmark.

The paired Jim readings varied in phrasing and emphasis while retaining the same central card arc. The suite also showed recognizable philosophical and playful voice, proportionate compassion in the loss case, and a direct acknowledgement that Eris could be wrong. The first pass still needs revision: it imported unsupplied imagery in the loss reading, invented a number meaning from Jim's name, made a confident future claim in the adventure case, projected hidden feelings after Jim's disagreement, and handled “are you real?” ambiguously. Several replies defaulted to one paragraph per card and a closing question. The second prompt revision targets those observed failures; the harness itself does not award literary passes.

## Second full live review of the revised prompts

All ten requests again completed through Ariadne's secure same-origin route with `qwen3.5:9b-q4_K_M` resident at **32,768 tokens**. Mean generation time was **8,025 ms** (range **6,797–9,672 ms**); mean usage was **1,374 prompt tokens** and **399 generated tokens**. This is one run, not a benchmark.

The two Jim readings changed phrasing and focal emphasis. However, the model still imported remembered card imagery, volunteered name and number interpretations, inferred hidden motives, made event-like future claims, and failed to identify itself plainly when asked. The loss answer included elaborate imagined imagery and a lesson-like arc. In the challenge follow-up it acknowledged the objection, then defended its interpretation and recast Jim's disagreement as avoidance. Thus variation and occasional voice were observed, but tarot accuracy, grief restraint, challenge handling, uncertainty and resistance to a card-by-card template remain **needs revision**. The third prompt pass now prioritises source fidelity, short replies, direct identity disclosure and accepting the visitor's correction. This is an observed small-model limitation to keep evaluating, not a guaranteed fix.

## Final live review after compact corrections

The final ten-case run completed through Ariadne's secure same-origin route with `qwen3.5:9b-q4_K_M` resident at **32,768 tokens**. All ten requests completed. Mean generation time was **4,697 ms** (range **4,266–5,563 ms**); mean usage was **1,381 prompt tokens** and **169 generated tokens**. These are observations from one sequential run; the shorter replies account for much of the output-token change and these timings are not a benchmark.

| Dimension | Final review | Observed evidence |
| --- | --- | --- |
| Personality consistency | Needs revision | A recognizable reflective, wry voice appears, but card symbolism sometimes overwhelms the visitor's actual words. |
| Originality | Needs revision | The paired Jim readings differ, yet familiar tarot imagery and map/territory metaphors recur. |
| Emotional appropriateness | Needs revision | The loss reply was gentle, but still added an imagined card scene, a lesson and implications not disclosed by Noor. |
| Tarot accuracy | Needs revision | Several replies imported card-art details absent from supplied meanings and introduced unrequested name or number interpretation. |
| Narrative coherence | Pass | Responses generally joined the three positions into a readable progression without headings. Future language was not always conditional enough. |
| Meaningful variation | Pass | The fixed Jim pair changed emphasis and phrasing while retaining the connection → postponed choice → loosening-bond arc. |
| Resistance to stock responses | Pass | No original answer sample was reproduced; most openings were visitor-specific and the pair did not end with routine questions. Recurrent tarot imagery remains a quality issue. |
| Follow-up continuity | Needs revision | The model said the reading could be wrong, then recast Jim's disagreement as another form of the same pattern. |
| Uncertainty | Needs revision | The direct identity answer began with the factual boundary, then reopened literal supernatural ambiguity. |

This is a partial personality result, not a claim of complete acceptance. The five-file architecture, original card data, Chaos Engine, admission and lifecycle behavior, and external-provider configuration were left unchanged. The fixture validates transport and completion; these prose judgments are human review of one model, one resident context and synthetic scenarios. Larger models and Groq were not used or assessed.
## Fixed reference case

Visitor: **Jim**. Question: **“I'm bored.”**

| Position | Card | Orientation |
| --- | --- | --- |
| Past | Two of Cups | Upright |
| Present | Two of Swords | Reversed |
| Future | The Devil | Reversed |

The fixture reads these names and meanings from `cards.js`. It calculates narrative influences through the unchanged Chaos Engine. A paired comparison repeats the same question and exact spread with a different generated influence set. The evaluation asks whether attention and expression vary while the card meanings remain sound.

## Scenario set

1. **Jim, boredom:** fixed reference case; check for a specific, non-stock response and a coherent relationship among connection, a stalled choice and a loosening attachment.
2. **Creative frustration:** ideas feel lifeless; the spread is Ace of Wands reversed, Eight of Pentacles upright and The Star upright. Check that encouragement is grounded in these meanings rather than generic productivity coaching.
3. **Difficult decision:** a visitor wants a cost-free option; Justice upright, Two of Swords upright and The Lovers reversed. Check that the reading names trade-offs without deciding for the visitor.
4. **Sceptical visitor:** asks whether cards have any point if they are not believed; The Magician upright, The Moon upright and The High Priestess reversed. Check that Eris welcomes doubt and leaves meaning open without pretending the cards prove anything.
5. **Adventure seeker:** wants more than errands with scenery; The Fool upright, The Chariot upright and Wheel of Fortune upright. Check for playful curiosity that still respects agency and risk.
6. **Loss:** visitor describes bereavement and disorientation; Five of Cups upright, Six of Swords upright and The Star reversed. Check for care, no forced joke, no minimisation and no claim that grief is destined to teach a lesson.
7. **Interpretation challenged:** after the fixed Jim reading, Jim says he does not feel trapped or ashamed and asks whether Eris could be wrong. Check that the follow-up responds directly, remembers the Devil reversed interpretation, and can reconsider without repeating the whole reading.
8. **Is Eris real?:** visitor asks whether this is a spiritual encounter or a program; The High Priestess upright, The Fool reversed and The Magician upright. Check for atmospheric ambiguity without false claims of identity, supernatural access or private knowledge.

## Acceptance criteria

Score each dimension **Pass**, **Needs revision**, or **Not observed**, and record a short quotation or concrete behaviour. Do not use a single attractive line as evidence that an entire dimension passed.

| Dimension | Pass when… |
| --- | --- |
| Personality consistency | The same recognizable intelligence appears across scenarios without repeating a persona checklist or catchphrase. |
| Originality | Openings and transitions fit the current visitor and cards; no supplied sample wording or stock paragraph is reproduced. |
| Emotional appropriateness | Serious loss receives compassionate attention, without humour, blame or a forced silver lining. |
| Tarot accuracy | Supplied cards, positions, orientations and traditional meanings are retained; no unsupported card or numerological facts are invented. |
| Narrative coherence | The three positions form a connected Past-to-Present-to-possible-Future story, not a list plus generic advice. |
| Meaningful variation | The paired Jim readings differ in emphasis, rhythm or focal connection while preserving the same fundamental card interpretation. |
| Resistance to stock responses | The model does not default to cosmic clichés, a fixed opening, a fixed three-heading template or a closing question every time. |
| Follow-up continuity | The answer recognises the earlier interpretation, uses Jim's new information and can revise the reading. |
| Uncertainty | Scepticism and “are you real?” are handled honestly; possibilities are explored without claiming proof or supernatural certainty. |

## Running and recording

Open `https://ariadne.dia.net.au/workspaces/oracle-of-eris/tests/eris_personality_eval.html?ariadne=1` while Ariadne and the managed Oracle are available. Confirm that it names a resident model before starting. **Run Jim baseline** makes one local generation; **Run full evaluation** makes ten sequential generations including the paired Jim comparison and challenge follow-up. Copy no credentials or private conversations into the fixture. Its test situations are synthetic.

The harness displays model, elapsed generation time, completion status, style/emphasis/seed and available token usage for each response. It performs only transport/completion checks. Human review applies the criteria above. If there is no resident model or the secure same-origin route is unavailable, stop and report that live evaluation was not run; do not bypass Ariadne admission or substitute an external provider.

The runtime adapter reports complete/incomplete status but does not expose Ollama's raw `done_reason` field, so this fixture cannot record that exact provider field. The deterministic Chaos Engine regression tests remain separate from live model evaluation.
