# Asset attribution

## Project icon · 0.6.0

- **Oracle of Eris Mercury medallion** — original project artwork created for this release in SVG and multi-resolution ICO formats. It uses the Oracle's existing Mercury sigil, mahogany and antique-brass palette; no third-party artwork or font glyph is embedded. The Windows launcher source and prebuilt executable use this ICO for the standalone notification-area icon.

## Soundtrack

- **Behind the Veil** by **The AI Whisperer** was created with [Suno](https://suno.com/) and supplied by Warren for the Oracle. The runtime track is [the MP3](../assets/audio/behind-the-veil.mp3). The WAV master stays outside the repository.

## Cards and references

## Phase 2 · The Complete Illustrated Oracle · 0.5.0

- **Major Arcana framed cards** — original artwork and card designs supplied by Warren Gerdes (Pope Kael), The AI Whisperer. The preserved source JPEGs are under `assets/source/major-arcana/framed-cards/`; runtime copies are under `assets/cards/major-arcana/`. The files are byte-for-byte copies from the supplied card archive; each is 1080 × 1920.
- **Major Arcana illustrations and prompts** — the source PNG illustrations (941 × 1672), illustration prompts, and About document are preserved under `assets/source/major-arcana/` and in the unchanged, Git-ignored source archive.
- **The Veil of Eris** — universal reversible card back supplied by Warren; the original `assets/The-Veil-of-Eris.png` is preserved unchanged. A runtime copy is at `assets/cards/card-back.png`.
- Original Major Arcana archives remain in `assets/` and are excluded from Git. Their extracted original illustrations and framed cards are preserved separately under `assets/source/major-arcana/`; the readable metadata index is `assets/source/major-arcana.json`. Do not edit supplied originals.
- **Minor Arcana framed cards** — all 56 supplied suit cards (Ace through King) are preserved unchanged in their original rank archives under `assets/` and copied byte-for-byte to `assets/cards/minor-arcana/{swords,pentacles,wands,cups}/`. Each runtime card is 1080 × 1920. The Five archive’s `Palette-study.md` identifies the earthier palette pass; its four finished Five JPEGs are the only supplied completed Five fronts and are used for the deck.
- All supplied ZIP files are retained unchanged on the workstation and excluded from Git. Three nested ZIP entries were verified byte-identical to their top-level archives and were not treated as additional artwork sets. Runtime files contain only the 78 finished framed JPEGs and universal card back; unframed illustrations, prompts, comparison pages and archives are not shipped as runtime assets.
- The deterministic visual fixture at `tests/card-artwork-fixture.html` uses the production asset manifest to inspect every card upright and reversed. The automated card-asset checks confirm a one-to-one match, suit assignment, 1080 × 1920 dimensions and byte equality with each source archive front.

## 0.1.0

- Card fronts were initially rendered from typographic symbols, antique-paper gradients, borders, and CSS ornament authored for this project; card backs were CSS ornament. This description applies to the prototype only.
- Card names and compact traditional keywords/meanings are original concise reference text written for this prototype; no guidebook excerpts are included.
- The visual/reference investigation included [TarotWhisper](https://github.com/J-York/TarotWhisper) (React/Next-style component structure and a card image directory), [tarot-card-data](https://github.com/smallcat419/tarot-card-data) (a 78-card structured dataset presented as CC0), [tarot-app](https://github.com/vshy108/tarot-app) (daily reading and journaling concept), and [tarot-mcp](https://github.com/fzlzjerry/tarot-mcp) (modular integration reference). No code or assets from these projects were copied.
- Reviewed [Luciella Scarlett's Rider-Waite Smith Tarot Cards](https://luciellaes.itch.io/rider-waite-smith-tarot-cards-cc0), a downloadable set described by its creator as CC0, with optional credit and a reminder for users to assess public-domain status in their own jurisdiction. Artwork is not bundled here in 0.1.0.

## Design

The interface uses [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) and [IM Fell English](https://fonts.google.com/specimen/IM+Fell+English) through Google Fonts, with local serif fallbacks. No font files are bundled. The [README illustration](reading-table.svg) is an original vector drawing of the Oracle’s card backs.
