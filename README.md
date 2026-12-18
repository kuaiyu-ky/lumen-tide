# lumen-tide

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/kuaiyu-ky/lumen-tide/rank.svg)](https://make.fun/)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/kuaiyu-ky/lumen-tide/reward.svg)](https://make.fun/)

**Lumen Tide** is a campaign duelling card game played in the browser from
static files — no build step, no network, no image or sound assets. Climb the
harbour ladder through three wardens (Mira the Tide Warden, Kael the Ember
Tyrant, Seraphel the Star Sovereign), pick a relic before the climb, and keep
your score rising across all three duels.

Every duelist carries a rotating elemental **ward**: Ember burns Thorn,
Thorn drinks Tide, Tide quenches Ember, and striking a ward with the element
that beats it deals bonus damage. Star cards stand outside the ring and
pierce shields. On top of the ring sit **32 cards** in four rarities with
burn, poison, freeze, reflect, lifesteal, discard, echo-copy and charge-up
mechanics, an **element combo** system (chain same-element cards for bonus
damage), six rule-bending **relics**, three **difficulties**, enraging
wardens at low life, a duel log, deck viewer, achievements, particle
effects, holographic tilting cards and a synthesised WebAudio soundscape
with an ambient harbour pad.

## Play

```sh
node serve.ts
# then open http://localhost:8080
```

Any static server works too, for example `python3 -m http.server -d game`.

- Mouse: click a glowing card to play it; a red edge marks a ward break.
- Keyboard: `1`–`8` play a card, `Enter` ends the turn, `D` deck viewer,
  `H` help, `M` mutes.
- Screenshot scenes: `?shot=title`, `?shot=play`, `?shot=win`, `?shot=loss`.

## Layout

- `game/` — the game itself (`index.html`, `src/cards.js`, `src/engine.js`,
  `src/render.js`, `src/audio.js`, `src/shots.js`, `src/main.js`, `src/style.css`)
- `screenshots/` — title, mid-duel, win and loss renders
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server for `game/`

Built for the best-card-game bounty on [make.fun](https://make.fun/).
