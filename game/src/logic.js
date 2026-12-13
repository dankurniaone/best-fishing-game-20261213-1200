// Heron Lake: the pure rules. No canvas, no DOM, so a plain node script can
// play thousands of casts through exactly the numbers the browser game uses.

// mulberry32: tiny seeded generator. Same seed, same lake, every time.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c9c2', odds: 0.58 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08a', odds: 0.25 },
  rare:      { label: 'Rare',      color: '#5fb8e8', odds: 0.115 },
  epic:      { label: 'Epic',      color: '#c792ea', odds: 0.045 },
  legendary: { label: 'Legendary', color: '#ffc857', odds: 0.01 },
};

// Twelve fish that live in this one lake. body/belly/fin drive the drawing,
// fight is how hard it pulls, depth is where it likes to sit (0 surface, 1 bed).
export const SPECIES = [
  { id: 'minnow',  name: 'Pebble Minnow',   rarity: 'common',    kg: [0.08, 0.3],  coins: 4,   fight: 0.25, depth: 0.25, body: '#a8b8a4', belly: '#e6ead2', fin: '#7d9279', shape: 0.34 },
  { id: 'perch',   name: 'Amber Perch',     rarity: 'common',    kg: [0.3, 1.1],   coins: 11,  fight: 0.45, depth: 0.45, body: '#d99a3d', belly: '#f7e3b0', fin: '#b06a24', shape: 0.46 },
  { id: 'roach',   name: 'Silver Roach',    rarity: 'common',    kg: [0.25, 0.9],  coins: 9,   fight: 0.4,  depth: 0.35, body: '#b9cdd6', belly: '#eef6f8', fin: '#7fa3b3', shape: 0.4 },
  { id: 'bream',   name: 'Copper Bream',    rarity: 'common',    kg: [0.6, 2.2],   coins: 16,  fight: 0.55, depth: 0.7,  body: '#b5763a', belly: '#ecd3a4', fin: '#8a5226', shape: 0.58 },
  { id: 'tench',   name: 'Moss Tench',      rarity: 'uncommon',  kg: [0.8, 2.8],   coins: 28,  fight: 0.7,  depth: 0.85, body: '#5f7d3c', belly: '#c9d69a', fin: '#41592a', shape: 0.5 },
  { id: 'trout',   name: 'Ember Trout',     rarity: 'uncommon',  kg: [0.5, 2.4],   coins: 34,  fight: 0.95, depth: 0.4,  body: '#c96f4a', belly: '#f6ddba', fin: '#96502f', shape: 0.42, spots: '#7a3b22' },
  { id: 'pike',    name: 'Reed Pike',       rarity: 'uncommon',  kg: [1.2, 4.5],   coins: 44,  fight: 1.1,  depth: 0.55, body: '#6d8f57', belly: '#dde8bd', fin: '#4c6a3b', shape: 0.3, spots: '#e8f0c8' },
  { id: 'catfish', name: 'Lantern Catfish', rarity: 'rare',      kg: [2.0, 7.0],   coins: 58,  fight: 1.25, depth: 0.92, body: '#4a5d7d', belly: '#b9c6dc', fin: '#33445e', shape: 0.44, whiskers: true },
  { id: 'koi',     name: 'Paper Koi',       rarity: 'rare',      kg: [0.7, 2.6],   coins: 72,  fight: 0.9,  depth: 0.3,  body: '#f2ede2', belly: '#ffffff', fin: '#e07840', shape: 0.44, spots: '#e07840' },
  { id: 'sturgeon',name: 'Old Sturgeon',    rarity: 'epic',      kg: [5.0, 14.0],  coins: 125, fight: 1.6,  depth: 0.88, body: '#6b7280', belly: '#cfd4da', fin: '#4b515b', shape: 0.34 },
  { id: 'moonfish',name: 'Moonfish',        rarity: 'epic',      kg: [1.0, 3.2],   coins: 145, fight: 1.35, depth: 0.2,  body: '#dfe9f5', belly: '#ffffff', fin: '#9db8d9', shape: 0.66, glow: '#bfe0ff' },
  { id: 'heronking',name: 'The Heron King', rarity: 'legendary', kg: [8.0, 18.0],  coins: 330, fight: 2.1,  depth: 0.6,  body: '#2e7d8c', belly: '#f4e3b2', fin: '#ffc857', shape: 0.4, spots: '#ffc857', glow: '#ffd97a' },
];

export const GEAR = {
  rod:  { name: 'Rod',  tiers: ['Bamboo Rod', 'Cedar Rod', 'Graphite Rod', 'Heron Rod'],    prices: [0, 90, 220, 460] },
  lure: { name: 'Lure', tiers: ['Bread Crust', 'Worm Tin', 'Brass Spinner', 'Moon Lure'], prices: [0, 70, 180, 380] },
  line: { name: 'Line', tiers: ['Cotton Line', 'Braided Line', 'Silk Line', 'Steel Leader'], prices: [0, 80, 200, 420] },
};

// What each tier buys you, in numbers the fight and the bite actually read.
export function gearStats(gear) {
  return {
    reelSpeed: 16 + gear.rod * 5,          // metres of line per second, held
    biteWait: [5.4, 4.2, 3.2, 2.3][gear.lure],
    rarityLuck: gear.lure * 0.35,          // shifts the rarity roll upward
    tensionCap: 100 + gear.line * 22,      // snap point on the meter
    tensionGain: 48 - gear.line * 6,       // how fast holding loads the line
  };
}

// Pick a species: roll rarity first (lure luck bends it), then inside the band.
// Far casts and deep water lean toward the bigger bands.
export function rollSpecies(rng, luck = 0, cast01 = 0.5) {
  const roll = Math.min(0.999, Math.pow(rng(), 1 + luck * 0.55 + cast01 * 0.18));
  let acc = 0;
  let band = 'common';
  for (const key of ['legendary', 'epic', 'rare', 'uncommon', 'common']) {
    acc += RARITY[key].odds;
    if (roll < acc) { band = key; break; }
  }
  const pool = SPECIES.filter((s) => s.rarity === band);
  return pool[Math.floor(rng() * pool.length)];
}

// One caught fish: weight inside the species band, coins scaled by weight,
// a "trophy" flag for the top slice of the band.
export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.35); // most fish sit below the middle of the band
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const coins = Math.max(1, Math.round(species.coins * (0.55 + t * 1.15)));
  return { species, kg: Math.round(kg * 100) / 100, coins, trophy: t > 0.86 };
}

// The fight, one tick. Pure: hand it the state and the player's input, it
// hands back the next state. The browser runs it at frame rate; the
// self-test runs it flat out with a simple "ease off when hot" policy.
export function fightTick(state, input, dt) {
  const s = { ...state };
  s.t += dt;
  // The fish surges in bursts. surge is 0..1, set by its own clock.
  s.surgeClock -= dt;
  if (s.surgeClock <= 0) {
    s.surgeClock = 0.9 + s.rng() * 1.6;
    s.surgeTarget = s.rng() < 0.42 ? 0.75 + s.rng() * 0.45 : s.rng() * 0.35;
  }
  s.surge += (s.surgeTarget - s.surge) * Math.min(1, dt * 3.2);

  // A tired fish pulls less: stamina scales the whole fight down as it drains.
  const pull = s.fight * (0.35 + s.surge) * (0.45 + 0.55 * Math.max(0, s.stamina));
  if (input.reel) {
    s.distance -= s.reelSpeed * dt * (1 - Math.min(0.55, pull * 0.22));
    s.tension += (s.tensionGain * (0.5 + pull * 0.8)) * dt;
  } else {
    s.distance += pull * 3.4 * dt;         // it takes some line back
    s.tension -= 72 * dt;
  }
  // Steering with the fish (left/right) bleeds tension; against it adds some.
  if (input.steer) s.tension += input.steer * s.fishDir * 14 * dt;
  s.tension = Math.max(0, s.tension);
  s.stamina -= dt * (input.reel ? 0.085 + pull * 0.045 : 0.035);
  s.fishDirClock -= dt;
  if (s.fishDirClock <= 0) {
    s.fishDirClock = 1.4 + s.rng() * 2.4;
    s.fishDir = s.rng() < 0.5 ? -1 : 1;
  }
  if (s.tension >= s.tensionCap) s.result = 'snapped';
  else if (s.distance <= 0) s.result = 'landed';
  else if (s.distance > 88) s.result = 'escaped';
  else if (s.stamina <= 0) { s.distance = Math.min(s.distance, 6); s.stamina = 0.001; }
  return s;
}

export function newFight(rng, species, gear, castMetres) {
  const stats = gearStats(gear);
  return {
    rng, t: 0, result: null,
    fight: species.fight, distance: Math.max(14, castMetres),
    tension: 18, stamina: 1, surge: 0.3, surgeTarget: 0.3, surgeClock: 0.6,
    fishDir: 1, fishDirClock: 2,
    reelSpeed: stats.reelSpeed, tensionCap: stats.tensionCap, tensionGain: stats.tensionGain,
  };
}

// A whole day in fast-forward, for the self-test and the demo autopilot's
// bookkeeping: cast, wait, hook, fight with a sane policy, bank the coins.
export function simulateDay(seed, casts = 26) {
  const rng = makeRng(seed);
  const gear = { rod: 0, lure: 0, line: 0 };
  let coins = 0, earned = 0, caught = 0, snapped = 0, escaped = 0, best = null;
  const seen = new Set();
  for (let i = 0; i < casts; i++) {
    // Spend like a player would: cheapest useful upgrade first.
    for (const key of ['lure', 'rod', 'line']) {
      const next = gear[key] + 1;
      if (next < 4 && coins >= GEAR[key].prices[next] + 40) { coins -= GEAR[key].prices[next]; gear[key] = next; }
    }
    const cast01 = 0.35 + rng() * 0.6;
    const species = rollSpecies(rng, gearStats(gear).rarityLuck, cast01);
    let fight = newFight(rng, species, gear, 16 + cast01 * 34);
    let guard = 0;
    while (!fight.result && guard++ < 60 * 90) {
      const reel = fight.tension < fight.tensionCap * 0.72;
      fight = fightTick(fight, { reel, steer: fight.fishDir }, 1 / 60);
    }
    if (fight.result === 'landed') {
      const c = rollCatch(rng, species);
      coins += c.coins; earned += c.coins; caught++; seen.add(species.id);
      if (!best || c.coins > best.coins) best = c;
    } else if (fight.result === 'snapped') snapped++;
    else escaped++;
  }
  return { seed, coins, earned, caught, snapped, escaped, species: seen.size, best: best ? best.species.name : null, gear };
}

// Quota counts everything the day earned, before the shop takes its cut,
// so buying better gear never pushes the goal away.
export const DAY = { startHour: 6, endHour: 18, quota: 800, castMinutes: 22 };
