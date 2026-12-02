# Starfall Salvage

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Izunna01/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Izunna01/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game, built for the make.fun
[“Make the best arcade game”](https://make.fun/bounty/best-arcade-game-20261201-2000)
bounty. No libraries, no network: plain canvas, ES modules and synthesised
WebAudio sound.

## The game

You fly a salvage drone through a falling star-metal field. Catch the shards,
bank them at the furnace, and dodge the void mines.

- **Catch** — iron (10), amber (25), aurora (50) and rare golden comets (100)
  rain from the sky. Touch one to grab it; the drone holds three.
- **Bank** — fly your hold down to the furnace bay. Banking three at once pays
  ×1.5 per shard, and clean banks in a row build a streak up to ×2.
- **Dodge** — a void mine costs a life and your whole cargo. Aegis shields,
  magnets, slow fields and double-ore power-ups drift down to help.
- **Waves** — every 20 seconds a new wave falls faster and thicker; every
  third wave is a meteor shower, and from wave 4 the ember wind shoves you
  sideways. **Lose** — let the mines take all three lives.

## Controls

| Key / click | Does |
| --- | --- |
| Arrows / WASD | Fly the drone |
| Mouse | Steer toward the cursor |
| Space / Enter / click | Launch · Play again |
| P / Esc | Pause |
| R | Instant restart |

## Run it

```sh
node serve.ts            # http://localhost:8080
```

Hand it in (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).

## Screenshots

Four real renders of the game's own code, staged deterministically
(`game/src/shots.js`, `?shot=title|play|frenzy|over&seed=1`):

1. `1-title.jpg` — title screen over the drifting field
2. `2-play.jpg` — wave 2: banking a full hold, streak ×1.50
3. `3-frenzy.jpg` — wave 3 meteor shower, double-ore running
4. `4-over.jpg` — game over: final score 2659, wave 10, 54 ore banked

## Structure

```
game/
  index.html          the page (canvas 1280×720, scaled to the window)
  src/
    config.js         tuning: drone, furnace, ore, waves, power-ups, palette
    random.js         seeded RNG (mulberry32)
    input.js          keyboard and mouse: vector, steering, actions
    scoring.js        bank payouts, hold and streak multipliers
    world.js          drone physics, spawning, collisions, banking, waves, wind
    particles.js      sparks, shockwave rings, floating score text
    audio.js          synthesised sound effects and music (WebAudio, no files)
    render.js         nebula, furnace, ore, mines, drone, HUD and screens
    shots.js          deterministic staging for the four screenshots
    main.js           fixed-step loop, input, events, screenshot mode
main.ts               hand-in program: copies game/ + screenshots/, writes dossier.json
serve.ts              tiny static server for local play-testing
shots.json            the four screenshot URLs
vendor/
  makefun-game.ts     make.fun's vendored library, unchanged
```

## Licence

MIT — see [LICENSE](LICENSE).
