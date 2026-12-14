// MOONWELL self-test: autopilot fishes whole nights across seeds.
// Run: node game/src/selftest.js

import { autopilotDay, grade } from './deep-rules.js';

let nights = 0, caught = 0, coins = 0, lost = 0, quotaMet = 0;
const grades = {};
for (let seed = 1; seed <= 40; seed++) {
  const s = autopilotDay(seed * 131);
  nights++;
  caught += s.caught.length;
  coins += s.caught.reduce((a, c) => a + c.coins, 0);
  lost += s.lost;
  if (s.caught.reduce((a, c) => a + c.coins, 0) >= 260) quotaMet++;
  grades[grade(s)] = (grades[grade(s)] || 0) + 1;
  if (s.phase !== 'over') {
    console.error(`seed ${seed}: night never ended (phase ${s.phase})`);
    process.exit(1);
  }
}
console.log(`nights ${nights} · avg caught ${(caught / nights).toFixed(1)} · avg coins ${Math.round(coins / nights)} · avg lost ${(lost / nights).toFixed(1)}`);
console.log(`quota met ${quotaMet}/${nights} · grades ${JSON.stringify(grades)}`);
if (caught / nights < 3) { console.error('autopilot catches too little — game may be too hard'); process.exit(1); }
console.log('selftest ok');
