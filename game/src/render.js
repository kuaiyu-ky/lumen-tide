// Everything the player sees: duelist bars with portraits, status chips and
// animated life bars; both hands with rarity-framed holographic cards; the
// ward ring, combo meter, history rail, deck viewer, and the title / relic /
// tutorial / win / loss overlays. Card art is inline SVG per element and
// rarity, so the game ships no image files at all.

import { CARD_LIBRARY, DIFFICULTIES, ELEMENTS, RELICS, WARDENS, WARD_RING, beatsWard } from './cards.js';
import { advantageBonus, canAfford, duelScore, strikeDamage } from './engine.js';

const $ = (id) => document.getElementById(id);

function esc(text) {
  return String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

/** A little painted scene per element, varied by seed; legends get a halo. */
export function elementArt(def) {
  const el = ELEMENTS[def.element];
  const seed = [...def.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const shift = seed % 40;
  const scenes = {
    ember: `
      <circle cx="78" cy="34" r="17" fill="#ffd94d" opacity="0.9"/>
      <path d="M20 96 Q34 48 52 78 Q62 40 78 66 Q92 34 104 72 Q116 52 124 96 Z" fill="#ff7a3c"/>
      <path d="M38 96 Q50 62 64 84 Q76 56 88 82 Q100 66 108 96 Z" fill="#ffb03c"/>
      <path d="M58 96 Q68 74 78 88 Q88 72 96 96 Z" fill="#ffe9a8"/>
      <circle cx="${30 + shift}" cy="26" r="2.2" fill="#ffcf87"/><circle cx="116" cy="44" r="1.8" fill="#ffcf87"/>`,
    tide: `
      <circle cx="104" cy="26" r="13" fill="#eaf7ff" opacity="0.95"/>
      <path d="M0 58 Q20 42 40 58 T80 58 T120 58 T160 58 V104 H0 Z" fill="#1d7fb8"/>
      <path d="M0 74 Q20 60 40 74 T80 74 T120 74 T160 74 V104 H0 Z" fill="#35c4e8" opacity="0.85"/>
      <path d="M0 90 Q20 78 40 90 T80 90 T120 90 T160 90 V104 H0 Z" fill="#aee9ff" opacity="0.9"/>
      <path d="M${18 + shift} 34 q6 -8 12 0 q6 -8 12 0" stroke="#cfe9ff" fill="none" stroke-width="2"/>`,
    thorn: `
      <circle cx="30" cy="28" r="12" fill="#d9ffd9" opacity="0.9"/>
      <path d="M14 104 Q30 56 58 40 Q44 70 40 104 Z" fill="#2e9e57"/>
      <path d="M132 104 Q118 50 88 36 Q104 68 106 104 Z" fill="#37b866"/>
      <path d="M58 104 Q70 64 74 30 Q84 66 92 104 Z" fill="#5fd97a"/>
      <circle cx="74" cy="34" r="7" fill="#ffd94d"/>
      <circle cx="${44 + shift}" cy="76" r="3" fill="#ff9ecb"/><circle cx="104" cy="84" r="2.6" fill="#ff9ecb"/>`,
    star: `
      <circle cx="112" cy="28" r="14" fill="#fff3c4"/>
      <circle cx="104" cy="24" r="12" fill="${el.deep}"/>
      <path d="M52 14 L58 38 L82 44 L58 50 L52 74 L46 50 L22 44 L46 38 Z" fill="#ffd94d"/>
      <path d="M96 62 L100 78 L116 82 L100 86 L96 102 L92 86 L76 82 L92 78 Z" fill="#ffe9a8"/>
      <circle cx="${24 + shift}" cy="82" r="2.4" fill="#ffffff"/><circle cx="128" cy="66" r="2" fill="#ffffff"/>
      <path d="M10 20 L44 44" stroke="#fff3c4" stroke-width="2" opacity="0.7"/>`,
  };
  const halo = def.rarity === 'legend'
    ? '<circle cx="72" cy="52" r="44" fill="none" stroke="#ffd94d" stroke-width="2" opacity="0.65"/><circle cx="72" cy="52" r="50" fill="none" stroke="#ffd94d" stroke-width="1" opacity="0.3"/>'
    : '';
  return `<svg viewBox="0 0 144 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="art-${def.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${el.deep}"/><stop offset="1" stop-color="#0b1226"/>
    </linearGradient></defs>
    <rect width="144" height="104" fill="url(#art-${def.id})"/>${scenes[def.element]}${halo}
  </svg>`;
}

function kindLabel(def) {
  return { strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', trick: 'TRICK' }[def.kind];
}

const RARITY_GEMS = { common: '○', rare: '◆', epic: '✦', legend: '★' };

/** One face-up card with rarity frame; state carries playable/advantage flags. */
export function cardFace(def, { uid = '', playable = false, selected = false, advantage = false, bonusDamage = 0, keyHint = '', tilt = false } = {}) {
  const el = ELEMENTS[def.element];
  const power = def.kind === 'strike' ? def.power + bonusDamage : def.power;
  const powerBadge = def.power > 0
    ? `<div class="power-badge" title="${kindLabel(def)} power">${power}${bonusDamage ? `<span class="bonus">+${bonusDamage}</span>` : ''}</div>`
    : '';
  return `<article class="card element-${def.element} rarity-${def.rarity}${playable ? ' playable' : ''}${selected ? ' selected' : ''}${advantage ? ' advantage' : ''}${tilt ? ' tilt' : ''}"
      ${uid ? `data-uid="${uid}" tabindex="0" role="button"` : ''}
      aria-label="${esc(def.name)}, ${el.name}, ${def.rarity}, cost ${def.cost}. ${esc(def.text)}">
    <div class="card-shine" aria-hidden="true"></div>
    <div class="card-cost" title="Energy cost">${def.cost}</div>
    <div class="rarity-gem" title="${def.rarity}">${RARITY_GEMS[def.rarity]}</div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-art">${elementArt(def)}${powerBadge}</div>
    <div class="card-kind"><span class="glyph">${el.glyph}</span> ${el.name} · ${kindLabel(def)}${advantage ? ' · <b>WARD BREAK</b>' : ''}</div>
    <p class="card-text">${esc(def.text)}</p>
    <p class="card-flavour">${esc(def.flavour)}</p>
    ${keyHint ? `<div class="key-hint">${keyHint}</div>` : ''}
  </article>`;
}

export function cardBack() {
  return `<div class="card card-back" aria-hidden="true">
    <div class="back-moon"></div><div class="back-wave"></div>
    <div class="back-star">★</div><div class="back-ring"></div>
  </div>`;
}

function statusChips(d) {
  const chips = [];
  if (d.shield > 0) chips.push(`<span class="status-chip shield" title="Shield absorbs damage first">⛨ ${d.shield}</span>`);
  if (d.burn > 0) chips.push(`<span class="status-chip burn" title="Burning: takes ${d.burn} at turn start">▲ burn ${d.burn}</span>`);
  if (d.poison > 0) chips.push(`<span class="status-chip poison" title="Poisoned: takes ${d.poison} each turn">◆ poison ${d.poison}</span>`);
  if (d.reflect > 0) chips.push(`<span class="status-chip reflect" title="Reflects the next ${d.reflect} damage">● reflect ${d.reflect}</span>`);
  if (d.charge > 0) chips.push(`<span class="status-chip charge" title="Next strike +${d.charge}">★ charge +${d.charge}</span>`);
  if (d.frozen > 0) chips.push(`<span class="status-chip freeze" title="Frozen: less energy next turn">❄ frozen</span>`);
  return chips.length ? `<div class="status-row">${chips.join('')}</div>` : '';
}

function lifePips(duelist) {
  const pct = Math.max(0, Math.round((duelist.life / duelist.maxLife) * 100));
  const phase = duelist.life <= duelist.maxLife * 0.3 ? ' low' : duelist.life <= duelist.maxLife * 0.55 ? ' mid' : '';
  return `<div class="life-wrap">
    <span class="heart" aria-hidden="true">♥</span>
    <div class="life-bar"><div class="life-fill${phase}" style="width:${pct}%"></div><div class="life-ghost" style="width:${pct}%"></div></div>
    <span class="life-num">${duelist.life}<small>/${duelist.maxLife}</small></span>
  </div>${statusChips(duelist)}`;
}

function wardChip(match, duelist, side) {
  const el = ELEMENTS[duelist.ward];
  const next = ELEMENTS[WARD_RING[(WARD_RING.indexOf(duelist.ward) + 1) % WARD_RING.length]];
  const brokenBy = Object.values(ELEMENTS).find((e) => e.beats === duelist.ward);
  const bonus = advantageBonus(match, side === 'foe' ? 'player' : 'foe');
  return `<div class="ward-chip element-${duelist.ward}" title="Ward: ${brokenBy.name} strikes deal +${bonus} against ${duelist.name}. Rotates to ${next.name} next turn.">
    <span class="glyph">${el.glyph}</span> WARD ${el.name}
    <small>${brokenBy.glyph} +${bonus} · next ${next.glyph}</small>
  </div>`;
}

function portrait(duelist, side) {
  const enraged = side === 'foe' && duelist.life <= duelist.maxLife * 0.3 && duelist.life > 0;
  const eyes = enraged ? '◣ ◢' : '• •';
  return `<div class="portrait element-${duelist.element}${enraged ? ' enraged' : ''}" title="${esc(duelist.title)}">
    <div class="portrait-glyph">${duelist.glyph}</div>
    <div class="portrait-eyes" aria-hidden="true">${eyes}</div>
    ${enraged ? '<div class="portrait-phase">ENRAGED</div>' : ''}
  </div>`;
}

function renderBar(elementId, duelist, side, match) {
  const active = match.turn === side && !match.over;
  $(elementId).innerHTML = `
    ${portrait(duelist, side)}
    <div class="duelist-id">
      <div class="duelist-name">${esc(duelist.name)} <span>${esc(duelist.title)}</span></div>
      ${lifePips(duelist)}
    </div>
    ${wardChip(match, duelist, side)}
    ${active ? '<div class="turn-flag">TURN</div>' : ''}`;
}

function renderHands(match, ui) {
  const foeHand = $('foe-hand');
  foeHand.innerHTML = match.foe.hand.map(() => cardBack()).join('')
    + `<div class="hand-count">${match.foe.hand.length} cards</div>`;

  const playerHand = $('player-hand');
  const n = match.player.hand.length;
  playerHand.innerHTML = match.player.hand.map((card, i) => {
    const def = card.def;
    const advantage = def.kind === 'strike' && beatsWard(def.element, match.foe.ward);
    const bonus = def.kind === 'strike' ? strikeDamage(match, 'player', def) - def.power : 0;
    const fan = n > 1 ? (i - (n - 1) / 2) * 2.2 : 0;
    return `<div class="hand-slot" style="--fan:${fan}deg;--lift:${Math.abs(i - (n - 1) / 2) * 3}px">${cardFace(def, {
      uid: card.uid,
      playable: ui.screen === 'play' && match.turn === 'player' && !ui.busy && canAfford(match.player, def),
      selected: ui.selectedUid === card.uid,
      advantage,
      bonusDamage: bonus,
      keyHint: i < 8 ? String(i + 1) : '',
      tilt: true,
    })}</div>`;
  }).join('');
}

function renderCentre(match) {
  const tracker = WARD_RING.map((id) => {
    const el = ELEMENTS[id];
    const foeHere = match.foe.ward === id;
    const youHere = match.player.ward === id;
    return `<div class="ring-node element-${id}${foeHere || youHere ? ' lit' : ''}">
      <span class="glyph">${el.glyph}</span><small>${el.name}</small>
      ${foeHere ? `<em class="tag foe-tag">${esc(match.foe.name.toUpperCase())}</em>` : ''}${youHere ? '<em class="tag you-tag">YOU</em>' : ''}
    </div>`;
  }).join('<div class="ring-arrow">›</div>');
  $('ward-tracker').innerHTML = `
    <div class="ring-title">WARD RING · strike the ward your element beats</div>
    <div class="ring-row">${tracker}<div class="ring-arrow">↺</div>
      <div class="ring-node element-star lit"><span class="glyph">★</span><small>Star pierces</small></div>
    </div>`;

  const slot = $('played-slot');
  if (match.lastPlayed) {
    const { def, by } = match.lastPlayed;
    slot.innerHTML = `<div class="played-label">${by === 'player' ? 'You played' : `${esc(match.foe.name)} played`}</div>`
      + cardFace(def, {});
  } else {
    slot.innerHTML = '<div class="played-empty">Played cards land here</div>';
  }
  $('log-line').textContent = match.log;

  const combo = match.player.comboCount;
  const meter = $('combo-meter');
  if (combo >= 2 && match.turn === 'player' && !match.over) {
    meter.className = 'show';
    meter.innerHTML = `<b>COMBO ×${combo}</b><small>${ELEMENTS[match.player.comboElement].name} chain</small>`;
  } else {
    meter.className = '';
    meter.innerHTML = '';
  }
}

function renderRail(match, ui) {
  const p = match.player;
  const orbs = Array.from({ length: Math.max(p.energyCap, p.energy) }, (_, i) =>
    `<span class="orb${i < p.energy ? ' full' : ''}"></span>`).join('');
  const relic = match.relic
    ? `<div class="rail-box relic-box" title="${esc(match.relic.text)}"><small>RELIC</small><b>${match.relic.glyph} ${esc(match.relic.name)}</b></div>`
    : '';
  $('pile-rail').innerHTML = `
    <div class="rail-box round-box"><small>STAGE ${match.stage + 1}/3 · ROUND</small><b>${match.round}</b><small>score ${match.score}</small></div>
    <button class="rail-box deck-button" data-action="deck" title="View your deck (D)"><small>YOUR DECK</small><b>${p.deck.length}</b><small>discard ${p.discard.length} · view</small></button>
    <div class="rail-box"><small>${esc(match.foe.name.toUpperCase())} DECK</small><b>${match.foe.deck.length}</b><small>discard ${match.foe.discard.length}</small></div>
    <div class="rail-box energy-box"><small>ENERGY</small><div class="orbs">${orbs}</div><b>${p.energy}/${p.energyCap}</b></div>
    ${relic}
    <button id="end-turn" data-action="end-turn" ${ui.screen !== 'play' || match.turn !== 'player' || ui.busy || match.over ? 'disabled' : ''}>
      End Turn <small>Enter</small>
    </button>
    <button id="mute" data-action="mute" title="Toggle sound (M)">${ui.muted ? 'Sound off' : 'Sound on'}</button>
    <div class="rail-help">Click a glowing card, or press 1–8.<br>Same element twice = combo bonus.<br>D deck · H help · M mute</div>`;
}

function renderHistory(match) {
  const rows = match.history.slice(-7).reverse().map((h) =>
    `<div class="history-row ${h.by}"><span>${h.by === 'player' ? 'You' : esc(match.foe.name)}</span><b class="c-${h.def.element}">${ELEMENTS[h.def.element].glyph} ${esc(h.def.name)}</b></div>`).join('');
  $('history-rail').innerHTML = `<div class="history-title">DUEL LOG</div>${rows || '<div class="history-empty">No cards played yet</div>'}`;
}

export function renderAll(match, ui) {
  renderBar('foe-bar', match.foe, 'foe', match);
  renderBar('player-bar', match.player, 'player', match);
  renderHands(match, ui);
  renderCentre(match);
  renderRail(match, ui);
  renderHistory(match);
  renderOverlay(match, ui);
}

const SAMPLE_CARDS = ['phoenix-dawn', 'leviathan', 'worldtree', 'supernova'];

function campaignMap(ui) {
  const nodes = WARDENS.map((w, i) => {
    const state = i < ui.campaign.stage ? 'cleared' : i === ui.campaign.stage ? 'current' : 'locked';
    return `<div class="map-node element-${w.element} ${state}">
      <div class="map-glyph">${w.glyph}</div>
      <b>${esc(w.name)}</b><small>${esc(w.title)}</small>
      <small class="map-state">${state === 'cleared' ? '✓ cleared' : state === 'current' ? '▶ next duel' : '🔒 locked'}</small>
    </div>`;
  }).join('<div class="map-path"></div>');
  return `<div class="campaign-map">${nodes}</div>`;
}

export function renderOverlay(match, ui) {
  const overlay = $('overlay');
  if (ui.screen === 'play') {
    overlay.innerHTML = '';
    overlay.className = '';
    return;
  }
  overlay.className = 'show';
  if (ui.screen === 'title') {
    const diffs = DIFFICULTIES.map((d) =>
      `<button class="diff-button${ui.campaign.difficulty === d.id ? ' chosen' : ''}" data-action="difficulty" data-value="${d.id}" title="${esc(d.text)}">${d.name}</button>`).join('');
    overlay.innerHTML = `<div class="panel title-panel">
      <div class="title-kicker">A DUELLING CARD GAME OF TIDES AND EMBERS</div>
      <h1>LUMEN <span>TIDE</span></h1>
      <p class="title-sub">Climb the harbour ladder: <b>three wardens</b>, one rotating elemental <b>ward</b> each.
      Strike the ward your element beats, chain combos, and let burn and poison finish what blades start.</p>
      ${campaignMap(ui)}
      <div class="title-cards">${ui.sampleCards.map((def) => cardFace(def, {})).join('')}</div>
      <div class="title-rules">
        <span><b class="c-ember">▲ Ember</b> burns <b class="c-thorn">◆ Thorn</b></span>
        <span><b class="c-thorn">◆ Thorn</b> drinks <b class="c-tide">● Tide</b></span>
        <span><b class="c-tide">● Tide</b> quenches <b class="c-ember">▲ Ember</b></span>
        <span><b class="c-star">★ Star</b> pierces shield</span>
        <span>32 cards · relics · combos · statuses</span>
      </div>
      <div class="diff-row"><span>Difficulty</span>${diffs}</div>
      <button class="big-button" data-action="start">${ui.campaign.stage > 0 ? 'Continue the Climb' : 'Begin the Climb'}</button>
      <p class="title-keys">Mouse: click a glowing card · Keyboard: 1–8 play, Enter ends turn, D deck, H help, M mutes</p>
    </div>`;
    return;
  }
  if (ui.screen === 'relic') {
    const cards = ui.relicChoices.map((relic, i) => `
      <button class="relic-card" data-action="relic" data-value="${relic.id}">
        <div class="relic-glyph">${relic.glyph}</div>
        <b>${esc(relic.name)}</b>
        <p>${esc(relic.text)}</p>
        <small>Press ${i + 1}</small>
      </button>`).join('');
    overlay.innerHTML = `<div class="panel relic-panel">
      <div class="title-kicker">THE HARBOUR OFFERS A GIFT</div>
      <h1>CHOOSE A <span>RELIC</span></h1>
      <p class="title-sub">One relic for the whole climb. Choose like the tide depends on it — it does.</p>
      <div class="relic-row">${cards}</div>
    </div>`;
    return;
  }
  if (ui.screen === 'help') {
    overlay.innerHTML = `<div class="panel help-panel">
      <h1>HOW TO <span>DUEL</span></h1>
      <div class="help-grid">
        <div><b class="c-ember">▲ Ward ring</b><p>Each duelist carries a ward that rotates every turn. Ember beats Thorn, Thorn beats Tide, Tide beats Ember: striking a ward you beat deals +2. Star pierces shield.</p></div>
        <div><b class="c-star">★ Combo</b><p>Play two cards of the same element in one turn: the second strike deals +1, the third +2 (max +3). The combo meter tracks your chain.</p></div>
        <div><b class="c-thorn">◆ Statuses</b><p>Burn and poison tick at turn start through shield. Freeze steals energy, Reflect bounces damage, Charge supercharges your next strike. Cleanse wipes them.</p></div>
        <div><b class="c-tide">● Campaign</b><p>Beat Mira, Kael, then Seraphel. Pick a relic first, keep your score climbing, and watch wardens enrage at low life.</p></div>
      </div>
      <button class="big-button" data-action="close-help">Back to the Duel</button>
      <p class="title-keys">Keys: 1–8 play · Enter end turn · D deck viewer · H help · M mute</p>
    </div>`;
    return;
  }
  if (ui.screen === 'deck') {
    const counts = new Map();
    for (const card of [...match.player.deck, ...match.player.hand]) {
      counts.set(card.def.id, (counts.get(card.def.id) ?? 0) + 1);
    }
    const rows = CARD_LIBRARY.filter((def) => counts.has(def.id)).map((def) =>
      `<div class="deck-row rarity-${def.rarity}"><span class="deck-cost">${def.cost}</span><b class="c-${def.element}">${ELEMENTS[def.element].glyph} ${esc(def.name)}</b><small>${esc(def.text)}</small><em>×${counts.get(def.id)}</em></div>`).join('');
    overlay.innerHTML = `<div class="panel deck-panel">
      <h1>YOUR <span>DECK</span></h1>
      <p class="title-sub">${match.player.deck.length} in deck · ${match.player.hand.length} in hand · ${match.player.discard.length} discarded</p>
      <div class="deck-list">${rows}</div>
      <button class="big-button" data-action="close-help">Close</button>
    </div>`;
    return;
  }
  const won = ui.screen === 'win';
  const champion = won && match.stage >= WARDENS.length - 1;
  const score = duelScore(match);
  overlay.innerHTML = `<div class="panel end-panel ${won ? 'won' : 'lost'}">
    <div class="end-glyph">${champion ? '★' : won ? '✦' : '☾'}</div>
    <h1>${champion ? 'SOVEREIGN OF THE TIDE' : won ? `${esc(match.foe.name.toUpperCase())} FALLS` : 'THE TIDE TAKES YOU'}</h1>
    <p>${champion
      ? 'Seraphel bows. Every lantern in the harbour burns for you now, Keeper.'
      : won
        ? `${esc(match.foe.name)}’s lantern gutters out in round ${match.round}. ${esc(WARDENS[match.stage + 1].intro)}`
        : `Your light sinks beneath the harbour in round ${match.round}. ${esc(match.foe.name)} keeps the tide — this time.`}</p>
    ${campaignMap({ campaign: { stage: won ? match.stage + 1 : match.stage } })}
    <div class="end-score">
      <div><small>SCORE</small><b>${score}</b></div>
      <div><small>YOUR LIFE</small><b>${match.player.life}</b></div>
      <div><small>ROUND</small><b>${match.round}</b></div>
      <div><small>DAMAGE</small><b>${match.stats.damage}</b></div>
      <div><small>WARD BREAKS</small><b>${match.stats.wardBreaks}</b></div>
      <div><small>BEST COMBO</small><b>×${match.stats.maxCombo}</b></div>
    </div>
    <button class="big-button" data-action="start">${champion ? 'Climb Again' : won ? `Face ${esc(WARDENS[match.stage + 1].name)}` : 'Try Again'}</button>
    <p class="title-keys">Press Enter to continue</p>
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
  el.style.left = `${bar.offsetLeft + 230 + Math.random() * 70}px`;
  el.style.top = `${bar.offsetTop + (side === 'foe' ? 74 : -10)}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1350);
}

export function showBanner(text, kind = '') {
  const banner = $('banner');
  banner.textContent = text;
  banner.className = `show ${kind}`;
  clearTimeout(showBanner.timer);
  showBanner.timer = setTimeout(() => { banner.className = ''; }, 1150);
}

export function showToast(text) {
  const toast = $('toast');
  toast.textContent = text;
  toast.className = 'show';
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.className = ''; }, 2600);
}

export function shakeBar(side, big = false) {
  const bar = $(side === 'foe' ? 'foe-bar' : 'player-bar');
  bar.classList.remove('shake', 'shake-big', 'hit-flash');
  void bar.offsetWidth;
  bar.classList.add(big ? 'shake-big' : 'shake', 'hit-flash');
  const stage = $('stage');
  if (big) {
    stage.classList.remove('stage-shake');
    void stage.offsetWidth;
    stage.classList.add('stage-shake');
  }
}

/** Canvas particle burst at a duelist bar: sparks, droplets, leaves, stars. */
export function burstParticles(side, element, count = 26) {
  const canvas = $('fx');
  if (!canvas?.getContext) return;
  const ctx = canvas.getContext('2d');
  const bar = $(side === 'foe' ? 'foe-bar' : 'player-bar');
  const cx = bar.offsetLeft + 260;
  const cy = bar.offsetTop + 44;
  const colours = { ember: ['#ff7a3c', '#ffb03c', '#ffe9a8'], tide: ['#35c4e8', '#aee9ff', '#ffffff'],
    thorn: ['#5fd97a', '#b8ffc9', '#ffd94d'], star: ['#ffd94d', '#fff3c4', '#ffffff'],
    heal: ['#7dffb0', '#d9ffd9'], poison: ['#b6ff5e', '#5fd97a'] }[element] ?? ['#ffffff'];
  const parts = Array.from({ length: count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.2 + Math.random() * 4.2;
    return { x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.4,
      life: 1, decay: 0.016 + Math.random() * 0.02, size: 2 + Math.random() * 3.4,
      colour: colours[Math.floor(Math.random() * colours.length)] };
  });
  const started = performance.now();
  function frame(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of parts) {
      if (p.life <= 0) continue;
      alive = true;
      p.x += p.vx; p.y += p.vy; p.vy += 0.09; p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (alive && now - started < 1600) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
}
