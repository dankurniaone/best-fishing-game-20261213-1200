// Lantern Tide pure logic: seeded rng, night state, order tickets, the
// jigging rhythm, the tension fight and the market. No DOM in here, so the
// same module runs the browser game and the node self-test.

import { SPECIES, speciesInBand, speciesById } from './species.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const NIGHT_START = 20 * 60; // 20:00, minutes
export const NIGHT_END = 28 * 60;   // 04:00 next morning

export const SHOP = [
  { id: 'lantern', name: 'Brighter Lantern', price: 90, blurb: 'Sonar reads one band deeper, blips stay lit longer.' },
  { id: 'line', name: 'Braided Line', price: 120, blurb: 'Tension climbs 35% slower when a fish surges.' },
  { id: 'lure', name: 'Glow Lure', price: 80, blurb: 'Jigging interest builds 40% faster.' },
  { id: 'reel', name: 'Harbor Reel', price: 150, blurb: 'Reel speed up 30%, fish tire sooner.' },
];

const CHEFS = ['Chef Mara', 'Old Tio', 'Chef Ines', 'Widow Park', 'Chef Bento', 'Sister Luz'];

export function makeOrder(rng, night) {
  const pool = SPECIES.filter((s) => !s.rare && (night > 0.45 || s.band < 3));
  const sp = pool[Math.floor(rng() * pool.length)];
  const count = sp.band >= 2 ? 1 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 3);
  return {
    chef: CHEFS[Math.floor(rng() * CHEFS.length)],
    speciesId: sp.id,
    need: count,
    got: 0,
    bonus: Math.round(sp.coins * count * 0.9),
    done: false,
  };
}

export function newNight(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    clock: NIGHT_START,
    coins: 40,
    earned: 0,
    caught: [],
    orders: [makeOrder(rng, 0), makeOrder(rng, 0.2), makeOrder(rng, 0.4)],
    ordersDone: 0,
    gear: { lantern: false, line: false, lure: false, reel: false },
    casts: 0,
    snaps: 0,
    escaped: 0,
  };
  return state;
}

export function nightFraction(state) {
  return Math.min(1, Math.max(0, (state.clock - NIGHT_START) / (NIGHT_END - NIGHT_START)));
}

export function clockLabel(state) {
  const m = Math.floor(state.clock) % (24 * 60);
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

// Which fish is near the lure. Deeper bands pay more and fight harder;
// a brighter lantern makes the abyss reachable earlier in the night.
export function pickFish(state, band) {
  const pool = speciesInBand(band);
  const r = state.rng();
  let sp = pool[Math.floor(r * pool.length)];
  if (sp.rare && state.rng() > 0.35) sp = pool[0];
  const kg = sp.kg[0] + state.rng() * (sp.kg[1] - sp.kg[0]);
  return { species: sp, kg: Math.round(kg * 10) / 10 };
}

// Jigging: tap on the pulse. A tap inside the ring window builds interest;
// a sloppy tap adds a little, a wild one scares the fish off.
export function jigTap(interest, offset, gear) {
  const gain = gear.lure ? 1.4 : 1;
  if (Math.abs(offset) <= 0.12) return { interest: interest + 0.34 * gain, verdict: 'perfect' };
  if (Math.abs(offset) <= 0.28) return { interest: interest + 0.18 * gain, verdict: 'good' };
  if (Math.abs(offset) <= 0.45) return { interest: interest + 0.05, verdict: 'weak' };
  return { interest: Math.max(0, interest - 0.25), verdict: 'spooked' };
}

// One fight tick. The fish surges in telegraphed bursts; holding the reel
// gains line but climbs tension, easing off bleeds tension and loses a
// little line. Drag (0 loose .. 2 tight) trades gain against risk.
export function fightStep(fight, input, dt) {
  const f = fight;
  f.t += dt;
  f.surgeClock -= dt;
  if (f.surgeClock <= 0) {
    f.surging = !f.surging;
    f.surgeClock = f.surging ? 0.7 + f.rng() * 0.9 : 1.1 + f.rng() * 1.4;
    if (f.surging) f.surgeDir = f.rng() < 0.5 ? -1 : 1;
  }
  const dragGain = [0.65, 1, 1.45][f.drag];
  const dragRisk = [0.55, 1, 1.7][f.drag];
  const strength = f.species.fight * (0.7 + f.kg / 14) * (1 - f.tired * 0.55);
  if (input.reel) {
    f.distance -= (input.gear.reel ? 7.2 : 5.6) * dragGain * dt;
    f.tension += (f.surging ? 47 * strength : 13 * strength) * dragRisk
      * (input.gear.line ? 0.65 : 1) * dt;
    f.tired = Math.min(1, f.tired + dt * (input.gear.reel ? 0.055 : 0.042));
  } else {
    f.tension -= 24 * dt;
    f.distance += (f.surging ? 3.4 * strength : 0.7) * dt;
  }
  if (input.steer === f.surgeDir && f.surging) f.tension -= 16 * dt;
  if (input.steer === -f.surgeDir && f.surging) f.tension += 12 * dt;
  f.tension = Math.max(0, f.tension);
  f.distance = Math.max(0, Math.min(70, f.distance));
  if (f.tension >= 100) return 'snapped';
  if (f.distance <= 0.5) return 'landed';
  if (f.distance >= 69.5 && f.t > 20) return 'escaped';
  return 'fighting';
}

export function startFight(state, fish, band) {
  return {
    species: fish.species,
    kg: fish.kg,
    band,
    distance: 26 + band * 9 + state.rng() * 8,
    tension: 18,
    tired: 0,
    drag: 1,
    t: 0,
    surging: false,
    surgeClock: 1.4,
    surgeDir: 1,
    rng: state.rng,
  };
}

export function landCatch(state, fish) {
  const sp = fish.species;
  const value = Math.round(sp.coins * (0.7 + fish.kg / sp.kg[1] * 0.6));
  state.coins += value;
  state.earned += value;
  state.caught.push({ speciesId: sp.id, kg: fish.kg, value });
  let orderBonus = 0;
  for (const order of state.orders) {
    if (!order.done && order.speciesId === sp.id && order.got < order.need) {
      order.got += 1;
      if (order.got >= order.need) {
        order.done = true;
        state.ordersDone += 1;
        orderBonus += order.bonus;
        state.coins += order.bonus;
        state.earned += order.bonus;
      }
      break;
    }
  }
  return { value, orderBonus };
}

export function buyGear(state, id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item || state.gear[id] || state.coins < item.price) return false;
  state.coins -= item.price;
  state.gear[id] = true;
  return true;
}

export function tally(state) {
  const kg = state.caught.reduce((a, c) => a + c.kg, 0);
  const species = new Set(state.caught.map((c) => c.speciesId)).size;
  return {
    caught: state.caught.length,
    kg: Math.round(kg * 10) / 10,
    species,
    earned: state.earned,
    ordersDone: state.ordersDone,
    snaps: state.snaps,
  };
}

export { speciesById };
