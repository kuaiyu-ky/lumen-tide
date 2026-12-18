// Lumen Tide entry point: owns the campaign (stage, difficulty, relic, score),
// routes mouse and keyboard input, paces the warden's turn card by card, and
// turns engine events into particles, floaters, banners, toasts and sound.
// Rules live in engine.js, pixels in render.js.

import { ELEMENTS, RELICS, WARDENS, cardById, draftOffer, seededRandom, shuffle } from './cards.js';
import { aiNextPlay, beginTurn, canAfford, createMatch, duelScore, playCard } from './engine.js';
import { SAMPLE_CARDS, burstParticles, confetti, renderAll, shakeBar, showBanner, showCutin, showFloater, showToast } from './render.js';
import { stageShot } from './shots.js';
import {
  isMuted, soundCardPlayed, soundHeal, soundHit, soundLose, soundRelic, soundShield,
  soundStatus, soundTurn, soundWin, startAmbient, toggleMute,
} from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let campaign = { stage: 0, difficulty: 'normal', relic: null, score: 0, mode: 'campaign', depth: null, deckIds: null, seed: null };

// Meta progression persists locally: XP, keeper level, best endless depth,
// unlocked themes and quest completions. Never leaves the browser.
const meta = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem('lumen-tide-meta') ?? '{}');
    return { xp: 0, level: 1, bestEndless: 0, theme: 'harbour', quests: [], ...saved };
  } catch { return { xp: 0, level: 1, bestEndless: 0, theme: 'harbour', quests: [] }; }
})();
function saveMeta() {
  meta.level = 1 + Math.floor(meta.xp / 100);
  try { localStorage.setItem('lumen-tide-meta', JSON.stringify(meta)); } catch { /* private mode */ }
  document.getElementById('stage').dataset.theme = meta.theme;
}
function gainXp(amount) {
  const before = meta.level;
  meta.xp += amount;
  saveMeta();
  if (meta.level > before) showToast(`✦ Keeper level ${meta.level}! New theme may be unlocked.`);
}
let match;
let ui = {
  screen: 'title', busy: false, selectedUid: null, muted: false,
  sampleCards: SAMPLE_CARDS.map(cardById), campaign, relicChoices: [], achievements: new Set(meta.quests), meta, draft: null, collectionFilter: 'all',
};

if (shot) {
  meta.xp = 340; meta.level = 4; meta.bestEndless = 5;
  meta.quests = ['ward-break', 'combo-3', 'stage-0', 'full-board'];
  ui.achievements = new Set(meta.quests);
  const staged = stageShot(shot);
  match = staged.match;
  campaign = staged.campaign;
  ui.campaign = campaign;
  ui.screen = staged.screen;
  ui.busy = shot !== 'play';
} else {
  match = createMatch(Math.random, campaign);
}

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function render() {
  ui.muted = isMuted();
  ui.meta = meta;
  ui.campaign = campaign;
  renderAll(match, ui);
  const status = document.getElementById('status');
  status.textContent = `Stage ${match.stage + 1}, round ${match.round}. You ${match.player.life} life, ${match.foe.name} ${match.foe.life} life. Score ${match.score}. ${match.log}`;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function describePlay(side, def, events) {
  const who = side === 'player' ? 'You play' : `${match.foe.name} plays`;
  const bits = [];
  for (const event of events) {
    if (event.type === 'damage') bits.push(event.amount > 0 ? `${event.amount} damage${event.advantage ? ' (ward break!)' : ''}${event.pierce ? ' through shield' : ''}${event.combo ? `, combo +${event.combo}` : ''}` : 'no damage through');
    if (event.type === 'absorb') bits.push(`${event.amount} absorbed`);
    if (event.type === 'shield' && event.amount > 0) bits.push(`+${event.amount} shield`);
    if (event.type === 'heal' && event.amount > 0) bits.push(`heal ${event.amount}`);
    if (event.type === 'burn') bits.push(`burn ${event.amount}`);
    if (event.type === 'poison') bits.push(`poison ${event.amount}`);
    if (event.type === 'freeze') bits.push('frozen');
    if (event.type === 'reflect') bits.push(`${event.amount} reflected`);
    if (event.type === 'charge') bits.push(`charged +${event.amount}`);
    if (event.type === 'discard') bits.push(`${event.name} discarded`);
    if (event.type === 'echo') bits.push('echo!');
    if (event.type === 'draw') bits.push(`draw ${event.amount}`);
    if (event.type === 'energy') bits.push(`+${event.amount} energy`);
    if (event.type === 'drain') bits.push('drained');
    if (event.type === 'summon') bits.push(`${event.name} joins the board`);
    if (event.type === 'allyDamage') bits.push(`${event.name} strikes for ${event.amount}${event.advantage ? ' (ward break!)' : ''}`);
    if (event.type === 'allyDown') bits.push(`${event.name} falls`);
    if (event.type === 'aoe') bits.push(`${event.amount} to all foe allies`);
    if (event.type === 'rally') bits.push(`allies +${event.amount} attack`);
  }
  return `${who} ${def.name}${bits.length ? ` — ${bits.join(', ')}.` : '.'}`;
}

function unlock(id, text) {
  if (ui.achievements.has(id)) return;
  ui.achievements.add(id);
  meta.quests = [...ui.achievements];
  saveMeta();
  gainXp(25);
  showToast(`✦ Quest complete — ${text} (+25 XP)`);
}

function animateEvents(events, element) {
  for (const event of events) {
    if (event.type === 'damage' && event.amount > 0) {
      showFloater(event.side, `-${event.amount}`, event.advantage ? 'advantage' : 'damage');
      shakeBar(event.side, event.amount >= 8 || event.advantage);
      burstParticles(event.side, element, event.advantage ? 42 : 24);
      soundHit(event.advantage, event.amount >= 8);
      if (event.side === 'foe' && event.advantage) unlock('ward-break', 'Ward Breaker: strike an open ward');
      if (event.side === 'foe' && event.amount >= 10) unlock('big-hit', 'Tenfold: deal 10+ in one strike');
    } else if (event.type === 'absorb') {
      showFloater(event.side, `⛨ -${event.amount}`, 'absorb');
    } else if (event.type === 'shield' && event.amount > 0) {
      showFloater(event.side, `⛨ +${event.amount}`, 'shield');
      soundShield();
    } else if (event.type === 'heal' && event.amount > 0) {
      showFloater(event.side, `♥ +${event.amount}`, 'heal');
      burstParticles(event.side, 'heal', 16);
      soundHeal();
    } else if (event.type === 'burn' || event.type === 'burnTick') {
      if (event.amount > 0) { showFloater(event.side, `▲ -${event.amount}`, 'burn'); burstParticles(event.side, 'ember', 18); soundStatus('burn'); }
    } else if (event.type === 'poison' || event.type === 'poisonTick') {
      if (event.amount > 0) { showFloater(event.side, `◆ -${event.amount}`, 'poison'); burstParticles(event.side, 'poison', 14); soundStatus('poison'); }
    } else if (event.type === 'freeze') {
      showFloater(event.side, '❄ FROZEN', 'freeze');
      burstParticles(event.side, 'tide', 20);
      soundStatus('freeze');
    } else if (event.type === 'combo') {
      showFloater(event.side, `COMBO ×${event.count}`, 'combo');
      soundStatus('combo');
      if (event.count >= 3) unlock('combo-3', 'Triple Chain: 3 same-element cards');
    } else if (event.type === 'reflect' && event.amount > 0) {
      showFloater(event.side, `● -${event.amount}`, 'damage');
      shakeBar(event.side);
    } else if (event.type === 'summon') {
      showFloater(event.side, `⚔ ${event.name}`, 'combo');
      burstParticles(event.side, element, 22);
      soundStatus('combo');
      if (event.side === 'player' && match.player.board.length >= 4) unlock('full-board', 'Harbour Host: hold 4 allies');
    } else if (event.type === 'allyDamage' && event.amount > 0) {
      showFloater(event.side, `⚔ -${event.amount}`, event.advantage ? 'advantage' : 'damage');
      shakeBar(event.side, event.advantage);
      burstParticles(event.side, element, 18);
      soundHit(event.advantage, false);
    } else if (event.type === 'allyDown') {
      showFloater(event.side, `✝ ${event.name}`, 'burn');
    } else if (event.type === 'charge') {
      showFloater(event.side, `★ +${event.amount}`, 'combo');
    }
  }
}

async function finishIfOver() {
  if (!match.over) return false;
  ui.busy = true;
  render();
  await wait(900);
  campaign.score = duelScore(match);
  ui.screen = match.over === 'player' ? 'win' : 'loss';
  if (match.over === 'player') {
    soundWin();
    confetti();
    gainXp(40 + match.stage * 15 + (match.depth ?? 0) * 10);
    if (match.depth !== null) {
      meta.bestEndless = Math.max(meta.bestEndless, match.depth + 1);
      saveMeta();
      if (match.depth >= 2) unlock('endless-3', 'Deep Diver: reach endless depth 3');
    } else {
      unlock(`stage-${match.stage}`, `${match.foe.name} defeated`);
    }
  } else { soundLose(); gainXp(10); }
  render();
  return true;
}

async function playFromHand(side, card) {
  const events = playCard(match, side, card);
  match.log = describePlay(side, card.def, events);
  soundCardPlayed(card.def.element);
  if (card.def.rarity === 'legend') showCutin(card.def);
  render();
  animateEvents(events, card.def.element);
  await wait(side === 'player' ? 430 : 800);
  return events;
}

async function playerPlays(card) {
  if (ui.screen !== 'play' || ui.busy || match.turn !== 'player' || match.over) return;
  if (!canAfford(match.player, card.def)) {
    match.log = `${card.def.name} costs ${card.def.cost} energy — you have ${match.player.energy}.`;
    render();
    return;
  }
  ui.busy = true;
  ui.selectedUid = null;
  startAmbient();
  await playFromHand('player', card);
  ui.busy = false;
  if (await finishIfOver()) return;
  render();
}

async function wardenTakesTurn() {
  ui.busy = true;
  const ticks = beginTurn(match, 'foe');
  render();
  animateEvents(ticks, 'ember');
  if (await finishIfOver()) return;
  match.log = `${match.foe.name}'s ward turns to ${ELEMENTS[match.foe.ward].name}. Your ${ELEMENTS[match.player.ward].name} ward is exposed to ${breakerOf(match.player.ward).name}…`;
  showBanner(`${match.foe.name.toUpperCase()}'S TURN`, 'foe');
  render();
  await wait(920);
  let guard = 0;
  while (!match.over && guard < 14) {
    guard += 1;
    const card = aiNextPlay(match);
    if (!card) break;
    await playFromHand('foe', card);
  }
  if (await finishIfOver()) return;
  const playerTicks = beginTurn(match, 'player');
  render();
  animateEvents(playerTicks, 'poison');
  if (await finishIfOver()) return;
  match.log = `Round ${match.round}. Your ward: ${ELEMENTS[match.player.ward].name}. ${match.foe.name}'s ${ELEMENTS[match.foe.ward].name} ward breaks to ${breakerOf(match.foe.ward).name}.`;
  showBanner('YOUR TURN');
  soundTurn();
  ui.busy = false;
  render();
}

function breakerOf(ward) {
  return Object.values(ELEMENTS).find((el) => el.beats === ward);
}

async function endPlayerTurn() {
  if (ui.screen !== 'play' || ui.busy || match.turn !== 'player' || match.over) return;
  ui.selectedUid = null;
  await wardenTakesTurn();
}

function startDuel() {
  match = createMatch(campaign.seed ? seededRandom(campaign.seed) : Math.random, campaign);
  ui.screen = 'play';
  ui.busy = false;
  ui.selectedUid = null;
  match.log = `${WARDENS[campaign.stage].intro} ${match.foe.name}'s ${ELEMENTS[match.foe.ward].name} ward breaks to ${breakerOf(match.foe.ward).name} — strike it while it lasts.`;
  showBanner(match.depth !== null ? `${match.foe.name.toUpperCase()} · DEPTH ${match.depth + 1}` : `${match.foe.name.toUpperCase()} · STAGE ${campaign.stage + 1}`);
  soundTurn();
  startAmbient();
  render();
}

function offerRelics() {
  ui.relicChoices = shuffle([...RELICS], Math.random).slice(0, 3);
  ui.screen = 'relic';
  render();
}

function advance() {
  // From title / win / loss Enter or the big button.
  if (ui.screen === 'title') {
    if (campaign.stage === 0 && !campaign.relic) { offerRelics(); return; }
    startDuel();
    return;
  }
  if (ui.screen === 'win') {
    if (campaign.depth !== null) { campaign.depth += 1; startDuel(); return; }
    if (campaign.stage >= WARDENS.length - 1) {
      campaign = { stage: 0, difficulty: campaign.difficulty, relic: null, score: 0, mode: 'campaign', depth: null, deckIds: null, seed: null };
      ui.screen = 'title';
      match = createMatch(Math.random, campaign);
      render();
      return;
    }
    campaign.stage += 1;
    startDuel();
    return;
  }
  if (ui.screen === 'loss') {
    campaign.score = 0;
    startDuel();
  }
}

function startDraft() {
  ui.draft = { picked: [], offer: draftOffer(Math.random) };
  ui.screen = 'draft';
  render();
}

function draftPick(index) {
  const def = ui.draft.offer[index];
  if (!def) return;
  ui.draft.picked.push(def);
  soundRelic();
  if (ui.draft.picked.length >= 15) {
    campaign = { stage: 0, difficulty: campaign.difficulty, relic: null, score: 0, mode: 'draft', depth: null, deckIds: ui.draft.picked.map((d) => d.id), seed: null };
    showToast('⚒ Draft deck complete — choose a relic');
    offerRelics();
    return;
  }
  ui.draft.offer = draftOffer(Math.random);
  render();
}

function startEndless() {
  campaign = { stage: 0, difficulty: campaign.difficulty, relic: campaign.relic, score: 0, mode: 'endless', depth: 0, deckIds: campaign.deckIds, seed: null };
  if (!campaign.relic) { offerRelics(); return; }
  startDuel();
}

function startDaily() {
  const today = new Date();
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  campaign = { stage: seed % 3, difficulty: 'normal', relic: campaign.relic, score: 0, mode: 'daily', depth: null, deckIds: null, seed };
  showToast(`☀ Daily challenge ${today.toISOString().slice(0, 10)} — same seed for everyone`);
  if (!campaign.relic) { offerRelics(); return; }
  startDuel();
}

document.getElementById('stage').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  const action = button?.dataset.action;
  if (action === 'start') { advance(); return; }
  if (action === 'difficulty') { campaign.difficulty = button.dataset.value; render(); return; }
  if (action === 'relic') {
    campaign.relic = RELICS.find((r) => r.id === button.dataset.value);
    soundRelic();
    showToast(`${campaign.relic.glyph} ${campaign.relic.name} claimed`);
    startDuel();
    return;
  }
  if (action === 'draft') { startDraft(); return; }
  if (action === 'draft-pick') { draftPick(Number(button.dataset.value)); return; }
  if (action === 'endless') { startEndless(); return; }
  if (action === 'daily') { startDaily(); return; }
  if (action === 'collection') { ui.screen = 'collection'; render(); return; }
  if (action === 'collection-filter') { ui.collectionFilter = button.dataset.value; render(); return; }
  if (action === 'theme') { meta.theme = button.dataset.value; saveMeta(); render(); return; }
  if (action === 'end-turn') { endPlayerTurn(); return; }
  if (action === 'mute') { toggleMute(); render(); return; }
  if (action === 'deck') { if (ui.screen === 'play') { ui.screen = 'deck'; render(); } return; }
  if (action === 'close-help') { ui.screen = ui.screen === 'collection' ? 'title' : match.over ? (match.over === 'player' ? 'win' : 'loss') : 'play'; render(); return; }
  const cardEl = event.target.closest('.player-hand .card[data-uid]');
  if (cardEl) {
    const card = match.player.hand.find((c) => c.uid === Number(cardEl.dataset.uid));
    if (card) playerPlays(card);
  }
});

document.getElementById('stage').addEventListener('mouseover', (event) => {
  const cardEl = event.target.closest('.player-hand .card[data-uid]');
  const uid = cardEl ? Number(cardEl.dataset.uid) : null;
  if (uid !== ui.selectedUid && !ui.busy && ui.screen === 'play') {
    ui.selectedUid = uid;
    render();
  }
});

// Holographic tilt follows the pointer over hand cards.
document.getElementById('stage').addEventListener('pointermove', (event) => {
  const cardEl = event.target.closest?.('.player-hand .card.tilt');
  if (!cardEl) return;
  const rect = cardEl.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  cardEl.style.setProperty('--tilt-x', `${(-y * 10).toFixed(1)}deg`);
  cardEl.style.setProperty('--tilt-y', `${(x * 12).toFixed(1)}deg`);
  cardEl.style.setProperty('--shine-x', `${((x + 0.5) * 100).toFixed(0)}%`);
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleMute(); render(); return; }
  if (key === 'h') {
    ui.screen = ui.screen === 'help' ? 'play' : 'help';
    render();
    return;
  }
  if (key === 'd' && (ui.screen === 'play' || ui.screen === 'deck')) {
    ui.screen = ui.screen === 'deck' ? 'play' : 'deck';
    render();
    return;
  }
  if (ui.screen === 'draft') {
    const index = Number(event.key) - 1;
    if (index >= 0 && index < 3) draftPick(index);
    return;
  }
  if (ui.screen === 'relic') {
    const index = Number(event.key) - 1;
    if (index >= 0 && index < ui.relicChoices.length) {
      campaign.relic = ui.relicChoices[index];
      soundRelic();
      startDuel();
    }
    return;
  }
  if (ui.screen !== 'play') {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); advance(); }
    return;
  }
  if (event.key === 'Enter') { event.preventDefault(); endPlayerTurn(); return; }
  const index = Number(event.key) - 1;
  if (index >= 0 && index < match.player.hand.length) playerPlays(match.player.hand[index]);
});

saveMeta();
render();
