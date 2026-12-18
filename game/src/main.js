// Lumen Tide entry point: owns the match, routes mouse and keyboard input,
// paces Mira's turn card by card, and turns engine events into floaters,
// shakes and chimes. Rules live in engine.js, pixels in render.js.

import { ELEMENTS, cardById } from './cards.js';
import { aiNextPlay, beginTurn, canAfford, createMatch, playCard } from './engine.js';
import { SAMPLE_CARDS, renderAll, shakeBar, showBanner, showFloater } from './render.js';
import { stageShot } from './shots.js';
import {
  isMuted, soundCardPlayed, soundHeal, soundHit, soundLose, soundShield, soundTurn, soundWin, toggleMute,
} from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let match;
let ui = { screen: 'title', busy: false, selectedUid: null, muted: false, sampleCards: [] };
ui.sampleCards = SAMPLE_CARDS.map(cardById);

if (shot) {
  const staged = stageShot(shot);
  match = staged.match;
  ui.screen = staged.screen;
  ui.busy = shot !== 'play';
} else {
  match = createMatch();
}

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function render() {
  ui.muted = isMuted();
  renderAll(match, ui);
  const status = document.getElementById('status');
  status.textContent = `Round ${match.round}. You ${match.player.life} life, Mira ${match.foe.life} life. ${match.log}`;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function describePlay(side, def, events) {
  const who = side === 'player' ? 'You play' : 'Mira plays';
  const bits = [];
  for (const event of events) {
    if (event.type === 'damage') bits.push(event.amount > 0 ? `${event.amount} damage${event.advantage ? ' (ward break!)' : ''}${event.pierce ? ' through shield' : ''}` : 'no damage through');
    if (event.type === 'absorb') bits.push(`${event.amount} absorbed by shield`);
    if (event.type === 'shield' && event.amount > 0) bits.push(`+${event.amount} shield`);
    if (event.type === 'heal' && event.amount > 0) bits.push(`heal ${event.amount}`);
    if (event.type === 'draw') bits.push(`draw ${event.amount}`);
    if (event.type === 'energy') bits.push(`+${event.amount} energy`);
    if (event.type === 'drain') bits.push('foe drained');
  }
  return `${who} ${def.name}${bits.length ? ` — ${bits.join(', ')}.` : '.'}`;
}

function animateEvents(events) {
  for (const event of events) {
    if (event.type === 'damage' && event.amount > 0) {
      showFloater(event.side, `-${event.amount}`, event.advantage ? 'advantage' : 'damage');
      shakeBar(event.side);
      soundHit(event.advantage);
    } else if (event.type === 'absorb') {
      showFloater(event.side, `⛨ -${event.amount}`, 'absorb');
    } else if (event.type === 'shield' && event.amount > 0) {
      showFloater(event.side, `⛨ +${event.amount}`, 'shield');
      soundShield();
    } else if (event.type === 'heal' && event.amount > 0) {
      showFloater(event.side, `♥ +${event.amount}`, 'heal');
      soundHeal();
    }
  }
}

async function finishIfOver() {
  if (!match.over) return false;
  ui.busy = true;
  render();
  await wait(850);
  ui.screen = match.over === 'player' ? 'win' : 'loss';
  if (match.over === 'player') soundWin(); else soundLose();
  render();
  return true;
}

async function playFromHand(side, card) {
  const events = playCard(match, side, card);
  if (events.length === 0 && match.lastPlayed?.def !== card.def) return false;
  match.log = describePlay(side, card.def, events);
  soundCardPlayed(card.def.element);
  render();
  animateEvents(events);
  await wait(side === 'player' ? 420 : 780);
  return true;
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
  await playFromHand('player', card);
  ui.busy = false;
  if (await finishIfOver()) return;
  render();
}

async function miraTakesTurn() {
  ui.busy = true;
  beginTurn(match, 'foe');
  match.log = `Mira's ward turns to ${ELEMENTS[match.foe.ward].name}. She studies your ${ELEMENTS[match.player.ward].name} ward…`;
  showBanner("MIRA'S TURN", 'foe');
  render();
  await wait(900);
  let guard = 0;
  while (!match.over && guard < 12) {
    guard += 1;
    const card = aiNextPlay(match);
    if (!card) break;
    await playFromHand('foe', card);
    if (match.over) break;
  }
  if (await finishIfOver()) return;
  beginTurn(match, 'player');
  match.log = `Round ${match.round}. Your ward turns to ${ELEMENTS[match.player.ward].name}; Mira's ${ELEMENTS[match.foe.ward].name} ward ${wardHint()}.`;
  showBanner('YOUR TURN');
  soundTurn();
  ui.busy = false;
  render();
}

function wardHint() {
  const breaker = Object.values(ELEMENTS).find((el) => el.beats === match.foe.ward);
  return `breaks to ${breaker.name} (+2)`;
}

async function endPlayerTurn() {
  if (ui.screen !== 'play' || ui.busy || match.turn !== 'player' || match.over) return;
  ui.selectedUid = null;
  await miraTakesTurn();
}

function startDuel() {
  match = createMatch();
  ui.screen = 'play';
  ui.busy = false;
  ui.selectedUid = null;
  match.log = `The duel begins. Mira's ${ELEMENTS[match.foe.ward].name} ward ${wardHint()} — strike it while it lasts.`;
  showBanner('YOUR TURN');
  soundTurn();
  render();
}

document.getElementById('stage').addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'start') { startDuel(); return; }
  if (action === 'end-turn') { endPlayerTurn(); return; }
  if (action === 'mute') { toggleMute(); render(); return; }
  const cardEl = event.target.closest('.player-hand .card[data-uid]');
  if (cardEl) {
    const card = match.player.hand.find((c) => c.uid === Number(cardEl.dataset.uid));
    if (card) playerPlays(card);
  }
});

document.getElementById('stage').addEventListener('mouseover', (event) => {
  const cardEl = event.target.closest('.player-hand .card[data-uid]');
  const uid = cardEl ? Number(cardEl.dataset.uid) : null;
  if (uid !== ui.selectedUid && !ui.busy) {
    ui.selectedUid = uid;
    render();
  }
});

addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') { toggleMute(); render(); return; }
  if (ui.screen !== 'play') {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); startDuel(); }
    return;
  }
  if (event.key === 'Enter') { event.preventDefault(); endPlayerTurn(); return; }
  const index = Number(event.key) - 1;
  if (index >= 0 && index < match.player.hand.length) playerPlays(match.player.hand[index]);
});

render();
