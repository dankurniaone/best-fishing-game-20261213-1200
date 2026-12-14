// Pure rules for Driftline: casting, the drag-free drift, the rise,
// the fight, and what a fish is worth. No canvas, no DOM, so the
// headless autopilot in selftest.js fishes the same rules the player does.

import { POOLS, FLIES, SPECIES, hatchAt, DAY_START, DAY_END } from './river-data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function newDay(seed) {
  return {
    rng: makeRng(seed),
    hour: DAY_START + 0.4,
    pool: 0,
    fly: 'midge',
    coins: 60,
    caught: 0,
    keptKg: 0,
    bestCm: 0,
    log: [],            // {species, cm, kg, pool, fly, kept, coins}
    stamps: {},         // poolId -> true once a fish is landed there
    gear: {},           // gearId -> true
    casts: 0,
    rises: 0,
    refusals: 0,
    weather: 'sun',     // sun | cloud | rain, re-rolled as the day turns
    weatherUntil: DAY_START + 3,
  };
}

export function weatherAt(day) {
  if (day.hour >= day.weatherUntil) {
    const r = day.rng();
    day.weather = r < 0.45 ? 'sun' : r < 0.8 ? 'cloud' : 'rain';
    day.weatherUntil = day.hour + 2 + day.rng() * 2;
  }
  return day.weather;
}

// How well the tied-on fly matches what is hatching, 0..1.
// Cloud and rain bring fish up; bright sun makes them picky.
export function flyMatch(day) {
  const hatch = hatchAt(day.hour);
  let m = day.fly === hatch.fly ? 1 : day.fly === 'beetle' ? 0.55 : 0.22;
  const w = weatherAt(day);
  if (w === 'cloud') m = Math.min(1, m + 0.12);
  if (w === 'rain') m = Math.min(1, m + 0.2);
  if (w === 'sun' && day.hour > 11 && day.hour < 15) m *= 0.8;
  return m;
}

// A cast: aim error in metres, power 0..1 against the distance the
// player meant, wind pushing sideways. Returns where the fly lands
// relative to the rising fish and a plain-words grade.
export function castLanding(day, aimErr, power, meant, wind) {
  const reach = day.gear.rod ? 1.18 : 1;
  const dist = power * reach;
  const short = meant - dist;
  const off = Math.hypot(aimErr + wind * 0.35, short * 2.2);
  const grade = off < 0.35 ? 'on its nose' : off < 0.8 ? 'in the lane'
    : off < 1.5 ? 'a long look' : 'spooked water';
  return { off, grade, spooked: off >= 1.5 };
}

// One tick of the drift. The fly rides its seam; the line belly is
// dragged by the faster water between angler and fly. Mending throws
// the belly upstream and buys drag-free metres. drag 0..1.
export function driftStep(state, dt, mend) {
  const pool = POOLS[state.pool];
  const seam = pool.seams[state.seam];
  state.flyX += seam * dt * 46;                 // px per second downstream
  const bellyRate = 0.16 + Math.abs(pool.seams[0] - seam) * 0.22;
  state.drag += bellyRate * dt * (state.waders ? 0.62 : 1);
  if (mend) {
    state.drag = Math.max(0, state.drag - (state.rod ? 0.5 : 0.36));
    state.mends += 1;
  }
  state.drag = Math.min(1, state.drag);
  return state;
}

// When the fly crosses a rising fish: does it eat, refuse, or ignore?
// A dragging fly is refused by any fish that can see it.
export function riseVerdict(day, off, drag) {
  const match = flyMatch(day);
  const pool = POOLS[day.pool];
  if (off > 1.5) return 'spooked';
  if (drag > 0.62) return 'refused-drag';
  const p = (0.25 + 0.7 * match) * (1 - off * 0.35) * (0.55 + 0.45 * pool.clarity);
  const r = day.rng();
  if (r < p) return 'eat';
  if (r < p + 0.3 * match) return 'refused-fly';
  return 'ignored';
}

export function rollFish(day) {
  const pool = POOLS[day.pool];
  const id = pool.fish[Math.floor(day.rng() * pool.fish.length)];
  const sp = SPECIES[id];
  const t = Math.pow(day.rng(), 1.6);           // most fish modest, few lunkers
  const cm = Math.round(sp.len[0] + t * (sp.len[1] - sp.len[0]));
  const kg = Math.round(Math.pow(cm / 100, 3) * 11 * 10) / 10;
  return { id, cm, kg, stamina: 0.55 + sp.fight * (cm / sp.len[1]) };
}

export function fishValue(fish, kept) {
  const sp = SPECIES[fish.id];
  if (!kept) return Math.round(4 + fish.cm * 0.14);   // river credit for release
  return Math.round(fish.kg * sp.priceKg * (fish.cm > sp.len[1] * 0.85 ? 1.5 : 1));
}

// One tick of the fight. reel: holding. steer: -1,0,1 rod direction.
// The fish runs, jumps and sulks on its own clock; tension is the
// player's to keep between slack (hook pulls) and snap.
export function fightStep(f, dt, reel, steer, rng) {
  f.clock += dt;
  if (f.clock > f.nextMove) {
    const r = rng();
    f.mode = r < f.jumpP ? 'jump' : r < 0.72 ? 'run' : 'sulk';
    f.runDir = rng() < 0.5 ? -1 : 1;
    f.nextMove = f.clock + 0.9 + rng() * 1.3;
    if (f.mode === 'jump') f.jumpT = 0;
  }
  if (f.mode === 'jump') f.jumpT += dt * 2.2;
  const surge = f.mode === 'run' ? 0.34 : f.mode === 'jump' ? 0.18 : 0.05;
  let tension = f.tension + surge * dt * f.power;
  if (reel) {
    tension += 0.34 * dt;
    f.dist -= dt * (f.mode === 'sulk' ? 4.2 : 2.1);
  } else {
    tension -= 0.78 * dt;
    f.dist += dt * (f.mode === 'run' ? 2.2 : 0.4);
  }
  if (steer !== 0 && steer === f.runDir && f.mode === 'run') tension -= 0.32 * dt;
  if (steer !== 0 && steer !== f.runDir && f.mode === 'run') tension += 0.2 * dt;
  if (f.mode === 'jump' && reel) tension += 0.6 * dt;   // never reel a jumping fish
  f.tension = Math.max(0, Math.min(1.15, tension));
  f.dist = Math.max(2, Math.min(46, f.dist));
  f.stamina -= dt * (reel && f.tension > 0.3 && f.tension < 0.88 ? 0.095 : 0.02);
  if (f.tension >= 1.1) return 'snapped';
  if (f.tension <= 0.02 && f.clock > 1.2) { f.slack += dt; if (f.slack > 0.9) return 'pulled'; }
  else f.slack = 0;
  if (f.dist <= 4.2 && f.stamina < 0.42) return 'net-ready';
  if (f.stamina <= 0) return 'net-ready';
  return 'fighting';
}

export function newFight(fish) {
  const sp = SPECIES[fish.id];
  return {
    fish, dist: 24 + fish.cm * 0.3, tension: 0.45, stamina: fish.stamina,
    mode: 'run', runDir: 1, clock: 0, nextMove: 0.8, jumpT: 0,
    jumpP: sp.jumps * 0.4, power: 0.6 + sp.fight * 0.55, slack: 0,
  };
}

export function landFish(day, fish, kept) {
  const coins = fishValue(fish, kept);
  day.coins += coins;
  day.caught += 1;
  if (kept) day.keptKg = Math.round((day.keptKg + fish.kg) * 10) / 10;
  day.bestCm = Math.max(day.bestCm, fish.cm);
  day.stamps[POOLS[day.pool].id] = true;
  day.log.unshift({
    species: fish.id, cm: fish.cm, kg: fish.kg, kept, coins,
    pool: POOLS[day.pool].name, fly: FLIES.find((f) => f.id === day.fly).name,
  });
  return coins;
}

export function travelTo(day, poolIdx) {
  if (poolIdx === day.pool) return 0;
  const mins = POOLS[poolIdx].travelMin;
  day.hour += mins / 60;
  day.pool = poolIdx;
  return mins;
}

export function passportScore(day) {
  const stamps = Object.keys(day.stamps).length;
  return day.coins + stamps * 35 + day.caught * 5;
}

export function dayOver(day) { return day.hour >= DAY_END; }

// The autopilot: a competent angler. Matches the hatch, walks pools
// for stamps, mends on time, eases off jumps. Used by selftest.js
// and by the ?shot= staging so screenshots show real states.
export function autopilotDay(seed) {
  const day = newDay(seed);
  let guard = 0;
  while (!dayOver(day) && guard++ < 400) {
    const wantStamp = POOLS.findIndex((p) => !day.stamps[p.id]);
    if (wantStamp >= 0 && day.rng() < 0.5) travelTo(day, wantStamp);
    day.fly = hatchAt(day.hour).fly;
    day.casts += 1;
    day.hour += 0.26 + day.rng() * 0.14;
    const cast = castLanding(day, (day.rng() - 0.5) * 0.7, 0.62 + day.rng() * 0.2, 0.72, (day.rng() - 0.5) * 0.6);
    if (cast.spooked) continue;
    const drift = { pool: day.pool, seam: 1, flyX: 0, drag: 0.1, mends: 0, rod: !!day.gear.rod, waders: !!day.gear.waders };
    for (let t = 0; t < 7; t++) driftStep(drift, 0.5, drift.drag > 0.4);
    const verdict = riseVerdict(day, cast.off, drift.drag);
    if (verdict !== 'eat') { if (verdict.startsWith('refused')) day.refusals += 1; continue; }
    day.rises += 1;
    const fish = rollFish(day);
    const f = newFight(fish);
    let outcome = 'fighting';
    for (let t = 0; t < 900 && outcome === 'fighting'; t++) {
      const reel = f.mode !== 'jump' && f.tension < 0.78;
      outcome = fightStep(f, 1 / 30, reel, f.runDir, day.rng);
    }
    if (outcome === 'net-ready') landFish(day, fish, fish.kg >= 0.8);
  }
  return day;
}
