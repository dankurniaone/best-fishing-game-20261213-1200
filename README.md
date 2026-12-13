# Heron Lake — One Day's Catch

![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dankurniaone/best-fishing-game-20261213-1200/reward.svg)

Entry for the make.fun bounty [Make the best fishing game](https://make.fun/c/best-fishing-game-20261213-1200).

One day on a quiet lake. You fish from a dock next to a heron who has seen
it all. Cast into the deep pocket, press when the bobber goes under, then
fight the fish in without snapping the line. Every catch is counted in the
logbook with its species, weight and coin value. Spend coins on a better
rod, lure and line. Earn 800 coins before the light goes at 18:00.
Spending coins on gear does not move the quota backwards.

## How to play

- Hold mouse or Space to charge a cast, release to throw. The green band
  lands in deep water, where bigger fish sit.
- Press again the moment the bobber goes under and the red mark pops.
- In the fight, hold to reel. Let go when the tension meter runs hot.
  Steer with A and D, or the arrow keys, in the direction the fish runs.
- B opens the logbook and tackle shop between casts. Keys 1, 2, 3 buy gear.
- P pauses, M mutes, R starts a new day.

Twelve species live in the lake, from Pebble Minnow to the Heron King.
The sky, sun and water change colour as the day runs from 06:00 to 18:00.

## Run it

The game is plain static files under `game/`, no build step and no network
requests. Serve that folder and open it in a desktop browser:

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

Add `?seed=42` for a different lake, `?auto=1` to watch the demo angler.

Hand the entry in with Node 22:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Layout

- `game/index.html` and `game/src/main.js` — the game: scene, input, sound.
- `game/src/logic.js` — the pure rules: species, rarity, the fight, the shop.
  A node script can import it and play whole days without a browser.
- `screenshots/` — four frames from the game itself.
- `vendor/makefun-game.ts` — the kit library, copied unchanged.
- `main.ts` — the hand-in program.

Sound is WebAudio oscillators and filtered noise. There are no audio files,
no images and no fonts to load. Everything is drawn in code.
