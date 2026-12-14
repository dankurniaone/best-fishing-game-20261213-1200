// Headless check: an autopilot fishes whole days on the pure rules.
// Run with: node game/src/selftest.js

import { autopilotDay, passportScore, flyMatch, castLanding, driftStep } from './drift-rules.js';
import { hatchAt, POOLS } from './river-data.js';

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures += 1;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''));
}

// The hatch clock covers the whole day and names a real fly.
for (const hour of [6.5, 10, 13.5, 16.5, 19]) {
  const hatch = hatchAt(hour);
  check('hatch at ' + hour, typeof hatch.fly === 'string', hatch.name + ' -> ' + hatch.fly);
}

// Matching the hatch must beat fishing blind.
const matched = { hour: 10, fly: 'mayfly', weather: 'cloud', weatherUntil: 99, rng: () => 0.5 };
const blind = { hour: 10, fly: 'midge', weather: 'cloud', weatherUntil: 99, rng: () => 0.5 };
check('hatch match beats blind fly', flyMatch(matched) > flyMatch(blind) + 0.4,
  flyMatch(matched).toFixed(2) + ' vs ' + flyMatch(blind).toFixed(2));

// A cast on the nose grades better than a cast on its head.
const day0 = { gear: {} };
check('accurate cast grades well', castLanding(day0, 0.1, 0.72, 0.72, 0).grade === 'on its nose');
check('wild cast spooks', castLanding(day0, 1.8, 0.3, 0.72, 0.5).spooked === true);

// Mending must buy drag-free drift.
const unmended = { pool: 4, seam: 1, flyX: 0, drag: 0.1, mends: 0, rod: false, waders: false };
const mended = { pool: 4, seam: 1, flyX: 0, drag: 0.1, mends: 0, rod: false, waders: false };
for (let t = 0; t < 8; t++) {
  driftStep(unmended, 0.5, false);
  driftStep(mended, 0.5, mended.drag > 0.35);
}
check('mending holds drag down', mended.drag < unmended.drag - 0.25,
  mended.drag.toFixed(2) + ' vs ' + unmended.drag.toFixed(2));

// Forty whole days: the autopilot should catch, earn, and stamp pools.
let totalCaught = 0;
let totalCoins = 0;
let totalPassport = 0;
let bestDay = 0;
let stampDays = 0;
const N = 40;
for (let seed = 1; seed <= N; seed++) {
  const day = autopilotDay(seed * 131 + 7);
  totalCaught += day.caught;
  totalCoins += day.coins;
  totalPassport += passportScore(day);
  bestDay = Math.max(bestDay, passportScore(day));
  if (Object.keys(day.stamps).length >= 3) stampDays += 1;
  if (day.caught === 0) check('seed ' + seed + ' catches something', false, 'casts ' + day.casts);
}
console.log('autopilot over ' + N + ' days: avg caught ' + (totalCaught / N).toFixed(1)
  + ', avg coins ' + Math.round(totalCoins / N)
  + ', avg passport ' + Math.round(totalPassport / N)
  + ', best passport ' + bestDay
  + ', 3+ stamps on ' + stampDays + '/' + N + ' days');
check('autopilot catches fish', totalCaught / N >= 4, (totalCaught / N).toFixed(1) + ' per day');
check('autopilot earns', totalCoins / N >= 220, Math.round(totalCoins / N) + ' coins per day');
check('passport goal is reachable but not free', bestDay >= 900 && totalPassport / N < 900,
  'best ' + bestDay + ', avg ' + Math.round(totalPassport / N));
check('pools get stamped', stampDays >= N * 0.5, stampDays + '/' + N + ' days with 3+ stamps');
check('five pools exist', POOLS.length === 5);

if (failures > 0) {
  console.log(failures + ' self-test failures');
  process.exit(1);
}
console.log('all self-tests passed');
