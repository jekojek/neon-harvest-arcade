// NEON HARVEST — tiny WebAudio synth. One job: every sound, no audio files.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { muted = true; return null; }
    ctx = new AC();
  } catch {
    muted = true;
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    muted = true;
  }
}

// The pickup blip climbs with the combo so a hot streak sounds hot.
export function sfxPickup(combo) {
  const base = 520 + Math.min(combo, 15) * 32;
  tone(base, 0.09, 'sine', 0.16, base * 1.6);
}

export function sfxNearMiss() {
  tone(880, 0.07, 'triangle', 0.1, 1320);
}

export function sfxHit() {
  tone(160, 0.25, 'sawtooth', 0.2, 55);
}

export function sfxWave() {
  tone(392, 0.12, 'sine', 0.14);
  setTimeout(() => tone(523, 0.14, 'sine', 0.14), 110);
}

export function sfxGameOver() {
  tone(330, 0.22, 'triangle', 0.16, 220);
  setTimeout(() => tone(220, 0.35, 'triangle', 0.16, 110), 200);
}

export function sfxStar() {
  tone(660, 0.1, 'sine', 0.14, 990);
  setTimeout(() => tone(990, 0.16, 'sine', 0.14, 1320), 90);
}

export function unlockAudio() {
  ensureCtx();
}
