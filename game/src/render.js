// Everything the player sees: duelist bars with life and ward, both hands,
// the played-card slot, piles and energy, and the title / win / loss
// overlays. Card art is inline SVG drawn per element, so the game ships no
// image files at all.

import { ELEMENTS, WARD_RING, beatsWard } from './cards.js';
import { MAX_LIFE, canAfford, strikeDamage } from './engine.js';

const $ = (id) => document.getElementById(id);

function esc(text) {
  return String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

/** A little painted scene per element, varied by card kind. */
export function elementArt(def) {
  const el = ELEMENTS[def.element];
  const seed = [...def.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const shift = seed % 40;
  const scenes = {
    ember: `
      <circle cx="78" cy="34" r="17" fill="#ffd94d" opacity="0.9"/>
      <path d="M20 96 Q34 48 52 78 Q62 40 78 66 Q92 34 104 72 Q116 52 124 96 Z" fill="#ff7a3c"/>
      <path d="M38 96 Q50 62 64 84 Q76 56 88 82 Q100 66 108 96 Z" fill="#ffb03c"/>
      <path d="M58 96 Q68 74 78 88 Q88 72 96 96 Z" fill="#ffe9a8"/>`,
    tide: `
      <circle cx="104" cy="26" r="13" fill="#eaf7ff" opacity="0.95"/>
      <path d="M0 58 Q20 42 40 58 T80 58 T120 58 T160 58 V104 H0 Z" fill="#1d7fb8"/>
      <path d="M0 74 Q20 60 40 74 T80 74 T120 74 T160 74 V104 H0 Z" fill="#35c4e8" opacity="0.85"/>
      <path d="M0 90 Q20 78 40 90 T80 90 T120 90 T160 90 V104 H0 Z" fill="#aee9ff" opacity="0.9"/>`,
    thorn: `
      <circle cx="30" cy="28" r="12" fill="#d9ffd9" opacity="0.9"/>
      <path d="M14 104 Q30 56 58 40 Q44 70 40 104 Z" fill="#2e9e57"/>
      <path d="M132 104 Q118 50 88 36 Q104 68 106 104 Z" fill="#37b866"/>
      <path d="M58 104 Q70 64 74 30 Q84 66 92 104 Z" fill="#5fd97a"/>
      <circle cx="74" cy="34" r="7" fill="#ffd94d"/>`,
    star: `
      <circle cx="112" cy="28" r="14" fill="#fff3c4"/>
      <circle cx="104" cy="24" r="12" fill="${el.deep}"/>
      <path d="M52 14 L58 38 L82 44 L58 50 L52 74 L46 50 L22 44 L46 38 Z" fill="#ffd94d"/>
      <path d="M96 62 L100 78 L116 82 L100 86 L96 102 L92 86 L76 82 L92 78 Z" fill="#ffe9a8"/>
      <circle cx="${24 + shift}" cy="82" r="2.4" fill="#ffffff"/><circle cx="128" cy="66" r="2" fill="#ffffff"/>`,
  };
  return `<svg viewBox="0 0 144 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="art-${def.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${el.deep}"/><stop offset="1" stop-color="#0b1226"/>
    </linearGradient></defs>
    <rect width="144" height="104" fill="url(#art-${def.id})"/>${scenes[def.element]}
  </svg>`;
}

function kindLabel(def) {
  return { strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', trick: 'TRICK' }[def.kind];
}

/** One face-up card. `state` carries playable/selected/advantage flags. */
export function cardFace(def, { uid = '', playable = false, selected = false, advantage = false, bonusDamage = 0, keyHint = '' } = {}) {
  const el = ELEMENTS[def.element];
  const power = def.kind === 'strike' ? def.power + bonusDamage : def.power;
  const powerBadge = def.power > 0
    ? `<div class="power-badge" title="${kindLabel(def)} power">${power}${bonusDamage ? '<span class="bonus">+2</span>' : ''}</div>`
    : '';
  return `<article class="card element-${def.element}${playable ? ' playable' : ''}${selected ? ' selected' : ''}${advantage ? ' advantage' : ''}"
      ${uid ? `data-uid="${uid}" tabindex="0" role="button"` : ''}
      aria-label="${esc(def.name)}, ${el.name}, cost ${def.cost}. ${esc(def.text)}">
    <div class="card-cost" title="Energy cost">${def.cost}</div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-art">${elementArt(def)}${powerBadge}</div>
    <div class="card-kind"><span class="glyph">${el.glyph}</span> ${el.name} · ${kindLabel(def)}${advantage ? ' · <b>WARD BREAK +2</b>' : ''}</div>
    <p class="card-text">${esc(def.text)}</p>
    <p class="card-flavour">${esc(def.flavour)}</p>
    ${keyHint ? `<div class="key-hint">${keyHint}</div>` : ''}
  </article>`;
}

export function cardBack() {
  return `<div class="card card-back" aria-hidden="true">
    <div class="back-moon"></div><div class="back-wave"></div>
    <div class="back-star">★</div>
  </div>`;
}

function lifePips(duelist) {
  const pct = Math.max(0, Math.round((duelist.life / MAX_LIFE) * 100));
  return `<div class="life-wrap">
    <span class="heart" aria-hidden="true">♥</span>
    <div class="life-bar"><div class="life-fill${duelist.life <= 6 ? ' low' : ''}" style="width:${pct}%"></div></div>
    <span class="life-num">${duelist.life}<small>/${MAX_LIFE}</small></span>
    ${duelist.shield > 0 ? `<span class="shield-chip" title="Shield absorbs damage first">⛨ ${duelist.shield}</span>` : ''}
  </div>`;
}

function wardChip(duelist, foeWard) {
  const el = ELEMENTS[duelist.ward];
  const next = ELEMENTS[WARD_RING[(WARD_RING.indexOf(duelist.ward) + 1) % WARD_RING.length]];
  const brokenBy = Object.values(ELEMENTS).find((e) => e.beats === duelist.ward);
  return `<div class="ward-chip element-${duelist.ward}" title="Ward: ${brokenBy.name} strikes deal +2 against ${duelist.name}. Rotates to ${next.name} next turn.">
    <span class="glyph">${el.glyph}</span> WARD ${el.name}
    <small>${brokenBy.glyph} +2 · next ${next.glyph}</small>
  </div>`;
}

function renderBar(elementId, duelist, side, match) {
  const active = match.turn === side && !match.over;
  $(elementId).innerHTML = `
    <div class="portrait element-${side === 'foe' ? 'tide' : 'star'}">${side === 'foe' ? '☾' : '✦'}</div>
    <div class="duelist-id">
      <div class="duelist-name">${esc(duelist.name)} <span>${esc(duelist.title)}</span></div>
      ${lifePips(duelist)}
    </div>
    ${wardChip(duelist)}
    ${active ? '<div class="turn-flag">TURN</div>' : ''}`;
}

function renderHands(match, ui) {
  const foeHand = $('foe-hand');
  foeHand.innerHTML = match.foe.hand.map(() => cardBack()).join('')
    + `<div class="hand-count">${match.foe.hand.length} cards</div>`;

  const playerHand = $('player-hand');
  playerHand.innerHTML = match.player.hand.map((card, i) => {
    const def = card.def;
    const advantage = def.kind === 'strike' && beatsWard(def.element, match.foe.ward);
    return cardFace(def, {
      uid: card.uid,
      playable: ui.screen === 'play' && match.turn === 'player' && !ui.busy && canAfford(match.player, def),
      selected: ui.selectedUid === card.uid,
      advantage,
      bonusDamage: advantage ? strikeDamage(def, match.foe) - def.power : 0,
      keyHint: i < 7 ? String(i + 1) : '',
    });
  }).join('');
}

function renderCentre(match) {
  const tracker = WARD_RING.map((id) => {
    const el = ELEMENTS[id];
    const foeHere = match.foe.ward === id;
    const youHere = match.player.ward === id;
    return `<div class="ring-node element-${id}${foeHere || youHere ? ' lit' : ''}">
      <span class="glyph">${el.glyph}</span><small>${el.name}</small>
      ${foeHere ? '<em class="tag foe-tag">MIRA</em>' : ''}${youHere ? '<em class="tag you-tag">YOU</em>' : ''}
    </div>`;
  }).join('<div class="ring-arrow">›</div>');
  $('ward-tracker').innerHTML = `
    <div class="ring-title">WARD RING · strike the ward your element beats for +2</div>
    <div class="ring-row">${tracker}<div class="ring-arrow">↺</div>
      <div class="ring-node element-star lit"><span class="glyph">★</span><small>Star pierces</small></div>
    </div>`;

  const slot = $('played-slot');
  if (match.lastPlayed) {
    const { def, by } = match.lastPlayed;
    slot.innerHTML = `<div class="played-label">${by === 'player' ? 'You played' : 'Mira played'}</div>`
      + cardFace(def, {});
  } else {
    slot.innerHTML = '<div class="played-empty">Played cards land here</div>';
  }
  $('log-line').textContent = match.log;
}

function renderRail(match, ui) {
  const p = match.player;
  const orbs = Array.from({ length: Math.max(p.energyCap, p.energy) }, (_, i) =>
    `<span class="orb${i < p.energy ? ' full' : ''}"></span>`).join('');
  $('pile-rail').innerHTML = `
    <div class="rail-box round-box"><small>ROUND</small><b>${match.round}</b></div>
    <div class="rail-box"><small>YOUR DECK</small><b>${p.deck.length}</b><small>discard ${p.discard.length}</small></div>
    <div class="rail-box"><small>MIRA DECK</small><b>${match.foe.deck.length}</b><small>discard ${match.foe.discard.length}</small></div>
    <div class="rail-box energy-box"><small>ENERGY</small><div class="orbs">${orbs}</div><b>${p.energy}/${p.energyCap}</b></div>
    <button id="end-turn" data-action="end-turn" ${ui.screen !== 'play' || match.turn !== 'player' || ui.busy || match.over ? 'disabled' : ''}>
      End Turn <small>Enter</small>
    </button>
    <button id="mute" data-action="mute" title="Toggle sound (M)">${ui.muted ? 'Sound off' : 'Sound on'}</button>
    <div class="rail-help">Click a glowing card, or press 1–7.<br>Glowing edge = ward break.</div>`;
}

export function renderAll(match, ui) {
  renderBar('foe-bar', match.foe, 'foe', match);
  renderBar('player-bar', match.player, 'player', match);
  renderHands(match, ui);
  renderCentre(match);
  renderRail(match, ui);
  renderOverlay(match, ui);
}

const SAMPLE_CARDS = ['pyre-lance', 'wave-crash', 'thornwall', 'starfall'];

export function renderOverlay(match, ui) {
  const overlay = $('overlay');
  if (ui.screen === 'play') {
    overlay.innerHTML = '';
    overlay.className = '';
    return;
  }
  overlay.className = 'show';
  if (ui.screen === 'title') {
    overlay.innerHTML = `<div class="panel title-panel">
      <div class="title-kicker">A DUELLING CARD GAME OF TIDES AND EMBERS</div>
      <h1>LUMEN <span>TIDE</span></h1>
      <p class="title-sub">Outlast Mira, the Tide Warden. Both duelists start at <b>20 life</b>.
      Each carries a rotating elemental <b>ward</b> — strike it with the element that beats it for <b>+2 damage</b>.</p>
      <div class="title-cards">${ui.sampleCards.map((def) => cardFace(def, {})).join('')}</div>
      <div class="title-rules">
        <span><b class="c-ember">▲ Ember</b> burns <b class="c-thorn">◆ Thorn</b></span>
        <span><b class="c-thorn">◆ Thorn</b> drinks <b class="c-tide">● Tide</b></span>
        <span><b class="c-tide">● Tide</b> quenches <b class="c-ember">▲ Ember</b></span>
        <span><b class="c-star">★ Star</b> pierces shield</span>
      </div>
      <button class="big-button" data-action="start">Begin the Duel</button>
      <p class="title-keys">Mouse: click a glowing card · Keyboard: 1–7 play, Enter ends turn, M mutes</p>
    </div>`;
    return;
  }
  const won = ui.screen === 'win';
  overlay.innerHTML = `<div class="panel end-panel ${won ? 'won' : 'lost'}">
    <div class="end-glyph">${won ? '✦' : '☾'}</div>
    <h1>${won ? 'THE TIDE IS YOURS' : 'THE TIDE TAKES YOU'}</h1>
    <p>${won
      ? `Mira\u2019s lantern gutters out in round ${match.round}. The harbour lights are yours, Keeper.`
      : `Your light sinks beneath the harbour in round ${match.round}. Mira keeps the tide — this time.`}</p>
    <div class="end-score">
      <div><small>YOUR LIFE</small><b>${match.player.life}</b></div>
      <div><small>ROUND</small><b>${match.round}</b></div>
      <div><small>MIRA LIFE</small><b>${match.foe.life}</b></div>
    </div>
    <button class="big-button" data-action="start">${won ? 'Duel Again' : 'Try Again'}</button>
    <p class="title-keys">Press Enter for a rematch</p>
  </div>`;
}

export { SAMPLE_CARDS };

/** A rising damage / heal / shield number over a duelist bar. */
export function showFloater(side, text, kind) {
  const stage = $('stage');
  const bar = $(side === 'foe' ? 'foe-bar' : 'player-bar');
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${bar.offsetLeft + 210 + Math.random() * 60}px`;
  el.style.top = `${bar.offsetTop + (side === 'foe' ? 66 : -6)}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

export function showBanner(text, kind = '') {
  const banner = $('banner');
  banner.textContent = text;
  banner.className = `show ${kind}`;
  clearTimeout(showBanner.timer);
  showBanner.timer = setTimeout(() => { banner.className = ''; }, 1100);
}

export function shakeBar(side) {
  const bar = $(side === 'foe' ? 'foe-bar' : 'player-bar');
  bar.classList.remove('shake');
  void bar.offsetWidth;
  bar.classList.add('shake');
}
