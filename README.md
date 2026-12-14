# Moonwell — Fish the Flooded Clock Tower

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

[Bounty page](https://make.fun/bounty/best-fishing-game-20261213-1200)

The clock tower flooded to the belfry, and something moved in. You fish
from the platform at the top, straight down sixty metres of drowned
stone: the Sunlit Steps, the Bell Gallery, the Gearworks, and the
Moonwell Deep, where the water goes dark and the eels carry their own
light. The tower clock is your timer. When the moon sets, the night is
graded against a 260-coin quota.

The catch is the trip back. The lure sinks past turning gears, and
whatever you hook has to come up past the same gears on a line that
sings when it is about to snap. Deep fish pay the rent and fight like
it. Shallow fish are safe, small, and not enough.

## How to play

- A/D or the mouse aims the drop. SPACE drops the lure.
- Steer with A/D on the way down. Gears cut the line.
- SPACE again to strike when a fish is inside the glowing ring.
- Hold SPACE to reel up. Ease off when the fish pulls, or the
  tension meter fills and the line snaps. Steer clear of the gears.
- Q pings sonar, three seconds of clear sight through the murk.
- At the surface, keys 1–3 fit upgrades: braided line, a glow lure
  with a wider bite ring, a brass winch.
- Five species, one per layer and a rare Clockwork Koi in the deep.
  Every catch lands in the night log with its size and price.
- M mutes. SPACE or R fishes another night after grading.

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

- `game/src/deep-data.js` — the shaft, four layers, species, gears, upgrades.
- `game/src/deep-rules.js` — pure simulation: drop, strike, reel, tension, autopilot.
- `game/src/deep-art.js` — five fish silhouettes, gears, bells, drawn in code.
- `game/src/main.js` — canvas scene, HUD, log, shop, input, sound.
- `game/src/selftest.js` — the headless autopilot check.
- `vendor/makefun-game.ts` — the kit library, copied unchanged.
- `main.ts` — the hand-in program.

Everything is drawn in code. There are no image, audio or font files.
