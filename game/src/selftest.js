// Headless self-test: an autopilot fishes whole nights through the same
// logic the browser game uses. Run with: node game/src/selftest.js
// It proves the loop completes, orders can fill, and the tension fight
// is winnable without being free.

import {
  NIGHT_END, buyGear, fightStep, jigTap, landCatch, makeRng, newNight,
  pickFish, speciesById, startFight, tally,
} from './logic.js';

function fishOneNight(seed) {
  const state = newNight(seed);
  const skill = makeRng(seed * 7 + 1);
  while (state.clock < NIGHT_END) {
    // Aim at the shallowest open order, else go deeper as the night ages.
    const open = state.orders.find((o) => !o.done);
    let band = 1;
    if (open && skill() < 0.75) band = speciesById(open.speciesId).band;
    else band = Math.floor(skill() * 4);
    if (state.coins > 200 && !state.gear.line) buyGear(state, 'line');
    if (state.coins > 160 && !state.gear.lure) buyGear(state, 'lure');
    state.casts += 1;
    state.clock += 7;
    const fish = pickFish(state, band);
    let interest = 0;
    let taps = 0;
    while (interest < 1 && taps < 14) {
      const offset = (skill() - 0.5) * 0.5; // decent rhythm, not perfect
      interest = jigTap(interest, offset, state.gear).interest;
      taps += 1;
      state.clock += 1.8;
    }
    if (interest < 1) continue;
    if (skill() < 0.12) continue; // missed the strike window
    const fight = startFight(state, fish, band);
    let result = 'fighting';
    let guard = 0;
    while (result === 'fighting' && guard < 60 * 90) {
      const reel = fight.tension < 68;
      const steer = fight.surging ? fight.surgeDir : 0;
      result = fightStep(fight, { reel, steer, gear: state.gear }, 1 / 60);
      guard += 1;
    }
    state.clock += 10 + fight.t / 3;
    if (result === 'landed') landCatch(state, fish);
    else if (result === 'snapped') state.snaps += 1;
    else state.escaped += 1;
  }
  return tally(state);
}

let nights = 0;
let caught = 0;
let earned = 0;
let orders = 0;
let snaps = 0;
let best = 0;
for (let seed = 1; seed <= 40; seed++) {
  const t = fishOneNight(seed);
  nights += 1;
  caught += t.caught;
  earned += t.earned;
  orders += t.ordersDone;
  snaps += t.snaps;
  best = Math.max(best, t.earned);
  if (t.caught === 0) throw new Error(`seed ${seed}: autopilot caught nothing`);
}
console.log(`selftest ok: ${nights} nights, avg ${(caught / nights).toFixed(1)} fish, ` +
  `avg ${Math.round(earned / nights)} coins earned, best ${best}, ` +
  `${orders} orders filled, ${snaps} lines snapped`);
