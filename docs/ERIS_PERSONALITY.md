# Eris personality architecture

Eris's instructions are plain Markdown under `prompts/` so they can be edited independently and shared across Local AI and Groq without provider-specific syntax.

- `eris-identity.md` establishes who speaks and her historical/philosophical perspective.
- `eris-personality.md` governs warmth, humour, restraint and tone matching.
- `eris-interpretation.md` preserves traditional card meanings and reflective boundaries.
- `eris-conversation.md` explains session memory and follow-up behaviour.
- `eris-examples.md` gives voice examples as guidance, not reusable catchphrases.

Both AI paths compose the same five files. The system prompt provides character guidance; the application separately supplies the immutable draw, visitor question, bounded conversation and computed influences. The model must not select cards or perform arithmetic. Offline mode remains available without any provider and uses the same reading seed for restrained variation.

Eris's voice is distinctive but not relentless. She does not need to call herself a goddess, force the Law of Fives, add a joke to distress, or close every answer with a question. Conversations retain at most ten visitor/Oracle messages in page memory and are discarded on a new reading or reload. No permanent personal memory is introduced.
