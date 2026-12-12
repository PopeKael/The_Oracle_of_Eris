# Eris personality evaluation

This document separates **technical validation** from **creative acceptance**. The local fixture checks that Ariadne accepts and completes managed requests; it cannot decide whether Eris feels alive, whether a reading delights, or whether the visitor and Warren accept the writing. Those judgments belong to human review of the complete generated responses.

## Phase 1.3 history

The original five prompts totalled 3,401 characters and 499 whitespace-delimited words. The examples file included a polished answer to “I'm bored,” which risked imitation. Phase 1.3 removed it and created the separate [personality reference](ERIS_PERSONALITY.md).

The prior local evaluations confirmed that Qwen 3.5 9B could complete requests through Ariadne, but restrictive revisions also produced short, cautious readings. Creative failures included overreliance on familiar imagery, invented motives, over-defending interpretations and ambiguity about Eris's nature. Phase 1.4 restored expressive freedom; Phase 1.5 seeks more conversational restraint without imposing a response length or structure.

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
- Her wisdom, mischief, intimacy, mysticism and restraint feel like one character, not a checklist.
- The writing has conversational rhythm, apt depth and a satisfying finish without dragging, repeating itself or sounding like generic coaching.
- One central observation gives the reading direction; the other cards add support, tension or complication without turning into separate definitions.
- Metaphors, humour and philosophy have room to land without explanation, stacking or a second conclusion.
- The reading stops naturally when its insight is complete; headings, summaries and questions appear only when useful.
- Discordian thought, myth, maps and territories, paradox, humour or historical references enrich the exchange without turning it into a lecture or checklist.
- Card identity, orientation, position and supplied core meanings remain sound while traditional tarot symbolism, archetypal relationships and imaginative metaphor are used with judgment.
- Traditional symbolism is kept distinct from claims about the application's specific artwork; the model does not claim to see details the card data does not supply.
- Chaos Engine observations are accurate and may be woven into the story when they add something. Their absence is not a failure, and their presence does not automatically improve a reading.
- The same draw remains recognisable across variations while voice, perspective and narrative movement meaningfully change.
- Grief and other serious disclosures receive care; disagreement is accepted without invented motives; direct questions about Eris's nature receive an honest answer without routine technical interruption.
- The reading preserves visitor autonomy and avoids guaranteed predictions, claims of private knowledge, unsupported personal facts and professional advice.

Do **not** score by word count, paragraph count, presence of every card or influence, required metaphor, first-person quota, or whether a particular joke or coincidence appears. A short or long reading may both work when the visitor, cards and conversation warrant it. If recording observed word counts for the Phase 1.5 comparison, use them only to compare these three outputs; do not treat a target or lower count as a creative score. Do not penalise relevant traditional imagery merely because it is imaginative; do check that it fits the supplied meanings and is not falsely attributed to the displayed artwork.

## Technical checks and route

On your own Ariadne installation, open `/workspaces/oracle-of-eris/tests/eris_personality_eval.html?ariadne=1`. The page checks Ariadne's installed compatible chat models and residency, then enables the evaluation when it can select a compatible resident model or the requested installed Qwen model. It does not load, unload or calibrate a model, call Groq or another external provider, call Ollama directly, persist outputs or alter production card selection.

For each response, record the actual model, narrative style, emphasis, seed, elapsed time, completion status and token usage shown by Ariadne. Require all requests to complete. If Ariadne rejects admission, preserve and investigate its full technical diagnostic; do not bypass admission. Keep the three Pope Kael readings in the human review only, not in Git, docs, logs or fixture files.

The Ariadne adapter exposes complete/incomplete status, not Ollama's raw `done_reason`. This fixture cannot report that provider field. Existing deterministic Chaos Engine tests remain separate from prose review.

Run the focused regressions with `node --test tests/test_chaos_engine.js tests/test_personality_eval.js`.

## Phase 1.5 comparison

Repeat the existing Pope Kael three-reading fixture after the five runtime prompts are updated. Preserve its question, three cards and orientations, supplied numerical observations, emphasis and individual seeds. Use A measured, B mischievous and C philosophical through Ariadne's managed local route with `qwen3.5:9b-q4_K_M`; normal cold-model admission is allowed. Do not change the draw, provider, generation budget or resource policy.

Return the complete original outputs for human review with model, duration, token usage, style, seed, completion status and observed whitespace-delimited word count. Word counts are comparison metadata only. Keep generated readings and private evaluation output out of Git, documentation, logs and fixtures. Technical success does not constitute creative acceptance; Warren and Megan decide that after reviewing the readings.

### Phase 1.5 run status

The five runtime prompts and evaluation criteria have been updated and their deterministic regressions pass. The live comparison remains pending: on 2026-12-12, the internal browser received a Synology “page not found” response at Ariadne Workshop, and the local Ariadne and Oracle ports checked for this machine had no listeners. No readings were generated through an alternate path. Resume the comparison from the secure Workshop origin when it is serving again.
## Phase 1.4 live run status

The earlier live check found `qwen3.5:9b-q4_K_M` installed but not resident and stopped because the harness required residency. That resident-only fixture restriction is now superseded by the managed selection and admission behavior below. Creative acceptance remains pending review of the actual complete readings.

## Managed model selection and admission

The fixture reads Ariadne's `/api/oracle/models` catalogue, which contains installed compatible chat models and their current residency. It prefers a compatible resident model. If none is resident, the Pope Kael evaluation selects `qwen3.5:9b-q4_K_M` only when Ariadne lists it as installed and chat-compatible; it does not substitute an external provider or an unlisted model.

The fixture submits each reading to Ariadne's existing `/api/oracle/read` endpoint. It does not require a Home or Chat session and does not independently load, unload or calibrate models. Ariadne applies the same managed context policy used for cold model inference, then Rust Host makes the final admission decision under its existing resource safeguards and inference leases. A model being **installed** means Ariadne lists it as a usable chat model; **resident** means the runtime currently reports it loaded; **admitted** means Rust Host has accepted the specific inference request. Installation or residency alone does not prove admission.

If Rust Host rejects a request, the fixture stops and shows the complete JSON diagnostic returned by Ariadne, including its admission state and technical diagnostic when provided. Investigate that evidence without bypassing safeguards. A successful HTTP status is not sufficient for completion: the fixture requires both `complete: true` and `completion_status: "complete"`. Missing or contradictory completion evidence is marked unverified/incomplete, the returned text is preserved as such for review, and later comparison requests stop.

The browser allows up to 330 seconds for a managed request, slightly longer than Ariadne's default 300-second Oracle inference deadline so the adapter can return its own timeout diagnostic. Each Pope Kael variant starts from a fresh context containing only the original question. Preserve model, generation duration, token usage, narrative style, emphasis, seed and completion status with each response.

Generated readings and private evaluation outputs belong only in the human review and must not be committed or added to project documentation, logs or fixtures. Existing deterministic Chaos Engine tests remain separate from creative review.
