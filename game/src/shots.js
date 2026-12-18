// Deterministic screenshot scenes behind ?shot=title|play|win|loss. Each one
// builds a real match through the engine, then deals a fixed mid-campaign
// state — statuses ticking, combo live, relic equipped — so the frame is
// exactly what that moment of a game looks like, every time.

import { HERO_POWERS, RELICS, cardById, seededRandom } from './cards.js';
import { createMatch } from './engine.js';

let shotUid = 9000;
function handOf(ids) {
  return ids.map((id) => ({ uid: (shotUid += 1), def: cardById(id) }));
}

function stagedMatch() {
  const campaign = { stage: 1, difficulty: 'normal', relic: RELICS[1], heroPower: HERO_POWERS[0], score: 1240, gold: 145, elite: true };
  const match = createMatch(seededRandom(20261219), campaign);
  match.round = 6;
  match.turn = 'player';
  match.bossPhase = 'EMBER RAGE';
  match.player.life = 16;
  match.player.shield = 4;
  match.player.ward = 'tide';
  match.player.energy = 6;
  match.player.energyCap = 7;
  match.player.charge = 4;
  match.player.comboElement = 'ember';
  match.player.comboCount = 2;
  match.player.hand = handOf(['twinflame', 'fusion-nova', 'curse-cinders', 'aurora-wyrm', 'siphon-roots', 'guiding-star']);
  const ally = (id, atk, hp, extra = {}) => ({ uid: (shotUid += 1), def: cardById(id), atk, hp, maxHp: cardById(id).hp,
    taunt: !!cardById(id).taunt, sick: false, shield: cardById(id).shieldwall ?? 0, ...extra });
  match.player.board = [ally('harbor-bulwark', 1, 6), ally('flame-knight', 4, 3), ally('sporepod', 2, 2)];
  match.foe.board = [ally('pyre-golem', 3, 6), ally('powder-imp', 3, 1), ally('briar-bastion', 2, 5)];
  match.foe.life = 11;
  match.foe.shield = 2;
  match.foe.ward = 'thorn';
  match.foe.burn = 2;
  match.foe.burnTurns = 1;
  match.foe.poison = 3;
  match.foe.hand = handOf(['riptide', 'mist-veil', 'bramble-jab', 'eclipse', 'pyre-lance']);
  match.lastPlayed = { def: cardById('twin-thorns'), by: 'player' };
  match.lastDef = cardById('twin-thorns');
  match.history = [
    { def: cardById('curse-cinders'), by: 'player', round: 5 },
    { def: cardById('wave-crash'), by: 'foe', round: 5 },
    { def: cardById('magma-heart'), by: 'player', round: 6 },
    { def: cardById('twin-thorns'), by: 'player', round: 6 },
  ];
  match.stats = { played: 14, damage: 47, wardBreaks: 4, maxCombo: 3, healed: 8 };
  match.log = 'EMBER RAGE! Combo ×2 — Fusion Nova breaks the Thorn ward for 13.';
  return { match, campaign };
}

/** Set up the named scene; returns {match, screen, campaign} for main.js. */
export function stageShot(name) {
  if (name === 'play') {
    const { match, campaign } = stagedMatch();
    return { match, screen: 'play', campaign, bark: '“YES. Now it’s a duel!”' };
  }
  if (name === 'win') {
    const { match, campaign } = stagedMatch();
    match.round = 7;
    match.player.life = 12;
    match.player.shield = 3;
    match.foe.life = 0;
    match.foe.shield = 0;
    match.over = 'player';
    match.lastPlayed = { def: cardById('supernova'), by: 'player' };
    match.stats = { played: 16, damage: 58, wardBreaks: 5, maxCombo: 4, healed: 9 };
    match.log = 'Supernova ends it.';
    return { match, screen: 'win', campaign };
  }
  if (name === 'loss') {
    const { match, campaign } = stagedMatch();
    match.round = 8;
    match.player.life = 0;
    match.player.shield = 0;
    match.player.poison = 4;
    match.foe.life = 9;
    match.over = 'foe';
    match.lastPlayed = { def: cardById('phoenix-dawn'), by: 'foe' };
    match.log = 'Phoenix Dawn ends it.';
    return { match, screen: 'loss', campaign };
  }
  const campaign = { stage: 1, difficulty: 'normal', relic: null, score: 1240, gold: 145 };
  return { match: createMatch(seededRandom(20261219), campaign), screen: 'title', campaign };
}
