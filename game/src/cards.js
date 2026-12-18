// The card library of Lumen Tide: four elements, one advantage ring, and every
// card either duelist can draw. Ember burns Thorn, Thorn drinks Tide, Tide
// quenches Ember; Star stands outside the ring and pierces shields instead.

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

// kind: strike (damage), guard (shield), mend (heal), trick (draw/energy).
// Extra fields: shield, heal, draw, energy, drain (foe energy next turn), pierce.
export const CARD_LIBRARY = [
  { id: 'spark-bolt', name: 'Spark Bolt', element: 'ember', cost: 1, kind: 'strike', power: 3,
    text: 'Deal 3 damage.', flavour: 'A coal that learned to fly.' },
  { id: 'cinder-fan', name: 'Cinder Fan', element: 'ember', cost: 2, kind: 'strike', power: 4, draw: 1,
    text: 'Deal 4 damage. Draw a card.', flavour: 'Every ember wants an audience.' },
  { id: 'pyre-lance', name: 'Pyre Lance', element: 'ember', cost: 3, kind: 'strike', power: 7,
    text: 'Deal 7 damage.', flavour: 'The lighthouse strikes back.' },
  { id: 'ashen-aegis', name: 'Ashen Aegis', element: 'ember', cost: 1, kind: 'guard', power: 4,
    text: 'Gain 4 shield.', flavour: 'Warmth, held at arm\u2019s length.' },
  { id: 'riptide', name: 'Riptide', element: 'tide', cost: 1, kind: 'strike', power: 2, shield: 2,
    text: 'Deal 2 damage. Gain 2 shield.', flavour: 'The sea gives, the sea shoves.' },
  { id: 'wave-crash', name: 'Wave Crash', element: 'tide', cost: 3, kind: 'strike', power: 6, heal: 2,
    text: 'Deal 6 damage. Heal 2.', flavour: 'Salt in every wound but yours.' },
  { id: 'mist-veil', name: 'Mist Veil', element: 'tide', cost: 1, kind: 'guard', power: 4, draw: 1,
    text: 'Gain 4 shield. Draw a card.', flavour: 'Hard to hit what the fog keeps.' },
  { id: 'deep-current', name: 'Deep Current', element: 'tide', cost: 0, kind: 'trick', power: 0, draw: 2,
    text: 'Draw 2 cards.', flavour: 'Below the chop, everything moves.' },
  { id: 'bramble-jab', name: 'Bramble Jab', element: 'thorn', cost: 1, kind: 'strike', power: 3,
    text: 'Deal 3 damage.', flavour: 'The hedge has opinions.' },
  { id: 'briar-snare', name: 'Briar Snare', element: 'thorn', cost: 2, kind: 'strike', power: 3, drain: 1,
    text: 'Deal 3 damage. Foe has 1 less energy next turn.', flavour: 'Struggle, and it tightens.' },
  { id: 'thornwall', name: 'Thornwall', element: 'thorn', cost: 2, kind: 'guard', power: 7,
    text: 'Gain 7 shield.', flavour: 'A garden, weaponised.' },
  { id: 'verdant-bloom', name: 'Verdant Bloom', element: 'thorn', cost: 2, kind: 'mend', power: 5,
    text: 'Heal 5.', flavour: 'It flowers where the light fell.' },
  { id: 'nova-shard', name: 'Nova Shard', element: 'star', cost: 2, kind: 'strike', power: 4, pierce: true,
    text: 'Deal 4 damage through shield.', flavour: 'A splinter of a dead sun.' },
  { id: 'starfall', name: 'Starfall', element: 'star', cost: 4, kind: 'strike', power: 9,
    text: 'Deal 9 damage.', flavour: 'Make a wish. Duck.' },
  { id: 'astral-aegis', name: 'Astral Aegis', element: 'star', cost: 2, kind: 'guard', power: 5, heal: 2,
    text: 'Gain 5 shield. Heal 2.', flavour: 'Borrowed light, returned later.' },
  { id: 'eclipse', name: 'Eclipse', element: 'star', cost: 3, kind: 'strike', power: 4, heal: 4,
    text: 'Deal 4 damage. Heal 4.', flavour: 'For one breath, the tide forgets.' },
  { id: 'guiding-star', name: 'Guiding Star', element: 'star', cost: 0, kind: 'trick', power: 0, energy: 2,
    text: 'Gain 2 energy this turn.', flavour: 'Sailors swear by it. So do duelists.' },
  { id: 'lumen-surge', name: 'Lumen Surge', element: 'star', cost: 1, kind: 'trick', power: 0, draw: 1, energy: 1,
    text: 'Draw a card. Gain 1 energy.', flavour: 'The lamp flares; so do you.' },
];

const CARD_BY_ID = new Map(CARD_LIBRARY.map((card) => [card.id, card]));

export function cardById(id) {
  return CARD_BY_ID.get(id);
}

// One shared recipe for both duelists: 26 cards, cheap strikes up front,
// two finishers, enough draw that hands rarely stall.
const DECK_RECIPE = [
  ['spark-bolt', 2], ['cinder-fan', 2], ['pyre-lance', 1], ['ashen-aegis', 1],
  ['riptide', 2], ['wave-crash', 1], ['mist-veil', 2], ['deep-current', 1],
  ['bramble-jab', 2], ['briar-snare', 1], ['thornwall', 1], ['verdant-bloom', 1],
  ['nova-shard', 2], ['starfall', 1], ['astral-aegis', 1], ['eclipse', 1],
  ['guiding-star', 1], ['lumen-surge', 2],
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
