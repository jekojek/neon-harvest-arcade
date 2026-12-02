# NEON HARVEST — Make the best arcade game

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jekojek/neon-harvest-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jekojek/neon-harvest-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**NEON HARVEST** — a firefly drone harvests golden spores in a violet storm. Built for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) on make.fun. Play it here: https://jekojek.github.io/neon-harvest-arcade/

Referral: build your own on [make.fun](https://make.fun/?ref=xesesfrd) with code `xesesfrd`.

## How to play

- **Move:** mouse or ArrowLeft / ArrowRight (A / D) — the drone follows your cursor
- **Dash:** left click or Space (short burst + brief invulnerability, 1.5s cooldown)
- **Catch** golden spores for +10 × combo (×2 at 5 in a row, ×3 at 10, ×4 at 15)
- **Dodge** violet shards — one hit costs a life
- **Risk pays:** a shard that whizzes past within a whisker scores RISIKO +5
- A spore that hits the ground breaks your combo. Hearts (+1 life) and stars (clear the screen) appear rarely from wave 2–3 on
- Waves escalate: zigzag shards from wave 2, splitter shards from wave 3, spore streams from wave 4
- Click or press R to start instantly, and again to restart after game over

## What the screenshots show

1. `1-cover.jpg` — real mid-play: score, lives, wave, combo bar, spores and shards
2. `2-wave.jpg` — wave 3 with splitter shards
3. `3-risk.jpg` — a RISIKO +5 near-miss paying off
4. `4-gameover.jpg` — game over with the final score

Screenshots are real renders of the game's own code (staged through the real rules in `game/src/shots.js` — see the comment there).

## Layout

- `main.ts` — entrypoint (Node 22 stdlib only): copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the playable game (static files, no network)
- `game/src/config.js` — tuning & palette
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — WebAudio synth (no audio files)
- `game/src/input.js` — mouse, keyboard, touch
- `game/src/world.js` — simulation: spawning, collisions, score
- `game/src/render.js` — canvas drawing + HUD
- `game/src/shots.js` — screenshot staging through the real rules
- `game/src/main.js` — game loop & wiring
- `vendor/makefun-game.ts` — the kit's library, unchanged

## Run it locally

```sh
node serve.ts   # then open http://localhost:8080
```

Hand in (outside the grader):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
