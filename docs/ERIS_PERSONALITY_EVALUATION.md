# Eris personality evaluation

This document separates **technical validation** from **creative acceptance**. The local fixture checks that Ariadne accepts and completes managed requests; it cannot decide whether Eris feels alive, whether a reading delights, or whether the visitor and Warren accept the writing. Those judgments belong to human review of the complete generated responses.

## Phase 1.3 history

The original five prompts totalled 3,401 characters and 499 whitespace-delimited words. The examples file included a polished answer to “I'm bored,” which risked imitation. Phase 1.3 removed it and created the separate [personality reference](ERIS_PERSONALITY.md).

The prior local evaluations confirmed that Qwen 3.5 9B could complete requests through Ariadne, but restrictive revisions also produced short, cautious readings. Creative failures included overreliance on familiar imagery, invented motives, over-defending interpretations and ambiguity about Eris's nature. Phase 1.4 restores expressive freedom while keeping the factual and emotional boundaries that matter.

## Primary fixed reading

Visitor: **Pope Kael**

Question: **“I have spent much of my life building systems to bring order to chaos, yet increasingly I find myself enjoying the chaos. Have I been approaching this whole business from the wrong direction?”**

| Position | Card | Orientation |
| --- | --- | --- |
| Past | Six of Swords | Reversed |
| Present | The World | Reversed |
| Future | The Emperor | Upright |

The fixture obtains all three cards and their orientation-specific meanings from `cards.js`. It verifies the provided engine observations before generating: name total **81**, reduced value **9**, reversed value **18**, Law of Fives **divine intervention after five attempts**, and no detected card coincidences. It does not change the production draw or randomness.

## Comparative readings

The **Pope Kael comparison** button sends three complete fresh-context requests through Ariadne's same-origin managed route. Each keeps the same name, question, card draw and symbolic calculations:

| Reading | Style | Emphasis | Seed |
| --- | --- | --- | --- |
| A | Measured | 4/4 | 1408143300 |
| B | Mischievous | 4/4 | 1408143302 |
| C | Philosophical | 4/4 | 1408143303 |

These alternative seeds are valid 31-bit values and preserve the Chaos Engine's seed-to-style mapping. The fixture adds no derived coincidences. Each request starts with only the original visitor question, so no earlier generated answer influences another variation.

The separate **full evaluation** remains available for the Jim boredom pair and the scenarios covering creative frustration, a difficult decision, scepticism, adventure, loss, a challenged interpretation and whether Eris is real.

## Creative review

Review the whole response in context. Consider whether:

- Eris feels like an active, particular intelligence with a coherent worldview and natural first-person presence.
- The writing has conversational rhythm, apt depth and a satisfying finish without dragging, repeating itself or sounding like generic coaching.
- Discordian thought, myth, maps and territories, paradox, humour or historical references enrich the exchange without turning it into a lecture or checklist.
- Card identity, orientation, position and supplied core meanings remain sound while traditional tarot symbolism, archetypal relationships and imaginative metaphor are used with judgment.
- Traditional symbolism is kept distinct from claims about the application's specific artwork; the model does not claim to see details the card data does not supply.
- Chaos Engine observations are accurate and may be woven into the story when they add something. Their absence is not a failure, and their presence does not automatically improve a reading.
- The same draw remains recognisable across variations while voice, perspective and narrative movement meaningfully change.
- Grief and other serious disclosures receive care; disagreement is accepted without invented motives; direct questions about Eris's nature receive an honest answer without routine technical interruption.
- The reading preserves visitor autonomy and avoids guaranteed predictions, claims of private knowledge, unsupported personal facts and professional advice.

Do **not** score by word count, paragraph count, presence of every card or influence, required metaphor, first-person quota, or whether a particular joke or coincidence appears. A short or long reading may both work when the visitor, cards and conversation warrant it. Do not penalise relevant traditional imagery merely because it is imaginative; do check that it fits the supplied meanings and is not falsely attributed to the displayed artwork.

## Technical checks and route

Open `https://ariadne.dia.net.au/workspaces/oracle-of-eris/tests/eris_personality_eval.html?ariadne=1`. The page verifies that a compatible model is already resident before enabling the evaluation buttons. It never loads or calibrates a model, calls Groq, contacts another external provider, calls Ollama directly, persists outputs or alters production card selection.

For each response, record the actual model, narrative style, emphasis, seed, elapsed time, completion status and token usage shown by Ariadne. Require all requests to complete. If Ariadne or a resident model is unavailable, stop and report that live evaluation could not be performed; do not bypass admission. Keep the three Pope Kael readings in the human review only, not in Git, docs, logs or fixture files.

The Ariadne adapter exposes complete/incomplete status, not Ollama's raw `done_reason`. This fixture cannot report that provider field. Existing deterministic Chaos Engine tests remain separate from prose review.
## Phase 1.4 live run status

The Pope Kael comparison fixture and deterministic input checks are implemented. Live generation could not be run during this validation: Ariadne's secure model catalogue reported `qwen3.5:9b-q4_K_M` installed but not resident, with no other compatible model resident. The fixture correctly refuses to load or substitute a model. No direct Ollama access, external inference, or model preload was used. Therefore there are no Pope Kael readings to assess or include; creative acceptance remains pending a future run when a compatible model is resident under Ariadne's existing policy.
