// Deterministic screenshot scenes behind ?shot=title|play|win|loss. Each one
// builds a real match through the engine, then deals a fixed mid-campaign
// state — statuses ticking, combo live, relic equipped — so the frame is
// exactly what that moment of a game looks like, every time.

import { RELICS, cardById, seededRandom } from './cards.js';
import { createMatch } from './engine.js';

let shotUid = 9000;
function handOf(ids) {
  return ids.map((id) => ({ uid: (shotUid += 1), def: cardById(id) }));
}

function stagedMatch() {
  const campaign = { stage: 1, difficulty: 'normal', relic: RELICS[1], score: 640 };
  const match = createMatch(seededRandom(20261218), campaign);
  match.round = 5;
  match.turn = 'player';
  match.player.life = 17;
  match.player.shield = 4;
  match.player.ward = 'tide';
  match.player.energy = 5;
  match.player.energyCap = 7;
  match.player.charge = 4;
  match.player.comboElement = 'ember';
  match.player.comboCount = 2;
  match.player.hand = handOf(['spark-bolt', 'solar-flare', 'bloodbriar', 'astral-dragon', 'echo-of-dawn', 'guiding-star']);
  const ally = (id, atk, hp, extra = {}) => ({ uid: (shotUid += 1), def: cardById(id), atk, hp, maxHp: cardById(id).hp, taunt: !!cardById(id).taunt, sick: false, ...extra });
  match.player.board = [ally('flame-knight', 4, 3), ally('briar-bear', 4, 5), ally('star-wisp', 2, 2)];
  match.foe.board = [ally('pyre-golem', 3, 6), ally('tide-serpent', 3, 2), ally('thorn-sprite', 2, 1)];
  match.foe.life = 13;
  match.foe.shield = 2;
  match.foe.ward = 'thorn';
  match.foe.burn = 2;
  match.foe.burnTurns = 1;
  match.foe.poison = 3;
  match.foe.hand = handOf(['riptide', 'mist-veil', 'bramble-jab', 'eclipse', 'pyre-lance']);
  match.lastPlayed = { def: cardById('cinder-fan'), by: 'player' };
  match.lastDef = cardById('cinder-fan');
  match.history = [
    { def: cardById('venom-spore'), by: 'player', round: 4 },
    { def: cardById('wave-crash'), by: 'foe', round: 4 },
    { def: cardById('magma-heart'), by: 'player', round: 5 },
    { def: cardById('cinder-fan'), by: 'player', round: 5 },
  ];
  match.stats = { played: 11, damage: 34, wardBreaks: 3, maxCombo: 3, healed: 6 };
  match.log = 'Combo ×2! Allies hold the board; Spark Bolt breaks the Thorn ward.';
  return { match, campaign };
}

/** Set up the named scene; returns {match, screen, campaign} for main.js. */
export function stageShot(name) {
  if (name === 'play') {
    const { match, campaign } = stagedMatch();
    return { match, screen: 'play', campaign };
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
  const campaign = { stage: 0, difficulty: 'normal', relic: null, score: 0 };
  return { match: createMatch(seededRandom(20261218), campaign), screen: 'title', campaign };
}
