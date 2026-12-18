// Match rules for Lumen Tide: two duelists at 20 life, energy that grows each
// round, a rotating elemental ward on each side, and an AI that reads the
// same ward ring the player does. Pure state transitions; rendering lives in
// render.js and turn timing in main.js.

import { WARD_RING, beatsWard, buildDeck, shuffle } from './cards.js';

export const MAX_LIFE = 20;
export const MAX_SHIELD = 12;
export const HAND_LIMIT = 7;
export const ADVANTAGE_BONUS = 2;

function makeDuelist(name, title, random) {
  return {
    name,
    title,
    life: MAX_LIFE,
    shield: 0,
    energy: 0,
    energyCap: 3,
    drained: 0,
    ward: 'tide',
    deck: buildDeck(random),
    hand: [],
    discard: [],
  };
}

/** A fresh match. `random` is injectable so screenshot scenes are exact. */
export function createMatch(random = Math.random) {
  const match = {
    random,
    round: 1,
    turn: 'player',
    over: null, // 'player' | 'foe' once someone falls
    lastPlayed: null, // {def, by}
    log: 'The tide is lit. Your move, Keeper.',
    player: makeDuelist('You', 'Lumen Keeper', random),
    foe: makeDuelist('Mira', 'Tide Warden', random),
  };
  match.foe.ward = 'thorn';
  drawCards(match, match.player, 5);
  drawCards(match, match.foe, 5);
  beginTurn(match, 'player', { opening: true });
  return match;
}

export function other(match, side) {
  return side === 'player' ? match.foe : match.player;
}

export function drawCards(match, duelist, count) {
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (duelist.hand.length >= HAND_LIMIT) break;
    if (duelist.deck.length === 0) {
      if (duelist.discard.length === 0) break;
      duelist.deck = shuffle(duelist.discard.splice(0), match.random);
    }
    duelist.hand.push(duelist.deck.pop());
    drawn += 1;
  }
  return drawn;
}

/** Damage a strike would deal right now, ward advantage included. */
export function strikeDamage(def, defender) {
  if (def.kind !== 'strike') return 0;
  return def.power + (beatsWard(def.element, defender.ward) ? ADVANTAGE_BONUS : 0);
}

export function canAfford(duelist, def) {
  return def.cost <= duelist.energy;
}

/**
 * Play `card` (an instance in the duelist's hand) for `side`.
 * Returns an event list the UI animates: damage, shield, heal, draw, energy.
 */
export function playCard(match, side, card) {
  const actor = match[side];
  const defender = other(match, side);
  const def = card.def;
  const events = [];
  if (match.over || !canAfford(actor, def)) return events;
  const index = actor.hand.indexOf(card);
  if (index < 0) return events;
  actor.hand.splice(index, 1);
  actor.energy -= def.cost;
  actor.discard.push(card);
  match.lastPlayed = { def, by: side };

  if (def.kind === 'strike') {
    const raw = strikeDamage(def, defender);
    const advantage = beatsWard(def.element, defender.ward);
    let through = raw;
    if (!def.pierce && defender.shield > 0) {
      const absorbed = Math.min(defender.shield, raw);
      defender.shield -= absorbed;
      through = raw - absorbed;
      if (absorbed > 0) events.push({ type: 'absorb', side: side === 'player' ? 'foe' : 'player', amount: absorbed });
    }
    defender.life = Math.max(0, defender.life - through);
    events.push({ type: 'damage', side: side === 'player' ? 'foe' : 'player', amount: through, raw, advantage, pierce: !!def.pierce });
  }
  const shieldGain = def.kind === 'guard' ? def.power : (def.shield ?? 0);
  if (shieldGain > 0) {
    const before = actor.shield;
    actor.shield = Math.min(MAX_SHIELD, actor.shield + shieldGain);
    events.push({ type: 'shield', side, amount: actor.shield - before });
  }
  const healGain = def.kind === 'mend' ? def.power : (def.heal ?? 0);
  if (healGain > 0) {
    const before = actor.life;
    actor.life = Math.min(MAX_LIFE, actor.life + healGain);
    events.push({ type: 'heal', side, amount: actor.life - before });
  }
  if (def.draw) {
    const drawn = drawCards(match, actor, def.draw);
    if (drawn > 0) events.push({ type: 'draw', side, amount: drawn });
  }
  if (def.energy) {
    actor.energy += def.energy;
    events.push({ type: 'energy', side, amount: def.energy });
  }
  if (def.drain) {
    defender.drained += def.drain;
    events.push({ type: 'drain', side: side === 'player' ? 'foe' : 'player', amount: def.drain });
  }
  if (defender.life <= 0) match.over = side;
  return events;
}

/** Start `side`'s turn: refill energy, rotate their ward, draw a card. */
export function beginTurn(match, side, { opening = false } = {}) {
  const duelist = match[side];
  match.turn = side;
  if (side === 'player' && !opening) match.round += 1;
  duelist.energyCap = Math.min(6, 2 + match.round);
  duelist.energy = Math.max(0, duelist.energyCap - duelist.drained);
  duelist.drained = 0;
  if (!opening) {
    const next = (WARD_RING.indexOf(duelist.ward) + 1) % WARD_RING.length;
    duelist.ward = WARD_RING[next];
    drawCards(match, duelist, 1);
  }
}

/** How much the AI values playing `def` right now; higher plays first. */
export function aiCardScore(match, def) {
  const foe = match.foe;
  const player = match.player;
  let score = 0;
  if (def.kind === 'strike') {
    const damage = strikeDamage(def, player);
    const through = def.pierce ? damage : Math.max(0, damage - player.shield);
    score += damage * 2 + through * 2;
    if (through >= player.life) score += 100; // lethal: always take it
    if (beatsWard(def.element, player.ward)) score += 3; // strike the open ward
  }
  const shieldGain = def.kind === 'guard' ? def.power : (def.shield ?? 0);
  if (shieldGain) score += shieldGain * (foe.life <= 10 ? 1.6 : 0.9);
  const healGain = def.kind === 'mend' ? def.power : (def.heal ?? 0);
  if (healGain) score += Math.min(healGain, MAX_LIFE - foe.life) * (foe.life <= 10 ? 2.2 : 0.7);
  if (def.draw) score += def.draw * 2.5;
  if (def.energy) score += def.energy * 2;
  if (def.drain) score += 3;
  // Hold expensive finishers for a ward they beat, unless the game is late.
  if (def.cost >= 3 && def.kind === 'strike' && !beatsWard(def.element, player.ward) && match.round < 4) score -= 4;
  return score - def.cost * 0.4;
}

/** The AI's next play, or null when Mira is done for the turn. */
export function aiNextPlay(match) {
  const playable = match.foe.hand.filter((card) => canAfford(match.foe, card.def));
  if (playable.length === 0) return null;
  playable.sort((a, b) => aiCardScore(match, b.def) - aiCardScore(match, a.def));
  const best = playable[0];
  // Passing with a full hand wastes cards; otherwise keep some mystery.
  if (aiCardScore(match, best.def) < 1 && match.foe.hand.length < HAND_LIMIT) return null;
  return best;
}
