# The Ninth Lantern

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lwadui/the-ninth-lantern/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lwadui/the-ninth-lantern/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder that runs offline in a desktop browser.
You are Wren, keeper of a drowned tower: climb twelve flooded floors on a
branching map, fight turn-based card battles against creatures with exact
intent badges, draft a deck from 30 original cards, collect relics, and
relight the ninth lantern before the Mother of Low Tide collects your light.

## Play

Serve `game/` with any static HTTP server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

- **Title:** pick Ember / Flame / Inferno and a seed (same seed, same tower).
- **Map:** 12 floors of battles, elites, events, shops, rests and chests,
  branching up to the boss.
- **Battle:** 3 Energy, draw 5, enemy intents show exact damage. Block,
  Strength, Dexterity, Vulnerable, Weak and Burn all interact; powers tick
  every turn. Click cards (or keys 1–9), click a target when asked, `E`
  ends the turn, `D` views your deck, `M` mutes the synthesized audio.
- **Build:** choose 1 of 3 cards after fights, a relic after elites, upgrade
  at rests, and spend gold in the Drowned Market.
- Records (runs, victories, best floor) persist in `localStorage`.
- `?autotest=1` plays 200 full runs per difficulty with a greedy bot and
  reports win rates; `?scene=battle|map|reward|title` arranges mid-run
  states used for the screenshots.

## Layout

- `game/index.html` + `game/style.css` — page shell and the drowned-tower look
- `game/src/data-cards.js` — the 30-card catalogue (attacks, skills, powers, curses)
- `game/src/data-enemies.js` — 10 creatures, 10 relics, 5 events
- `game/src/engine.js` — pure run/combat logic and the balance bot (no DOM)
- `game/src/render.js` — all markup, including the inline-SVG creature art
- `game/src/audio.js` — WebAudio-synthesized sound, no audio files
- `game/src/main.js` — boot, input, screen flow, autotest
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. All names, art and sounds are original.
