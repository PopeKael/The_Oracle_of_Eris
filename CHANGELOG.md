# Changelog

## Unreleased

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
