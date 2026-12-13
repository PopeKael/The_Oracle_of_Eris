# The Oracle of Eris · 0.6.0

![Three burgundy and gold tarot cards under an arc of stars](docs/reading-table.svg)

> *Divine guidance. Randomly generated.*

I read a story about tarot in Thailand and wondered how hard it would be to build an AI tarot reader. By the end of the day, the Goddess of Discord had her own bloody theme music.

**The Oracle of Eris** is a three-card reading room that runs on your computer. You shuffle, cut and choose the cards. Eris offers a reading. If she gets a bit carried away, ask her how she arrived at that conclusion.

## Complete illustrated deck and gallery

All 78 cards use the supplied finished 1080 × 1920 JPEG artwork: 22 Major Arcana and 14 cards in each Minor Arcana suit. The Deck Gallery groups Major Arcana, Swords / Air, Pentacles / Earth, Wands / Fire and Cups / Water; each suit follows Ace through King. Artwork loads as needed. Open any revealed or gallery card to inspect it larger and rotate the whole face by 180 degrees. Reversed orientation remains part of the draw supplied to interpretation.

The Minor Arcana Fives use the supplied earthier palette set. All original artwork archives remain unchanged under `assets/` and are excluded from Git; only the runtime card fronts and card back are included. `asset-manifest.js` maps existing card records to their image files. The offline deterministic face fixture is `tests/card-artwork-fixture.html`. See [artwork attribution](docs/ASSET_ATTRIBUTION.md).

[Download the project ZIP](https://github.com/PopeKael/The_Oracle_of_Eris/archive/refs/heads/main.zip) · [User guide](docs/USER_GUIDE.md) · [Wazza’s Garage on Discord](https://discord.gg/PFENZwaqZy)

## Your first reading

1. Install [Python 3](https://www.python.org/downloads/) with the `python` command available. Use Python 3.9 or later.
2. Extract the ZIP. On Windows, double-click **Start Oracle.bat** (or the desktop shortcut) in the extracted folder. The launcher verifies the Oracle server, opens [the reading room](http://127.0.0.1:8755/) and adds the Mercury icon to the Windows notification area. Its menu can open the page, stop the standalone Oracle server or exit and stop it. Re-launching Start Oracle opens another reading-room tab without adding a duplicate tray icon.
3. Leave **Offline** selected. A name and question are optional. Try *“What am I still doing out of habit?”*
4. Shuffle, cut and pick three cards. Turn each one over for Past, Present and Future. Open **Behind the Veil** afterwards to see the calculations and which interpreter answered.

Use **Stop standalone Oracle server** in the tray menu or double-click **Stop Oracle.bat** to stop a server started by the independent launcher. **Exit Oracle and stop server** also removes its tray icon. If Ariadne Workshop started the running Oracle, its controls manage that server; the independent launcher leaves it alone. Closing a browser tab leaves the server running. Alternatively, from the project folder run `python server.py` (or `python3 server.py`), open the reading room and press Ctrl+C in the terminal to stop it.

The browser tab displays the matching SVG favicon. `OracleTray.cs` and **Build Oracle Launcher.bat** are included to rebuild the Windows tray application with the .NET Framework 4.x compiler.

## Who reads the cards?

The browser draws from all **78 cards** and assigns orientations locally. The draw is fixed before an AI sees it. No account, model download or API key is needed for a built-in reading.

| Choose | What happens |
| --- | --- |
| **Offline** | The browser uses the built-in card meanings. No reading data goes to an AI service. |
| **Local AI** | The standalone app sends the reading to the OpenAI-compatible chat endpoint you enter. Use a trusted local endpoint to keep it on your machine. |
| **Groq** | Choose this explicitly to send your reading to an external service using your own key. [Set up Groq](docs/USER_GUIDE.md#configure-your-own-groq-key). |
| **Ariadne Workshop** | [Ariadne](https://github.com/PopeKael/Ariadne) can launch the same app and manage available local models. |

The header shows the selected interpreter and who actually answered. If AI fails, the Oracle explains the fallback. The app keeps the conversation in page memory. An AI request can include your name, question, recent conversation, cards and symbolic calculations. Browser preferences persist. Google Fonts may load when online. [Privacy and setup details](docs/USER_GUIDE.md#privacy).

## The part Eris insisted on

The [Chaos Engine](docs/CHAOS_ENGINE.md) looks for coincidences in the spread and plays with the letters of a name. Take **ERIS**. E + R + I + S gives 5 + 18 + 9 + 19 = 51. Add the digits and you get six. It took one step to get there, so naturally Eris subtracts the step. Five.

Her actual Law of Fives calculations are visible under **Behind the Veil**. If the arithmetic fails, the fifth attempt gets filed under divine intervention. You may draw your own conclusions about the rigour of the exercise.

Readings are for reflection and entertainment. You remain in charge of your decisions.

## Credits and acknowledgements

- **Warren “Wazza” Gerdes (Pope Kael)** · concept, creative direction and testing at [Garage Alchemy](https://garage.dia.net.au/).
- **Megan / ChatGPT and Codex** · AI-assisted character development, implementation and testing. [Meet Eris](docs/ERIS_PERSONALITY.md).
- **The AI Whisperer** · [*Behind the Veil*](assets/audio/behind-the-veil.mp3), created with [Suno](https://suno.com/). The speaker control adjusts or mutes the music.
- Thanks to the creators of TarotWhisper, tarot-card-data, tarot-app, tarot-mcp and Luciella Scarlett for sharing their work. [Full credits, references and typefaces](docs/ASSET_ATTRIBUTION.md).

## Join the tribe

[Wazza’s Garage on Discord](https://discord.gg/PFENZwaqZy) · [Garage Alchemy on YouTube](https://www.youtube.com/@pope_kael) · [Report a bug](https://github.com/PopeKael/The_Oracle_of_Eris/issues)

If something breaks, tell us your browser, operating system and reading mode. Use a made-up question to reproduce it. Keep keys, private readings and personal details out of public issues.

If you enjoyed the experiment, you can [buy me a coffee](https://buymeacoffee.com/warrengerdes), [join the tribe on Patreon](https://www.patreon.com/c/chanyawazza) or [tip via PayPal](https://paypal.me/WarrenGerdes). Support is entirely optional. Eris accepts no responsibility for what I build after the next coffee.

[Architecture](docs/ARCHITECTURE.md) · [Change log](CHANGELOG.md) · [Testing and contributions](CONTRIBUTING.md)

*Hail Eris.* 🍏
