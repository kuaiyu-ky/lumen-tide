// Lumen Tide entry point: owns the campaign (stage, difficulty, relic, score),
// routes mouse and keyboard input, paces the warden's turn card by card, and
// turns engine events into particles, floaters, banners, toasts and sound.
// Rules live in engine.js, pixels in render.js.

import { CARD_LIBRARY, ELEMENTS, HARBOUR_EVENTS, HERO_POWERS, RELICS, WARDENS, cardById, draftOffer, seededRandom, shuffle } from './cards.js';
import { aiNextPlay, beginTurn, canAfford, createMatch, duelScore, playCard, useHeroPower } from './engine.js';
import { SAMPLE_CARDS, burstParticles, confetti, renderAll, shakeBar, showBanner, showCutin, showFloater, showToast } from './render.js';
import { stageShot } from './shots.js';
import {
  isMuted, soundCardPlayed, soundHeal, soundHit, soundLose, soundRelic, soundShield,
  soundStatus, soundTurn, soundWin, startAmbient, toggleMute,
} from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function freshCampaign(difficulty = 'normal') {
  return { stage: 0, difficulty, relic: null, heroPower: null, score: 0, mode: 'campaign', depth: null,
    deckIds: null, seed: null, gold: 60, bonusLife: 0, elite: false, blessing: false, extraCards: [] };
}
let campaign = freshCampaign();

// Meta progression persists locally: XP, keeper level, best endless depth,
// unlocked themes and quest completions. Never leaves the browser.
const meta = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem('lumen-tide-meta') ?? '{}');
    return { xp: 0, level: 1, bestEndless: 0, theme: 'harbour', quests: [],
      stats: { wins: 0, losses: 0, runs: 0, bestScore: 0, history: [] },
      settings: { animSpeed: 1, shake: true, colorblind: false }, ...saved };
  } catch { return { xp: 0, level: 1, bestEndless: 0, theme: 'harbour', quests: [],
    stats: { wins: 0, losses: 0, runs: 0, bestScore: 0, history: [] },
    settings: { animSpeed: 1, shake: true, colorblind: false } }; }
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
  screen: 'title', busy: false, selectedUid: null, muted: false, bark: null, barkTimer: null,
  sampleCards: SAMPLE_CARDS.map(cardById), campaign, relicChoices: [], achievements: new Set(meta.quests), meta,
  draft: null, collectionFilter: 'all', shopItems: [], event: null, eventResult: null,
};

function sayBark(text, ms = 4200) {
  ui.bark = text;
  clearTimeout(ui.barkTimer);
  ui.barkTimer = setTimeout(() => { ui.bark = null; render(); }, ms);
}

if (shot) {
  meta.xp = 340; meta.level = 4; meta.bestEndless = 5;
  meta.stats = { wins: 23, losses: 9, runs: 14, bestScore: 2840, history: [] };
  meta.quests = ['ward-break', 'combo-3', 'stage-0', 'full-board', 'volatile', 'hero-power'];
  ui.achievements = new Set(meta.quests);
  const staged = stageShot(shot);
  match = staged.match;
  campaign = staged.campaign;
  ui.campaign = campaign;
  ui.screen = staged.screen;
  ui.bark = staged.bark ?? null;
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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms / (meta.settings?.animSpeed ?? 1)));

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
    if (event.type === 'twin') bits.push('twin-cast!');
    if (event.type === 'fusion') bits.push(`FUSION +${event.amount}`);
    if (event.type === 'siphon') bits.push(`siphon ${event.amount}`);
    if (event.type === 'curse') bits.push('a curse shuffles into the deck');
    if (event.type === 'cursePlayed') bits.push('the curse bites for 2');
    if (event.type === 'volatile') bits.push(`${event.name} explodes for ${event.amount}`);
    if (event.type === 'wallAll') bits.push(`allies gain Shieldwall ${event.amount}`);
    if (event.type === 'boss') bits.push(event.name);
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
    if (event.type === 'volatile') {
      showFloater(event.side, `💥 -${event.amount}`, 'advantage');
      burstParticles(event.side, 'ember', 34);
      if (meta.settings?.shake !== false) shakeBar(event.side, true);
      soundHit(true, true);
      unlock('volatile', 'Powder Keg: a Volatile ally explodes');
    } else if (event.type === 'curse') {
      showFloater(event.side, '☾ CURSED', 'poison');
      soundStatus('poison');
      unlock('curse', 'Hexed: shuffle a curse into a deck');
    } else if (event.type === 'fusion') {
      showFloater(event.side, `FUSION +${event.amount}`, 'combo');
      burstParticles(event.side, 'star', 36);
      unlock('fusion', 'Fusion!: land a Fusion combo strike');
    } else if (event.type === 'boss') {
      showBanner(event.name.split(':')[0].toUpperCase(), 'foe');
      sayBark(match.warden.barks[Math.floor(Math.random() * match.warden.barks.length)]);
    } else if (event.type === 'heroPower') {
      showFloater('player', `✦ ${event.name}`, 'combo');
      unlock('hero-power', 'Lantern Lit: use your hero power');
    }
    if (event.type === 'damage' && event.amount > 0) {
      showFloater(event.side, `-${event.amount}`, event.advantage ? 'advantage' : 'damage');
      if (meta.settings?.shake !== false) shakeBar(event.side, event.amount >= 8 || event.advantage);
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
  ui.bark = null;
  render();
  await wait(900);
  campaign.score = duelScore(match) + (match.elite && match.over === 'player' ? 300 : 0);
  ui.screen = match.over === 'player' ? 'win' : 'loss';
  meta.stats = meta.stats ?? { wins: 0, losses: 0, runs: 0, bestScore: 0, history: [] };
  if (match.over === 'player') {
    meta.stats.wins += 1;
    const goldWon = (50 + match.stage * 30) * (match.elite ? 2 : 1);
    campaign.gold = (campaign.gold ?? 0) + goldWon;
    showToast(`🪙 +${goldWon} gold${match.elite ? ' (elite bonus!)' : ''}`);
    if (match.elite) unlock('elite', 'Elite Slayer: win an elite node duel');
  } else {
    meta.stats.losses += 1;
  }
  meta.stats.bestScore = Math.max(meta.stats.bestScore, campaign.score);
  meta.stats.history = [...(meta.stats.history ?? []),
    { result: match.over === 'player' ? 'WIN' : 'LOSS', detail: `${match.foe.name} · round ${match.round}`, score: campaign.score }].slice(-12);
  saveMeta();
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
  const foeBefore = match.foe.life;
  await playFromHand('player', card);
  if (foeBefore > match.foe.maxLife / 2 && match.foe.life <= match.foe.maxLife / 2 && match.foe.life > 0) {
    sayBark(match.warden.hurt);
    render();
  }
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
  if (Math.random() < 0.55) sayBark(match.warden.barks[Math.floor(Math.random() * match.warden.barks.length)]);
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
  const opts = { ...campaign };
  if (campaign.extraCards?.length && !campaign.deckIds) {
    // Shop/event cards join the standard recipe via a rebuilt deck list.
    opts.deckIds = null;
  }
  match = createMatch(campaign.seed ? seededRandom(campaign.seed) : Math.random, opts);
  if (campaign.extraCards?.length) {
    for (const id of campaign.extraCards) {
      match.player.deck.splice(Math.floor(Math.random() * (match.player.deck.length + 1)), 0,
        { uid: 500000 + Math.floor(Math.random() * 100000), def: cardById(id) });
    }
  }
  ui.screen = 'play';
  ui.busy = false;
  ui.selectedUid = null;
  sayBark(match.warden.taunt, 5200);
  match.log = `${match.warden.story} Boss: ${match.warden.boss}`;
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
    if (campaign.depth !== null) { campaign.depth += 1; campaign.elite = false; startDuel(); return; }
    if (campaign.stage >= WARDENS.length - 1) {
      meta.stats.runs = (meta.stats.runs ?? 0) + 1;
      saveMeta();
      campaign = freshCampaign(campaign.difficulty);
      ui.screen = 'title';
      ui.bark = null;
      match = createMatch(Math.random, campaign);
      render();
      return;
    }
    campaign.stage += 1;
    campaign.elite = false;
    ui.screen = 'map';
    render();
    return;
  }
  if (ui.screen === 'loss') {
    campaign.score = 0;
    startDuel();
  }
}

async function playerHeroPower() {
  if (ui.screen !== 'play' || ui.busy || match.turn !== 'player' || match.over) return;
  const events = useHeroPower(match);
  if (!events.length) return;
  ui.busy = true;
  match.log = `Hero power — ${match.heroPower.name}: ${match.heroPower.text}`;
  soundRelic();
  render();
  animateEvents(events, 'star');
  await wait(430);
  ui.busy = false;
  if (await finishIfOver()) return;
  render();
}

function openShop() {
  const pool = shuffle(CARD_LIBRARY.filter((d) => d.rarity !== 'common'), Math.random).slice(0, 3);
  const price = { rare: 45, epic: 80, legend: 140 };
  ui.shopItems = [
    ...pool.map((def) => ({ def, price: price[def.rarity] ?? 45, sold: false })),
    { icon: '♥', name: 'Lantern Oil', text: '+3 max life next duel', price: 40, sold: false, effect: 'life' },
    { icon: '🪙', name: 'Score Charm', text: '+150 score', price: 30, sold: false, effect: 'score' },
  ];
  ui.screen = 'shop';
  render();
}

function shopBuy(index) {
  const item = ui.shopItems[index];
  if (!item || item.sold || campaign.gold < item.price) return;
  campaign.gold -= item.price;
  item.sold = true;
  if (item.def) {
    campaign.extraCards = [...(campaign.extraCards ?? []), item.def.id];
    showToast(`🪙 ${item.def.name} joins your deck`);
    unlock('shop', 'Harbour Regular: buy a card at the shop');
  } else if (item.effect === 'life') {
    campaign.bonusLife = (campaign.bonusLife ?? 0) + 3;
    showToast('♥ +3 max life next duel');
  } else if (item.effect === 'score') {
    campaign.score += 150;
    showToast('★ +150 score');
  }
  soundRelic();
  render();
}

function openEvent() {
  ui.event = HARBOUR_EVENTS[Math.floor(Math.random() * HARBOUR_EVENTS.length)];
  ui.eventResult = null;
  ui.screen = 'event';
  render();
}

function randomCardOf(rarity) {
  const pool = CARD_LIBRARY.filter((d) => d.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)];
}

function eventChoice(index) {
  const choice = ui.event.choices[index];
  if (!choice) return;
  const fx = choice.effect;
  if (fx === 'blood-epic') {
    const def = randomCardOf('epic');
    campaign.extraCards = [...(campaign.extraCards ?? []), def.id];
    campaign.bonusLife = (campaign.bonusLife ?? 0) - 4;
    ui.eventResult = `The shrine drinks deep. ${def.name} rises from the water into your deck. (-4 max life)`;
  } else if (fx === 'heal6') {
    campaign.bonusLife = (campaign.bonusLife ?? 0) + 6;
    ui.eventResult = 'Warm light fills the lantern. +6 max life next duel.';
  } else if (fx === 'gold30') { campaign.gold += 30; ui.eventResult = 'A drowned purse glints on the pier. +30 gold.'; }
  else if (fx === 'gold15') { campaign.gold += 15; ui.eventResult = 'He tosses you a coin for your honesty. +15 gold.'; }
  else if (fx === 'gamble') {
    if (campaign.gold < 40) { ui.eventResult = 'You cannot cover the bet. He shrugs and deals to the tide.'; }
    else if (Math.random() < 0.5) { campaign.gold += 60; ui.eventResult = 'The burning cards land face-up: a perfect hand! +100 gold (net +60).'; }
    else { campaign.gold -= 40; ui.eventResult = 'Ash. The gambler bows. -40 gold.'; }
  } else if (fx === 'map') {
    if (campaign.gold >= 20) { campaign.gold -= 20; campaign.bonusLife = (campaign.bonusLife ?? 0) + 2; ui.eventResult = 'The map shows a safer channel. +2 max life.'; }
    else ui.eventResult = 'Not enough gold. He folds the map away.';
  } else if (fx === 'legend') {
    const def = randomCardOf('legend');
    campaign.extraCards = [...(campaign.extraCards ?? []), def.id];
    ui.eventResult = `Fate provides: ${def.name} joins your deck.`;
  } else if (fx === 'defy') {
    campaign.bonusLife = (campaign.bonusLife ?? 0) + 4;
    campaign.gold += 40;
    ui.eventResult = 'You laugh at the stars. They laugh back, kindly. +4 max life, +40 gold.';
  } else if (fx === 'blessing') {
    campaign.blessing = true;
    ui.eventResult = '“Seraphel fears a keeper who never dims.” +1 energy every turn.';
  }
  soundRelic();
  render();
}

function chooseNode(id) {
  if (id === 'shop') { openShop(); return; }
  if (id === 'event') { openEvent(); return; }
  if (id === 'rest') {
    campaign.bonusLife = (campaign.bonusLife ?? 0) + 2;
    showToast('🔥 Rested by the lantern: +2 max life');
    soundHeal();
    startDuel();
    return;
  }
  if (id === 'elite') {
    campaign.elite = true;
    showToast(`★ Elite duel: ${WARDENS[campaign.stage].name} empowered!`);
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
    campaign = { ...freshCampaign(campaign.difficulty), mode: 'draft', deckIds: ui.draft.picked.map((d) => d.id) };
    showToast('⚒ Draft deck complete — choose a relic');
    offerRelics();
    return;
  }
  ui.draft.offer = draftOffer(Math.random);
  render();
}

function startEndless() {
  campaign = { ...freshCampaign(campaign.difficulty), relic: campaign.relic, heroPower: campaign.heroPower, mode: 'endless', depth: 0, deckIds: campaign.deckIds };
  if (!campaign.relic) { offerRelics(); return; }
  startDuel();
}

function startDaily() {
  const today = new Date();
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  campaign = { ...freshCampaign('normal'), stage: seed % 3, relic: campaign.relic, heroPower: campaign.heroPower, mode: 'daily', seed };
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
    if (!campaign.heroPower) { ui.screen = 'power'; render(); return; }
    startDuel();
    return;
  }
  if (action === 'power') {
    campaign.heroPower = HERO_POWERS.find((p) => p.id === button.dataset.value);
    soundRelic();
    showToast(`${campaign.heroPower.glyph} ${campaign.heroPower.name} ready`);
    startDuel();
    return;
  }
  if (action === 'hero-power') { playerHeroPower(); return; }
  if (action === 'node') { chooseNode(button.dataset.value); return; }
  if (action === 'shop-buy') { shopBuy(Number(button.dataset.value)); return; }
  if (action === 'shop-leave' || action === 'event-leave') { startDuel(); return; }
  if (action === 'event-choice') { eventChoice(Number(button.dataset.value)); return; }
  if (action === 'profile') { ui.screen = 'profile'; render(); return; }
  if (action === 'settings') { ui.screen = 'settings'; render(); return; }
  if (action === 'setting-speed') { meta.settings.animSpeed = Number(button.dataset.value); saveMeta(); render(); return; }
  if (action === 'setting-shake') { meta.settings.shake = button.dataset.value === 'on'; saveMeta(); render(); return; }
  if (action === 'setting-cb') { meta.settings.colorblind = button.dataset.value === 'on'; saveMeta(); render(); return; }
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
  if (action === 'close-help') { ui.screen = ['collection', 'profile', 'settings'].includes(ui.screen) ? 'title' : match.over ? (match.over === 'player' ? 'win' : 'loss') : 'play'; render(); return; }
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
      if (!campaign.heroPower) { ui.screen = 'power'; render(); return; }
      startDuel();
    }
    return;
  }
  if (ui.screen === 'power') {
    const index = Number(event.key) - 1;
    if (index >= 0 && index < HERO_POWERS.length) {
      campaign.heroPower = HERO_POWERS[index];
      soundRelic();
      startDuel();
    }
    return;
  }
  if (ui.screen === 'map') {
    const nodes = ['shop', 'rest', 'event', 'elite'];
    const index = Number(event.key) - 1;
    if (index >= 0 && index < nodes.length) chooseNode(nodes[index]);
    return;
  }
  if (ui.screen === 'event' && !ui.eventResult) {
    const index = Number(event.key) - 1;
    if (index >= 0 && index < ui.event.choices.length) eventChoice(index);
    return;
  }
  if (key === 'p' && ui.screen === 'play') { playerHeroPower(); return; }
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

/** Animated stage backdrop: harbour waves for Mira, rising embers for Kael,
 *  aurora ribbons for Seraphel — parallax canvas behind the table. */
(function backdrop() {
  const canvas = document.getElementById('backdrop');
  if (!canvas?.getContext || shot) return;
  const ctx = canvas.getContext('2d');
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 720,
    r: 1 + Math.random() * 2.6, s: 0.25 + Math.random() * 0.9, phase: Math.random() * 6.28,
  }));
  function frame(now) {
    const t = now / 1000;
    ctx.clearRect(0, 0, 1280, 720);
    const stage = match?.stage ?? 0;
    if (stage === 2) {
      for (let band = 0; band < 3; band += 1) {
        ctx.beginPath();
        for (let x = 0; x <= 1280; x += 32) {
          const y = 90 + band * 46 + Math.sin(x / 190 + t * 0.7 + band * 1.7) * 34;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = ['rgba(95,217,122,.20)', 'rgba(53,196,232,.16)', 'rgba(255,217,77,.12)'][band];
        ctx.lineWidth = 26 - band * 6;
        ctx.stroke();
      }
    } else if (stage === 0) {
      for (let band = 0; band < 3; band += 1) {
        ctx.beginPath();
        for (let x = 0; x <= 1280; x += 32) {
          const y = 560 + band * 44 + Math.sin(x / 150 + t * (0.8 + band * 0.3)) * 13;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(53,196,232,${0.20 - band * 0.05})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    for (const m of motes) {
      const rise = stage === 1;
      m.y += rise ? -m.s : m.s * 0.35;
      m.x += Math.sin(t + m.phase) * 0.35;
      if (m.y < -6) { m.y = 726; m.x = Math.random() * 1280; }
      if (m.y > 726) { m.y = -6; m.x = Math.random() * 1280; }
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 1.4 + m.phase));
      ctx.fillStyle = stage === 1 ? '#ffb03c' : stage === 2 ? '#c9f4ff' : '#aee9ff';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
