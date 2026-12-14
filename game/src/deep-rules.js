// MOONWELL rules: a pure simulation the browser and the self-test share.
// Phases: aim -> drop -> strike window -> reel -> caught/lost -> aim.
// The lure goes DOWN past the gears, then the fish comes UP past them.

import { SHAFT, SPECIES, GEARS, UPGRADES, DAY_SECONDS, QUOTA, depthToY } from './deep-data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function newGame(seed = 7) {
  const rng = makeRng(seed);
  const state = {
    rng, seed, time: 0, timeLeft: DAY_SECONDS,
    phase: 'aim', // aim | drop | reel | caught | lost | over
    aimX: 640,
    lure: { x: 640, depth: 0, vx: 0 },
    hooked: null, tension: 0, pullTimer: 0, pulling: false,
    sonar: 0, message: 'Aim with mouse or A/D. SPACE drops the lure.',
    coins: 0, caught: [], best: null, drops: 0, lost: 0,
    upgrades: { line: 0, glow: 0, winch: 0 },
    fish: [], flash: 0, lastCatch: null,
  };
  for (let i = 0; i < 11; i++) state.fish.push(spawnFish(state, i));
  return state;
}

function spawnFish(state, i) {
  const rng = state.rng;
  // Weighted toward the shallows; the deep pays but fights.
  const roll = rng();
  const layer = roll < 0.34 ? 0 : roll < 0.62 ? 1 : roll < 0.85 ? 2 : 3;
  const pool = SPECIES.filter((s) => s.layer === layer && (!s.rare || rng() < 0.16));
  const sp = pool[Math.floor(rng() * pool.length)] || SPECIES[layer];
  const lo = [1, 13, 27, 43][layer], hi = [11, 25, 41, 58][layer];
  return {
    id: i, sp, x: SHAFT.left + 60 + rng() * (SHAFT.right - SHAFT.left - 120),
    depth: lo + rng() * (hi - lo), dir: rng() < 0.5 ? -1 : 1,
    size: sp.size[0] + rng() * (sp.size[1] - sp.size[0]),
    phase: rng() * Math.PI * 2,
  };
}

export function biteRadius(state) {
  return 46 * (1 + 0.6 * state.upgrades.glow);
}
export function tensionLimit(state) {
  return 100 * (1 + 0.35 * state.upgrades.line);
}

// Nearest fish close enough to strike, or null.
export function strikeTarget(state) {
  if (state.phase !== 'drop') return null;
  let best = null, bestD = 1e9;
  for (const f of state.fish) {
    const dx = f.x - state.lure.x;
    const dy = depthToY(f.depth) - depthToY(state.lure.depth);
    const d = Math.hypot(dx, dy);
    if (d < biteRadius(state) && d < bestD) { best = f; bestD = d; }
  }
  return best;
}

function gearHit(state) {
  const ly = depthToY(state.lure.depth);
  for (const g of GEARS) {
    if (Math.hypot(state.lure.x - g.x, ly - depthToY(g.depth)) < g.r + 6) return g;
  }
  return null;
}

export function drop(state) {
  if (state.phase !== 'aim') return;
  state.phase = 'drop';
  state.drops++;
  state.lure = { x: state.aimX, depth: 0.5, vx: 0 };
  state.message = 'Steer with A/D. SPACE strikes when the ring closes.';
}

export function strike(state) {
  const target = strikeTarget(state);
  if (state.phase !== 'drop') return false;
  if (!target) {
    state.message = 'Struck at water. Wait for the ring.';
    return false;
  }
  state.hooked = target;
  state.phase = 'reel';
  state.tension = 18;
  state.pullTimer = 1.1;
  state.pulling = false;
  state.message = `${target.sp.name} on! Hold SPACE to reel, ease off when it pulls.`;
  return true;
}

export function buy(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || state.phase !== 'aim' || state.upgrades[id] >= 2) return false;
  const cost = up.cost * (state.upgrades[id] + 1);
  if (state.coins < cost) { state.message = `Need ${cost} coins for ${up.name}.`; return false; }
  state.coins -= cost;
  state.upgrades[id]++;
  state.message = `${up.name} fitted. ${up.blurb}.`;
  return true;
}

// input: { steer: -1|0|1, reel: bool }
export function step(state, dt, input = {}) {
  if (state.phase === 'over') return state;
  state.time += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  state.flash = Math.max(0, state.flash - dt);
  state.sonar = Math.max(0, state.sonar - dt);
  state.sonarCd = Math.max(0, (state.sonarCd || 0) - dt);
  if (state.timeLeft <= 0 && state.phase === 'aim') {
    state.phase = 'over';
    state.message = 'The moon sets. The well keeps the rest.';
    return state;
  }

  for (const f of state.fish) {
    if (state.hooked === f) continue;
    f.x += f.dir * f.sp.speed * dt;
    f.phase += dt * 2.2;
    if (f.x < SHAFT.left + 46) { f.x = SHAFT.left + 46; f.dir = 1; }
    if (f.x > SHAFT.right - 46) { f.x = SHAFT.right - 46; f.dir = -1; }
  }

  const steer = input.steer || 0;
  if (state.phase === 'aim') {
    state.aimX = clamp(state.aimX + steer * 320 * dt, SHAFT.left + 30, SHAFT.right - 30);
    state.lure.x = state.aimX;
    state.lure.depth = 0;
  } else if (state.phase === 'drop') {
    state.lure.vx += steer * 520 * dt;
    state.lure.vx *= Math.pow(0.12, dt);
    state.lure.x = clamp(state.lure.x + state.lure.vx * dt, SHAFT.left + 18, SHAFT.right - 18);
    state.lure.depth += 6.2 * dt;
    if (gearHit(state)) return lose(state, 'The lure snagged a gear. Line cut.');
    if (state.lure.depth >= SHAFT.maxDepth - 1) return lose(state, 'The lure rests on the well floor. Reel it in empty.');
  } else if (state.phase === 'reel' && state.hooked) {
    const f = state.hooked;
    // The fish pulls in telegraphed bursts; reeling into a pull spikes tension.
    state.pullTimer -= dt;
    if (state.pullTimer <= 0) {
      state.pulling = !state.pulling;
      state.pullTimer = state.pulling ? 0.7 + state.rng() * 0.5 : 1.0 + state.rng() * 0.9;
    }
    const reelSpeed = 5.0 * (1 + 0.4 * state.upgrades.winch);
    if (input.reel) {
      state.lure.depth -= reelSpeed * dt;
      state.tension += (state.pulling ? 62 + 58 * f.sp.pull : 16) * dt;
    } else {
      state.lure.depth += (state.pulling ? 2.6 * f.sp.pull + 0.8 : 0.35) * dt;
      state.tension -= 30 * dt;
    }
    state.lure.vx += steer * 460 * dt;
    state.lure.vx *= Math.pow(0.12, dt);
    state.lure.x = clamp(state.lure.x + state.lure.vx * dt, SHAFT.left + 18, SHAFT.right - 18);
    f.x = state.lure.x + Math.sin(state.time * 6) * 14;
    f.depth = state.lure.depth + 0.8;
    state.tension = clamp(state.tension, 0, tensionLimit(state) + 20);
    if (state.tension >= tensionLimit(state)) {
      return lose(state, `The line sang, then snapped. ${f.sp.name} gone.`);
    }
    if (gearHit(state)) return lose(state, 'Dragged across a gear. The line parted.');
    if (state.lure.depth <= 0.6) return land(state);
  } else if (state.phase === 'caught' || state.phase === 'lost') {
    state.phaseTimer = (state.phaseTimer || 0) - dt;
    if (state.phaseTimer <= 0) {
      state.phase = state.timeLeft <= 0 ? 'over' : 'aim';
      state.hooked = null;
      if (state.phase === 'aim') state.message = 'Aim with mouse or A/D. SPACE drops the lure.';
    }
  }
  return state;
}

function land(state) {
  const f = state.hooked;
  const cm = Math.round(f.size);
  const coins = Math.round(f.sp.value * (0.8 + (cm - f.sp.size[0]) / Math.max(1, f.sp.size[1] - f.sp.size[0]) * 0.5));
  state.coins += coins;
  const entry = { name: f.sp.name, cm, coins, layer: f.sp.layer };
  state.caught.push(entry);
  state.lastCatch = entry;
  if (!state.best || cm > state.best.cm) state.best = entry;
  state.fish = state.fish.filter((x) => x !== f);
  state.fish.push(spawnFish(state, 100 + state.caught.length));
  state.phase = 'caught';
  state.phaseTimer = 2.4;
  state.flash = 0.5;
  state.message = `${f.sp.name}, ${cm} cm. +${coins} coins.`;
  return state;
}

function lose(state, why) {
  if (state.hooked) {
    state.fish = state.fish.filter((x) => x !== state.hooked);
    state.fish.push(spawnFish(state, 200 + state.lost));
    state.hooked = null;
  }
  state.lost++;
  state.phase = 'lost';
  state.phaseTimer = 1.8;
  state.message = why;
  return state;
}

export function grade(state) {
  const total = state.caught.reduce((a, c) => a + c.coins, 0);
  const ratio = total / QUOTA;
  if (ratio >= 1.35) return 'S';
  if (ratio >= 1.0) return 'A';
  if (ratio >= 0.72) return 'B';
  if (ratio >= 0.42) return 'C';
  return 'D';
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Autopilot used by the self-test: hunt the richest reachable fish, thread
// the gears, strike in the ring, ease off during pulls.
export function autopilotDay(seed) {
  const state = newGame(seed);
  const dt = 1 / 30;
  let guard = 0;
  while (state.phase !== 'over' && guard++ < 30 * 400) {
    let input = { steer: 0, reel: false };
    if (state.phase === 'aim') {
      const target = richest(state);
      state.aimX = target ? target.x : 640;
      drop(state);
    } else if (state.phase === 'drop') {
      const target = richest(state);
      if (target) input.steer = steerToward(state, target.x, target.depth);
      if (strikeTarget(state)) strike(state);
      else if (state.lure.depth > 57) { state.phase = 'lost'; state.phaseTimer = 0.1; }
    } else if (state.phase === 'reel') {
      input.reel = !state.pulling && state.tension < tensionLimit(state) * 0.82;
      input.steer = steerToward(state, safestX(state), state.lure.depth - 6);
    }
    step(state, dt, input);
  }
  return state;
}

function richest(state) {
  let best = null, score = -1;
  for (const f of state.fish) {
    const s = f.sp.value - Math.abs(f.depth - state.lure.depth) * 1.4;
    if (s > score) { score = s; best = f; }
  }
  return best;
}

function steerToward(state, tx, tDepth) {
  // Aim at the target, but bend away from any gear just ahead.
  let want = tx;
  const ly = depthToY(state.lure.depth);
  for (const g of GEARS) {
    const gy = depthToY(g.depth);
    if (Math.abs(gy - ly) < 90 && Math.abs(state.lure.x - g.x) < g.r + 46) {
      want = g.x + (state.lure.x >= g.x ? g.r + 70 : -g.r - 70);
    }
  }
  const dx = want - state.lure.x;
  return dx > 14 ? 1 : dx < -14 ? -1 : 0;
}

function safestX(state) {
  let x = state.lure.x;
  const ly = depthToY(state.lure.depth);
  for (const g of GEARS) {
    if (Math.abs(depthToY(g.depth) - ly) < 110 && Math.abs(x - g.x) < g.r + 60) {
      x = g.x + (x >= g.x ? g.r + 80 : -g.r - 80);
    }
  }
  return clamp(x, SHAFT.left + 40, SHAFT.right - 40);
}
