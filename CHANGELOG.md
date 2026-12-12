# Changelog

## 0.1.0 — 2026-12-12

- First complete prototype: occult reading chamber, full 78-card deck, upright/reversed meanings, cryptographic draws, three-card Past/Present/Future selection and reveal, offline readings, optional OpenAI-compatible endpoint, settings, and Windows launcher.
- Added project architecture and attribution notes.
- Fixed the cut flow by loading `cards.js` before `app.js`; added a deck integrity error for missing card data.
- Fixed reveal-stage slots so chosen cards stay visible and clickable, use explicit Past/Present/Future positions, and clear unused choices before reveal.
- Hardened the dedicated loopback server launcher with project identity readiness checking and a project-owned shutdown script.
