// WebAudio synthesis, no sound files: element chimes, impact thuds, status
// stingers and a slow ambient pad loop. Everything is oscillators + noise.

const ELEMENT_NOTES = { ember: 392, tide: 330, thorn: 262, star: 587 };

let context = null;
let muted = false;
let ambientNodes = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(frequency, { type = 'sine', seconds = 0.18, gain = 0.08, delay = 0, slide = 0 } = {}) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst({ seconds = 0.14, gain = 0.05, delay = 0, lowpass = 900 } = {}) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(start);
}

/** Slow harbour pad: two detuned sines + a fifth, breathing via LFO. */
export function startAmbient() {
  if (muted || ambientNodes) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const amp = ctx.createGain();
  amp.gain.value = 0.0;
  amp.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 2.5);
  const oscs = [130.81, 196.0, 261.63].map((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 2 ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    osc.detune.value = i * 4 - 4;
    osc.connect(amp);
    osc.start();
    return osc;
  });
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain).connect(amp.gain);
  lfo.start();
  amp.connect(ctx.destination);
  ambientNodes = { amp, oscs, lfo };
}

export function stopAmbient() {
  if (!ambientNodes) return;
  const { amp, oscs, lfo } = ambientNodes;
  const ctx = context;
  amp.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
  setTimeout(() => { oscs.forEach((o) => o.stop()); lfo.stop(); amp.disconnect(); }, 700);
  ambientNodes = null;
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  if (muted) stopAmbient();
  else startAmbient();
  return muted;
}

export function soundCardPlayed(element) {
  const base = ELEMENT_NOTES[element] ?? 440;
  tone(base, { type: 'triangle', seconds: 0.22 });
  tone(base * 1.5, { seconds: 0.3, gain: 0.05, delay: 0.05 });
  noiseBurst({ seconds: 0.08, gain: 0.02, lowpass: 2400 });
}

export function soundHit(advantage, big = false) {
  tone(big ? 110 : 160, { type: 'sawtooth', seconds: big ? 0.3 : 0.16, gain: 0.07, slide: -70 });
  noiseBurst({ seconds: big ? 0.25 : 0.12, gain: 0.05, lowpass: 700 });
  if (advantage) {
    tone(880, { type: 'square', seconds: 0.12, gain: 0.03, delay: 0.04 });
    tone(1318, { type: 'square', seconds: 0.16, gain: 0.025, delay: 0.1 });
  }
}

export function soundShield() {
  tone(523, { seconds: 0.25, gain: 0.05 });
  tone(784, { seconds: 0.3, gain: 0.04, delay: 0.07 });
}

export function soundHeal() {
  [440, 554, 659].forEach((n, i) => tone(n, { seconds: 0.3, gain: 0.045, delay: i * 0.09 }));
}

export function soundStatus(kind) {
  if (kind === 'burn') noiseBurst({ seconds: 0.3, gain: 0.045, lowpass: 1600 });
  else if (kind === 'poison') tone(220, { type: 'sine', seconds: 0.35, gain: 0.05, slide: -90 });
  else if (kind === 'freeze') { tone(1568, { seconds: 0.2, gain: 0.04 }); tone(2093, { seconds: 0.28, gain: 0.03, delay: 0.06 }); }
  else if (kind === 'combo') tone(988, { type: 'triangle', seconds: 0.16, gain: 0.05 });
}

export function soundTurn() {
  tone(659, { type: 'triangle', seconds: 0.14, gain: 0.045 });
}

export function soundRelic() {
  [587, 880, 1175].forEach((n, i) => tone(n, { type: 'triangle', seconds: 0.35, gain: 0.05, delay: i * 0.1 }));
}

export function soundWin() {
  [523, 659, 784, 1047, 1319].forEach((note, i) => tone(note, { type: 'triangle', seconds: 0.45, gain: 0.07, delay: i * 0.13 }));
}

export function soundLose() {
  [392, 330, 262, 196].forEach((note, i) => tone(note, { type: 'triangle', seconds: 0.45, gain: 0.07, delay: i * 0.16 }));
}
