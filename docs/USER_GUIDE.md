# Using the Oracle

[Back to the quick start](../README.md)

## Windows standalone launcher

Double-click `Start Oracle.bat` or the desktop shortcut to start or reopen the Oracle. It verifies the project identity before opening the browser and keeps one Mercury icon in the Windows notification area. Right-click the icon for **Open Oracle**, **Stop standalone Oracle server**, and **Exit Oracle and stop server**. Stopping the standalone server leaves the tray launcher available; starting or opening again uses the same tray icon. The standalone `Stop Oracle.bat` stops only servers started by this launcher and leaves the tray launcher running if present. When Ariadne Workshop owns the Oracle, use its controls to stop it; the independent launcher will not stop it. Closing a browser tab does not stop the server. Exit stops the Oracle server and removes its tray icon; close the browser tab separately.

The desktop shortcut targets `Oracle of Eris Launcher.exe` and uses `assets/oracle-of-eris.ico`; `Start Oracle.bat` opens that same launcher. The browser tab uses `assets/oracle-of-eris.svg` (with the ICO as its fallback). `OracleTray.cs` and `Build Oracle Launcher.bat` let you rebuild the tray application with the .NET Framework 4.x compiler.

## Reading and AI modes

Shuffle, cut, choose three face-down cards, and turn them over when ready. Positions are Past, Present and Future. Shuffling, selection and orientation happen locally; an AI provider cannot select or replace cards.

**Offline** is the default and uses the built-in interpretation. **Local AI** sends the supplied name, question, follow-up and drawn cards to the local OpenAI-compatible endpoint you configure in Settings. **External AI · Groq** is unavailable until you configure a key and explicitly select that mode. If either AI mode fails, the reading falls back to Offline and explains why.

Groq uses `openai/gpt-oss-120b` with temperature `0.8`, `max_completion_tokens: 1200`, `reasoning_effort: low`, and `include_reasoning: false`. The project Python server sends requests to `https://api.groq.com/openai/v1/chat/completions`; the browser never receives the key. A successful response shows the actual provider, model, elapsed time and token usage when Groq returns it. The derived reading seed is sent as Groq's optional `seed`; it does not affect the locally completed draw.

## Reading chamber and interpreter status

The header keeps the selected interpreter visible and opens the existing Settings panel when clicked. It reports the selected provider and model separately from the actual interpreter used for the latest completed response. Ariadne model installation and residency come from its managed catalogue; a resident model is not a promise of admission. The Local AI endpoint is labelled untested. You can explicitly test Groq from Settings. No model is loaded and no external request is sent just to paint the status display. During a request, the panel shows that inference is in progress; failures identify the Offline fallback.

The visitor's optional name and original question remain in a readable context panel through the card ritual and final interpretation. They stay in page memory and follow the same provider privacy rules as the reading. This version has no reading export feature.

## Soundtrack

**Behind the Veil** by **The AI Whisperer** plays continuously in the Oracle. Playback starts on page entry where the browser permits it, or on the first user interaction otherwise. It fades in, loops, and defaults to 30% slider volume. The slider uses a squared gain curve (`slider fraction²`), so 30% produces 9% audio gain. Use the speaker beside Settings to open the volume slider and mute controls. Volume and mute preferences are stored in this browser; older linear-volume preferences are converted once with a square root so their actual gain is preserved. Completed readings gently lower the music; beginning another reading restores the selected level. Leaving the Oracle stops its player. The runtime MP3 is `assets/audio/behind-the-veil.mp3`. The supplied WAV production master stays outside Git.

## Eris and the Chaos Engine

`prompts/eris-identity.md`, `eris-personality.md`, `eris-interpretation.md`, `eris-conversation.md` and `eris-examples.md` are provider-independent, separately editable runtime instructions. Local AI and Groq receive all five. The final file contains originality guidance rather than sample readings, reducing the chance that a model repeats a polished example. The full character design is documented in [ERIS_PERSONALITY.md](ERIS_PERSONALITY.md). The locally executed `chaos-engine.js` calculates English ordinal name values, bounded Law of Fives associations, card coincidences and a reproducible SHA-256 reading seed. It never chooses, replaces or orients cards. Names containing unsupported characters are shown as unsupported rather than assigned English values.

The browser records reading, shuffle, cut, selection and reveal timing only in page memory. After deriving the seed and symbolic influences, it discards the raw timestamps and elapsed values. Only the seed, chosen narrative style and bounded symbolic calculations may be sent to an AI provider; raw behavioural timing is never sent or treated as psychological evidence. A new reading starts a fresh, bounded in-memory conversation. Nothing is saved as personal reading history.

After a reading, the collapsed **Behind the Veil** panel shows the arithmetic, detected coincidences, selected narrative influence and actual interpreter metadata. It never includes credentials or private model reasoning.

For repeatable local comparisons, the [evaluation guide](ERIS_PERSONALITY_EVALUATION.md) describes the Workshop-only fixture. Ariadne can admit a compatible installed model even if it is not currently resident. The fixture keeps technical checks separate from creative review and never calls Groq.

## Configure your own Groq key

1. Create an API key in your own [Groq account](https://console.groq.com/keys). Usage and any charges are governed by your account and Groq's current terms.
2. Double-click **Configure Groq.bat** or run `python configure_groq_key.py` from this folder. The window requires Python with Tcl/Tk. Each character appears as `*` with a live count. **Paste from Clipboard** and Ctrl+V replace the whole field. Save is disabled for empty input, whitespace, invalid prefixes and repeated keys. Cancel or close the window to leave the existing file untouched. **Save** writes the key to `%APPDATA%\Oracle of Eris\private\groq.json`, outside the project and Git. Only the separate connection test checks whether Groq accepts it.
3. Reload the Oracle page. The server reads the private configuration for each request. Open Settings; Groq should show as configured and the external option will become available.
4. Select **External AI · Groq** to enable it for readings. **Test Groq connection** checks authentication and model availability using Groq's model catalog; it does not generate a completion. The app never tests automatically.

The Oracle uses exactly one Groq key from this file. To replace an invalid or revoked key, run the setup script again; it atomically replaces the saved value. To remove the key, stop the Oracle server and delete `%APPDATA%\Oracle of Eris\private\groq.json`. Do not paste the key into chat, project files, command-line arguments or browser settings. Keep Windows account access protected.

External readings transmit the supplied question, optional name, follow-up context and the three drawn cards, including their orientation and reference meanings, to Groq. Local AI sends those reading details only to the endpoint you configure. Use Offline if you do not want reading content sent to an AI service.

## Project files

- `index.html`, `styles.css`, `app.js`, `soundtrack.js`, `chaos-engine.js` — interface, session, soundtrack and local symbolic calculations
- `assets/audio/behind-the-veil.mp3` — runtime soundtrack; WAV production master remains outside Git
- `cards.js` — structured 78-card reference data
- `prompts/` — modular, editable, provider-independent Eris instructions
- `server.py`, `configure_groq_key.py`, `Configure Groq.bat` — loopback server and private credential setup
- `Start Oracle.bat`, `Stop Oracle.bat`, `wait_for_server.py`, `stop_server.py` — project-owned lifecycle
- `docs/ARCHITECTURE.md`, `docs/ASSET_ATTRIBUTION.md` — design notes and credits

## Privacy

Soundtrack volume and mute are local browser preferences; they do not leave this computer.

Names, questions and readings are not saved by the app. Mode and local endpoint preferences are stored in browser local storage; API credentials are not. The server suppresses request logging and never returns the key. External providers receive the supplied reading, bounded conversation and derived symbolic influences, but no raw behavioural timing. Google Fonts are an optional external font resource; installed serif fonts are used if they are unavailable.

## Ariadne Workshop
When opened from Workshop, the header also provides **Return to Workshop** (leaves the Oracle running) and **Exit Oracle** (requests a controlled Ariadne-owned shutdown). Closing a browser tab alone does not stop the app. Workshop offers Open, Restart and Stop only when Ariadne positively owns the process; active managed readings are cancelled and their local inference leases are drained before shutdown. Independently launched instances remain under their own operator's control.


The Oracle can run independently as described above or be launched as a managed Workshop application from Ariadne. In Workshop, choose **Ariadne-managed local AI** to use a compatible installed model through Ariadne's normal Rust Host admission and GPU controls. The resident model is preferred; no model is downloaded and Ariadne's default chat model is not changed. The standalone custom Local AI endpoint is unavailable while integrated.

Offline remains the default. The Oracle's own Groq option is still available only after you explicitly select it; it uses the Oracle server and the same private Groq key described above. Ariadne does not receive that key. A local answer can be cancelled, and responses stopped at the model output limit are labelled incomplete. Readings remain in the browser session and are not added to Ariadne chat or the Knowledge Vault.

To update the shared installation, update this independent repository in place, stop the managed Oracle instance, then launch it again from Ariadne Workshop. Ariadne does not maintain a duplicate source copy or require a Docker deployment. Installation discovery can be configured with Ariadne's `ARIADNE_ORACLE_ROOT` setting.
