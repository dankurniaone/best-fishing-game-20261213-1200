# Driftline — One River, Five Pools

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

[Bounty page](https://make.fun/bounty/best-fishing-game-20261213-1200)

A fly fishing day on one river, 06:00 to last light. Five pools fish
differently, from Heron Riffle's shallow runs to the white water at
Salmon Stairs, and walking between them costs daylight. What hatches
changes by the hour, midges at dawn to the spinner fall at dusk, and
the fish check your fly against it. Cast to a rise ring, then mend the
line so the fly drifts drag-free through three current seams. A
dragging fly gets refused, nose up and gone. Strike on the rise, work
the tension, ease off when the fish jumps, and net it close.

Six species live in the river, rainbow and brown trout, grayling with
its sail fin, char, salmon and pike. Keep a fish to sell it or release
it for river credit. Coins buy a longer rod, chest waders, a wider net
and a box of foam beetles. Land a fish in each pool to stamp the river
passport. 900 points fills it.

## How to play

- Mouse aims at a rise ring. Hold Space or the mouse to charge the
  cast, release to throw. Watch the wind flag.
- Keys 1–6 pick a fly. The gold HATCH tag marks what is hatching.
- During the drift, mend with A/D or a click. The drag meter tells
  you when the current starts pulling your fly.
- Press Space the moment the fish rises.
- In the fight, hold Space to reel. Let go when it jumps, steer with
  A/D against the run, press N for the net when it is close and tired.
- Q W E R T walk between pools. B opens the passport map, day log
  and tackle shop. P pauses, M mutes, R starts another day at dusk.

## Run it

Plain static files under `game/`, no build step, no network requests.
Serve that folder and open it in a desktop browser:

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Add `?seed=42` for a different day. The rules also run headless:

```sh
node game/src/selftest.js   # an autopilot fishes 40 whole days
```

Hand the entry in with Node 22:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Layout

- `game/src/river-data.js` — five pools, the hatch clock, flies, species, gear.
- `game/src/drift-rules.js` — pure rules: casting, drag, refusals, the fight, the autopilot.
- `game/src/trout-art.js` — every species drawn from its numbers, plus the angler.
- `game/src/river-scene.js` — sky by the hour, hills, landmarks, three current seams.
- `game/src/panels.js` — top bar, fly box, passport map, log, shop, catch card.
- `game/src/sound.js` — synthesized WebAudio river, cast, rise and reel.
- `game/src/main.js` — the state machine and input.
- `game/src/selftest.js` — the headless autopilot check.
- `vendor/makefun-game.ts` — the kit library, copied unchanged.
- `main.ts` — the hand-in program.

Everything is drawn in code. There are no image, audio or font files.
