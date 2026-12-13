// Lantern Tide: one night, one boat, three order tickets. Read the sonar
// bands, drop the lure to a depth, jig on the pulse to draw a fish in,
// strike on the bite, then work the tension until it is in the tub.

import { BANDS, SPECIES } from './species.js';
import {
  NIGHT_END, buyGear, fightStep, jigTap, landCatch, makeRng, newNight,
  nightFraction, pickFish, startFight,
} from './logic.js';
import { H, W, WATERLINE, bandY, drawBoat, drawDepthRuler, drawSea, drawSonar } from './sea.js';
import { drawFish } from './fishart.js';
import {
  drawBanner, drawCatchCard, drawHelp, drawJigRing, drawMarket,
  drawTension, drawTickets, drawTopBar,
} from './hud.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let state = newNight(seed);
let mode = 'aim'; // aim | jig | bite | fight | catch | market | over
let band = 1;
let lureX = 760;
let mouseX = 760;
let interest = 0;
let pulse = 0; // 0..1, tap as it reaches 0
let approaching = null;
let biteTimer = 0;
let fight = null;
let catchInfo = null;
let catchTimer = 0;
let banner = null;
let bannerTimer = 0;
let paused = false;
let t = 0;
const keys = new Set();
const blips = makeBlips(seed);

function makeBlips(s) {
  const rng = makeRng(s * 31 + 5);
  const out = [];
  for (let b = 0; b < 4; b++) {
    for (let i = 0; i < 3; i++) {
      const pool = SPECIES.filter((sp) => sp.band === b);
      out.push({
        band: b,
        species: pool[Math.floor(rng() * pool.length)],
        x: 480 + rng() * 620,
        len: 74 + rng() * 66 + b * 12,
        dir: rng() < 0.5 ? -1 : 1,
        speed: 0.14 + rng() * 0.2,
        phase: rng() * 9,
      });
    }
  }
  return out;
}

function say(text) { status.textContent = text; }
function showBanner(text, sub = '') { banner = { text, sub }; bannerTimer = 1.5; }

function dropLure() {
  state.casts += 1;
  state.clock += 7;
  interest = 0;
  pulse = 0.85;
  approaching = pickFish(state, band);
  mode = 'jig';
  sfx.cast();
  say(`Lure down in ${BANDS[band].name}. Tap space on the pulse.`);
}

function tapJig() {
  const offset = pulse > 0.5 ? pulse - 1 : pulse;
  const result = jigTap(interest, offset, state.gear);
  interest = Math.min(1.2, result.interest);
  if (result.verdict === 'perfect') { sfx.jigPerfect(); showBanner('Perfect jig', 'something turns toward the glow'); }
  else if (result.verdict === 'good') sfx.jigGood();
  else if (result.verdict === 'weak') sfx.jigWeak();
  else { sfx.spooked(); showBanner('Spooked', 'too wild — the shape drifts off'); approaching = pickFish(state, band); }
  pulse = 0.92;
  if (interest >= 1) {
    mode = 'bite';
    biteTimer = 0.85;
    sfx.bite();
    showBanner('BITE!', 'space — strike now');
    say('Bite. Press space to strike.');
  }
}

function strike() {
  fight = startFight(state, approaching, band);
  mode = 'fight';
  sfx.splash();
  say(`Hooked a ${approaching.species.name}. Hold space to reel, ease off on surges.`);
}

function endFight(result) {
  if (result === 'landed') {
    const landed = landCatch(state, { species: fight.species, kg: fight.kg });
    catchInfo = { species: fight.species, kg: fight.kg, ...landed };
    mode = 'catch';
    catchTimer = 2.6;
    sfx.land();
    if (landed.orderBonus) setTimeout(() => sfx.coin(), 260);
    say(`Landed a ${fight.species.name}, ${fight.kg} kg.`);
  } else if (result === 'snapped') {
    state.snaps += 1;
    mode = 'aim';
    sfx.snap();
    showBanner('Line snapped', 'ease off when it surges, or loosen the drag with Q');
    say('The line snapped.');
  } else {
    state.escaped += 1;
    mode = 'aim';
    showBanner('It shook free', 'too much slack for too long');
  }
  fight = null;
  state.clock += 10;
}

function update(dt) {
  if (paused) return;
  t += dt;
  if (bannerTimer > 0) bannerTimer -= dt;
  if (mode !== 'market' && mode !== 'over') state.clock += dt * 1.0;
  if (state.clock >= NIGHT_END && mode !== 'over') {
    mode = 'over';
    say('Dawn. The market settles up.');
  }
  if (mode === 'aim') {
    lureX += (mouseX - lureX) * Math.min(1, dt * 8);
  } else if (mode === 'jig') {
    pulse -= dt / 1.05;
    if (pulse <= -0.5) { pulse = 0.92; interest = Math.max(0, interest - 0.06); }
  } else if (mode === 'bite') {
    biteTimer -= dt;
    if (biteTimer <= 0) {
      mode = 'aim';
      showBanner('Missed it', 'strike the moment it bites');
      interest = 0;
    }
  } else if (mode === 'fight' && fight) {
    const steer = keys.has('a') || keys.has('arrowleft') ? -1
      : keys.has('d') || keys.has('arrowright') ? 1 : 0;
    const reel = keys.has(' ') || keys.has('arrowup') || mouseDown;
    const result = fightStep(fight, { reel, steer, gear: state.gear }, dt);
    if (reel && Math.random() < dt * 14) sfx.reelClick();
    if (result !== 'fighting') endFight(result);
  } else if (mode === 'catch') {
    catchTimer -= dt;
    if (catchTimer <= 0) mode = 'aim';
  }
}

let mouseDown = false;

function lurePos() {
  const y = bandY(band).mid + Math.sin(t * 2.2) * 7;
  if (mode === 'jig' || mode === 'bite') return { x: lureX, y };
  return { x: lureX, y: WATERLINE + 4 };
}

function draw() {
  drawSea(ctx, t, nightFraction(state));
  const tension = fight ? fight.tension : 0;
  const rodTip = { x: 470 + tension * 0.5, y: 128 + tension * 0.55 };
  drawBoat(ctx, t, rodTip);
  drawSonar(ctx, blips, t, mode === 'aim' || mode === 'jig' ? band : -1, state.gear.lantern);
  drawDepthRuler(ctx, mode === 'aim' || mode === 'jig' ? band : -1);

  const lure = lurePos();
  if (mode === 'aim') {
    // Ghost lure + dashed drop line at the chosen depth.
    ctx.strokeStyle = 'rgba(255,207,125,0.65)';
    ctx.setLineDash([6, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lureX, WATERLINE);
    ctx.lineTo(lureX, bandY(band).mid);
    ctx.stroke();
    ctx.setLineDash([]);
    drawLure(lureX, bandY(band).mid);
    ctx.strokeStyle = 'rgba(240,250,255,0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + lureX) / 2, WATERLINE - 60, lureX, WATERLINE + 2);
    ctx.stroke();
  } else if (mode === 'jig' || mode === 'bite') {
    ctx.strokeStyle = 'rgba(240,250,255,0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + lure.x) / 2, WATERLINE - 40, lure.x, lure.y);
    ctx.stroke();
    drawLure(lure.x, lure.y);
    // The interested fish closes in as interest builds.
    if (approaching) {
      const fx = lure.x + 250 - interest * 165;
      const fy = lure.y + Math.sin(t * 3) * 10;
      drawFish(ctx, approaching.species, fx, fy, 120 + band * 26, -1, t, { alpha: 0.55 + interest * 0.45 });
    }
    if (mode === 'jig') drawJigRing(ctx, lure.x, lure.y, Math.max(0, pulse), interest);
    if (mode === 'bite') {
      ctx.fillStyle = '#ffe27a';
      ctx.font = '900 54px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', lure.x, lure.y - 52);
      ctx.textAlign = 'left';
      splash(lure.x, WATERLINE);
    }
  } else if (mode === 'fight' && fight) {
    const fx = 380 + fight.distance * 11.5;
    const fy = bandY(fight.band).mid + Math.sin(t * (fight.surging ? 7 : 3)) * 14 - fight.tired * 30;
    const len = 150 + fight.kg * 16;
    ctx.strokeStyle = fight.tension > 78 ? '#ffb59d' : 'rgba(240,250,255,0.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + fx) / 2, Math.min(WATERLINE, fy) - 30 - fight.tension * 0.4, fx - len * 0.44, fy - 6);
    ctx.stroke();
    drawFish(ctx, fight.species, fx, fy, len, -1, t * (fight.surging ? 1.8 : 1));
    if (fight.surging) {
      ctx.fillStyle = '#ffcf7d';
      ctx.font = '800 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fight.surgeDir < 0 ? '◀ running left' : 'running right ▶', fx, fy - len * fight.species.depth * 0.5 - 26);
      ctx.textAlign = 'left';
    }
    splash(rodTip.x + 190, WATERLINE);
  }

  drawTopBar(ctx, state);
  if (mode !== 'market' && mode !== 'over') drawTickets(ctx, state);
  if (mode === 'fight' && fight) drawTension(ctx, fight);
  if (mode === 'catch' && catchInfo) drawCatchCard(ctx, state, catchInfo, t);
  if (mode === 'market') drawMarket(ctx, state, t, false);
  if (mode === 'over') drawMarket(ctx, state, t, true);
  if (banner && bannerTimer > 0 && mode !== 'market' && mode !== 'over') drawBanner(ctx, banner.text, banner.sub);
  if (paused) drawBanner(ctx, 'Paused', 'P to resume');

  const help = {
    aim: 'W/S choose depth · mouse aims · SPACE drops the lure · B market',
    jig: 'SPACE on the pulse to jig · build interest, do not spook it',
    bite: 'SPACE — strike!',
    fight: 'hold SPACE to reel · A/D steer with the run · Q/E drag',
    catch: '',
    market: '1–4 buy gear · B back out',
    over: 'R another night',
  }[mode];
  if (help && mode !== 'fight') drawHelp(ctx, help);
}

function drawLure(x, y) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, 34);
  g.addColorStop(0, 'rgba(160,255,220,0.8)');
  g.addColorStop(1, 'rgba(160,255,220,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8ffe9';
  ctx.beginPath();
  ctx.ellipse(x, y, 11, 5.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8f6ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 8, y + 9, 6, 0.4, 2.6);
  ctx.stroke();
}

function splash(x, y) {
  ctx.strokeStyle = 'rgba(210,245,255,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.32;
    const r = 16 + ((t * 60 + i * 13) % 22);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 6, y);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 34 + Math.sin(t * 6) * 5, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// --- input ---------------------------------------------------------------
function press() {
  ensureAudio();
  if (paused) return;
  if (mode === 'aim') dropLure();
  else if (mode === 'jig') tapJig();
  else if (mode === 'bite') strike();
  else if (mode === 'catch') { mode = 'aim'; }
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  ensureAudio();
  if (k === 'p') paused = !paused;
  else if (k === 'm') showBanner(toggleMute() ? 'Sound off' : 'Sound on');
  else if (k === 'r' && mode === 'over') { state = newNight(seed + Math.floor(Math.random() * 999)); mode = 'aim'; }
  else if (k === 'b' && (mode === 'aim' || mode === 'market')) mode = mode === 'market' ? 'aim' : 'market';
  else if ((k === 'w' || k === 'arrowup') && mode === 'aim') band = Math.max(0, band - 1);
  else if ((k === 's' || k === 'arrowdown') && mode === 'aim') band = Math.min(3, band + 1);
  else if (k === 'q' && fight) fight.drag = Math.max(0, fight.drag - 1);
  else if (k === 'e' && fight) fight.drag = Math.min(2, fight.drag + 1);
  else if (['1', '2', '3', '4'].includes(k) && mode === 'market') {
    const ids = ['lantern', 'line', 'lure', 'reel'];
    if (buyGear(state, ids[Number(k) - 1])) sfx.buy();
  }
  else if (k === ' ') press();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) / r.width * W,
    y: (e.clientY - r.top) / r.height * H,
  };
}
canvas.addEventListener('mousemove', (e) => {
  const p = toGame(e);
  mouseX = Math.max(430, Math.min(1140, p.x));
  if (mode === 'aim' && p.y > WATERLINE) {
    band = BANDS.findIndex((b) => p.y >= b.top * H && p.y < b.bottom * H);
    if (band < 0) band = 3;
  }
});
canvas.addEventListener('mousedown', () => { mouseDown = true; press(); });
window.addEventListener('mouseup', () => { mouseDown = false; });

// --- screenshot staging: real game states, frozen for the dossier -------
function stageShot(name) {
  state = newNight(seed);
  state.clock = 23 * 60 + 40;
  const prefill = [
    ['moon-mackerel', 1.1], ['copper-bream', 2.2], ['velvet-bass', 3.1],
    ['lantern-sardine', 0.4], ['ember-snapper', 4.6], ['glass-eel', 1.2],
  ];
  for (const [id, kg] of prefill) {
    landCatch(state, { species: SPECIES.find((s) => s.id === id), kg });
  }
  t = 4.2;
  if (name === 'cover') {
    band = 2;
    const fish = { species: SPECIES.find((s) => s.id === 'gilded-grouper'), kg: 7.4 };
    fight = startFight(state, fish, 2);
    fight.distance = 34;
    fight.tension = 66;
    fight.surging = true;
    fight.surgeDir = 1;
    mode = 'fight';
  } else if (name === 'jig') {
    band = 2;
    lureX = 720;
    interest = 0.62;
    pulse = 0.1;
    approaching = { species: SPECIES.find((s) => s.id === 'ember-snapper'), kg: 4.2 };
    mode = 'jig';
  } else if (name === 'catch') {
    const sp = SPECIES.find((s) => s.id === 'abyss-lanternfish');
    const landed = landCatch(state, { species: sp, kg: 2.1 });
    catchInfo = { species: sp, kg: 2.1, ...landed, orderBonus: 108 };
    mode = 'catch';
  } else if (name === 'market') {
    state.gear.lantern = true;
    mode = 'market';
  }
  draw();
}

if (shot) {
  stageShot(shot);
} else {
  say('Lantern Tide. Choose a depth with W and S, drop the lure with space.');
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
