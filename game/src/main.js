// Driftline state machine: aim at a rise, cast, mend the drift,
// strike on the rise, fight the fish, net it, log the day.

import { POOLS, FLIES, GEAR, SPECIES, hatchAt } from './river-data.js';
import {
  newDay, flyMatch, castLanding, driftStep, riseVerdict, rollFish,
  newFight, fightStep, landFish, travelTo, passportScore, dayOver, weatherAt,
} from './drift-rules.js';
import { drawValley, drawWater, drawRiseRing, drawSplash, SEAM_Y, SURFACE, W, H } from './river-scene.js';
import { drawFish, drawShadowFish, drawAngler } from './trout-art.js';
import {
  drawTopBar, drawFlyBox, drawPoolStrip, drawFly, meter, banner,
  hintBar, drawCatchCard, drawRiverPanel, drawDayEnd,
} from './panels.js';
import { ensureAudio, toggleMute, sfx } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let day;
let phase = 'aim';           // aim | casting | drift | rise | fight | catch | end
let panelOpen = false;
let paused = false;
let time = 0;
let mouse = { x: 820, y: SEAM_Y[1], down: false };
let keys = {};
let rises = [];              // feeding fish: {x, seam, big, species}
let wind = 0.2;
let power = 0;
let charging = false;
let powerDir = 1;
let castAnim = null;         // {t, fromX, fromY, toX, toY, verdict...}
let drift = null;            // driftStep state + flyY, target
let riseTimer = 0;
let fight = null;
let caughtFish = null;
let message = null;          // {title, sub, until}
let mendCooldown = 0;
let reelClickT = 0;
let birdT = 4;
let shadowFish = [];

function say(title, sub, secs) {
  message = { title, sub, until: time + (secs || 2.2) };
  if (statusEl) statusEl.textContent = title + (sub ? ' ' + sub : '');
}

function newRises() {
  rises = [];
  const pool = POOLS[day.pool];
  for (let i = 0; i < 3; i++) {
    rises.push({
      x: 560 + day.rng() * 600,
      seam: i % 3,
      big: day.rng() < 0.3,
      species: pool.fish[Math.floor(day.rng() * pool.fish.length)],
      phase: day.rng() * 9,
    });
  }
  wind = (day.rng() - 0.5) * 1.1;
}

function resetDay(newSeed) {
  day = newDay(newSeed);
  phase = 'aim';
  panelOpen = false;
  fight = null;
  drift = null;
  castAnim = null;
  caughtFish = null;
  shadowFish = [];
  for (let i = 0; i < 6; i++) {
    shadowFish.push({
      x: day.rng() * W, seam: i % 3, len: 90 + day.rng() * 130,
      dir: day.rng() < 0.5 ? 1 : -1, speed: 14 + day.rng() * 26,
    });
  }
  newRises();
  say('FIRST LIGHT ON ' + POOLS[0].name.toUpperCase(),
    'match the fly to the hatch, cast to a rise ring', 3.4);
}

function nearestRise(x, y) {
  let best = null;
  let bestD = 1e9;
  for (const r of rises) {
    const d = Math.hypot(r.x - x, SEAM_Y[r.seam] - y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return { rise: best, dist: bestD };
}

function startCast() {
  const { rise, dist } = nearestRise(mouse.x, mouse.y);
  const aimErr = Math.min(2.4, dist / 150);
  const meant = Math.min(1, Math.max(0.25, (rise.x - 300) / 900));
  const landing = castLanding(day, aimErr, power, meant, wind);
  day.casts += 1;
  day.hour += 0.09;
  const toX = rise.x + (landing.off * 95) * (wind >= 0 ? 1 : -1) * (landing.off > 0.4 ? 1 : 0.3);
  const toY = SEAM_Y[rise.seam] + (landing.off > 0.8 ? 34 : 0);
  castAnim = { t: 0, toX, toY, rise, landing };
  phase = 'casting';
  charging = false;
  sfx.cast();
}

function beginDrift() {
  const seam = castAnim.rise.seam;
  drift = {
    pool: day.pool, seam, flyX: castAnim.toX, flyY: castAnim.toY,
    drag: 0.08, mends: 0, rod: !!day.gear.rod, waders: !!day.gear.waders,
    target: castAnim.rise, landing: castAnim.landing, judged: false,
    refuseT: 0,
  };
  castAnim = null;
  phase = 'drift';
  sfx.land();
  if (drift.landing.spooked) say('SPOOKED IT', 'that cast landed on its head', 1.8);
  else say('FLY DOWN — ' + drift.landing.grade.toUpperCase(), 'mend with A / D to keep it drag-free', 1.8);
}

function mend() {
  if (phase !== 'drift' || mendCooldown > 0) return;
  driftStep(drift, 0, true);
  mendCooldown = 0.75;
  sfx.mend();
}

function judgeDrift() {
  drift.judged = true;
  const verdict = riseVerdict(day, drift.landing.off, drift.drag);
  if (verdict === 'eat') {
    phase = 'rise';
    riseTimer = 0.95;
    day.rises += 1;
    sfx.rise();
    say('IT RISES — STRIKE!', 'Space, now, before it turns down', 1.1);
  } else if (verdict.startsWith('refused')) {
    day.refusals += 1;
    drift.refuseT = 1.5;
    sfx.refuse();
    say(verdict === 'refused-drag' ? 'REFUSED — IT SAW THE DRAG' : 'REFUSED — WRONG FLY',
      verdict === 'refused-drag' ? 'mend sooner; the belly pulled the fly' : 'nose up, look, turn away. check the hatch',
      2.2);
  } else {
    drift.refuseT = 1.1;
    say(verdict === 'spooked' ? 'GONE' : 'NO LOOK', 'pick the fly up and cast again', 1.6);
  }
}

function strike() {
  if (phase !== 'rise') return;
  const fish = rollFish(day);
  fish.id = drift.target.species === fish.id ? fish.id
    : (day.rng() < 0.55 ? drift.target.species : fish.id);
  fight = newFight(fish);
  drift = null;
  phase = 'fight';
  sfx.strike();
  say(SPECIES[fish.id].name.toUpperCase() + ' ON!', 'hold Space to reel, ease off when it jumps', 2.2);
}

function finishFight(outcome) {
  if (outcome === 'net-ready') {
    caughtFish = fight.fish;
    fight = null;
    phase = 'catch';
    sfx.net();
  } else {
    sfx.snap();
    say(outcome === 'snapped' ? 'SNAPPED OFF' : 'HOOK PULLED',
      outcome === 'snapped' ? 'too much pressure on the surge' : 'slack line on the jump. keep contact',
      2.4);
    fight = null;
    phase = 'aim';
    day.hour += 0.06;
    newRises();
  }
}

function settleCatch(kept) {
  const coins = landFish(day, caughtFish, kept);
  sfx.coin();
  say((kept ? 'KEPT · +' : 'RELEASED · +') + coins + '¢',
    SPECIES[caughtFish.id].name + ' ' + caughtFish.cm + ' cm at ' + POOLS[day.pool].name, 2.4);
  caughtFish = null;
  phase = dayOver(day) ? 'end' : 'aim';
  newRises();
}

function update(dt) {
  time += dt;
  weatherAt(day);
  mendCooldown = Math.max(0, mendCooldown - dt);
  birdT -= dt;
  if (birdT < 0) { birdT = 5 + day.rng() * 7; sfx.bird(); }
  for (const s of shadowFish) {
    s.x += s.dir * s.speed * dt;
    if (s.x > W + 160) s.x = -160;
    if (s.x < -160) s.x = W + 160;
  }
  if (panelOpen || paused || phase === 'end' || phase === 'catch') return;
  day.hour += dt / 900;    // the day turns slowly while you fish

  if (phase === 'aim' && charging) {
    power += powerDir * dt * 1.15;
    if (power >= 1) { power = 1; powerDir = -1; }
    if (power <= 0) { power = 0; powerDir = 1; }
  }
  if (phase === 'casting' && castAnim) {
    castAnim.t += dt / 0.72;
    if (castAnim.t >= 1) beginDrift();
  }
  if (phase === 'drift' && drift) {
    driftStep(drift, dt, false);
    drift.flyY = SEAM_Y[drift.seam] + Math.sin(time * 3 + drift.flyX * 0.02) * 3;
    if (!drift.judged && drift.flyX >= drift.target.x - 14) judgeDrift();
    if (drift.refuseT > 0) {
      drift.refuseT -= dt;
      if (drift.refuseT <= 0) { drift = null; phase = 'aim'; newRises(); }
    } else if (drift.flyX > W - 60) {
      drift = null;
      phase = 'aim';
      say('DRIFT DONE', 'no taker that pass', 1.4);
      newRises();
    }
  }
  if (phase === 'rise') {
    riseTimer -= dt;
    if (riseTimer <= 0) {
      day.refusals += 1;
      drift = null;
      phase = 'aim';
      say('TOO SLOW', 'it took the fly and turned down', 1.8);
      newRises();
    }
  }
  if (phase === 'fight' && fight) {
    const reel = !!(keys[' '] || mouse.down);
    const steer = keys.a || keys.arrowleft ? -1 : keys.d || keys.arrowright ? 1 : 0;
    const wasJump = fight.mode === 'jump';
    const outcome = fightStep(fight, dt, reel, steer, day.rng);
    if (fight.mode === 'jump' && !wasJump) sfx.jump();
    if (reel) {
      reelClickT -= dt;
      if (reelClickT <= 0) { reelClickT = 0.09; sfx.reelClick(); }
    }
    if (outcome !== 'fighting') finishFight(outcome);
  }
  if (dayOver(day) && phase === 'aim') phase = 'end';
}

function fishFightPos() {
  const f = fight;
  const x = Math.max(430, Math.min(1130, 700 + (f.dist - 24) * 13 + f.runDir * 40));
  let y = SURFACE + 168 + Math.sin(time * 2.1) * 16;
  let tilt = 0;
  if (f.mode === 'jump') {
    const p = Math.min(1, f.jumpT);
    y -= Math.sin(p * Math.PI) * 215;
    tilt = Math.cos(p * Math.PI) * -0.55;
  }
  return { x, y, tilt };
}

function drawLine(tipX, tipY, toX, toY, tension) {
  const sag = 52 - tension * 44;
  ctx.strokeStyle = 'rgba(255,252,240,0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + toX) / 2, Math.max(tipY, toY) + sag, toX, toY);
  ctx.stroke();
  // the leader, finer and nearer the fly
  ctx.strokeStyle = 'rgba(255,252,240,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(toX - 46, toY - 8 + sag * 0.12);
  ctx.lineTo(toX, toY);
  ctx.stroke();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawValley(ctx, day, time);
  drawWater(ctx, day, time);
  // fish under the surface, clearer in clear pools
  const clarity = POOLS[day.pool].clarity;
  for (const s of shadowFish) {
    drawShadowFish(ctx, s.x, SEAM_Y[s.seam] + 26, s.len, s.dir, time, 0.16 + clarity * 0.3);
  }
  // rise rings where fish are feeding
  if (phase === 'aim' || phase === 'casting') {
    for (const r of rises) drawRiseRing(ctx, r.x, SEAM_Y[r.seam], time + r.phase, r.big);
  }
  const anglerX = 238;
  const anglerY = 716;
  let rodBend = 0.12;
  let rodAngle = -0.62;

  if (phase === 'aim') {
    const { rise } = nearestRise(mouse.x, mouse.y);
    ctx.strokeStyle = 'rgba(255,217,106,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(rise.x, SEAM_Y[rise.seam], 54, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe9bb';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((rise.big ? 'big rise' : 'rise') + ' · ' + SPECIES[rise.species].name.toLowerCase(),
      rise.x, SEAM_Y[rise.seam] - 30);
    // wind flag
    const wx = 1086, wy = 196;
    ctx.strokeStyle = '#17333c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 44); ctx.stroke();
    ctx.fillStyle = '#e2604f';
    ctx.beginPath();
    ctx.moveTo(wx, wy - 44);
    ctx.lineTo(wx + wind * 62, wy - 36 + Math.sin(time * 7) * 3);
    ctx.lineTo(wx, wy - 27);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(23,51,60,0.85)';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText('wind', wx, wy + 20);
    rodAngle = -0.62 - power * 0.35;
  }

  const tip = drawAngler(ctx, anglerX, anglerY, phase === 'fight' ? 0.35 + fight.tension * 0.6 : rodBend, rodAngle, time);

  if (phase === 'casting' && castAnim) {
    const t = Math.min(1, castAnim.t);
    const fx = tip.tipX + (castAnim.toX - tip.tipX) * t;
    const fy = tip.tipY + (castAnim.toY - tip.tipY) * t - Math.sin(t * Math.PI) * 150;
    // the loop unrolling
    ctx.strokeStyle = 'rgba(255,252,240,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + fx) / 2, Math.min(tip.tipY, fy) - 90, fx, fy);
    ctx.stroke();
    const fly = FLIES.find((f) => f.id === day.fly);
    drawFly(ctx, fly, fx, fy, 1.15);
  }

  if ((phase === 'drift' || phase === 'rise') && drift) {
    drawRiseRing(ctx, drift.target.x, SEAM_Y[drift.target.seam], time + drift.target.phase, drift.target.big);
    drawShadowFish(ctx, drift.target.x - 30, SEAM_Y[drift.target.seam] + 30, drift.target.big ? 190 : 130, 1, time, 0.5);
    drawLine(tip.tipX, tip.tipY, drift.flyX, drift.flyY, 0.25);
    const fly = FLIES.find((f) => f.id === day.fly);
    drawFly(ctx, fly, drift.flyX, drift.flyY - 6, 0.88);
    if (drift.drag > 0.45) {
      // the wake that gives a dragging fly away
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(drift.flyX - 8, drift.flyY + 4);
      ctx.lineTo(drift.flyX - 44, drift.flyY + 12);
      ctx.moveTo(drift.flyX - 8, drift.flyY + 4);
      ctx.lineTo(drift.flyX - 40, drift.flyY - 6);
      ctx.stroke();
    }
    if (phase === 'rise') {
      // nose up through the film
      drawFish(ctx, drift.target.species, drift.flyX + 26, drift.flyY + 16, 170, -1,
        { time, tilt: 0.5 });
      drawSplash(ctx, drift.flyX, drift.flyY, 0.5, time);
    }
  }

  if (phase === 'fight' && fight) {
    const pos = fishFightPos();
    const len = 190 + fight.fish.cm * 3.4;
    if (fight.mode !== 'jump') {
      drawShadowFish(ctx, pos.x, pos.y + 30, len, -fight.runDir, time, 0.4);
      drawSplash(ctx, pos.x - fight.runDir * len * 0.4, SURFACE + 66, 0.35, time);
    } else {
      drawSplash(ctx, pos.x, SURFACE + 60, 0.9, time);
    }
    drawFish(ctx, fight.fish.id, pos.x, pos.y, len, fight.runDir > 0 ? 1 : -1,
      { time, tilt: pos.tilt * fight.runDir });
    drawLine(tip.tipX, tip.tipY, pos.x + fight.runDir * len * 0.46, pos.y - 6, fight.tension);
  }

  drawTopBar(ctx, day, passportScore(day));
  if (!panelOpen) drawPoolStrip(ctx, day);

  if (phase === 'aim' && !panelOpen) {
    drawFlyBox(ctx, day);
    if (charging) {
      meter(ctx, 470, H - 66, 420, power, 'CAST POWER', power > 0.82 ? 'long!' : 'release to cast', 0.82);
    } else {
      hintBar(ctx, [
        'Aim at a rise ring · hold Space or mouse, release to cast',
        '1–6 fly · Q W E R T walk pools · B map, log and shop · match: ' + Math.round(flyMatch(day) * 100) + '%',
      ]);
    }
  }
  if (phase === 'drift' && drift) {
    meter(ctx, 470, H - 66, 420, drift.drag, 'DRAG ON THE FLY',
      drift.drag > 0.62 ? 'it will refuse!' : drift.drag > 0.4 ? 'mend now — A / D' : 'drag-free ✓', 0.62);
  }
  if (phase === 'rise') {
    hintBar(ctx, ['STRIKE — Space!', '']);
  }
  if (phase === 'fight' && fight) {
    const label = fight.mode === 'jump' ? 'IT JUMPS — EASE OFF!'
      : fight.mode === 'run' ? 'running ' + (fight.runDir > 0 ? 'right ▶ steer D' : '◀ left, steer A')
      : 'it sulks — reel steady';
    meter(ctx, 400, H - 66, 560, fight.tension, 'LINE TENSION · ' + SPECIES[fight.fish.id].name + ' ' + fight.fish.cm + ' cm',
      label, 0.85);
    ctx.fillStyle = 'rgba(230,245,241,0.9)';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(fight.dist) + ' m out · stamina ' + Math.max(0, Math.round(fight.stamina * 100)) + '%'
      + (fight.dist <= (day.gear.net ? 14 : 9.5) ? ' · N for the net!' : ''), W / 2, H - 108);
  }

  if (message && time < message.until && phase !== 'catch' && !panelOpen) {
    banner(ctx, message.title, message.sub, time);
  }
  if (phase === 'catch' && caughtFish) drawCatchCard(ctx, day, caughtFish, time);
  if (panelOpen) drawRiverPanel(ctx, day, passportScore(day));
  if (phase === 'end') drawDayEnd(ctx, day, passportScore(day));
  if (paused) banner(ctx, 'PAUSED', 'P to fish on', time);
}

// Screenshot staging: real states, frozen at a readable instant.
function stageShot(name) {
  resetDay(seed);
  time = 12.34;
  if (name === 'cover') {
    day.hour = 10.35;
    day.pool = 4;
    day.fly = 'mayfly';
    day.coins = 342;
    day.caught = 7;
    day.keptKg = 6.4;
    day.bestCm = 63;
    day.stamps = { heron: true, mill: true, alder: true };
    day.gear = { rod: true };
    const fish = { id: 'rainbow', cm: 52, kg: 1.6, stamina: 0.5 };
    fight = newFight(fish);
    fight.mode = 'jump';
    fight.jumpT = 0.42;
    fight.tension = 0.68;
    fight.dist = 17;
    fight.runDir = 1;
    phase = 'fight';
    say('IT JUMPS — EASE OFF!', 'Rainbow Trout · Salmon Stairs · Olive Mayfly', 99);
  } else if (name === 'drift') {
    day.hour = 16.2;
    day.pool = 2;
    day.fly = 'sedge';
    day.coins = 218;
    day.caught = 4;
    day.keptKg = 3.1;
    day.bestCm = 44;
    day.stamps = { heron: true, mill: true };
    drift = {
      pool: 2, seam: 1, flyX: 742, flyY: SEAM_Y[1], drag: 0.3, mends: 2,
      rod: false, waders: true,
      target: { x: 884, seam: 1, big: true, species: 'grayling', phase: 2 },
      landing: { off: 0.3, grade: 'in the lane', spooked: false },
      judged: false, refuseT: 0,
    };
    phase = 'drift';
    say('DRAG-FREE — MEND ONCE MORE', 'big grayling rising in the soft edge', 99);
  } else if (name === 'catch') {
    day.hour = 19.1;
    day.pool = 1;
    day.fly = 'spinner';
    day.coins = 486;
    day.caught = 9;
    day.keptKg = 8.2;
    day.bestCm = 58;
    caughtFish = { id: 'brown', cm: 58, kg: 2.2, stamina: 0 };
    phase = 'catch';
  } else if (name === 'panel') {
    day.hour = 13.4;
    day.pool = 0;
    day.fly = 'stone';
    day.coins = 391;
    day.caught = 8;
    day.keptKg = 5.7;
    day.bestCm = 52;
    day.stamps = { heron: true, mill: true, alder: true };
    day.gear = { rod: true };
    day.log = [
      { species: 'rainbow', cm: 52, kg: 1.6, kept: true, coins: 82, pool: 'Heron Riffle', fly: 'Olive Mayfly' },
      { species: 'brown', cm: 44, kg: 1.1, kept: true, coins: 46, pool: 'Mill Pool', fly: 'Stonefly Nymph' },
      { species: 'grayling', cm: 39, kg: 0.7, kept: false, coins: 9, pool: 'Alder Bend', fly: 'Tan Sedge' },
      { species: 'char', cm: 47, kg: 1.4, kept: true, coins: 73, pool: 'Alder Bend', fly: 'Black Midge' },
      { species: 'rainbow', cm: 34, kg: 0.6, kept: false, coins: 9, pool: 'Heron Riffle', fly: 'Black Midge' },
    ];
    panelOpen = true;
    phase = 'aim';
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
window.addEventListener('resize', resize);
resize();

function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / rect.width * W,
    y: (e.clientY - rect.top) / rect.height * H,
  };
}
canvas.addEventListener('mousemove', (e) => { const p = toGame(e); mouse.x = p.x; mouse.y = p.y; });
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  const p = toGame(e); mouse.x = p.x; mouse.y = p.y; mouse.down = true;
  if (phase === 'aim' && !panelOpen) { charging = true; power = 0; powerDir = 1; }
  else if (phase === 'drift') mend();
  else if (phase === 'rise') strike();
});
window.addEventListener('mouseup', () => {
  if (charging && phase === 'aim' && !panelOpen) startCast();
  mouse.down = false;
});

window.addEventListener('keydown', (e) => {
  ensureAudio();
  const k = e.key.toLowerCase();
  if (e.repeat) { keys[k] = true; return; }
  keys[k] = true;
  if (k === ' ') e.preventDefault();
  if (k === 'p') paused = !paused;
  if (k === 'm' && phase !== 'drift') { say(toggleMute() ? 'SOUND OFF' : 'SOUND ON', '', 1); return; }
  if (k === 'b' || k === 'escape') { panelOpen = !panelOpen; return; }
  if (panelOpen) {
    const idx = Number(k) - 1;
    if (idx >= 0 && idx < GEAR.length) {
      const gear = GEAR[idx];
      if (!day.gear[gear.id] && day.coins >= gear.price) {
        day.coins -= gear.price;
        day.gear[gear.id] = true;
        sfx.buy();
      }
    }
    return;
  }
  if (phase === 'end' && k === 'r') { resetDay(seed + Math.floor(Math.random() * 9999)); return; }
  if (phase === 'catch') {
    if (k === 'k') settleCatch(true);
    if (k === 'r') settleCatch(false);
    return;
  }
  const flyIdx = Number(k) - 1;
  if (flyIdx >= 0 && flyIdx < FLIES.length && phase === 'aim') {
    const fly = FLIES[flyIdx];
    if (fly.price === 0 || day.gear.box) {
      day.fly = fly.id;
      say(fly.name.toUpperCase() + ' TIED ON', 'hatch: ' + hatchAt(day.hour).name + ' · match ' + Math.round(flyMatch(day) * 100) + '%', 1.6);
    } else {
      say('NO BEETLES IN THE BOX', 'buy them in the tackle shop (B)', 1.8);
    }
    return;
  }
  const poolKeys = ['q', 'w', 'e', 'r', 't'];
  const poolIdx = poolKeys.indexOf(k);
  if (poolIdx >= 0 && phase === 'aim') {
    const mins = travelTo(day, poolIdx);
    if (mins > 0) say(POOLS[poolIdx].name.toUpperCase(), POOLS[poolIdx].mood + ' · walked ' + mins + ' min', 2.2);
    newRises();
    return;
  }
  if (k === ' ' && phase === 'aim') { charging = true; power = 0; powerDir = 1; }
  if (k === ' ' && phase === 'rise') strike();
  if ((k === 'a' || k === 'd' || k === 'arrowleft' || k === 'arrowright') && phase === 'drift') mend();
  if ((k === 'n' || k === 'enter') && phase === 'fight' && fight) {
    const netReach = day.gear.net ? 14 : 9.5;   // the wide net earns its price
    if (fight.dist <= netReach && fight.stamina < 0.65) finishFight('net-ready');
    else say('TOO FAR FOR THE NET', 'work it closer and tire it first', 1.4);
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = false;
  if (k === ' ' && charging && phase === 'aim' && !panelOpen) startCast();
});

if (shot) {
  stageShot(shot);
  draw();
} else {
  resetDay(seed);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
