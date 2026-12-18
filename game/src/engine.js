// Match rules for Lumen Tide: a rotating elemental ward on each side, status
// effects that tick at turn start, element combos, a charge-up strike bonus,
// relics that bend one rule, and an AI that scales with warden and difficulty.
// Pure state transitions; rendering lives in render.js, timing in main.js.

import { CURSE_CARD, WARD_RING, WARDENS, beatsWard, buildDeck, buildDeckFrom, cardById, endlessWarden, shuffle } from './cards.js';

export const MAX_LIFE = 20;
export const MAX_SHIELD = 14;
export const HAND_LIMIT = 8;
export const BOARD_LIMIT = 5;
export const ADVANTAGE_BONUS = 2;

function makeDuelist(name, title, glyph, element, maxLife, random) {
  return {
    name, title, glyph, element,
    life: maxLife, maxLife,
    shield: 0, energy: 0, energyCap: 3, drained: 0, frozen: 0,
    ward: 'tide',
    burn: 0, burnTurns: 0, poison: 0, reflect: 0, charge: 0,
    comboElement: null, comboCount: 0,
    deck: buildDeck(random), hand: [], discard: [], board: [],
  };
}

/**
 * A fresh duel. opts: {stage (0..2), difficulty, relic, score, random}.
 * The foe is the stage warden; the player carries relic + campaign score.
 */
export function createMatch(random = Math.random, opts = {}) {
  const stage = opts.stage ?? 0;
  const depth = opts.depth ?? null;
  const warden = depth === null ? WARDENS[stage] : endlessWarden(depth);
  const relic = opts.relic ?? null;
  const playerLife = MAX_LIFE + (relic?.id === 'lantern-heart' ? 4 : 0) + (opts.bonusLife ?? 0);
  const foeLife = warden.life + (opts.elite ? 6 : 0);
  const match = {
    random,
    stage,
    depth,
    warden,
    mode: opts.mode ?? 'campaign',
    difficulty: opts.difficulty ?? 'normal',
    relic,
    heroPower: opts.heroPower ?? null,
    heroPowerUsed: false,
    elite: !!opts.elite,
    blessing: !!opts.blessing,
    foeTurns: 0,
    bossPhase: null,
    score: opts.score ?? 0,
    round: 1,
    turn: 'player',
    over: null,
    lastPlayed: null,
    lastDef: null,
    history: [],
    stats: { played: 0, damage: 0, wardBreaks: 0, maxCombo: 0, healed: 0 },
    log: `${warden.name} awaits. Your move, Keeper.`,
    player: makeDuelist('You', 'Lumen Keeper', '✦', 'star', playerLife, random),
    foe: makeDuelist(warden.name, warden.title, warden.glyph, warden.element, foeLife, random),
  };
  match.foe.ward = 'thorn';
  if (opts.deckIds?.length) match.player.deck = buildDeckFrom(opts.deckIds, random);
  if (relic?.id === 'thorn-crown') { match.player.shield = 6; match.player.reflect = 2; }
  drawCards(match, match.player, 5);
  drawCards(match, match.foe, 5);
  beginTurn(match, 'player', { opening: true });
  return match;
}

export function other(match, side) {
  return side === 'player' ? match.foe : match.player;
}
export function sideOf(match, duelist) {
  return duelist === match.player ? 'player' : 'foe';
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

/** Ward-break bonus for `side` (Tideglass relic doubles the player's). */
export function advantageBonus(match, side) {
  return side === 'player' && match.relic?.id === 'tideglass' ? 4 : ADVANTAGE_BONUS;
}

/** Combo bonus: 2nd same-element card this turn +1, 3rd +2, capped +3. */
export function comboBonus(match, side, def) {
  const actor = match[side];
  if (actor.comboElement !== def.element) return 0;
  const base = Math.min(3, actor.comboCount);
  return base + (base > 0 && side === 'player' && match.relic?.id === 'ember-quill' ? 1 : 0);
}

/** Damage a strike would deal right now: ward, combo and charge included. */
export function strikeDamage(match, side, def) {
  if (def.kind !== 'strike') return 0;
  const defender = other(match, side);
  let dmg = def.power + comboBonus(match, side, def) + match[side].charge;
  if (def.fusion && match[side].comboElement === def.element && match[side].comboCount >= 1) dmg += def.fusion;
  if (side === 'foe' && match.warden?.id === 'kael' && match.foe.life <= match.foe.maxLife / 2) dmg += 1;
  if (beatsWard(def.element, defender.ward)) dmg += advantageBonus(match, side);
  return dmg;
}

/** True while Kael's Ember Rage boss mechanic is active. */
export function bossRaging(match) {
  return match.warden?.id === 'kael' && match.foe.life > 0 && match.foe.life <= match.foe.maxLife / 2;
}

export function canAfford(duelist, def) {
  return def.cost <= duelist.energy;
}

function hurt(match, target, amount, events, kind, pierce = false) {
  let through = amount;
  if (!pierce && target.shield > 0) {
    const absorbed = Math.min(target.shield, amount);
    target.shield -= absorbed;
    through = amount - absorbed;
    if (absorbed > 0) events.push({ type: 'absorb', side: sideOf(match, target), amount: absorbed });
  }
  target.life = Math.max(0, target.life - through);
  events.push({ type: kind, side: sideOf(match, target), amount: through });
  return through;
}

/**
 * Play `card` for `side`. Returns events the UI animates. `free` skips cost
 * (Echo of Dawn replay). Combo tracking updates on every card played.
 */
export function playCard(match, side, card, { free = false } = {}) {
  const actor = match[side];
  const defender = other(match, side);
  const def = card.def;
  const events = [];
  if (match.over || (!free && !canAfford(actor, def))) return events;
  const index = actor.hand.indexOf(card);
  if (index < 0 && !free) return events;
  if (index >= 0) actor.hand.splice(index, 1);
  if (!free) actor.energy -= def.cost;
  if (!def.copyLast) actor.discard.push(card);

  const combo = comboBonus(match, side, def);
  if (actor.comboElement === def.element) actor.comboCount += 1;
  else { actor.comboElement = def.element; actor.comboCount = 1; }
  if (side === 'player') {
    match.stats.played += 1;
    match.stats.maxCombo = Math.max(match.stats.maxCombo, actor.comboCount);
    if (combo > 0) events.push({ type: 'combo', side, amount: combo, count: actor.comboCount });
  }
  match.lastPlayed = { def, by: side };
  match.history.push({ def, by: side, round: match.round });
  if (match.history.length > 30) match.history.shift();

  if (def.copyLast) {
    const echo = match.lastDef;
    if (echo && !echo.copyLast) {
      events.push({ type: 'echo', side, amount: 0 });
      const replay = playCard(match, side, { uid: -1, def: echo }, { free: true });
      events.push(...replay);
    } else {
      events.push({ type: 'echo', side, amount: 0 });
    }
    match.lastDef = def;
    return events;
  }
  match.lastDef = def;

  if (def.kind === 'strike') {
    const advantage = beatsWard(def.element, defender.ward);
    const raw = strikeDamage(match, side, def);
    const charged = actor.charge;
    actor.charge = 0;
    const through = hurt(match, defender, raw, events, 'damage', def.pierce);
    const dmgEvent = events[events.length - 1];
    Object.assign(dmgEvent, { raw, advantage, pierce: !!def.pierce, combo, charged });
    if (side === 'player') {
      match.stats.damage += through;
      if (advantage) { match.stats.wardBreaks += 1; match.score += 25; }
      match.score += through * 10;
    }
    if (def.lifesteal && through > 0) {
      const before = actor.life;
      actor.life = Math.min(actor.maxLife, actor.life + through);
      if (actor.life > before) events.push({ type: 'heal', side, amount: actor.life - before });
    }
    if (defender.reflect > 0 && through > 0 && actor.life > 0) {
      const bounce = Math.min(defender.reflect, through);
      defender.reflect -= bounce;
      hurt(match, actor, bounce, events, 'reflect');
    }
    if (def.twin && defender.life > 0) {
      const twinAdv = beatsWard(def.element, defender.ward);
      const twinRaw = def.twin + (twinAdv ? advantageBonus(match, side) : 0);
      const twinThrough = hurt(match, defender, twinRaw, events, 'damage', def.pierce);
      Object.assign(events[events.length - 1], { raw: twinRaw, advantage: twinAdv, pierce: !!def.pierce, twin: true });
      if (side === 'player') { match.stats.damage += twinThrough; match.score += twinThrough * 10; }
      events.push({ type: 'twin', side, amount: twinThrough });
    }
    if (def.fusion && combo > 0) events.push({ type: 'fusion', side, amount: def.fusion });
  }
  if (def.kind === 'curse') {
    hurt(match, actor, 2, events, 'curseTick', true);
    events.push({ type: 'cursePlayed', side, amount: 2 });
  }
  if (def.siphon) {
    const before = actor.life;
    actor.life = Math.min(actor.maxLife, actor.life + def.siphon);
    if (actor.life > before) events.push({ type: 'heal', side, amount: actor.life - before });
    events.push({ type: 'siphon', side, amount: def.siphon });
  }
  if (def.curse) {
    for (let i = 0; i < def.curse; i += 1) {
      const at = Math.floor(match.random() * (defender.deck.length + 1));
      defender.deck.splice(at, 0, { uid: -1000 - Math.floor(match.random() * 100000), def: CURSE_CARD });
    }
    events.push({ type: 'curse', side: sideOf(match, defender), amount: def.curse });
  }
  if (def.wallAll) {
    for (const ally of actor.board) ally.shield = (ally.shield ?? 0) + def.wallAll;
    events.push({ type: 'wallAll', side, amount: def.wallAll });
  }
  if (def.kind === 'summon') {
    if (actor.board.length < BOARD_LIMIT) {
      const ally = { uid: card.uid, def, atk: def.power, hp: def.hp, maxHp: def.hp, taunt: !!def.taunt, sick: true, shield: def.shieldwall ?? 0 };
      actor.board.push(ally);
      events.push({ type: 'summon', side, amount: def.power, name: def.name });
      if (side === 'player') match.score += 15;
      if (def.id === 'cinder-fox') allyAttack(match, side, ally, events);
    } else {
      events.push({ type: 'boardFull', side, amount: 0 });
    }
  }
  if (def.aoe) {
    for (const ally of [...defender.board]) damageAlly(match, defender, ally, def.aoe, events);
    events.push({ type: 'aoe', side: sideOf(match, defender), amount: def.aoe });
  }
  if (def.rally) {
    for (const ally of actor.board) ally.atk += def.rally;
    events.push({ type: 'rally', side, amount: def.rally });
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
    actor.life = Math.min(actor.maxLife, actor.life + healGain);
    const gained = actor.life - before;
    if (gained > 0) events.push({ type: 'heal', side, amount: gained });
    if (side === 'player') match.stats.healed += gained;
  }
  if (def.reflect) { actor.reflect += def.reflect; events.push({ type: 'reflectUp', side, amount: def.reflect }); }
  if (def.charge) { actor.charge += def.charge; events.push({ type: 'charge', side, amount: def.charge }); }
  if (def.cleanse) {
    actor.burn = 0; actor.burnTurns = 0; actor.poison = 0; actor.frozen = 0; actor.drained = 0;
    events.push({ type: 'cleanse', side, amount: 0 });
  }
  const tickBoost = side === 'player' && match.relic?.id === 'void-lantern' ? 1 : 0;
  if (def.burn) {
    defender.burn = Math.max(defender.burn, def.burn + tickBoost);
    defender.burnTurns = Math.max(defender.burnTurns, 2);
    events.push({ type: 'burn', side: sideOf(match, defender), amount: defender.burn });
  }
  if (def.poison) {
    defender.poison += def.poison + tickBoost;
    events.push({ type: 'poison', side: sideOf(match, defender), amount: defender.poison });
  }
  if (def.freeze) {
    defender.frozen += def.freeze;
    events.push({ type: 'freeze', side: sideOf(match, defender), amount: def.freeze });
  }
  if (def.drain) {
    defender.drained += def.drain;
    events.push({ type: 'drain', side: sideOf(match, defender), amount: def.drain });
  }
  if (def.discardFoe && defender.hand.length > 0) {
    const i = Math.floor(match.random() * defender.hand.length);
    const [lost] = defender.hand.splice(i, 1);
    defender.discard.push(lost);
    events.push({ type: 'discard', side: sideOf(match, defender), amount: 1, name: lost.def.name });
  }
  if (def.draw) {
    const drawn = drawCards(match, actor, def.draw);
    if (drawn > 0) events.push({ type: 'draw', side, amount: drawn });
  }
  if (def.energy) {
    actor.energy += def.energy;
    events.push({ type: 'energy', side, amount: def.energy });
  }
  if (defender.life <= 0) match.over = side;
  else if (actor.life <= 0) match.over = sideOf(match, defender);
  return events;
}

/** Tribe synergy: an ally with a same-element friend strikes for +1. */
export function allyAttackValue(duelist, ally) {
  const kin = duelist.board.some((a) => a !== ally && a.def.element === ally.def.element);
  return ally.atk + (kin ? 1 : 0);
}

function damageAlly(match, owner, ally, amount, events) {
  let through = amount;
  if (ally.shield > 0) {
    const absorbed = Math.min(ally.shield, amount);
    ally.shield -= absorbed;
    through = amount - absorbed;
    if (absorbed > 0) events.push({ type: 'allyAbsorb', side: sideOf(match, owner), amount: absorbed, name: ally.def.name });
  }
  ally.hp -= through;
  events.push({ type: 'allyHit', side: sideOf(match, owner), amount: through, name: ally.def.name });
  if (ally.hp <= 0) {
    owner.board = owner.board.filter((a) => a !== ally);
    events.push({ type: 'allyDown', side: sideOf(match, owner), amount: 0, name: ally.def.name });
    if (owner === match.foe) match.score += 20;
    if (ally.def.volatile) {
      const victim = other(match, sideOf(match, owner));
      hurt(match, victim, ally.def.volatile, events, 'volatile');
      events.push({ type: 'volatile', side: sideOf(match, victim), amount: ally.def.volatile, name: ally.def.name });
      if (victim.life <= 0) match.over = sideOf(match, owner);
    }
  }
}

/** One ally strikes: taunt allies intercept, otherwise the hero takes it
 *  (ward-break bonus applies when the ally's element beats the ward). */
export function allyAttack(match, side, ally, events) {
  const actor = match[side];
  const defender = other(match, side);
  const dmg = allyAttackValue(actor, ally);
  const taunt = defender.board.find((a) => a.taunt);
  if (taunt) {
    events.push({ type: 'allyStrike', side, amount: dmg, name: ally.def.name, target: taunt.def.name });
    damageAlly(match, defender, taunt, dmg, events);
    if (ally.hp > 0) damageAlly(match, actor, ally, taunt.atk, events);
  } else {
    const advantage = beatsWard(ally.def.element, defender.ward);
    const raw = dmg + (advantage ? advantageBonus(match, side) : 0);
    const through = hurt(match, defender, raw, events, 'allyDamage');
    const ev = events[events.length - 1];
    Object.assign(ev, { raw, advantage, name: ally.def.name });
    if (side === 'player') { match.stats.damage += through; match.score += through * 10; }
  }
  if (defender.life <= 0) match.over = side;
  else if (actor.life <= 0) match.over = sideOf(match, defender);
}

/**
 * Start `side`'s turn: status ticks, energy refill, ward rotation, draw.
 * Returns tick events for animation.
 */
export function beginTurn(match, side, { opening = false } = {}) {
  const duelist = match[side];
  const events = [];
  match.turn = side;
  duelist.comboElement = null;
  duelist.comboCount = 0;
  if (side === 'player') match.heroPowerUsed = false;
  // Seraphel's Star Court: her ward also rotates at the start of your turn.
  if (side === 'player' && !opening && match.warden?.id === 'seraphel' && match.foe.life > 0) {
    const next = (WARD_RING.indexOf(match.foe.ward) + 1) % WARD_RING.length;
    match.foe.ward = WARD_RING[next];
    events.push({ type: 'boss', side: 'foe', amount: 0, name: 'Star Court: ward rotates' });
  }
  if (!opening) {
    if (duelist.burnTurns > 0 && duelist.burn > 0) {
      hurt(match, duelist, duelist.burn, events, 'burnTick', true);
      duelist.burnTurns -= 1;
      if (duelist.burnTurns === 0) duelist.burn = 0;
    }
    if (duelist.poison > 0 && duelist.life > 0) {
      hurt(match, duelist, duelist.poison, events, 'poisonTick', true);
    }
    if (duelist.life <= 0) { match.over = sideOf(match, other(match, side)); return events; }
    if (side === 'player' && match.relic?.id === 'lantern-heart' && duelist.life < duelist.maxLife) {
      const before = duelist.life;
      duelist.life = Math.min(duelist.maxLife, duelist.life + 2);
      events.push({ type: 'heal', side, amount: duelist.life - before });
    }
  }
  if (!opening && duelist.life > 0) {
    for (const ally of [...duelist.board]) {
      if (match.over) break;
      if (ally.sick) { ally.sick = false; continue; }
      allyAttack(match, side, ally, events);
    }
    if (duelist.life <= 0) { match.over = sideOf(match, other(match, side)); return events; }
    if (other(match, side).life <= 0) { match.over = side; return events; }
  }
  // Boss mechanics fire at the start of the warden's turn.
  if (side === 'foe' && !opening && duelist.life > 0) {
    match.foeTurns += 1;
    if (match.warden?.id === 'mira' && match.foeTurns % 3 === 0) {
      const before = duelist.life;
      duelist.life = Math.min(duelist.maxLife, duelist.life + 3);
      duelist.shield = Math.min(MAX_SHIELD, duelist.shield + 3);
      match.bossPhase = 'TIDE SURGE';
      events.push({ type: 'boss', side: 'foe', amount: duelist.life - before, name: 'Tide Surge: Mira heals and shields' });
      events.push({ type: 'heal', side: 'foe', amount: duelist.life - before });
    }
    if (match.warden?.id === 'seraphel' && match.foeTurns % 3 === 0 && duelist.board.length < BOARD_LIMIT) {
      const def = cardById('star-wisp');
      duelist.board.push({ uid: -5000 - match.foeTurns, def, atk: def.power, hp: def.hp, maxHp: def.hp, taunt: false, sick: true, shield: 0 });
      match.bossPhase = 'STAR COURT';
      events.push({ type: 'boss', side: 'foe', amount: 0, name: 'Star Court: a Star Wisp joins Seraphel' });
      events.push({ type: 'summon', side: 'foe', amount: def.power, name: def.name });
    }
    if (bossRaging(match)) {
      match.bossPhase = 'EMBER RAGE';
      events.push({ type: 'boss', side: 'foe', amount: 0, name: 'Ember Rage: Kael strikes harder' });
    }
  }
  if (side === 'player' && !opening) match.round += 1;
  duelist.energyCap = Math.min(7, 2 + match.round);
  let energy = duelist.energyCap - duelist.drained - duelist.frozen * 2;
  if (side === 'foe' && bossRaging(match)) energy += 1;
  if (side === 'player' && match.relic?.id === 'star-compass') energy += 1;
  if (side === 'player' && match.blessing) energy += 1;
  if (side === 'foe' && match.difficulty === 'hard') energy += 1;
  if (side === 'foe' && match.difficulty === 'easy') energy -= 1;
  duelist.energy = Math.max(0, energy);
  duelist.drained = 0;
  duelist.frozen = 0;
  if (!opening) {
    const next = (WARD_RING.indexOf(duelist.ward) + 1) % WARD_RING.length;
    duelist.ward = WARD_RING[next];
    let draws = 1;
    if (side === 'player' && match.relic?.id === 'ember-quill') draws += 1;
    drawCards(match, duelist, draws);
  }
  return events;
}

/** Use the player's hero power (once per turn, costs energy). */
export function useHeroPower(match) {
  const events = [];
  const power = match.heroPower;
  if (!power || match.over || match.turn !== 'player' || match.heroPowerUsed) return events;
  if (match.player.energy < power.cost) return events;
  match.player.energy -= power.cost;
  match.heroPowerUsed = true;
  events.push({ type: 'heroPower', side: 'player', amount: 0, name: power.name });
  if (power.id === 'lantern-flare') {
    const through = hurt(match, match.foe, 2, events, 'damage');
    match.stats.damage += through;
    match.score += through * 10;
  } else if (power.id === 'tide-mend') {
    const before = match.player.life;
    match.player.life = Math.min(match.player.maxLife, match.player.life + 3);
    events.push({ type: 'heal', side: 'player', amount: match.player.life - before });
  } else if (power.id === 'thorn-snare') {
    match.foe.poison += 1;
    match.player.shield = Math.min(MAX_SHIELD, match.player.shield + 2);
    events.push({ type: 'poison', side: 'foe', amount: match.foe.poison });
    events.push({ type: 'shield', side: 'player', amount: 2 });
  }
  if (match.foe.life <= 0) match.over = 'player';
  return events;
}

/** Score bonus when a duel ends: life kept, speed, ward breaks. */
export function duelScore(match) {
  if (match.over !== 'player') return match.score;
  return match.score + 200 + match.player.life * 15 + Math.max(0, 12 - match.round) * 20;
}

/** How much the AI values playing `def` now; scaled by warden + difficulty. */
export function aiCardScore(match, def) {
  const foe = match.foe;
  const player = match.player;
  const skill = (match.warden?.ai ?? WARDENS[match.stage].ai) + (match.difficulty === 'hard' ? 1 : match.difficulty === 'easy' ? -1 : 0);
  let score = 0;
  if (def.kind === 'strike') {
    const damage = strikeDamage(match, 'foe', def);
    const through = def.pierce ? damage : Math.max(0, damage - player.shield);
    score += damage * 2 + through * 2;
    if (through >= player.life) score += 120;
    if (beatsWard(def.element, player.ward)) score += 3 + skill;
    if (player.reflect > 0 && through > 0) score -= Math.min(player.reflect, through) * 1.5;
    if (def.lifesteal) score += Math.min(through, foe.maxLife - foe.life) * 1.4;
  }
  const shieldGain = def.kind === 'guard' ? def.power : (def.shield ?? 0);
  if (shieldGain) score += shieldGain * (foe.life <= 10 ? 1.7 : 0.9);
  const healGain = def.kind === 'mend' ? def.power : (def.heal ?? 0);
  if (healGain) score += Math.min(healGain, foe.maxLife - foe.life) * (foe.life <= 10 ? 2.2 : 0.7);
  if (def.burn) score += def.burn * 3.2;
  if (def.poison) score += def.poison * 3.6;
  if (def.freeze) score += 5;
  if (def.drain) score += 3;
  if (def.discardFoe) score += player.hand.length * 1.1;
  if (def.reflect) score += def.reflect * 1.2;
  if (def.charge) score += def.charge * 1.1;
  if (def.cleanse && (foe.poison > 0 || foe.burn > 0)) score += 6;
  if (def.copyLast) score += match.lastDef && !match.lastDef.copyLast ? 7 : -3;
  if (def.kind === 'summon') score += def.power * 1.9 + def.hp * 1.1 + (def.taunt ? 3 : 0) + foe.board.length * 0.6;
  if (def.aoe) score += player.board.length * def.aoe * 1.6;
  if (def.rally) score += foe.board.length * def.rally * 1.8;
  if (def.twin) score += def.twin * 1.8;
  if (def.siphon) score += Math.min(def.siphon, foe.maxLife - foe.life) * 1.5;
  if (def.curse) score += 5;
  if (def.shieldwall) score += def.shieldwall * 0.9;
  if (def.wallAll) score += foe.board.length * def.wallAll * 1.2;
  if (def.volatile) score += def.volatile * 1.1;
  if (def.fusion) score += foe.comboElement === def.element ? def.fusion * 1.6 : 1;
  if (def.kind === 'curse') score -= 6;
  if (def.draw) score += def.draw * 2.5;
  if (def.energy) score += def.energy * 2;
  // Combo: same element as last card this turn is free damage.
  if (foe.comboElement === def.element && def.kind === 'strike') score += 2.5;
  // Hold finishers for a ward they beat, unless late or skilled enough to bait.
  if (def.cost >= 3 && def.kind === 'strike' && !beatsWard(def.element, player.ward) && match.round < 4) score -= 4;
  // Lookahead: keep energy for a bigger ward-break next card (hard AI).
  if (skill >= 3 && def.kind !== 'strike') {
    const nextBreak = foe.hand.some((c) => c.def !== def && c.def.kind === 'strike'
      && beatsWard(c.def.element, player.ward) && c.def.cost > foe.energy - def.cost);
    if (nextBreak) score -= 3;
  }
  return score - def.cost * 0.4;
}

/** The AI's next play, or null when the warden is done for the turn. */
export function aiNextPlay(match) {
  const playable = match.foe.hand.filter((card) => canAfford(match.foe, card.def)
    && !(card.def.kind === 'summon' && match.foe.board.length >= BOARD_LIMIT)
    && !(card.def.kind === 'curse' && match.foe.hand.length < HAND_LIMIT));
  if (playable.length === 0) return null;
  playable.sort((a, b) => aiCardScore(match, b.def) - aiCardScore(match, a.def));
  const best = playable[0];
  const threshold = match.difficulty === 'easy' ? 3.5 : 1;
  if (aiCardScore(match, best.def) < threshold && match.foe.hand.length < HAND_LIMIT) return null;
  return best;
}
