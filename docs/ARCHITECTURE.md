# Architecture · 0.2.0

The app is plain HTML, CSS and JavaScript served by the project's Python standard-library server, bound only to `127.0.0.1:8755`. The launcher waits for the `X-Oracle-Of-Eris: 0.2.0` identity header and page title before opening the HTTP URL. Project shutdown uses an authenticated loopback request and only stops the server process that created its per-run token. It never kills another listener to claim the port.

`cards.js` contains the 78 card records. The browser owns shuffle, card selection, and orientation; it passes only the three selected cards to an interpreter. Offline interpretation runs in the browser. Local AI sends the request to the user-configured local compatible endpoint. External AI posts to this server's `/api/interpret`; the server uses a fixed Groq URL, model and parameters and holds the API key in `%APPDATA%\Oracle of Eris\private\groq.json`, outside the served project tree. `/api/status` returns only whether a key is configured; it never returns the key.

Groq readings run only after the user configures a key and selects External AI. The explicit connection test checks the authenticated models catalog and verifies whether the configured model is listed; it does not generate a completion. No request runs on page load. The server suppresses HTTP access logging, validates the three-card payload, uses fixed provider endpoints, and returns answer, provider/model, elapsed time and available token usage. Credentials are sent only in the server-to-Groq Authorization header. Provider errors are mapped to readable messages without returning raw response bodies or credentials.

If Local or External AI fails, the browser renders the built-in Offline reading and an explicit fallback reason. It does not silently switch to another network provider. Readings remain in page memory only; AI mode and local endpoint preferences are browser-local settings. Browser AI credentials are not stored.

## Draw integrity

The application uses `crypto.getRandomValues`, rejection sampling for unbiased bounded integers, and Fisher–Yates to shuffle a copy of the 78-card deck. It takes 12 choices from that shuffled order and reveals the visitor's three selections. Each physical card can appear only once in a reading. Orientation is generated separately. External inference receives the supplied draw and cannot choose or replace cards.

## Extension points

Spread positions are currently Past, Present, and Future; future spreads can supply their own labels and count. Card records are independent of the view. Interpretation can be extended while preserving the local draw contract. Localisation should externalize UI copy and spread labels; card content can later use language-keyed data.
