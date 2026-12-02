// NEON HARVEST — the simulation. One job: state, spawning, movement, collisions, score.
// Pure logic: no DOM, no canvas. The renderer only reads this state.
import { COLORS, FALL, ODDS, PLAYER, SCORE, VIEW_H, VIEW_W, WAVES } from './config.js';
import { mulberry32, range } from './random.js';
import { sfxGameOver, sfxHit, sfxNearMiss, sfxPickup, sfxStar, sfxWave } from './audio.js';

export function newGame(seed) {
  const rng = mulberry32(seed);
  return {
    rng,
    seed,
    screen: 'title', // 'title' | 'play' | 'over'
    time: 0,
    score: 0,
    best: 0,
    persistBest: true, // false in staged screenshots: no saved best is read or written
    lives: 3,
    wave: 1,
    combo: 0,
    comboBest: 0,
    spawnedThisWave: 0,
    spawnTimer: 0.9,
    player: {
      x: VIEW_W / 2,
      y: PLAYER.y,
      dir: 1,
      dashT: 0,
      dashCd: 0,
      dashDir: 1,   // latched at dash start: the mouse must not reverse a dash
      invuln: 0,
      trail: 0,
    },
    entities: [],   // {kind, x, y, vy, vx, r, rot, vr, sway, swaySpeed, split, zigzag, hasSplit, nearChecked}
    particles: [],  // {x, y, vx, vy, t, life, color, size}
    floaters: [],   // {x, y, text, color, t, life}
    banner: null,   // {text, t, life}
    shake: 0,
    flash: 0,
    nearMisses: 0,
    caught: 0,
    over: false,
  };
}

export function comboMult(combo) {
  if (combo >= SCORE.comboSteps[2]) return 4;
  if (combo >= SCORE.comboSteps[1]) return 3;
  if (combo >= SCORE.comboSteps[0]) return 2;
  return 1;
}

function loadBest(state) {
  if (!state.persistBest) { state.best = 0; return; } // staged scenes: no saved best
  try {
    state.best = Number(window.localStorage.getItem('neon-harvest-best') || 0) || 0;
  } catch {
    state.best = 0;
  }
}

function saveBest(state) {
  if (!state.persistBest) return; // staged scenes must never write a best score
  try {
    window.localStorage.setItem('neon-harvest-best', String(state.best));
  } catch { /* storage unavailable: best just lives for this session */ }
}

export function startGame(state) {
  const seed = state.seed;
  const fresh = newGame(seed);
  Object.assign(state, fresh);
  loadBest(state);
  state.screen = 'play';
  state.banner = { text: 'WAVE 1', t: 0, life: 1.6 };
}

function burst(state, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const v = range(state.rng, speed * 0.3, speed);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      t: 0, life: range(state.rng, 0.35, 0.7),
      color, size: range(state.rng, 2, 5),
    });
  }
}

function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 0, life: 1.1 });
}

function spawnSpeed(state, base) {
  return base + (state.wave - 1) * FALL.speedPerWave;
}

function spawnInterval(state) {
  return Math.max(FALL.minInterval, FALL.spawnInterval - (state.wave - 1) * FALL.intervalPerWave);
}

function shardChance(state) {
  return Math.min(0.55, ODDS.shard + (state.wave - 1) * ODDS.shardPerWave);
}

export function spawnOne(state, kind, x, y, extra) {
  const e = {
    kind,
    x: x ?? range(state.rng, 40, VIEW_W - 40),
    y: y ?? -24,
    vy: kind === 'shard' ? spawnSpeed(state, FALL.shardSpeed) : spawnSpeed(state, FALL.sporeSpeed),
    vx: 0,
    r: kind === 'spore' ? 13 : kind === 'shard' ? 15 : 14,
    rot: range(state.rng, 0, Math.PI * 2),
    vr: range(state.rng, -2.4, 2.4),
    sway: range(state.rng, 0, Math.PI * 2),
    swaySpeed: range(state.rng, 1.2, 2.6),
    split: false,
    zigzag: false,
    hasSplit: false,   // this shard already broke apart (separate from near-miss)
    nearChecked: false, // this shard already had its near-miss judged
  };
  if (kind === 'shard' && state.wave >= WAVES.zigzagFrom && state.rng() < 0.35) e.zigzag = true;
  if (kind === 'shard' && state.wave >= WAVES.splitterFrom && state.rng() < 0.25) e.split = true;
  // Explicit overrides win over the random rolls above: a caller that passes
  // { split: false } must get a shard that never splits (splitter children).
  Object.assign(e, extra);
  state.entities.push(e);
  return e;
}

function spawnTick(state) {
  // A stream is an independent roll: it must not eat the shard band.
  if (state.wave >= WAVES.streamFrom && state.rng() < 0.12) {
    const x = range(state.rng, 60, VIEW_W - 60);
    for (let i = 0; i < 5; i += 1) spawnOne(state, 'spore', x + range(state.rng, -8, 8), -24 - i * 34);
    state.spawnedThisWave += 5;
    return;
  }
  const r = state.rng();
  const shard = shardChance(state);
  if (r < shard) {
    spawnOne(state, 'shard');
    return;
  }
  // Only enabled outcomes occupy a band: stars from wave 3, hearts from wave 2.
  let band = shard;
  if (state.wave >= 3) {
    if (r < band + ODDS.star) {
      spawnOne(state, 'star');
      return;
    }
    band += ODDS.star;
  }
  if (state.wave >= 2) {
    if (r < band + ODDS.heart) {
      spawnOne(state, 'heart');
      return;
    }
    band += ODDS.heart;
  }
  // Only spores count toward the wave quota (as the config documents).
  spawnOne(state, 'spore');
  state.spawnedThisWave += 1;
}

function nextWave(state) {
  state.wave += 1;
  state.spawnedThisWave = 0;
  state.banner = { text: `WAVE ${state.wave}`, t: 0, life: 1.6 };
  sfxWave();
}

function gameOver(state) {
  state.screen = 'over';
  state.over = true;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state);
  }
  sfxGameOver();
}

function loseLife(state, x, y) {
  state.lives -= 1;
  state.combo = 0;
  state.player.invuln = PLAYER.invulnAfterHit;
  state.shake = 0.45;
  burst(state, x, y, COLORS.danger, 22, 260);
  floater(state, x, y - 30, '-1 NYAWA', COLORS.danger);
  sfxHit();
  if (state.lives <= 0) gameOver(state);
}

function catchSpore(state, e) {
  state.caught += 1;
  state.combo += 1;
  state.comboBest = Math.max(state.comboBest, state.combo);
  const gained = SCORE.spore * comboMult(state.combo);
  state.score += gained;
  burst(state, e.x, e.y, COLORS.spore, 10, 180);
  floater(state, e.x, e.y - 18, `+${gained}`, COLORS.gold);
  sfxPickup(state.combo);
}

function clearShards(state) {
  let cleared = 0;
  for (const e of state.entities) {
    if (e.kind === 'shard') {
      burst(state, e.x, e.y, COLORS.shard, 8, 200);
      cleared += 1;
    }
  }
  state.entities = state.entities.filter((e) => e.kind !== 'shard');
  if (cleared > 0) {
    state.score += cleared * SCORE.clearShard;
    floater(state, VIEW_W / 2, 180, `+${cleared * SCORE.clearShard} BERSIH!`, COLORS.starPickup);
  }
  state.flash = 0.25;
  sfxStar();
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// One fixed step of the game. `input` is {mouseX, left, right, clicks[], dashKey}.
export function step(state, input, dt) {
  state.time += dt;
  const p = state.player;

  // Timers decay.
  if (p.dashT > 0) p.dashT -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.invuln > 0) p.invuln -= dt;
  if (state.shake > 0) state.shake -= dt;
  if (state.flash > 0) state.flash -= dt;
  if (state.banner) {
    state.banner.t += dt;
    if (state.banner.t > state.banner.life) state.banner = null;
  }

  // Particles and floaters always animate, even on the title screen.
  for (const pt of state.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 320 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.t < pt.life);
  for (const f of state.floaters) {
    f.t += dt;
    f.y -= 34 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.t < f.life);

  if (state.screen !== 'play') return;

  // --- player movement: mouse chases, keys push, dash bursts ---
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;
  if (move !== 0) p.dir = move;
  // Held arrows win over the mouse: while a key is down the drone must not
  // be dragged back toward a stale pointer position. Mouse attraction is
  // also suspended mid-dash: the dash is a latched burst in one direction,
  // and the mouse must not bend it (or flip it) while it runs.
  if (move === 0 && p.dashT <= 0 && input.mouseX !== null && input.mouseX !== undefined) {
    const dx = input.mouseX - p.x;
    p.x += dx * Math.min(1, PLAYER.mouseLerp * dt);
    if (Math.abs(dx) > 4) p.dir = dx > 0 ? 1 : -1;
  }
  p.x += move * PLAYER.speed * dt;

  // Dash: a click (or Space) while the cooldown is ready.
  const wantDash = (input.clicks && input.clicks.length > 0) || input.dashKey;
  if (wantDash && p.dashCd <= 0 && p.dashT <= 0) {
    p.dashT = PLAYER.dashTime;
    p.dashCd = PLAYER.dashCooldown;
    p.dashDir = p.dir;
    p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.08);
    burst(state, p.x, p.y, COLORS.player, 8, 160);
  }
  if (p.dashT > 0) p.x += p.dashDir * PLAYER.dashSpeed * dt;
  p.x = Math.max(24, Math.min(VIEW_W - 24, p.x));
  if (input.clicks) input.clicks.length = 0;
  input.dashKey = false;

  // Trail sparkles while moving fast.
  p.trail -= dt;
  if ((p.dashT > 0 || Math.abs(move) > 0) && p.trail <= 0) {
    p.trail = 0.05;
    state.particles.push({
      x: p.x - p.dir * 14, y: p.y + 6,
      vx: -p.dir * 40, vy: 30,
      t: 0, life: 0.35, color: COLORS.player, size: 3,
    });
  }

  // --- spawning ---
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnTick(state);
    state.spawnTimer = spawnInterval(state) * range(state.rng, 0.85, 1.15);
  }
  if (state.spawnedThisWave >= WAVES.quotaPerWave) nextWave(state);

  // --- entities: fall, sway, split, collide ---
  const prevY = new Map();
  for (const e of state.entities) prevY.set(e, e.y);
  const newborns = [];   // splitter children: queued, spawned after this loop
  const splitGone = new Set(); // parents that broke apart and stop falling
  for (const e of state.entities) {
    e.y += e.vy * dt;
    e.rot += e.vr * dt;
    e.sway += e.swaySpeed * dt;
    e.x += Math.sin(e.sway) * FALL.swayAmp * dt * (e.kind === 'spore' ? 1 : 0.6);
    if (e.zigzag) e.x += Math.sin(e.sway * 2.2) * 90 * dt;
    if (e.split && e.y > 190 && !e.hasSplit) {
      e.hasSplit = true;
      // Children queue until after this loop: they must not be visited
      // (and split again) in the same update that made them.
      newborns.push({ x: e.x - 26, y: e.y, vy: e.vy * 1.1, vx: -55 });
      newborns.push({ x: e.x + 26, y: e.y, vy: e.vy * 1.1, vx: 55 });
      burst(state, e.x, e.y, COLORS.shard, 8, 150);
      splitGone.add(e); // the parent breaks apart; it does not keep falling
    }
    e.x += (e.vx || 0) * dt;
    if (e.x < 16) { e.x = 16; e.vx = Math.abs(e.vx || 0); }
    if (e.x > VIEW_W - 16) { e.x = VIEW_W - 16; e.vx = -Math.abs(e.vx || 0); }
  }
  for (const n of newborns) {
    spawnOne(state, 'shard', n.x, n.y, { vy: n.vy, vx: n.vx, split: false });
  }
  if (splitGone.size > 0) state.entities = state.entities.filter((e) => !splitGone.has(e));

  // Collisions with the drone. Stars resolve first: a star clears the
  // board, and a shard cleared by it must not damage the player later in
  // this same update.
  const dead = new Set();
  let starTouched = false;
  for (const e of state.entities) {
    if (e.kind !== 'star') continue;
    if (dist(e.x, e.y, p.x, p.y) < e.r + PLAYER.radius - 2) {
      dead.add(e);
      starTouched = true;
    }
  }
  if (starTouched) clearShards(state);

  for (const e of state.entities) {
    const d = dist(e.x, e.y, p.x, p.y);
    const touch = d < e.r + PLAYER.radius - 2;
    if (!touch) continue;
    if (e.kind === 'spore') {
      catchSpore(state, e);
      dead.add(e);
    } else if (e.kind === 'heart') {
      state.lives = Math.min(5, state.lives + 1);
      floater(state, e.x, e.y - 18, '+1 NYAWA', COLORS.heart);
      burst(state, e.x, e.y, COLORS.heart, 12, 180);
      dead.add(e);
    } else if (e.kind === 'shard') {
      if (p.invuln <= 0) {
        loseLife(state, p.x, p.y);
        dead.add(e);
        if (state.screen !== 'play') break;
      }
    }
  }
  if (dead.size > 0) state.entities = state.entities.filter((e) => !dead.has(e));

  // Near-miss: only after contact is resolved, and only for a shard that
  // crossed the drone's line this step WITHOUT touching it (a shard that
  // overlaps the drone — even during invulnerability — pays nothing).
  if (state.screen === 'play') {
    for (const e of state.entities) {
      if (e.kind !== 'shard' || e.nearChecked) continue;
      const wasAbove = prevY.get(e) < p.y;
      const nowBelow = e.y >= p.y;
      if (wasAbove && nowBelow) {
        e.nearChecked = true;
        const d = Math.abs(e.x - p.x);
        const touchDist = e.r + PLAYER.radius - 2;
        if (d > touchDist && d < PLAYER.radius + SCORE.nearMissDist) {
          state.nearMisses += 1;
          state.score += SCORE.nearMiss;
          floater(state, p.x, p.y - 44, `RISIKO +${SCORE.nearMiss}`, COLORS.player);
          sfxNearMiss();
        }
      }
    }
  }

  // Things that reach the ground.
  const fallen = [];
  for (const e of state.entities) {
    if (e.y > VIEW_H - 6) {
      fallen.push(e);
      if (e.kind === 'spore' && state.combo > 0) {
        state.combo = 0;
        floater(state, e.x, VIEW_H - 60, 'KOMBO PUTUS', COLORS.hudDim);
      }
    }
  }
  if (fallen.length > 0) state.entities = state.entities.filter((e) => !fallen.includes(e));
}
