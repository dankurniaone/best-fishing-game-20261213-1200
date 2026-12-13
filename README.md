# Lantern Tide — Night Market Run

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

[Bounty page](https://make.fun/bounty/best-fishing-game-20261213-1200)

One boat, one lantern, three order tickets from the night-market chefs.
The sonar shows fish drifting in four depth bands. Pick a band, drop the
glow lure to that depth, and jig it on the pulse to draw a fish in. Strike
when it bites, then work the tension gauge: hold to reel, ease off when it
surges, steer with the run, and mind your drag setting. Fill the chefs'
orders before dawn at 04:00 and the bonuses stack up.

Twelve species live under the boat, three per band, from Lantern Sardine at
the surface to the Old Mother in the abyss. Deeper pays better and fights
harder. Coins buy a brighter lantern, braided line, a glow lure and a
harbor reel at the market, where the night's log also lives.

## How to play

- W/S or the mouse chooses a depth band. Mouse aims, Space drops the lure.
- Tap Space as the pulse ring lands on the lure. Clean jigs build
  interest; wild ones spook the fish.
- Press Space the moment the bite mark pops.
- In the fight, hold Space to reel. Let go when tension runs hot, steer
  with A/D in the direction the fish runs, Q/E sets the drag.
- B opens the harbor market and the night's log. Keys 1–4 buy gear.
- P pauses, M mutes, R starts another night after dawn.

## Run it

Plain static files under `game/`, no build step, no network requests.
Serve that folder and open it in a desktop browser:

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Add `?seed=42` for a different night. The rules also run headless:

```sh
node game/src/selftest.js   # an autopilot fishes 40 whole nights
```

Hand the entry in with Node 22:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Layout

- `game/src/species.js` — the twelve species and four depth bands.
- `game/src/logic.js` — pure rules: orders, jigging, the tension fight, shop.
- `game/src/fishart.js` — every species drawn from its own numbers.
- `game/src/sea.js` — moon, harbor, boat, lantern, sonar silhouettes.
- `game/src/hud.js` — top bar, order tickets, tension gauge, market ledger.
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files.
- `game/src/main.js` — the state machine and input.
- `game/src/selftest.js` — the headless autopilot check.
- `vendor/makefun-game.ts` — the kit library, copied unchanged.
- `main.ts` — the hand-in program.

Everything is drawn in code. There are no image, audio or font files.
