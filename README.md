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
pierce shields. On top of the ring sit **60 cards** in four rarities with
burn, poison, freeze, reflect, lifesteal, discard, echo-copy, charge-up,
Shieldwall, Siphon, Volatile deathrattles, Twin-cast, Fusion combos and
deck-clogging Curses, an **element combo** system (chain same-element cards for bonus
damage), and a **battlefield of summoned allies** — twelve minions with
attack/health, Taunt interception, Rush, tribe synergy and board-wide
spells — that strike every turn on both sides.

Each warden is a **boss** with a mechanic and a voice: Mira's Tide Surge
heals and shields her, Kael's Ember Rage ignites below half life, and
Seraphel's Star Court rotates her ward twice as fast while summoning Star
Wisps — with story beats, taunts and mid-duel dialogue throughout. Between
duels the campaign becomes a **roguelite climb**: choose shop, rest, event
or elite nodes, earn and spend gold, buy cards into your deck, gamble with
the Ember Gambler or bargain with the Drowned Shrine. Pick a **hero power**
(usable every turn) alongside your relic before the climb.

Modes: the three-warden **campaign**, a **draft mode** (build a 15-card
deck from 1-of-3 offers with a live mana curve), **endless mode** with
scaling wardens and a best-depth record, and a **daily seeded challenge**.
Around the duels: a 60-card **collection gallery** with rarity filters and
keyword glossary tooltips, six rule-bending **relics**, three **hero
powers**, three **difficulties**, enraging boss wardens with painted SVG
portraits, legend finisher cut-ins with foil shimmer, victory confetti, a
14-quest panel, a keeper **profile** with stats and run history, **settings**
(animation speed, screen shake, colourblind element icons), and persistent
meta progression — Keeper XP and levels, unlockable harbour themes — stored
locally. Animated stage backdrops (harbour waves, rising embers, aurora
ribbons), particle effects, holographic tilting cards and a synthesised
WebAudio soundscape with an ambient harbour pad finish the table.

## Play

```sh
node serve.ts
# then open http://localhost:8080
```

Any static server works too, for example `python3 -m http.server -d game`.

- Mouse: click a glowing card to play it; a red edge marks a ward break.
- Keyboard: `1`–`8` play a card, `Enter` ends the turn, `P` hero power,
  `D` deck viewer, `H` help, `M` mutes.
- Screenshot scenes: `?shot=title`, `?shot=play`, `?shot=win`, `?shot=loss`.

## Layout

- `game/` — the game itself (`index.html`, `src/cards.js`, `src/engine.js`,
  `src/render.js`, `src/audio.js`, `src/shots.js`, `src/main.js`, `src/style.css`)
- `screenshots/` — title, mid-duel, win and loss renders
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server for `game/`

Built for the best-card-game bounty on [make.fun](https://make.fun/).
