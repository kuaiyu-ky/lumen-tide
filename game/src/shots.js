// Deterministic screenshot scenes behind ?shot=title|play|win|loss. Each one
// builds a real match through the engine, then deals a fixed mid-duel state,
// so the frame is exactly what that moment of a game looks like and the same
// URL always renders the same picture.

import { cardById, seededRandom } from './cards.js';
import { createMatch } from './engine.js';

let shotUid = 9000;
function handOf(ids) {
  return ids.map((id) => ({ uid: (shotUid += 1), def: cardById(id) }));
}

function stagedMatch() {
  const match = createMatch(seededRandom(20261218));
  match.round = 4;
  match.turn = 'player';
  match.player.life = 14;
  match.player.shield = 3;
  match.player.ward = 'tide';
  match.player.energy = 4;
  match.player.energyCap = 6;
  match.player.hand = handOf(['spark-bolt', 'wave-crash', 'thornwall', 'nova-shard', 'guiding-star']);
  match.foe.life = 11;
  match.foe.shield = 2;
  match.foe.ward = 'thorn';
  match.foe.hand = handOf(['riptide', 'mist-veil', 'bramble-jab', 'eclipse']);
  match.lastPlayed = { def: cardById('cinder-fan'), by: 'player' };
  match.log = 'Cinder Fan singes Mira for 4. Her Thorn ward is open to Ember — Spark Bolt would break it for +2.';
  return match;
}

/** Set up the named scene; returns {match, screen} for main.js to render. */
export function stageShot(name) {
  if (name === 'play') return { match: stagedMatch(), screen: 'play' };
  if (name === 'win') {
    const match = stagedMatch();
    match.round = 6;
    match.player.life = 9;
    match.player.shield = 0;
    match.foe.life = 0;
    match.foe.shield = 0;
    match.over = 'player';
    match.lastPlayed = { def: cardById('starfall'), by: 'player' };
    match.log = 'Starfall ends it.';
    return { match, screen: 'win' };
  }
  if (name === 'loss') {
    const match = stagedMatch();
    match.round = 6;
    match.player.life = 0;
    match.player.shield = 0;
    match.foe.life = 13;
    match.over = 'foe';
    match.lastPlayed = { def: cardById('wave-crash'), by: 'foe' };
    match.log = 'Wave Crash ends it.';
    return { match, screen: 'loss' };
  }
  return { match: createMatch(seededRandom(20261218)), screen: 'title' };
}
