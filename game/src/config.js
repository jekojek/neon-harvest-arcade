// NEON HARVEST — tuning & palette. One job: every number the game balances on.
export const VIEW_W = 960;
export const VIEW_H = 600;

export const PLAYER = {
  y: 528,
  radius: 16,
  speed: 620,          // px/s while a key is held
  mouseLerp: 14,       // how fast the drone chases the mouse (per second)
  dashSpeed: 1500,     // px/s during a dash
  dashTime: 0.16,      // seconds a dash lasts
  dashCooldown: 1.5,   // seconds between dashes
  invulnAfterHit: 1.6, // seconds of mercy after losing a life
};

export const FALL = {
  sporeSpeed: 150,     // base fall speed px/s (wave 1)
  shardSpeed: 185,
  speedPerWave: 16,    // extra px/s per wave
  spawnInterval: 0.5, // seconds between spawns (wave 1)
  intervalPerWave: 0.045, // spawn interval shrinks per wave (min 0.26)
  minInterval: 0.26,
  swayAmp: 26,         // horizontal sway of falling things, px
};

export const SCORE = {
  spore: 10,
  nearMiss: 5,
  nearMissDist: 40,    // a shard passing within this of the drone pays risk
  clearShard: 5,        // per shard cleared by a star pickup
  comboSteps: [5, 10, 15], // catches in a row -> multiplier 2, 3, 4
};

export const WAVES = {
  quotaPerWave: 26,     // spores spawned to finish a wave
  zigzagFrom: 2,        // wave that unlocks zigzag shards
  splitterFrom: 3,      // wave that unlocks splitter shards
  streamFrom: 4,        // wave that unlocks spore streams
};

export const ODDS = {
  shard: 0.34,          // base chance a spawn is a shard (grows per wave)
  shardPerWave: 0.03,
  heart: 0.025,         // rare +1 life (wave 2+)
  star: 0.02,           // rare screen-clear (wave 3+)
};

export const COLORS = {
  bgTop: '#0a1030',
  bgBottom: '#1b0f3c',
  star: '#cfe6ff',
  spore: '#ffd94a',
  sporeCore: '#fff3b0',
  shard: '#b44dff',
  shardCore: '#2a0a4d',
  heart: '#ff5d8f',
  starPickup: '#ffffff',
  player: '#37f2e2',
  playerRing: '#a5fff6',
  hudText: '#ffffff',
  hudDim: '#9db4e8',
  danger: '#ff5470',
  gold: '#ffd94a',
};

export const SHOT_SEED = 7;
