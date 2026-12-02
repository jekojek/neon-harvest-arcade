// NEON HARVEST — screenshot scenes (?shot=cover|wave|risk|over).
// One job: stage each screenshot through the real rules, then hand the game
// back so main.js renders exactly one frame of it.
// The cover is uninterrupted autopilot play from a fresh game. The other
// three are LATE-GAME states: they set up score, wave and lives first (a
// fresh game cannot reach them in a few seconds), then play forward through
// the real step() with the real autopilot. Stated here, not hidden: the
// images are real renders of real game states, staged, not one long game.
import { newGame, spawnOne, startGame, step } from './world.js';
import { SHOT_SEED, VIEW_W } from './config.js';

const DT = 1 / 60;
const noopInput = () => ({ mouseX: null, left: false, right: false, clicks: [], dashKey: false });

// Chase the lowest spore (most urgent) at its exact x; dash when a shard is
// about to hit the drone. In brave mode (risk shot) the drone instead sits
// just beside an incoming shard's path so it passes close without touching.
function autopilot(state, brave) {
  const p = state.player;
  const input = { mouseX: null, left: false, right: false, clicks: [], dashKey: false };
  if (brave) {
    let shard = null;
    for (const e of state.entities) {
      if (e.kind !== 'shard') continue;
      if (e.y < p.y - 20 && e.y > p.y - 260 && (!shard || e.y > shard.y)) shard = e;
    }
    if (shard) {
      input.mouseX = Math.max(30, Math.min(VIEW_W - 30, shard.x + 38));
      return input;
    }
  }
  let target = null;
  for (const e of state.entities) {
    if (e.kind !== 'spore') continue;
    if (!target || e.y > target.y) target = e;
  }
  if (target) input.mouseX = target.x;
  if (!brave) {
    for (const e of state.entities) {
      if (e.kind !== 'shard') continue;
      if (e.y > p.y - 130 && e.y < p.y && Math.abs(e.x - p.x) < 52 && p.dashCd <= 0) {
        input.dashKey = true;
        break;
      }
    }
  }
  return input;
}

function playFor(state, seconds, stopWhen, brave) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    step(state, autopilot(state, brave), DT);
    if (state.screen === 'over') return true;
    if (stopWhen && stopWhen(state)) return true;
  }
  return false;
}

export function stageShot(name, seed = SHOT_SEED) {
  const state = newGame(seed);
  startGame(state);
  const p = state.player;

  if (name === 'cover') {
    // Real play, 14 seconds, from a fresh game — with the sky pre-seeded so
    // the first frame already reads as a busy arcade screen.
    for (let i = 0; i < 6; i += 1) {
      spawnOne(state, 'spore', 90 + i * 140, 70 + i * 46);
    }
    spawnOne(state, 'shard', 210, 150);
    spawnOne(state, 'shard', 760, 90);
    playFor(state, 14);
    return state;
  }

  if (name === 'wave') {
    // Wave 3 with splitter shards in the air and a healthy score.
    state.wave = 3;
    state.score = 2450;
    state.lives = 3;
    state.spawnedThisWave = 6;
    spawnOne(state, 'shard', 300, 120, { split: true });
    spawnOne(state, 'shard', 640, 60);
    spawnOne(state, 'spore', 180, 200);
    spawnOne(state, 'spore', 820, 160);
    playFor(state, 5);
    return state;
  }

  if (name === 'risk') {
    // Wave 2, hot combo, and stop right after a near-miss pays RISIKO.
    state.wave = 2;
    state.score = 1870;
    state.combo = 8;
    state.lives = 3;
    const before = state.nearMisses;
    playFor(state, 25, (s) => s.nearMisses > before, true);
    // Let the RISIKO floater rise for a few frames so it reads.
    for (let i = 0; i < 14; i += 1) step(state, noopInput(), DT);
    return state;
  }

  if (name === 'over') {
    // One life left, a real score, then a real hit ends the game.
    state.wave = 2;
    state.score = 3120;
    state.lives = 1;
    state.combo = 0;
    playFor(state, 25, (s) => s.screen === 'over');
    // Let the overlay settle for a few frames.
    for (let i = 0; i < 12; i += 1) step(state, noopInput(), DT);
    return state;
  }

  // Unknown shot name: plain mid-play.
  playFor(state, 8);
  return state;
}
