// Tiny WebAudio chimes, synthesised on the spot: no sound files, nothing to
// load. Each element has its own pitch so a played card can be heard blind.

const ELEMENT_NOTES = { ember: 392, tide: 330, thorn: 262, star: 587 };

let context = null;
let muted = false;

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

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function soundCardPlayed(element) {
  const base = ELEMENT_NOTES[element] ?? 440;
  tone(base, { type: 'triangle', seconds: 0.22 });
  tone(base * 1.5, { type: 'sine', seconds: 0.3, gain: 0.05, delay: 0.05 });
}

export function soundHit(advantage) {
  tone(160, { type: 'sawtooth', seconds: 0.16, gain: 0.06, slide: -70 });
  if (advantage) tone(880, { type: 'square', seconds: 0.12, gain: 0.03, delay: 0.04 });
}

export function soundShield() {
  tone(523, { type: 'sine', seconds: 0.25, gain: 0.05 });
  tone(784, { type: 'sine', seconds: 0.3, gain: 0.04, delay: 0.07 });
}

export function soundHeal() {
  tone(440, { seconds: 0.2, gain: 0.05 });
  tone(554, { seconds: 0.2, gain: 0.05, delay: 0.09 });
  tone(659, { seconds: 0.32, gain: 0.05, delay: 0.18 });
}

export function soundTurn() {
  tone(659, { type: 'triangle', seconds: 0.14, gain: 0.045 });
}

export function soundWin() {
  [523, 659, 784, 1047].forEach((note, i) => tone(note, { type: 'triangle', seconds: 0.4, gain: 0.07, delay: i * 0.13 }));
}

export function soundLose() {
  [392, 330, 262, 196].forEach((note, i) => tone(note, { type: 'triangle', seconds: 0.45, gain: 0.07, delay: i * 0.16 }));
}
