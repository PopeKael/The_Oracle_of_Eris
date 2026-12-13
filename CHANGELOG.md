# Changelog

## 0.6.0 — 2026-12-13

- Added a custom antique-brass Mercury sigil as the browser favicon and multi-resolution Windows icon.
- Added a Windows notification-area launcher executable, built from the included .NET Framework Windows Forms source. Its menu opens the Oracle, stops only the standalone-owned server, or stops it and exits; duplicate launches reuse the existing tray host.
- Centralized the project server identity version and corrected shutdown verification to match the current server identity.

## 0.5.0 — 2026-12-13

- Completed the illustrated deck with 56 supplied Minor Arcana framed JPEGs, mapped one-to-one to the existing suit and rank records; the approved earthier Five fronts are used.
- Extended the Deck Gallery to all 78 cards in the requested Major Arcana and suit / element groups, ordered Ace through King. Gallery faces load lazily and open in the enlarged, reversible viewer.
- Removed symbol placeholder faces from the live card renderer. Added deterministic 78-face mapping, file-dimension, source-archive hash and orientation checks, plus an offline visual fixture covering all upright and reversed faces.
- Kept supplied archives unchanged and Git-ignored; runtime files are exact copies of the finished JPEG cards.

## 0.4.0 — 2026-12-13

- Integrated all 22 supplied framed Major Arcana JPEGs without altering their source appearance; added a central 78-card runtime asset manifest and reserved suit directories with illustrated placeholders for the 56 Minor Arcana.
- Replaced every ritual card back with the supplied Veil of Eris and preserved reversed orientation on the complete card face. Kept orientation in reading payloads and accessible card names while removing orientation and arcana labels from card faces.
- Added a dismissible enlarged card viewer and an optional, lazy-loaded Major Arcana Deck Gallery with manual 180-degree rotation; neither action starts a reading or makes an AI request.
- Retained original archives and artwork source files outside the runtime asset folders; excluded supplied ZIP archives from Git. Documented artwork provenance, source preservation and asset extension paths.
- Tuned card sizing and gallery layout for wide desktop displays while keeping smaller screens responsive.

## 0.3.0 — 2026-12-12

- Added five modular, provider-independent Eris prompt resources shared by Local AI and Groq.
- Added a local Chaos Engine for English ordinal numerology, bounded Law of Fives calculations, card coincidences and a reading-specific SHA-256 seed. Card selection and orientation remain cryptographically independent.
- Captured reading/shuffle/cut/selection/reveal timing locally, derived narrative influences, then discarded raw timing before any provider request.
- Added bounded chronological conversation history with both visitor and Oracle messages; a new draw resets the session.
- Added collapsed Behind the Veil inspection for arithmetic, coincidences, selected influence, actual provider/model and available duration/usage.
- Corrected the displayed interpreter after successful readings and offline fallback.
- Added synthetic validation without live API calls.

## Unreleased

- Added a standalone quick start, a user guide, project credits and community support links. Removed machine-specific examples from current documentation and test fixtures.
- Corrected both version checks in the standalone stop helper so a successful 0.3.0 shutdown is recognised.

- Enlarged the reading chamber and card layouts, prepared cards for portrait 9:16 artwork, improved text contrast and responsive sizing, and added keyboard-accessible card choices.
- Added a persistent interpreter panel that distinguishes selected and actual providers, configured-but-untested services, installed and resident Ariadne models, active inference and Offline fallback without preloading or probing providers.
- Kept the visitor's optional name and original question visible through the full reading and added focused status/layout regression coverage.
- Changed the soundtrack slider to a squared gain curve with a 30% default (9% gain); existing linear preferences are migrated once to preserve their actual gain.
- Added the Behind the Veil soundtrack with guarded looping playback, a 35% default, fade-in, discreet volume/mute controls, saved preferences, completed-reading ducking and lifecycle shutdown. The runtime MP3 is tracked; its WAV production master remains outside Git.
- Refined the five compact Eris prompts around wisdom, mischief, intimacy, mysticism and restraint; centred readings on one worthwhile observation and clarified playful interpretation versus supplied Chaos Engine calculations.
- Updated the personality reference and creative evaluation guidance for conversational pacing, natural conclusions and the Phase 1.5 Pope Kael comparison.
- Rebalanced the five Eris prompts for an active, distinctive voice, natural pacing, traditional tarot symbolism and optional creative use of supplied Chaos Engine influences; retained boundaries around certainty, visitor autonomy and artwork claims.
- Added a fixed Pope Kael three-style managed-local comparison and revised the evaluation guide to distinguish technical validation from human creative acceptance.

- Rebuilt the five compact Eris prompts around an original, emotionally responsive voice, connected tarot narratives, accurate use of supplied influences and follow-up continuity; removed reusable sample answers that encouraged imitation.
- Added a separate comprehensive personality reference and a secure-origin local evaluation fixture with the established Jim spread, influence variation and seven visitor situations.
- Show the selected managed model's resident context and clarify that residency does not guarantee admission readiness. Explain local admission failures concisely in the reading and retain classified Host details under Behind the Veil.
- Display the runtime context for warm models and document how Ariadne Host admission governs managed inference. Oracle does not calibrate or transition models automatically.
- Added Ariadne lifecycle navigation, ownership-aware Start/Stop/Restart behavior, managed-reading cancellation before shutdown, and resilient integrated settings access.
- Added Ariadne Workshop integration support: Ariadne-managed installed-model selection, protected local interpretation and cancellation, while preserving standalone operation and the Oracle-owned explicit Groq gateway.

- Replaced blind Groq key entry with a masked desktop field, live count, paste-to-replace, duplicate detection and explicit Save or Cancel. Open it with `Configure Groq.bat` or the existing Python command.

## 0.2.0 — 2026-12-12

- Added explicit Offline, Local AI and External AI modes; Offline remains the default.
- Added a server-side Groq gateway for `openai/gpt-oss-120b`; credentials are configured with a hidden prompt and stored outside the project and web root.
- Added explicit Groq connection testing, live configuration status, provider/model display, duration and usage reporting, readable errors and visible Offline fallback explanations.
- Documented external data transmission and own-key setup; no provider requests are made automatically.
- Removed the browser API-key setting and migration-clears any previously saved key from browser settings.
- Updated launcher identity checking and architecture/privacy documentation.
- Improved Groq authentication diagnostics and changed connection tests to check the model catalog without generating a completion.

## 0.1.0 — 2026-12-12

- First complete prototype: occult reading chamber, full 78-card deck, upright/reversed meanings, cryptographic draws, three-card Past/Present/Future selection and reveal, offline readings, optional OpenAI-compatible endpoint, settings, and Windows launcher.
- Added project architecture and attribution notes.
- Fixed the cut flow by loading `cards.js` before `app.js`; added a deck integrity error for missing card data.
- Fixed reveal-stage slots so chosen cards stay visible and clickable, use explicit Past/Present/Future positions, and clear unused choices before reveal.
- Hardened the dedicated loopback server launcher with project identity readiness checking and a project-owned shutdown script.
