# The Oracle of Eris · 0.1.0

A self-contained, browser-based tarot reading room. Eris treats the Rider-Waite-Smith cards as a reflective prompt, not a supernatural authority. The application has no accounts, telemetry, cloud requirement, or mandatory packages.

## Start

On Windows 11 with Python 3 available, double-click **Start Oracle.bat**. It starts a static server bound only to `127.0.0.1:8755`, verifies the server identifies itself as this project, then opens `http://127.0.0.1:8755/`. Double-click **Stop Oracle.bat** to request shutdown from this project's server using its per-run local token. Alternatively, run `python server.py` from this folder and press Ctrl+C to stop it.

Internet is only used for Google Fonts. The interface falls back to installed serif fonts when offline. The card meanings, artwork-like symbolic faces, and reading experience work without a network connection.

## Reading

Enter a name or question if you wish, shuffle, cut, choose three face-down cards, then turn each over. The positions are Past, Present, Future. Each reading uses cryptographically sourced Fisher–Yates shuffling with rejection sampling, and never repeats a card. A random orientation is assigned locally. The AI endpoint cannot influence the draw.

Offline interpretation is the default. To enable a local compatible model, open **Settings** and enter a chat-completions endpoint such as one exposed by Ollama or LM Studio, plus the model identifier if required. Endpoint and model behaviour varies; failures fall back to the offline reading. The optional API key and endpoint are stored in this browser's local storage. Avoid entering sensitive context if you do not trust the configured endpoint.

## Project files

- `index.html`, `styles.css`, `app.js` — experience and interactions
- `cards.js` — complete structured 78-card reference data
- `prompts/` — editable Eris personality and interpretation instructions
- `server.py`, `Start Oracle.bat` — local startup
- `wait_for_server.py`, `Stop Oracle.bat`, `stop_server.py` — readiness and project-owned shutdown
- `docs/ARCHITECTURE.md`, `docs/ASSET_ATTRIBUTION.md` — design notes and credits

## Known limitations

Card faces use bespoke symbolic glyph compositions rather than the full scanned Pamela Colman Smith illustrations. The first release has one spread and an intentionally compact offline synthesis. Local compatible endpoints have differing CORS and API conventions; if direct browser access is blocked by the endpoint, use offline mode. The settings prompt is editable in files, but the application UI currently loads the shipped personality and interpretation prompts from disk. An embedded browser runtime may not share the Windows host's loopback network; use a local browser on the same Windows session for visual checks if an embedded browser reports a loopback timeout.

## Privacy

Names, questions and readings remain in the current page and are not saved. AI settings persist in browser local storage. If AI is enabled, the reading text is sent to the configured endpoint on the local network; the app itself sends no analytics.
