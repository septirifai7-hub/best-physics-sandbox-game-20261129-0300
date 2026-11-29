# best-physics-sandbox-game-20261129-0300

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/septirifai7-hub/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/septirifai7-hub/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Gravity Workshop — a 2D physics sandbox game with a custom rigid-body engine written from scratch. Build towers, bridges and cars, switch gravity between the Moon, Earth and Jupiter, blow things up, and launch a drivable car off a ramp. The challenge: build a structure taller than the red target line.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser and play with mouse and keyboard — no build step, no network requests, no libraries.

## How to play

- **1–9** pick a tool: Crate, Ball, Plank, Wheel, Car, Tower, Bomb, Grab, Erase
- **Mouse** click to place a part; drag with Grab to pick bodies up and fling them
- **A / D** or **← / →** drive the car — launch it off the ramp
- **G** cycle gravity: Moon → Earth → Jupiter
- **Space** pause · **T** tower · **V** car · **C** clear the board · **R** reset · **H** help

## How it works

- `game/src/physics.js` — the engine: circles and boxes, SAT collision, sequential-impulse solver with friction and restitution, distance joints for the car axles, fixed 120 Hz timestep
- `game/src/world.js` — the world: boundaries, ramp, spawners, the car, the tower, the bridge, bombs, and the height challenge
- `game/src/render.js` — canvas drawing: procedural material textures, sky, ground, toolbar, target line, height meter, banners
- `game/src/input.js` — mouse tools, keyboard shortcuts, the grab spring, car driving
- `game/src/shots.js` — scripted screenshot scenes (`?shot=play|build|collapse|vehicle&seed=1`), seeded and frozen for reproducible renders
- `game/src/config.js` — world size, gravity presets, materials, palette
- `game/src/random.js` — seeded RNG so every scene builds the same way every time
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=zyyqqmfs&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
