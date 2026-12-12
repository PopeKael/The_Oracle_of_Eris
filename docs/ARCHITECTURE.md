# Architecture · 0.3.0

The app is plain HTML, CSS and JavaScript served by the project's Python standard-library server, bound only to `127.0.0.1:8755`. The launcher requires the `X-Oracle-Of-Eris: 0.3.0` identity header and page title before opening the HTTP URL. Project shutdown uses an authenticated loopback request and only stops the server process that created its per-run token.

`cards.js` owns the 78-card reference data, including immutable numeric ranks. The browser owns shuffle, selection and orientation using `crypto.getRandomValues`, rejection sampling and Fisher–Yates. `chaos-engine.js` has no path to the deck selection functions; it receives the completed draw only. Its SHA-256 seed is derived from reading events, local timing deltas, the supplied name/cards and independent cryptographic entropy. It selects narrative emphasis and computes bounded symbolic observations. It cannot select, substitute or orient a card.

Raw timestamps and elapsed measurements are held temporarily by `app.js`, then discarded after seed derivation. Only the numeric seed and calculated influences can be sent to Local AI or Groq. The app never describes selection speed as psychological evidence. Name values currently support English ordinal mapping only. Unknown character sets are labelled unsupported.

Five modular prompt files under `prompts/` are composed for both AI paths. Local AI posts the system prompt plus the bounded session transcript directly to the configured local OpenAI-compatible endpoint. The server composes the same prompts for Groq. Conversation history keeps at most ten chronological user/assistant messages in memory, including the original question, supplied draw and Eris's previous response. A page reload or new reading clears the session.

External AI posts to this server's `/api/interpret`; the server uses a fixed Groq URL, model and parameters and holds the API key in `%APPDATA%\Oracle of Eris\private\groq.json`, outside the served project tree. The optional numeric seed is passed using Groq's chat-completions `seed` parameter. `/api/status` returns only whether a key is configured; it never returns the key. The explicit connection test checks the authenticated models catalog and generates no completion.

If Local or External AI fails, the browser renders an Offline fallback and identifies the actual interpreter as Offline fallback. The interface displays the provider/model of the completed reading rather than the selected mode. The collapsed Behind the Veil panel contains arithmetic, detected coincidences, selected narrative influence, provider/model and available duration/usage. It does not expose credentials, raw timing or model reasoning.

No account, telemetry, cloud dependency, local model download or reading persistence is introduced. Browser storage contains only mode and local endpoint preferences. The server suppresses HTTP access logging, validates payloads, uses a fixed provider endpoint, and maps errors without returning raw provider bodies or credentials.

## Draw integrity

The app shuffles a copy of the complete deck with unbiased bounded cryptographic integers. Orientation is generated independently. The 12-card choice pool comes from that shuffle and the three user selections are taken without replacement. Only after all three reveals does the app calculate symbolic influences and send the immutable draw to interpretation.

## Extension points

Name systems are selected through the numerology descriptor in `chaos-engine.js`; new mappings should explicitly define supported characters rather than silently extending English ordinal values. Prompt modules remain provider-independent. Future spreads can provide their own labels and count while keeping card choice local.

## Ariadne Workshop integration

When served from Ariadne Workshop, the `?ariadne=1` launch marker enables an additional **Ariadne-managed local AI** mode. That mode hides standalone direct-endpoint Local AI and requests an installed compatible model from Ariadne's catalogue. The resident model is identified and preferred when available; the Oracle never downloads a model or changes Ariadne's default chat route. Each reading is sent to Ariadne's narrowly scoped `/api/oracle/read` adapter, which reads these same prompt files, checks Ollama capabilities, requests `think: false` when supported, and holds Ariadne's Rust Host inference lease around generation. The existing Rust Host admission rules remain authoritative for GPU ownership and model residency.

The Oracle's workspace-relative `/api/...` requests continue to reach its own server through Ariadne's loopback workspace proxy. Managed local interpretation uses Ariadne's same-origin API. Explicit Groq mode still reaches this project's own server-side gateway through the proxy; its private key remains in `%APPDATA%\Oracle of Eris\private\groq.json` and is not exposed to Ariadne. Offline remains available in both modes. A failed local request falls back to Offline, never to Groq.

An in-progress managed reading can be cancelled from the page. The cancellation request closes the Ollama connection; the inference-lease context releases the Host lease on completion, cancellation or timeout. Ollama's `done` and `done_reason` fields are used to report responses stopped at the output limit as incomplete. Reading data remains in the current browser session and is not written to Ariadne chat, the Knowledge Vault or a persistent history.

Ariadne verifies this project's semantic-version identity header, page title and `/api/status` contract before reuse. It launches this repository in place and never copies its source. To pick up a future independent Oracle release, update this repository normally, stop the currently managed server, then launch it again from Workshop. Keep those identity and status fields stable, or coordinate a small adapter update in Ariadne.

Integrated navigation is visible only with the `?ariadne=1` launch marker. **Return to Workshop** leaves the Oracle server running; **Exit Oracle** requests Ariadne's authenticated, ownership-checked shutdown and returns to Workshop. Leaving an active reading asks for confirmation. If Ariadne does not own the server, Exit explains that limitation and still offers a safe return. Closing an ordinary browser tab has no server lifecycle effect. Standalone pages hide these controls.

Ariadne's Workshop card exposes Start/Consult, Open, Restart and Stop according to verified state and ownership. Restart waits for authenticated shutdown and confirmed process exit before starting again. Stop and Restart cancel active managed generations and wait for their inference leases to release; they do not unload another workload's model. Unresponsive and independently running endpoints are never killed by port. The Oracle app script is passed unchanged through Ariadne's workspace proxy because the generic JavaScript URL scanner cannot parse its nested template literals; its API URLs are already relative. Settings handlers register before catalogue checks, so a failed model catalogue leaves basic controls available.
