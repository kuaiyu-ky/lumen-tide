// The card library of Lumen Tide: four elements, one advantage ring, 46 cards,
// six relics and a three-warden campaign ladder. Ember burns Thorn, Thorn
// drinks Tide, Tide quenches Ember; Star stands outside the ring and pierces
// shields. Status effects (burn, poison, freeze, reflect, charge) ride on
// top of the ward ring so every turn asks two questions at once.

export const ELEMENTS = {
  ember: { id: 'ember', name: 'Ember', glyph: '▲', beats: 'thorn', colour: '#ff7a3c', deep: '#7a2408' },
  tide: { id: 'tide', name: 'Tide', glyph: '●', beats: 'ember', colour: '#35c4e8', deep: '#0a3d5c' },
  thorn: { id: 'thorn', name: 'Thorn', glyph: '◆', beats: 'tide', colour: '#5fd97a', deep: '#14532a' },
  star: { id: 'star', name: 'Star', glyph: '★', beats: null, colour: '#ffd94d', deep: '#6b4e00' },
};

export const WARD_RING = ['ember', 'tide', 'thorn'];

/** True when an attack of `attackElement` strikes a ward it beats: +2 damage. */
export function beatsWard(attackElement, wardElement) {
  return ELEMENTS[attackElement]?.beats === wardElement;
}

// kind: strike | guard | mend | trick. rarity: common | rare | epic | legend.
// Extra fields: shield, heal, draw, energy, drain, pierce, burn (ticks at
// foe turn start), poison (stacking tick), freeze (extra energy loss),
// reflect (bounce damage back), lifesteal, discardFoe, copyLast, charge
// (next strike +power), cleanse.
export const CARD_LIBRARY = [
  // ---- Ember: fire, burn, burst ----
  { id: 'ember-imp', name: 'Ember Imp', element: 'ember', cost: 0, kind: 'strike', power: 2, rarity: 'common',
    text: 'Deal 2 damage.', flavour: 'Small. Loud. On fire.' },
  { id: 'spark-bolt', name: 'Spark Bolt', element: 'ember', cost: 1, kind: 'strike', power: 3, rarity: 'common',
    text: 'Deal 3 damage.', flavour: 'A coal that learned to fly.' },
  { id: 'cinder-fan', name: 'Cinder Fan', element: 'ember', cost: 2, kind: 'strike', power: 4, draw: 1, rarity: 'common',
    text: 'Deal 4 damage. Draw a card.', flavour: 'Every ember wants an audience.' },
  { id: 'ashen-aegis', name: 'Ashen Aegis', element: 'ember', cost: 1, kind: 'guard', power: 4, rarity: 'common',
    text: 'Gain 4 shield.', flavour: 'Warmth, held at arm’s length.' },
  { id: 'wildfire', name: 'Wildfire', element: 'ember', cost: 2, kind: 'strike', power: 2, burn: 2, rarity: 'rare',
    text: 'Deal 2 damage. Foe burns 2 at turn start (2 turns).', flavour: 'It does not ask permission.' },
  { id: 'magma-heart', name: 'Magma Heart', element: 'ember', cost: 2, kind: 'trick', power: 0, charge: 4, shield: 3, rarity: 'rare',
    text: 'Gain 3 shield. Your next strike deals +4.', flavour: 'Pressure, patiently kept.' },
  { id: 'pyre-lance', name: 'Pyre Lance', element: 'ember', cost: 3, kind: 'strike', power: 7, rarity: 'rare',
    text: 'Deal 7 damage.', flavour: 'The lighthouse strikes back.' },
  { id: 'phoenix-dawn', name: 'Phoenix Dawn', element: 'ember', cost: 4, kind: 'strike', power: 6, heal: 5, burn: 1, rarity: 'legend',
    text: 'Deal 6 damage, heal 5. Foe burns 1 (2 turns).', flavour: 'Ashes are just a rumour.' },
  // ---- Tide: flow, freeze, control ----
  { id: 'riptide', name: 'Riptide', element: 'tide', cost: 1, kind: 'strike', power: 2, shield: 2, rarity: 'common',
    text: 'Deal 2 damage. Gain 2 shield.', flavour: 'The sea gives, the sea shoves.' },
  { id: 'mist-veil', name: 'Mist Veil', element: 'tide', cost: 1, kind: 'guard', power: 4, draw: 1, rarity: 'common',
    text: 'Gain 4 shield. Draw a card.', flavour: 'Hard to hit what the fog keeps.' },
  { id: 'deep-current', name: 'Deep Current', element: 'tide', cost: 0, kind: 'trick', power: 0, draw: 2, rarity: 'common',
    text: 'Draw 2 cards.', flavour: 'Below the chop, everything moves.' },
  { id: 'glacier-lock', name: 'Glacier Lock', element: 'tide', cost: 2, kind: 'strike', power: 3, freeze: 1, rarity: 'rare',
    text: 'Deal 3 damage. Freeze: foe has 2 less energy next turn.', flavour: 'Winter, delivered personally.' },
  { id: 'undertow', name: 'Undertow', element: 'tide', cost: 2, kind: 'trick', power: 0, discardFoe: 1, draw: 1, rarity: 'rare',
    text: 'Foe discards a random card. Draw a card.', flavour: 'The harbour keeps what it pulls.' },
  { id: 'wave-crash', name: 'Wave Crash', element: 'tide', cost: 3, kind: 'strike', power: 6, heal: 2, rarity: 'rare',
    text: 'Deal 6 damage. Heal 2.', flavour: 'Salt in every wound but yours.' },
  { id: 'tidal-mirror', name: 'Tidal Mirror', element: 'tide', cost: 2, kind: 'guard', power: 5, reflect: 3, rarity: 'epic',
    text: 'Gain 5 shield. Reflect the next 3 damage back.', flavour: 'Hit the sea, get wet.' },
  { id: 'leviathan', name: 'Leviathan Rise', element: 'tide', cost: 5, kind: 'strike', power: 10, discardFoe: 1, rarity: 'legend',
    text: 'Deal 10 damage. Foe discards a random card.', flavour: 'The deep stands up.' },
  // ---- Thorn: poison, growth, thorns ----
  { id: 'bramble-jab', name: 'Bramble Jab', element: 'thorn', cost: 1, kind: 'strike', power: 3, rarity: 'common',
    text: 'Deal 3 damage.', flavour: 'The hedge has opinions.' },
  { id: 'venom-spore', name: 'Venom Spore', element: 'thorn', cost: 1, kind: 'strike', power: 1, poison: 2, rarity: 'rare',
    text: 'Deal 1 damage. Poison 2 (ticks each foe turn, stacks).', flavour: 'Breathe deep. Regret it.' },
  { id: 'briar-snare', name: 'Briar Snare', element: 'thorn', cost: 2, kind: 'strike', power: 3, drain: 1, rarity: 'common',
    text: 'Deal 3 damage. Foe has 1 less energy next turn.', flavour: 'Struggle, and it tightens.' },
  { id: 'verdant-bloom', name: 'Verdant Bloom', element: 'thorn', cost: 2, kind: 'mend', power: 5, rarity: 'common',
    text: 'Heal 5.', flavour: 'It flowers where the light fell.' },
  { id: 'thornwall', name: 'Thornwall', element: 'thorn', cost: 2, kind: 'guard', power: 7, rarity: 'rare',
    text: 'Gain 7 shield.', flavour: 'A garden, weaponised.' },
  { id: 'bloodbriar', name: 'Bloodbriar', element: 'thorn', cost: 3, kind: 'strike', power: 5, lifesteal: true, rarity: 'epic',
    text: 'Deal 5 damage. Heal for the damage dealt.', flavour: 'It drinks from both of you. Mostly them.' },
  { id: 'ancient-oak', name: 'Ancient Oak', element: 'thorn', cost: 3, kind: 'guard', power: 8, heal: 3, cleanse: true, rarity: 'epic',
    text: 'Gain 8 shield, heal 3, cleanse your statuses.', flavour: 'Older than the harbour. Calmer, too.' },
  { id: 'worldtree', name: 'Worldtree Wrath', element: 'thorn', cost: 5, kind: 'strike', power: 8, poison: 3, heal: 4, rarity: 'legend',
    text: 'Deal 8 damage, heal 4. Poison 3.', flavour: 'Roots remember every insult.' },
  // ---- Star: pierce, echo, fate ----
  { id: 'guiding-star', name: 'Guiding Star', element: 'star', cost: 0, kind: 'trick', power: 0, energy: 2, rarity: 'common',
    text: 'Gain 2 energy this turn.', flavour: 'Sailors swear by it. So do duelists.' },
  { id: 'lumen-surge', name: 'Lumen Surge', element: 'star', cost: 1, kind: 'trick', power: 0, draw: 1, energy: 1, rarity: 'common',
    text: 'Draw a card. Gain 1 energy.', flavour: 'The lamp flares; so do you.' },
  { id: 'nova-shard', name: 'Nova Shard', element: 'star', cost: 2, kind: 'strike', power: 4, pierce: true, rarity: 'rare',
    text: 'Deal 4 damage through shield.', flavour: 'A splinter of a dead sun.' },
  { id: 'astral-aegis', name: 'Astral Aegis', element: 'star', cost: 2, kind: 'guard', power: 5, heal: 2, rarity: 'rare',
    text: 'Gain 5 shield. Heal 2.', flavour: 'Borrowed light, returned later.' },
  { id: 'eclipse', name: 'Eclipse', element: 'star', cost: 3, kind: 'strike', power: 4, heal: 4, rarity: 'rare',
    text: 'Deal 4 damage. Heal 4.', flavour: 'For one breath, the tide forgets.' },
  { id: 'echo-of-dawn', name: 'Echo of Dawn', element: 'star', cost: 2, kind: 'trick', power: 0, copyLast: true, rarity: 'epic',
    text: 'Replay the last card played, free.', flavour: 'Yesterday, again, louder.' },
  { id: 'starfall', name: 'Starfall', element: 'star', cost: 4, kind: 'strike', power: 9, rarity: 'epic',
    text: 'Deal 9 damage.', flavour: 'Make a wish. Duck.' },
  { id: 'supernova', name: 'Supernova', element: 'star', cost: 6, kind: 'strike', power: 13, pierce: true, rarity: 'legend',
    text: 'Deal 13 damage through shield.', flavour: 'The sky ends the argument.' },

  // ---- Allies: summoned minions that hold the board and strike each turn ----
  { id: 'cinder-fox', name: 'Cinder Fox', element: 'ember', cost: 1, kind: 'summon', power: 2, hp: 2, rarity: 'common', tribe: 'beast',
    text: 'Summon a 2/2 Cinder Fox. Rush: strikes at once.', flavour: 'Nine tails, all of them sparks.' },
  { id: 'flame-knight', name: 'Flame Knight', element: 'ember', cost: 3, kind: 'summon', power: 4, hp: 4, rarity: 'rare', tribe: 'knight',
    text: 'Summon a 4/4 Flame Knight.', flavour: 'His oath is written in ash.' },
  { id: 'pyre-golem', name: 'Pyre Golem', element: 'ember', cost: 4, kind: 'summon', power: 3, hp: 8, taunt: true, rarity: 'epic', tribe: 'golem',
    text: 'Summon a 3/8 Pyre Golem. Taunt: foes must strike it first.', flavour: 'A bonfire that learned to stand guard.' },
  { id: 'tide-serpent', name: 'Tide Serpent', element: 'tide', cost: 2, kind: 'summon', power: 3, hp: 3, rarity: 'common', tribe: 'beast',
    text: 'Summon a 3/3 Tide Serpent.', flavour: 'It surfaces where the current breaks.' },
  { id: 'mist-oracle', name: 'Mist Oracle', element: 'tide', cost: 2, kind: 'summon', power: 1, hp: 4, draw: 1, rarity: 'rare', tribe: 'oracle',
    text: 'Summon a 1/4 Mist Oracle. Draw a card.', flavour: 'She reads tomorrow in the fog.' },
  { id: 'frost-leviathan', name: 'Frost Leviathan', element: 'tide', cost: 5, kind: 'summon', power: 6, hp: 7, freeze: 1, rarity: 'epic', tribe: 'beast',
    text: 'Summon a 6/7 Frost Leviathan. Freeze the foe.', flavour: 'Winter has a spine.' },
  { id: 'thorn-sprite', name: 'Thorn Sprite', element: 'thorn', cost: 1, kind: 'summon', power: 2, hp: 1, poison: 1, rarity: 'common', tribe: 'sprite',
    text: 'Summon a 2/1 Thorn Sprite. Poison 1.', flavour: 'Small wings, sharp opinions.' },
  { id: 'briar-bear', name: 'Briar Bear', element: 'thorn', cost: 3, kind: 'summon', power: 4, hp: 5, taunt: true, rarity: 'rare', tribe: 'beast',
    text: 'Summon a 4/5 Briar Bear. Taunt.', flavour: 'The hedge grew teeth and a temper.' },
  { id: 'elder-treant', name: 'Elder Treant', element: 'thorn', cost: 5, kind: 'summon', power: 5, hp: 9, heal: 3, rarity: 'epic', tribe: 'golem',
    text: 'Summon a 5/9 Elder Treant. Heal 3.', flavour: 'It remembers when the harbour was a forest.' },
  { id: 'star-wisp', name: 'Star Wisp', element: 'star', cost: 1, kind: 'summon', power: 2, hp: 2, energy: 1, rarity: 'common', tribe: 'sprite',
    text: 'Summon a 2/2 Star Wisp. Gain 1 energy.', flavour: 'A fallen star, still warm.' },
  { id: 'lumen-paladin', name: 'Lumen Paladin', element: 'star', cost: 4, kind: 'summon', power: 5, hp: 5, shield: 3, rarity: 'epic', tribe: 'knight',
    text: 'Summon a 5/5 Lumen Paladin. Gain 3 shield.', flavour: 'Her lantern never gutters.' },
  { id: 'astral-dragon', name: 'Astral Dragon', element: 'star', cost: 6, kind: 'summon', power: 8, hp: 8, rarity: 'legend', tribe: 'beast',
    text: 'Summon an 8/8 Astral Dragon.', flavour: 'Constellations, given wings.' },
  // ---- New spells: board-wide and tribal payoffs ----
  { id: 'solar-flare', name: 'Solar Flare', element: 'ember', cost: 3, kind: 'strike', power: 3, aoe: 2, rarity: 'epic',
    text: 'Deal 3 damage. Deal 2 to every foe ally.', flavour: 'Noon, weaponised.' },
  { id: 'rally-banner', name: 'Rally Banner', element: 'star', cost: 2, kind: 'trick', power: 0, rally: 2, rarity: 'rare',
    text: 'Your allies gain +2 attack.', flavour: 'Every lantern turns toward it.' },
];

const CARD_BY_ID = new Map(CARD_LIBRARY.map((card) => [card.id, card]));

export function cardById(id) {
  return CARD_BY_ID.get(id);
}

// Relics: pick 1 of 3 before the campaign; each bends one rule.
export const RELICS = [
  { id: 'lantern-heart', name: 'Lantern Heart', glyph: '✦', text: '+4 max life. Heal 2 at each of your turn starts.' },
  { id: 'tideglass', name: 'Tideglass Lens', glyph: '●', text: 'Your ward breaks deal +4 instead of +2.' },
  { id: 'ember-quill', name: 'Ember Quill', glyph: '▲', text: 'Draw an extra card each turn. Combo bonus +1.' },
  { id: 'thorn-crown', name: 'Thorn Crown', glyph: '◆', text: 'Start each duel with 6 shield and Reflect 2.' },
  { id: 'star-compass', name: 'Star Compass', glyph: '★', text: '+1 energy every turn.' },
  { id: 'void-lantern', name: 'Void Lantern', glyph: '☾', text: 'Your poison and burn tick for +1.' },
];

// The campaign ladder: three wardens, each tougher and meaner.
export const WARDENS = [
  { id: 'mira', name: 'Mira', title: 'Tide Warden', glyph: '☾', element: 'tide', life: 20, ai: 1,
    intro: 'Mira keeps the harbour light. Take it from her.' },
  { id: 'kael', name: 'Kael', title: 'Ember Tyrant', glyph: '▲', element: 'ember', life: 24, ai: 2,
    intro: 'Kael burned the old lighthouse down. He kept the flame.' },
  { id: 'seraphel', name: 'Seraphel', title: 'Star Sovereign', glyph: '★', element: 'star', life: 28, ai: 3,
    intro: 'Seraphel counts the stars and finds you wanting.' },
];

export const DIFFICULTIES = [
  { id: 'easy', name: 'Easy', text: 'Wardens hold back. Learn the ring.' },
  { id: 'normal', name: 'Normal', text: 'A fair duel under the moon.' },
  { id: 'hard', name: 'Hard', text: 'Wardens hunt lethal and guard their ward.' },
];

// One shared recipe for both duelists: 30 cards across all four elements,
// cheap plays up front, status tools mid, legends to close.
const DECK_RECIPE = [
  ['ember-imp', 1], ['spark-bolt', 2], ['cinder-fan', 1], ['wildfire', 1], ['pyre-lance', 1], ['ashen-aegis', 1], ['magma-heart', 1],
  ['riptide', 2], ['mist-veil', 1], ['deep-current', 1], ['glacier-lock', 1], ['wave-crash', 1], ['undertow', 1],
  ['bramble-jab', 2], ['venom-spore', 1], ['briar-snare', 1], ['thornwall', 1], ['verdant-bloom', 1], ['bloodbriar', 1],
  ['lumen-surge', 1], ['nova-shard', 2], ['astral-aegis', 1], ['eclipse', 1], ['starfall', 1],
  ['echo-of-dawn', 1], ['phoenix-dawn', 1],
  ['cinder-fox', 1], ['tide-serpent', 1], ['thorn-sprite', 1], ['star-wisp', 1], ['flame-knight', 1], ['briar-bear', 1], ['mist-oracle', 1], ['rally-banner', 1],
];

let instanceCounter = 0;

/** A fresh shuffled deck of card instances ({uid, def}) for one duelist. */
export function buildDeck(random) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i += 1) {
      instanceCounter += 1;
      deck.push({ uid: instanceCounter, def: CARD_BY_ID.get(id) });
    }
  }
  shuffle(deck, random);
  return deck;
}

export function shuffle(cards, random) {
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/** A tiny deterministic PRNG so screenshot scenes and tests repeat exactly. */
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Keyword glossary shown as hover tooltips and in the collection.
export const KEYWORDS = {
  'Ward Break': 'Striking a ward your element beats deals bonus damage.',
  Taunt: 'Enemy allies must strike this ally before your hero.',
  Rush: 'This ally strikes the moment it is summoned.',
  Burn: 'Takes damage at turn start, through shield, for 2 turns.',
  Poison: 'Takes stacking damage every turn, through shield.',
  Freeze: 'Loses 2 energy next turn.',
  Reflect: 'Bounces the next damage back at the attacker.',
  Charge: 'Your next strike deals bonus damage.',
  Pierce: 'Damage ignores shield.',
  Combo: 'Same-element cards chained in one turn deal bonus damage.',
  Ally: 'A summoned minion. It strikes each of your turns; same-element allies grant +1 attack (tribe synergy).',
};

export const ACHIEVEMENTS = [
  { id: 'ward-break', name: 'Ward Breaker', text: 'Strike an open ward' },
  { id: 'big-hit', name: 'Tenfold', text: 'Deal 10+ in one strike' },
  { id: 'combo-3', name: 'Triple Chain', text: 'Chain 3 same-element cards' },
  { id: 'full-board', name: 'Harbour Host', text: 'Hold 4 allies at once' },
  { id: 'stage-0', name: 'Mira Falls', text: 'Defeat the Tide Warden' },
  { id: 'stage-1', name: 'Kael Falls', text: 'Defeat the Ember Tyrant' },
  { id: 'stage-2', name: 'Sovereign', text: 'Defeat Seraphel' },
  { id: 'endless-3', name: 'Deep Diver', text: 'Reach endless depth 3' },
];

export const THEMES = [
  { id: 'harbour', name: 'Harbour Night', unlock: 0 },
  { id: 'ember-dusk', name: 'Ember Dusk', unlock: 2 },
  { id: 'aurora-peak', name: 'Aurora Peak', unlock: 4 },
];

/** Build a deck from explicit card ids (draft mode). */
export function buildDeckFrom(ids, random) {
  const deck = ids.map((id) => ({ uid: (instanceCounter += 1), def: CARD_BY_ID.get(id) }));
  return shuffle(deck, random);
}

/** One draft offer: 3 cards, rarity-weighted, never three legends. */
export function draftOffer(random) {
  const pool = [];
  for (const def of CARD_LIBRARY) {
    const weight = { common: 6, rare: 4, epic: 2, legend: 1 }[def.rarity];
    for (let i = 0; i < weight; i += 1) pool.push(def);
  }
  const offer = [];
  let guard = 0;
  while (offer.length < 3 && guard < 60) {
    guard += 1;
    const def = pool[Math.floor(random() * pool.length)];
    if (!offer.includes(def)) offer.push(def);
  }
  return offer;
}

/** Endless wardens scale forever: more life, sharper AI, new names. */
export function endlessWarden(depth) {
  const base = WARDENS[depth % WARDENS.length];
  const titles = ['the Drowned', 'the Ashen', 'the Starless', 'the Returning', 'the Hollow'];
  return {
    ...base,
    name: depth < 3 ? base.name : `${base.name} ${titles[depth % titles.length]}`,
    title: `Endless Depth ${depth + 1}`,
    life: base.life + depth * 4,
    ai: Math.min(4, base.ai + Math.floor(depth / 2)),
  };
}
