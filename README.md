# lumen-tide

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/kuaiyu-ky/lumen-tide/rank.svg)](https://make.fun/)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/kuaiyu-ky/lumen-tide/reward.svg)](https://make.fun/)

**Lumen Tide** is a duelling card game against Mira, the Tide Warden, played
in the browser from static files — no build step, no network, no assets.

Both duelists start at 20 life with a 26-card deck across four elements.
Each carries a rotating elemental **ward**: Ember burns Thorn, Thorn drinks
Tide, Tide quenches Ember, and striking a ward with the element that beats
it deals +2 damage. Star cards stand outside the ring and pierce shields.
Energy grows every round, so cheap strikes early give way to finishers like
Pyre Lance and Starfall — if you held them for the right ward. Mira reads
the same ring you do: she takes lethal when she sees it, guards when hurt,
and holds her own finishers for your open ward.

## Play

```sh
node serve.ts
# then open http://localhost:8080
```

Any static server works too, for example `python3 -m http.server -d game`.

- Mouse: click a glowing card to play it; a red edge marks a ward break.
- Keyboard: `1`–`7` play a card, `Enter` ends the turn, `M` mutes.
- Screenshot scenes: `?shot=title`, `?shot=play`, `?shot=win`, `?shot=loss`.

## Layout

- `game/` — the game itself (`index.html`, `src/cards.js`, `src/engine.js`,
  `src/render.js`, `src/audio.js`, `src/shots.js`, `src/main.js`, `src/style.css`)
- `screenshots/` — title, mid-duel, win and loss renders
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server for `game/`

Built for the best-card-game bounty on [make.fun](https://make.fun/).
