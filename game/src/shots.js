// NEON HARVEST — screenshot scenes (?shot=cover|wave|risk|over).
// One job: stage each screenshot through the real rules, then hand the game
// back so main.js renders exactly one frame of it.
// Honesty rules for every scene (Ninda review, 2 Des 2026):
// - The SCORE shown is always earned by the autopilot's real play in this
//   staging run — it is never assigned. The wave and lives are staged setup
//   (a fresh game cannot reach wave 3 in seconds); that setup is stated in
//   the comment of each scene, not hidden.
// - Staged scenes never read or write the player's saved best score.
// - Every scene asserts its own stop condition and throws a clear error if
//   it is not reached, so a bad scene fails loudly here instead of shipping
//   a wrong image to the judge.
import { newGame, spawnOne, startGame, step } from './world.js';
import { SHOT_SEED, VIEW_W } from './config.js';

const DT = 1 / 60;
const noopInput = () => ({ mouseX: null, left: false, right: false, clicks: [], dashKey: false });

// Chase the lowest spore (most urgent) at its exact x; dash when a shard is
// about to hit the drone. In brave mode (risk shot) the drone instead sits
// just beside an incoming shard's path so it passes close without touching.
// In still mode (over shot) the drone holds still: a real shard hit ends it.
function autopilot(state, brave, still) {
  const p = state.player;
  const input = { mouseX: null, left: false, right: false, clicks: [], dashKey: false };
  if (still) return input;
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

function playFor(state, seconds, stopWhen, brave, still) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    step(state, autopilot(state, brave, still), DT);
    if (state.screen === 'over') return true;
    if (stopWhen && stopWhen(state)) return true;
  }
  return false;
}

export function stageShot(name, seed = SHOT_SEED) {
  const state = newGame(seed);
  startGame(state);
  // Staged scenes never read or write the player's saved best score.
  state.best = 0;
  state.persistBest = false;

  if (name === 'cover') {
    // Real play, 14 seconds, from a fresh game — nothing pre-seeded.
    playFor(state, 14);
    if (state.screen !== 'play') throw new Error('cover shot: game ended before 14s of play');
    if (state.score <= 0) throw new Error('cover shot: autopilot earned no score in 14s');
    return state;
  }

  if (name === 'wave') {
    // Wave 3 with splitter shards in the air. Wave, lives and the opening
    // entities are staged setup; the score is whatever the autopilot earns
    // from here — it is never assigned.
    state.wave = 3;
    state.lives = 3;
    state.spawnedThisWave = 6;
    spawnOne(state, 'shard', 300, 120, { split: true });
    spawnOne(state, 'shard', 640, 60);
    spawnOne(state, 'spore', 180, 200);
    spawnOne(state, 'spore', 820, 160);
    playFor(state, 8);
    if (state.screen !== 'play') throw new Error('wave shot: game ended during staging');
    if (state.score <= 0) throw new Error('wave shot: autopilot earned no score');
    return state;
  }

  if (name === 'risk') {
    // Wave 2 (staged), brave autopilot; stop the moment a near-miss really pays.
    state.wave = 2;
    state.lives = 3;
    const before = state.nearMisses;
    const hit = playFor(state, 60, (s) => s.nearMisses > before, true);
    if (!hit) throw new Error('risk shot: no near-miss paid in 60s of staged play');
    // Let the RISIKO floater rise for a few frames so it reads.
    for (let i = 0; i < 14; i += 1) step(state, noopInput(), DT);
    return state;
  }

  if (name === 'over') {
    // Wave 2 with one life left (staged). The drone plays for real first
    // so the final score is earned, then holds still and a real shard
    // hit ends the game.
    state.wave = 2;
    state.lives = 3;
    playFor(state, 6);
    if (state.screen !== 'play') throw new Error('over shot: game ended before staging finished');
    state.lives = 1;
    const over = playFor(state, 90, (s) => s.screen === 'over', false, true);
    if (!over) throw new Error('over shot: no shard hit a stationary drone in 90s');
    // Let the overlay settle for a few frames.
    for (let i = 0; i < 12; i += 1) step(state, noopInput(), DT);
    return state;
  }

  // Unknown shot name: plain mid-play.
  playFor(state, 8);
  return state;
}
