// Heron Lake — One Day's Catch.
// One day on a quiet lake: cast, wait for the bite, fight the fish without
// snapping the line, fill the logbook, spend the coins on better gear, and
// try to clear the day's quota before the light goes at 18:00.
//
// Controls: hold mouse or Space to charge a cast, release to throw.
// Press again the moment the bobber goes under. In the fight, hold to reel,
// let go to ease the tension, steer with A/D or the arrow keys.
// B opens the logbook and shop. P pauses, M mutes, R restarts the day.

import { makeRng, SPECIES, RARITY, GEAR, DAY, gearStats, rollSpecies, rollCatch, newFight, fightTick } from './logic.js';

const W = 1280, H = 800, SURFACE = 452;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213) >>> 0;
const shotMode = params.get('shot') || '';
const autoMode = params.get('auto') === '1';

let rng = makeRng(seed);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- sound: oscillators and filtered noise, no audio files ----------
let audio = null, muted = false;
function ensureAudio() {
  if (audio || muted) return;
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!audio || muted) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator(), g = audio.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(audio.destination); osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function splashSound(big = 1) {
  if (!audio || muted) return;
  const len = audio.sampleRate * 0.28;
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.createBufferSource(); src.buffer = buf;
  const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900 * big;
  const g = audio.createGain(); g.gain.value = 0.16 * big;
  src.connect(filter).connect(g).connect(audio.destination); src.start();
}
const sfx = {
  cast: () => tone(320, 0.35, 'sine', 0.05, 880),
  splash: () => splashSound(1),
  nibble: () => tone(660, 0.07, 'triangle', 0.06),
  bite: () => { tone(988, 0.12, 'triangle', 0.14); tone(1319, 0.18, 'triangle', 0.14, null, 0.09); splashSound(1.4); },
  reel: () => tone(190 + Math.random() * 60, 0.03, 'square', 0.018),
  snap: () => { tone(1400, 0.16, 'sawtooth', 0.08, 240); splashSound(0.7); },
  coin: () => { tone(1568, 0.09, 'triangle', 0.1); tone(2093, 0.16, 'triangle', 0.1, null, 0.07); },
  buy: () => { tone(784, 0.1, 'triangle', 0.1); tone(1047, 0.14, 'triangle', 0.1, null, 0.08); },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.13)),
  sad: () => [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.18)),
};

// ---------- game state ----------
const G = {
  state: 'title', paused: false, time: 0, dayT: 0, // dayT 0..1 across 06:00-18:00
  coins: 30, earned: 0, caught: 0, totalKg: 0, log: [], discovered: new Set(),
  gear: { rod: 0, lure: 0, line: 0 },
  power: 0, powerDir: 1, charging: false, aimNudge: 0,
  cast: null, bobber: null, waitT: 0, biteAt: 0, nibbles: [],
  hooked: null, fight: null, lastCatch: null, message: '', messageT: 0,
  particles: [], ripples: [], buttons: [], reelClickT: 0, shake: 0,
  best: null, snapped: 0, escaped: 0, casts: 0,
};
const DAY_SECONDS = 330; // a full day of fishing in about five and a half minutes

function say(text) { G.message = text; G.messageT = 3.2; if (statusEl) statusEl.textContent = text; }
function clockText() {
  const mins = DAY.startHour * 60 + G.dayT * (DAY.endHour - DAY.startHour) * 60;
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function resetDay() {
  rng = makeRng(seed);
  Object.assign(G, {
    state: 'aim', paused: false, dayT: 0, coins: 30, earned: 0, caught: 0, totalKg: 0,
    log: [], discovered: new Set(), gear: { rod: 0, lure: 0, line: 0 },
    power: 0, charging: false, cast: null, bobber: null, hooked: null,
    fight: null, lastCatch: null, particles: [], ripples: [], best: null,
    snapped: 0, escaped: 0, casts: 0,
  });
  say('Hold to charge your cast. Release in the green for the deep water.');
}

// Ambient fish that drift under the surface all day, bite or no bite.
const ambient = [];
for (let i = 0; i < 9; i++) {
  ambient.push({
    x: 380 + rng() * 850, y: SURFACE + 60 + rng() * 240,
    dir: rng() < 0.5 ? -1 : 1, speed: 12 + rng() * 26,
    size: 26 + rng() * 44, species: SPECIES[Math.floor(rng() * 7)], phase: rng() * 9,
  });
}
// Fixed scenery seeds so the lake looks the same every visit.
const scenery = makeRng(777);
const pines = Array.from({ length: 46 }, () => ({ x: scenery() * W, h: 34 + scenery() * 66, w: 13 + scenery() * 15 }));
const clouds = Array.from({ length: 7 }, () => ({ x: scenery() * W, y: 36 + scenery() * 150, s: 0.6 + scenery() * 1.1, v: 3 + scenery() * 6 }));
const weeds = Array.from({ length: 30 }, () => ({ x: 330 + scenery() * 930, h: 40 + scenery() * 110, lean: scenery() * 9 }));
const rocks = Array.from({ length: 14 }, () => ({ x: 320 + scenery() * 940, r: 12 + scenery() * 34 }));
const lilies = Array.from({ length: 8 }, () => ({ x: 430 + scenery() * 760, y: SURFACE + 8 + scenery() * 26, r: 13 + scenery() * 17 }));

// ---------- actions ----------
function rodTip() {
  const bend = G.fight ? clamp(G.fight.tension / G.fight.tensionCap, 0, 1) * 46 : (G.charging ? G.power * 0.22 : 0);
  return { x: 322 - bend * 0.4, y: 318 + bend };
}
function startCharge() {
  if (G.state !== 'aim') return;
  G.charging = true; G.power = 0; G.powerDir = 1;
}
function releaseCast() {
  if (!G.charging || G.state !== 'aim') return;
  G.charging = false; G.casts++;
  const sweet = G.power >= 62 && G.power <= 88;
  const landX = clamp(400 + G.power * 8.1 + G.aimNudge, 420, 1210);
  const tip = rodTip();
  G.cast = { x: tip.x, y: tip.y, x0: tip.x, y0: tip.y, landX, t: 0, dur: 0.75 + G.power / 160, sweet };
  G.state = 'casting';
  sfx.cast();
}
function landBobber() {
  const x = G.cast.landX, sweet = G.cast.sweet;
  G.bobber = { x, y: SURFACE + 4, dip: 0 };
  G.state = 'waiting'; G.waitT = 0;
  const stats = gearStats(G.gear);
  const cast01 = clamp((x - 400) / 800, 0, 1);
  G.hooked = rollSpecies(rng, stats.rarityLuck + (sweet ? 0.25 : 0), cast01);
  G.biteAt = stats.biteWait * (0.55 + rng() * 0.9) * (sweet ? 0.8 : 1);
  G.nibbles = [G.biteAt * 0.45, G.biteAt * 0.72, G.biteAt * 0.9].filter(() => rng() < 0.85);
  G.cast = null;
  splash(x, SURFACE, 16); ripple(x, 1);
  sfx.splash();
  say(sweet ? 'Right in the deep pocket. Now wait…' : 'Bobber down. Watch it…');
}
function hookFish() {
  const metres = clamp((G.bobber.x - 300) / 13, 12, 46);
  G.fight = newFight(rng, G.hooked, G.gear, metres);
  G.state = 'fight';
  splash(G.bobber.x, SURFACE, 30); ripple(G.bobber.x, 2.2);
  say(`Hooked! Hold to reel, let go when the tension runs hot.`);
}
function landFish() {
  const c = rollCatch(rng, G.hooked);
  G.lastCatch = c; G.caught++; G.coins += c.coins; G.earned += c.coins; G.totalKg += c.kg;
  G.discovered.add(c.species.id);
  G.log.unshift({ ...c, at: clockText(), n: G.caught });
  if (!G.best || c.coins > G.best.coins) G.best = c;
  G.state = 'catch'; G.fight = null; G.bobber = null; G.hooked = null;
  sparkle(360, 360, 26);
  sfx.coin(); if (c.species.rarity === 'legendary' || c.species.rarity === 'epic') sfx.fanfare();
  say(`Catch #${G.caught}: ${c.species.name}, ${c.kg.toFixed(2)} kg, worth ${c.coins} coins.`);
}
function loseFish(kind) {
  if (kind === 'snapped') { G.snapped++; sfx.snap(); say('The line snapped. Ease off sooner next time.'); }
  else { G.escaped++; splash(G.bobber?.x || 700, SURFACE, 20); say('It shook the hook and was gone.'); }
  G.fight = null; G.bobber = null; G.hooked = null; G.state = 'aim'; G.shake = 6;
}
function endDay() {
  G.state = 'end';
  if (G.earned >= DAY.quota) sfx.fanfare(); else sfx.sad();
  say(G.earned >= DAY.quota ? 'Quota cleared. The lake keeper pays up with a grin.' : 'Dusk. The quota slipped away this time.');
}
function buyGear(key) {
  const next = G.gear[key] + 1;
  if (next >= 4) return;
  const price = GEAR[key].prices[next];
  if (G.coins < price) { say(`Not enough coins for the ${GEAR[key].tiers[next]}.`); return; }
  G.coins -= price; G.gear[key] = next; sfx.buy();
  say(`${GEAR[key].tiers[next]} bought. ${{ rod: 'Reels in faster.', lure: 'Bites come sooner, rarer fish look twice.', line: 'The line holds far more tension.' }[key]}`);
}

// ---------- particles ----------
function splash(x, y, n) {
  for (let i = 0; i < n; i++) G.particles.push({
    x, y, vx: (rng() - 0.5) * 190, vy: -60 - rng() * 190, life: 0.55 + rng() * 0.4, t: 0,
    r: 1.6 + rng() * 3, color: 'rgba(220,245,255,0.9)', grav: 620,
  });
}
function sparkle(x, y, n) {
  for (let i = 0; i < n; i++) G.particles.push({
    x: x + (rng() - 0.5) * 160, y: y + (rng() - 0.5) * 120,
    vx: (rng() - 0.5) * 60, vy: -30 - rng() * 70, life: 0.9 + rng() * 0.7, t: 0,
    r: 2 + rng() * 3.4, color: 'rgba(255,214,110,0.95)', grav: -40,
  });
}
function ripple(x, scale = 1) { G.ripples.push({ x, r: 6, scale, t: 0 }); }

// ---------- input ----------
const keys = new Set();
let pointerHeld = false, pointerX = 640;
function press() {
  ensureAudio(); if (audio?.state === 'suspended') audio.resume();
  if (G.paused) return;
  if (G.state === 'title') { resetDay(); return; }
  if (G.state === 'aim') startCharge();
  else if (G.state === 'bite') hookFish();
  else if (G.state === 'waiting') { say('Too soon. Wait for the bobber to go under.'); }
  else if (G.state === 'catch') { G.state = 'aim'; G.lastCatch = null; }
  else if (G.state === 'end') resetDay();
}
function release() { if (G.state === 'aim') releaseCast(); }
canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * W / rect.width, y = (e.clientY - rect.top) * H / rect.height;
  pointerHeld = true; pointerX = x;
  for (const b of G.buttons) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; }
  press();
});
window.addEventListener('pointerup', () => { if (pointerHeld) { pointerHeld = false; release(); } });
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  pointerX = (e.clientX - rect.left) * W / rect.width;
  G.aimNudge = clamp((pointerX - 760) * 0.14, -55, 55);
});
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === ' ' || k === 'enter') { e.preventDefault(); pointerHeld = true; press(); }
  if (k === 'b' || k === 'tab') { e.preventDefault(); toggleShop(); }
  if (k === 'escape' && G.state === 'shop') G.state = 'aim';
  if (k === 'p') G.paused = !G.paused;
  if (k === 'm') { muted = !muted; say(muted ? 'Sound off.' : 'Sound on.'); }
  if (k === 'r') resetDay();
  if (G.state === 'shop' && ['1', '2', '3'].includes(k)) buyGear(['rod', 'lure', 'line'][Number(k) - 1]);
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase(); keys.delete(k);
  if (k === ' ' || k === 'enter') { pointerHeld = false; release(); }
});
function toggleShop() {
  if (G.state === 'aim') G.state = 'shop';
  else if (G.state === 'shop') G.state = 'aim';
  else say('Finish this cast first, then check the logbook.');
}
const reeling = () => pointerHeld || keys.has(' ');
const steerInput = () => (keys.has('a') || keys.has('arrowleft') ? -1 : 0) + (keys.has('d') || keys.has('arrowright') ? 1 : 0);

// ---------- update ----------
function update(dt) {
  G.time += dt;
  if (G.messageT > 0) G.messageT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 22);
  for (const c of clouds) { c.x += c.v * dt; if (c.x > W + 180) c.x = -180; }
  for (const f of ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1; if (f.x < 360) f.dir = 1;
  }
  G.particles = G.particles.filter((p) => (p.t += dt) < p.life);
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; }
  G.ripples = G.ripples.filter((r) => (r.t += dt) < 1.6);
  for (const r of G.ripples) r.r += dt * 46 * r.scale;
  if (autoMode) autopilot(dt);
  if (G.paused || G.state === 'title' || G.state === 'end') return;

  if (!shotMode) {
    G.dayT += dt / DAY_SECONDS;
    if (G.dayT >= 1 && G.state !== 'fight') { G.dayT = 1; endDay(); return; }
  }

  if (G.charging && G.state === 'aim') {
    G.power += G.powerDir * dt * 118;
    if (G.power > 100) { G.power = 100; G.powerDir = -1; }
    if (G.power < 0) { G.power = 0; G.powerDir = 1; }
  }
  if (G.state === 'casting' && G.cast) {
    G.cast.t += dt / G.cast.dur;
    const t = Math.min(1, G.cast.t);
    G.cast.x = lerp(G.cast.x0, G.cast.landX, t);
    G.cast.y = lerp(G.cast.y0, SURFACE, t) - Math.sin(t * Math.PI) * (150 + G.power);
    if (t >= 1) landBobber();
  }
  if (G.state === 'waiting') {
    G.waitT += dt;
    while (G.nibbles.length && G.waitT >= G.nibbles[0]) {
      G.nibbles.shift(); G.bobber.dip = 1; ripple(G.bobber.x, 0.7); sfx.nibble();
    }
    G.bobber.dip = Math.max(0, G.bobber.dip - dt * 3);
    if (G.waitT >= G.biteAt) {
      G.state = 'bite'; G.waitT = 0; G.bobber.dip = 2.4;
      splash(G.bobber.x, SURFACE, 22); ripple(G.bobber.x, 1.8); sfx.bite();
      say('BITE! Press now!');
    }
  }
  if (G.state === 'bite') {
    G.waitT += dt;
    if (G.waitT > 0.95) {
      say('It spat the hook. Cast again.');
      G.bobber = null; G.hooked = null; G.state = 'aim';
    }
  }
  if (G.state === 'fight' && G.fight && !shotMode) {
    const reel = reeling() || (autoMode && G.fight.tension < G.fight.tensionCap * 0.7);
    G.fight = fightTick(G.fight, { reel, steer: autoMode ? G.fight.fishDir : steerInput() }, dt);
    if (reel) { G.reelClickT -= dt; if (G.reelClickT <= 0) { G.reelClickT = 0.09; sfx.reel(); } }
    if (G.fight.surge > 0.85 && rng() < dt * 6) splash(fishPos().x, SURFACE, 8);
    if (G.fight.result === 'landed') landFish();
    else if (G.fight.result) loseFish(G.fight.result);
  }
}

// The demo player: charges to the green, hooks on the bite, eases off hot.
let autoT = 0;
function autopilot(dt) {
  autoT += dt;
  if (G.state === 'title' && autoT > 0.6) { resetDay(); autoT = 0; }
  else if (G.state === 'aim' && !G.charging && autoT > 0.5) { startCharge(); }
  else if (G.state === 'aim' && G.charging && G.power >= 74) { releaseCast(); autoT = 0; }
  else if (G.state === 'bite') hookFish();
  else if (G.state === 'catch' && autoT > 1.4) { G.state = 'aim'; G.lastCatch = null; autoT = 0; }
  else if (G.state === 'end' && autoT > 3) { resetDay(); autoT = 0; }
}

function fishPos() {
  if (!G.fight || !G.hooked) return { x: G.bobber?.x || 760, y: SURFACE + 130 };
  const x = clamp(330 + G.fight.distance * 13.5, 380, 1190);
  const baseY = SURFACE + 70 + G.hooked.depth * 190;
  const y = baseY + Math.sin(G.time * 2.1) * 16 - G.fight.surge * 42;
  return { x, y: clamp(y, SURFACE + 34, H - 70) };
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  rr(x, y, w, h, 16); ctx.fillStyle = `rgba(10,32,42,${alpha})`; ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,216,150,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function text(str, x, y, size, color = '#f4ead2', weight = 600, align = 'left', font = 'system-ui, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function mixColor(a, b, t, alpha = 1) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgba(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')},${alpha})`;
}
// Sky palette across the day: dawn, morning, afternoon, dusk.
const SKY = [
  { top: '#2c4a72', mid: '#e88a5a', low: '#ffd9a0', sun: '#ffb35c' },
  { top: '#3d7ab8', mid: '#8fc7e8', low: '#e8f4f2', sun: '#fff3c4' },
  { top: '#35679f', mid: '#7fb2d9', low: '#f2e2c0', sun: '#ffe9a8' },
  { top: '#2a2a55', mid: '#b85c6e', low: '#ffab6e', sun: '#ff8a4c' },
];
function skyPalette() {
  const t = clamp(G.dayT, 0, 1) * (SKY.length - 1);
  const i = Math.min(SKY.length - 2, Math.floor(t)), f = t - i;
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun']) out[k] = mixColor(SKY[i][k], SKY[i + 1][k], f);
  return out;
}

function drawFish(x, y, len, species, dir = 1, wag = 0, alpha = 1) {
  const hgt = len * species.shape;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  if (species.glow) { ctx.shadowColor = species.glow; ctx.shadowBlur = 26; }
  const tailWag = Math.sin(wag) * len * 0.07;
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.66, -hgt * 0.72 + tailWag, -len * 0.7, -hgt * 0.62 + tailWag);
  ctx.quadraticCurveTo(-len * 0.58, tailWag * 0.4, -len * 0.7, hgt * 0.62 + tailWag);
  ctx.quadraticCurveTo(-len * 0.66, hgt * 0.72 + tailWag, -len * 0.42, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.body); grad.addColorStop(0.62, species.body); grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.bezierCurveTo(-len * 0.2, -hgt * 0.62, len * 0.28, -hgt * 0.55, len * 0.5, -hgt * 0.08);
  ctx.bezierCurveTo(len * 0.54, 0, len * 0.54, 0, len * 0.5, hgt * 0.1);
  ctx.bezierCurveTo(len * 0.26, hgt * 0.58, -len * 0.2, hgt * 0.6, -len * 0.46, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  // dorsal + side fin
  ctx.fillStyle = species.fin;
  ctx.beginPath(); ctx.moveTo(-len * 0.12, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.04, -hgt * 0.78, len * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.34, -len * 0.12, -hgt * 0.42); ctx.fill();
  ctx.beginPath(); ctx.ellipse(len * 0.08, hgt * 0.16, len * 0.13, hgt * 0.14, 0.7 + Math.sin(wag * 1.3) * 0.25, 0, Math.PI * 2); ctx.fill();
  // spots
  if (species.spots) {
    ctx.fillStyle = species.spots; ctx.globalAlpha = alpha * 0.75;
    const spots = [[-0.3, -0.1], [-0.12, 0.12], [0.02, -0.18], [0.16, 0.08], [0.3, -0.06], [-0.2, -0.26], [0.1, 0.26]];
    for (const [sx, sy] of spots) { ctx.beginPath(); ctx.arc(len * sx, hgt * sy, len * 0.045, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = alpha;
  }
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(20,40,50,0.35)'; ctx.lineWidth = Math.max(1.4, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12222b'; ctx.beginPath(); ctx.arc(len * 0.395, -hgt * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.08, len * 0.05, 0.4, 2.4); ctx.stroke();
  if (species.whiskers) {
    ctx.strokeStyle = species.belly; ctx.lineWidth = Math.max(1.6, len * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.48, hgt * 0.12);
      ctx.quadraticCurveTo(len * 0.66, hgt * (0.12 + s * 0.3), len * 0.6, hgt * (0.3 + s * 0.42)); ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------- scene ----------
function drawScene() {
  const pal = skyPalette();
  const sunX = lerp(240, 1060, G.dayT), sunY = SURFACE - 60 - Math.sin(G.dayT * Math.PI) * 250;
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, pal.top); sky.addColorStop(0.62, pal.mid); sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SURFACE);
  // sun + halo
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.22, pal.sun.replace(/,1\)$/, ',0.33)'));
  halo.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,250,240,0.75)';
  for (const c of clouds) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.s, c.s * 0.62);
    for (const [cx, cy, r] of [[0, 0, 44], [38, 6, 34], [-40, 8, 30], [8, -14, 32]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,50,70,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((G.time * 14 + i * 230) % (W + 160)) - 80, by = 92 + i * 26 + Math.sin(G.time + i) * 7;
    const flap = Math.sin(G.time * 6 + i * 1.7) * 6;
    ctx.beginPath(); ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx, by);
    ctx.quadraticCurveTo(bx, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  // mountains, two ridges
  ridge([[0, 392], [150, 252], [300, 356], [470, 208], [640, 340], [800, 238], [960, 352], [1110, 262], [1280, 366]], 'rgba(74,102,138,0.75)', true);
  ridge([[0, 428], [190, 318], [360, 402], [560, 292], [740, 404], [920, 314], [1090, 408], [1280, 330]], 'rgba(44,78,96,0.92)', false);
  // pine shore
  ctx.fillStyle = '#1d4038'; ctx.fillRect(0, SURFACE - 26, W, 28);
  for (const p of pines) pine(p.x, SURFACE - 14, p.h, p.w);
  drawWater(sunX, pal);
  drawDockAndAngler();
}
function ridge(points, color, snow) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, SURFACE);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.fillStyle = 'rgba(255,252,246,0.9)';
    for (const [x, y] of points) if (y < 280) {
      ctx.beginPath(); ctx.moveTo(x - 26, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 34);
      ctx.lineTo(x + 9, y + 26); ctx.lineTo(x, y + 36); ctx.lineTo(x - 11, y + 25); ctx.closePath(); ctx.fill();
    }
  }
}
function pine(x, baseY, h, w) {
  ctx.fillStyle = '#17362e';
  ctx.beginPath();
  ctx.moveTo(x, baseY - h); ctx.lineTo(x + w, baseY - h * 0.34); ctx.lineTo(x + w * 0.45, baseY - h * 0.34);
  ctx.lineTo(x + w * 0.8, baseY); ctx.lineTo(x - w * 0.8, baseY); ctx.lineTo(x - w * 0.45, baseY - h * 0.34);
  ctx.lineTo(x - w, baseY - h * 0.34); ctx.closePath(); ctx.fill();
}

function drawWater(sunX, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE, 0, H);
  grad.addColorStop(0, '#2e7d96'); grad.addColorStop(0.25, '#1d5f7d');
  grad.addColorStop(0.65, '#123f5e'); grad.addColorStop(1, '#0a2a44');
  ctx.fillStyle = grad; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // light shafts under the surface
  ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = '#cfeeff';
  for (let i = 0; i < 6; i++) {
    const x = 380 + i * 150 + Math.sin(G.time * 0.4 + i) * 22;
    ctx.beginPath(); ctx.moveTo(x, SURFACE); ctx.lineTo(x + 44, SURFACE);
    ctx.lineTo(x - 60, H); ctx.lineTo(x - 130, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // sandy bed, rocks, weeds
  ctx.fillStyle = '#8a7a52';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 26 - Math.sin(x * 0.011) * 13);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,34,52,0.35)'; ctx.fillRect(0, H - 54, W, 54);
  for (const r of rocks) {
    ctx.fillStyle = '#3d5468';
    ctx.beginPath(); ctx.ellipse(r.x, H - 30, r.r, r.r * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.ellipse(r.x - r.r * 0.3, H - 30 - r.r * 0.3, r.r * 0.45, r.r * 0.2, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(64,160,110,0.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const wd of weeds) {
    ctx.beginPath(); ctx.moveTo(wd.x, H - 22);
    ctx.quadraticCurveTo(wd.x + Math.sin(G.time * 0.9 + wd.lean) * 12, H - 22 - wd.h * 0.6,
      wd.x + Math.sin(G.time * 0.9 + wd.lean + 0.8) * 20, H - 22 - wd.h);
    ctx.stroke();
  }
  // ambient fish, dimmer with depth
  for (const f of ambient) {
    drawFish(f.x, f.y + Math.sin(G.time * 1.4 + f.phase) * 7, f.size, f.species, f.dir,
      G.time * 7 + f.phase, 0.5);
  }
  // sun glitter on the surface
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const y = SURFACE + 6 + i * 6.5;
    const spread = 26 + i * 3.4;
    const x = sunX + Math.sin(G.time * 2.2 + i * 2.7) * spread * 0.55;
    ctx.strokeStyle = `rgba(255,220,150,${0.5 - i * 0.009})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x - spread * 0.4, y); ctx.lineTo(x + spread * 0.4, y); ctx.stroke();
  }
  ctx.restore();
  // surface line + wavelets
  ctx.strokeStyle = 'rgba(230,250,255,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE + Math.sin(x * 0.03 + G.time * 2.4) * 2.2;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,235,250,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const x = ((i * 173 + G.time * 22) % (W + 90)) - 45, y = SURFACE + 16 + (i % 6) * 17;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 22, y - 4, x + 46, y); ctx.stroke();
  }
  // lily pads + one flower
  for (const l of lilies) {
    ctx.fillStyle = '#2f7d4f';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + Math.sin(G.time * 1.8 + l.x) * 2, l.r, l.r * 0.36, 0, 0.35, Math.PI * 2 - 0.35); ctx.fill();
  }
  const fl = lilies[2];
  ctx.fillStyle = '#f6a8c1';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(fl.x + Math.cos(a) * 7, fl.y - 5 + Math.sin(a) * 3, 7, 4.4, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(fl.x, fl.y - 5, 4, 0, Math.PI * 2); ctx.fill();
  // ripples
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(225,250,255,${0.75 * (1 - r.t / 1.6)})`; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, SURFACE + 5, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, SURFACE + 5, r.r * 0.62, r.r * 0.15, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawDockAndAngler() {
  // dock planks + posts
  ctx.fillStyle = '#5d4230'; ctx.fillRect(0, SURFACE - 16, 330, 15);
  ctx.fillStyle = '#77563d';
  for (let x = 4; x < 326; x += 42) ctx.fillRect(x, SURFACE - 16, 37, 15);
  ctx.strokeStyle = 'rgba(40,24,14,0.5)'; ctx.lineWidth = 1.6;
  for (let x = 4; x < 326; x += 42) { ctx.beginPath(); ctx.moveTo(x, SURFACE - 16); ctx.lineTo(x, SURFACE - 1); ctx.stroke(); }
  ctx.fillStyle = '#4a3424';
  for (const x of [36, 150, 292]) ctx.fillRect(x, SURFACE - 4, 15, 118);
  // bucket with the day's catch peeking out, tackle box, lantern
  ctx.fillStyle = '#8c3b34'; ctx.beginPath();
  ctx.moveTo(96, SURFACE - 52); ctx.lineTo(142, SURFACE - 52); ctx.lineTo(136, SURFACE - 16); ctx.lineTo(102, SURFACE - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a84a40'; ctx.fillRect(93, SURFACE - 57, 52, 8);
  if (G.caught > 0) drawFish(119, SURFACE - 58, 52, G.log[0].species, 1, G.time * 9);
  ctx.fillStyle = '#2e6b6b'; rr(152, SURFACE - 44, 56, 28, 5); ctx.fill();
  ctx.fillStyle = '#ffd97a'; ctx.fillRect(174, SURFACE - 36, 12, 9);
  const lampGlow = ctx.createRadialGradient(66, SURFACE - 78, 4, 66, SURFACE - 78, 74);
  lampGlow.addColorStop(0, 'rgba(255,205,110,0.85)'); lampGlow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lampGlow; ctx.fillRect(-10, SURFACE - 155, 155, 155);
  ctx.strokeStyle = '#33424e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(66, SURFACE - 100, 9, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#33424e'; ctx.fillRect(55, SURFACE - 100, 23, 7); ctx.fillRect(58, SURFACE - 96, 17, 34);
  ctx.fillStyle = '#ffcf7d'; ctx.fillRect(61.5, SURFACE - 90, 10, 20);
  ctx.strokeStyle = 'rgba(51,66,78,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(66, SURFACE - 93); ctx.lineTo(66, SURFACE - 66); ctx.stroke();
  // heron standing watch at the dock end
  drawHeron(316, SURFACE - 16);
  drawAngler();
}
function drawHeron(x, baseY) {
  ctx.save(); ctx.translate(x, baseY);
  ctx.strokeStyle = '#5a6d7d'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-1, -44); ctx.moveTo(7, 0); ctx.lineTo(5, -44); ctx.stroke();
  ctx.fillStyle = '#93a9ba';
  ctx.beginPath(); ctx.ellipse(0, -56, 27, 15, -0.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#748da1';
  ctx.beginPath(); ctx.ellipse(-6, -58, 19, 10, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#93a9ba'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(18, -62); ctx.quadraticCurveTo(34, -78, 30, -96); ctx.stroke();
  ctx.fillStyle = '#a9bfcf'; ctx.beginPath(); ctx.ellipse(32, -98, 10, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath(); ctx.moveTo(40, -100); ctx.lineTo(66, -94); ctx.lineTo(40, -93); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#12222b'; ctx.beginPath(); ctx.arc(34, -100, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawAngler() {
  const tip = rodTip();
  const lean = G.charging ? -G.power * 0.05 : (G.fight ? clamp(G.fight.tension / G.fight.tensionCap, 0, 1) * -9 : Math.sin(G.time * 1.1) * 1.6);
  ctx.save(); ctx.translate(228, SURFACE - 16); ctx.rotate(lean * Math.PI / 180);
  // legs + boots
  ctx.strokeStyle = '#3c4a56'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -66); ctx.lineTo(-12, -6); ctx.moveTo(8, -66); ctx.lineTo(18, -6); ctx.stroke();
  ctx.fillStyle = '#2a2118'; ctx.fillRect(-24, -10, 24, 9); ctx.fillRect(8, -10, 25, 9);
  // jacket
  const jacket = ctx.createLinearGradient(0, -140, 0, -60);
  jacket.addColorStop(0, '#1f7a72'); jacket.addColorStop(1, '#155a54');
  ctx.fillStyle = jacket;
  ctx.beginPath(); ctx.moveTo(-19, -62); ctx.quadraticCurveTo(-24, -118, -13, -136);
  ctx.lineTo(17, -136); ctx.quadraticCurveTo(26, -112, 20, -62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b34b'; ctx.fillRect(-19, -72, 40, 7); // belt
  // head + hat
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(3, -152, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9552e';
  ctx.beginPath(); ctx.ellipse(3, -163, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -164, 16, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12222b'; ctx.beginPath(); ctx.arc(12, -151, 2.2, 0, Math.PI * 2); ctx.fill();
  // arms to the rod grip
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12, -124); ctx.quadraticCurveTo(38, -112, 52, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -112); ctx.quadraticCurveTo(30, -96, 44, -84); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(53, -95, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(45, -83, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // rod: grip at the hands, bending toward the tip
  const grip = { x: 228 + 50, y: SURFACE - 16 - 92 };
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 26, grip.y + 16); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2 + 14, (grip.y + tip.y) / 2 - 26, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = '#c9a24b'; ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5c1e'; ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 4, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndFish() {
  const tip = rodTip();
  ctx.lineCap = 'round';
  if (G.state === 'casting' && G.cast) {
    ctx.strokeStyle = 'rgba(245,250,255,0.9)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.cast.x) / 2, Math.min(tip.y, G.cast.y) - 40, G.cast.x, G.cast.y); ctx.stroke();
    drawBobber(G.cast.x, G.cast.y, 0);
  }
  if ((G.state === 'waiting' || G.state === 'bite') && G.bobber) {
    const dip = G.bobber.dip * 7;
    const by = SURFACE + 3 + Math.sin(G.time * 2.6) * 2.4 + dip;
    // the approaching fish, circling the bobber under the surface
    const approach = G.state === 'bite' ? 0.12 : clamp(1 - (G.biteAt - G.waitT) / G.biteAt, 0, 1);
    const fx = G.bobber.x - 130 + approach * 118 + Math.sin(G.time * 1.7) * 14;
    const fy = SURFACE + 66 + G.hooked.depth * 120;
    drawFish(fx, fy, 74 + G.hooked.fight * 26, G.hooked, 1, G.time * 8, 0.82);
    ctx.strokeStyle = 'rgba(245,250,255,0.9)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.bobber.x) / 2, SURFACE - 66, G.bobber.x, by); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,250,255,0.55)';
    ctx.beginPath(); ctx.moveTo(G.bobber.x, by + 6); ctx.lineTo(fx + 34, fy - 8); ctx.stroke();
    drawBobber(G.bobber.x, by, dip);
    if (G.state === 'bite') {
      const pulse = 1 + Math.sin(G.time * 18) * 0.14;
      ctx.save(); ctx.translate(G.bobber.x, SURFACE - 58); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e8483f'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.stroke();
      text('!', 0, 2, 38, '#fff', 900, 'center');
      ctx.restore();
      text('PRESS!', G.bobber.x, SURFACE - 108, 27, '#ffe08a', 900, 'center');
    }
  }
  if (G.state === 'fight' && G.fight && G.hooked) {
    const fp = fishPos();
    const len = 96 + G.hooked.fight * 42;
    const dir = G.fight.fishDir;
    drawFish(fp.x, fp.y, len, G.hooked, dir, G.time * (9 + G.fight.surge * 7));
    // taut line, rod tip to the fish's mouth, trembling under load
    const mouth = { x: fp.x + dir * len * 0.48, y: fp.y };
    const load = clamp(G.fight.tension / G.fight.tensionCap, 0, 1);
    const tremble = load > 0.72 ? Math.sin(G.time * 70) * 2.4 : 0;
    ctx.strokeStyle = load > 0.82 ? '#ffb3a0' : 'rgba(245,250,255,0.95)';
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + mouth.x) / 2, Math.min(tip.y, mouth.y) - 30 + load * 42 + tremble, mouth.x, mouth.y);
    ctx.stroke();
    // where the line cuts the surface
    const cutX = lerp(tip.x, mouth.x, (SURFACE - tip.y) / Math.max(1, mouth.y - tip.y));
    if (rng() < 0.35) ripple(cutX, 0.5);
    drawBobber(cutX, SURFACE + 2, 0);
    // direction tell: the fish is about to run this way
    text(dir < 0 ? '◀ running left' : 'running right ▶', fp.x, fp.y - len * 0.52 - 16, 19, '#ffe8b0', 800, 'center');
  }
  if (G.state === 'aim' && G.charging) {
    // dotted preview of where this much power lands
    const landX = clamp(400 + G.power * 8.1 + G.aimNudge, 420, 1210);
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    for (let i = 1; i <= 14; i++) {
      const t = i / 15;
      const x = lerp(tip.x, landX, t), y = lerp(tip.y, SURFACE, t) - Math.sin(t * Math.PI) * (150 + G.power);
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(landX, SURFACE + 5, 34, 9, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawBobber(x, y, dip) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#f4f1e6'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8483f'; ctx.beginPath(); ctx.arc(0, -2.5, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -24 - dip, 3.2, 15);
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, -26 - dip, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- HUD + overlays ----------
function coinIcon(x, y, r = 13) {
  ctx.fillStyle = '#f2b63c'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b97e14'; ctx.lineWidth = 2.4; ctx.stroke();
  text('¢', x, y + 1, r * 1.25, '#8a5c08', 900, 'center');
}
function drawHud() {
  if (G.state === 'title' || G._coverTitle) return;
  panel(18, 16, 318, 86);
  coinIcon(52, 48, 16);
  text(`${G.coins}`, 80, 46, 36, '#ffd97a', 900);
  text(`earned ${G.earned} / ${DAY.quota}`, 80, 78, 16, '#bcd6de', 600);
  // quota bar: total earned today, spending does not move it backwards
  rr(228, 70, 88, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  rr(228, 70, 88 * clamp(G.earned / DAY.quota, 0, 1), 12, 6); ctx.fillStyle = '#7fd08a'; ctx.fill();
  text(G.earned >= DAY.quota ? 'QUOTA ✓' : `${Math.round(clamp(G.earned / DAY.quota, 0, 1) * 100)}% of quota`, 316, 44, 18, '#a8e6b0', 800, 'right');

  panel(352, 16, 250, 86);
  text('caught', 374, 40, 17, '#bcd6de', 700);
  text(`${G.discovered.size}/12 species`, 582, 40, 17, '#bcd6de', 700, 'right');
  text(`${G.caught}`, 374, 76, 34, '#ffffff', 900);
  text(`${G.totalKg.toFixed(1)} kg total`, 582, 76, 19, '#ffe8b0', 700, 'right');

  panel(1018, 16, 244, 86);
  text(clockText(), 1140, 46, 38, '#ffffff', 900, 'center');
  rr(1042, 72, 196, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const dayGrad = ctx.createLinearGradient(1042, 0, 1238, 0);
  dayGrad.addColorStop(0, '#ffb35c'); dayGrad.addColorStop(0.5, '#ffe9a8'); dayGrad.addColorStop(1, '#ff8a4c');
  rr(1042, 72, 196 * clamp(G.dayT, 0, 1), 12, 6); ctx.fillStyle = dayGrad; ctx.fill();
  text('06:00', 1042, 94, 13, '#9fb9c4', 600); text('18:00', 1238, 94, 13, '#9fb9c4', 600, 'right');

  // logbook button
  const b = { x: 618, y: 16, w: 228, h: 52, fn: () => toggleShop() };
  G.buttons.push(b);
  panel(b.x, b.y, b.w, b.h, 0.78);
  text('📖 Logbook + Shop  [B]', b.x + b.w / 2, b.y + 27, 20, '#ffe8b0', 800, 'center');

  if (G.message && G.messageT > 0 && !['shop', 'catch', 'fight'].includes(G.state)) {
    ctx.font = '700 22px system-ui, sans-serif';
    const w = ctx.measureText(G.message).width + 44;
    panel(W / 2 - w / 2, H - 62, w, 46, 0.78);
    text(G.message, W / 2, H - 38, 22, '#fff6dd', 700, 'center');
  }
  if (G.paused) {
    ctx.fillStyle = 'rgba(6,20,30,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(W / 2 - 190, H / 2 - 80, 380, 160);
    text('Paused', W / 2, H / 2 - 28, 44, '#fff', 900, 'center');
    text('P to keep fishing', W / 2, H / 2 + 28, 21, '#bcd6de', 600, 'center');
  }
}

function drawPower() {
  if (!(G.state === 'aim')) return;
  const x = 440, y = H - 128, w = 400, h = 30;
  panel(x - 18, y - 44, w + 36, 104, 0.8);
  text(G.charging ? 'Release in the green for deep water' : 'Hold mouse / Space to charge the cast', W / 2, y - 22, 21, '#fff6dd', 800, 'center');
  rr(x, y, w, h, 9); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  rr(x + w * 0.62, y, w * 0.26, h, 4); ctx.fillStyle = 'rgba(127,208,138,0.55)'; ctx.fill();
  if (G.charging || G.power > 0) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5fb8e8'); grad.addColorStop(0.62, '#7fd08a'); grad.addColorStop(0.9, '#ffc857'); grad.addColorStop(1, '#e8483f');
    rr(x, y, w * clamp(G.power / 100, 0, 1), h, 9); ctx.fillStyle = grad; ctx.fill();
  }
  text('near', x + 4, y + h + 18, 15, '#9fb9c4', 600);
  text('deep pocket', x + w * 0.75, y + h + 18, 15, '#a8e6b0', 700, 'center');
  text('far shore', x + w - 4, y + h + 18, 15, '#9fb9c4', 600, 'right');
}

function drawFightHud() {
  if (G.state !== 'fight' || !G.fight) return;
  const f = G.fight;
  const load = clamp(f.tension / f.tensionCap, 0, 1);
  const x = 340, y = H - 118, w = 600;
  panel(x - 22, y - 58, w + 44, 150, 0.84);
  text('LINE TENSION', x, y - 34, 19, '#bcd6de', 800);
  text(load > 0.82 ? 'EASE OFF!' : load > 0.62 ? 'careful…' : 'hold to reel', x + w, y - 34, 21,
    load > 0.82 ? '#ff9a8a' : '#ffe8b0', 900, 'right');
  rr(x, y - 16, w, 34, 10); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.62, '#ffc857'); grad.addColorStop(0.85, '#ff8a4c'); grad.addColorStop(1, '#e8483f');
  rr(x, y - 16, w * load, 34, 10); ctx.fillStyle = grad; ctx.fill();
  // snap marker
  ctx.fillStyle = '#fff'; ctx.fillRect(x + w - 3, y - 22, 4, 46);
  text('SNAP', x + w, y + 34, 14, '#ff9a8a', 800, 'right');
  text(`${Math.max(0, f.distance).toFixed(0)} m out`, x, y + 34, 21, '#ffffff', 800);
  text(`${G.hooked.name} · A/D steer`, x + 150, y + 34, 19, '#bcd6de', 600);
  // fish stamina, labelled so the blue bar reads at a glance
  text('fish stamina', x + 448, y + 34, 16, '#9fb9c4', 700, 'right');
  rr(x + 458, y + 27, 104, 13, 6); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  rr(x + 458, y + 27, 104 * clamp(f.stamina, 0, 1), 13, 6); ctx.fillStyle = '#5fb8e8'; ctx.fill();
}

function drawTitle() {
  if (G.state !== 'title') return;
  panel(48, 64, 548, 548, 0.88);
  text('HERON LAKE', 90, 128, 62, '#fff6dd', 900, 'left', 'Georgia, serif');
  text("One Day's Catch", 92, 180, 33, '#ffc857', 700, 'left', 'Georgia, serif');
  const lines = [
    'One day, one dock, twelve kinds of fish.',
    `Earn ${DAY.quota} coins before 18:00 and the`,
    'lake keeper pays the bonus.',
    '',
    'Hold + release — cast into the deep pocket',
    'Press on the BITE — set the hook',
    'Hold to reel, ease off when tension runs hot',
    'A / D — steer with the fish as it runs',
    'B — logbook and shop between casts',
  ];
  lines.forEach((line, i) => text(line, 92, 230 + i * 30, 20.5, i < 3 ? '#dcebf0' : '#ffe8b0', i < 3 ? 600 : 700));
  const b = { x: 92, y: 500, w: 300, h: 60, fn: () => resetDay() };
  G.buttons.push(b);
  rr(b.x, b.y, b.w, b.h, 14); ctx.fillStyle = '#e8833a'; ctx.fill();
  ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 2; ctx.stroke();
  text('▶  Start fishing', b.x + b.w / 2, b.y + 31, 27, '#fff', 900, 'center');
  text('keyboard + mouse · sound M · pause P', 420, 531, 15, '#9fb9c4', 600);
}

function drawCatchCard() {
  if (G.state !== 'catch' || !G.lastCatch) return;
  const c = G.lastCatch, r = RARITY[c.species.rarity];
  ctx.fillStyle = 'rgba(6,20,30,0.42)'; ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 300, 150, 600, 440, 0.92);
  text(`CATCH #${G.caught} — COUNTED ✓`, W / 2, 196, 24, '#a8e6b0', 900, 'center');
  // fish on a soft disc
  const disc = ctx.createRadialGradient(W / 2, 300, 10, W / 2, 300, 170);
  disc.addColorStop(0, 'rgba(140,210,235,0.5)'); disc.addColorStop(1, 'rgba(140,210,235,0)');
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(W / 2, 300, 170, 0, Math.PI * 2); ctx.fill();
  drawFish(W / 2, 300, 330, c.species, 1, G.time * 6);
  text(c.species.name, W / 2, 408, 42, '#ffffff', 900, 'center', 'Georgia, serif');
  rr(W / 2 - 86, 434, 172, 36, 18); ctx.fillStyle = r.color; ctx.fill();
  text((c.trophy ? '★ TROPHY · ' : '') + r.label.toUpperCase(), W / 2, 453, 19, '#10222e', 900, 'center');
  text(`${c.kg.toFixed(2)} kg`, W / 2 - 130, 512, 34, '#ffe8b0', 900, 'center');
  coinIcon(W / 2 + 66, 512, 17);
  text(`+${c.coins}`, W / 2 + 128, 512, 34, '#ffd97a', 900, 'center');
  text(`Day so far: ${G.caught} fish · earned ${G.earned} of ${DAY.quota} quota · ${G.discovered.size}/12 species`,
    W / 2, 552, 19, '#bcd6de', 700, 'center');
  text('click or Space to cast again · B for logbook + shop', W / 2, 620, 18, '#9fb9c4', 600, 'center');
}

function drawShop() {
  if (G.state !== 'shop') return;
  ctx.fillStyle = 'rgba(6,20,30,0.5)'; ctx.fillRect(0, 0, W, H);
  panel(70, 112, 1140, 612, 0.94);
  text('📖 Logbook', 112, 152, 36, '#fff6dd', 900, 'left', 'Georgia, serif');
  text('🛒 Tackle shop', 700, 152, 36, '#fff6dd', 900, 'left', 'Georgia, serif');
  coinIcon(1122, 152, 16);
  text(`${G.coins}`, 1146, 152, 30, '#ffd97a', 900);
  // left: the day in numbers + recent catches
  text(`${G.caught} fish · ${G.totalKg.toFixed(1)} kg · earned ${G.earned}/${DAY.quota} coins`, 112, 192, 21, '#ffe8b0', 800);
  text(`Best: ${G.best ? `${G.best.species.name} (${G.best.coins}¢)` : 'nothing yet'} · snapped ${G.snapped} · escaped ${G.escaped}`,
    112, 220, 18, '#bcd6de', 600);
  if (!G.log.length) text('No catches yet. The lake is waiting.', 112, 268, 20, '#9fb9c4', 600);
  G.log.slice(0, 7).forEach((c, i) => {
    const y = 262 + i * 43;
    drawFish(150, y, 62, c.species, 1, G.time * 5 + i);
    text(`#${c.n} ${c.species.name}`, 196, y - 8, 20, '#ffffff', 800);
    text(`${c.at} · ${c.kg.toFixed(2)} kg · ${RARITY[c.species.rarity].label}`, 196, y + 15, 16, '#9fb9c4', 600);
    text(`+${c.coins}¢`, 596, y, 21, '#ffd97a', 900, 'right');
  });
  // species checklist: found fish in colour, the rest as faint shadows
  text(`Species found ${G.discovered.size}/12:`, 112, 586, 17, '#bcd6de', 700);
  SPECIES.forEach((s, i) => {
    const x = 112 + (i % 6) * 84, y = 622 + Math.floor(i / 6) * 44;
    drawFish(x + 34, y, 64, s, 1, 0, G.discovered.has(s.id) ? 1 : 0.16);
  });
  // right: gear rows
  const blurbs = { rod: 'reels in faster', lure: 'sooner bites, rarer fish', line: 'holds more tension' };
  ['rod', 'lure', 'line'].forEach((key, i) => {
    const y = 200 + i * 134, tier = G.gear[key], next = tier + 1;
    panel(700, y, 468, 122, 0.55);
    text(`${GEAR[key].name} — ${blurbs[key]}`, 728, y + 30, 19, '#bcd6de', 700);
    text(GEAR[key].tiers[tier], 728, y + 64, 27, '#ffffff', 900);
    // tier pips
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = p <= tier ? '#ffc857' : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(736 + p * 30, y + 98, 9, 0, Math.PI * 2); ctx.fill();
    }
    if (next < 4) {
      const price = GEAR[key].prices[next];
      const b = { x: 972, y: y + 34, w: 172, h: 56, fn: () => buyGear(key) };
      G.buttons.push(b);
      rr(b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = G.coins >= price ? '#2e8b57' : 'rgba(255,255,255,0.14)'; ctx.fill();
      text(`${GEAR[key].tiers[next]}`, b.x + b.w / 2, b.y + 18, 16, '#fff', 800, 'center');
      text(`${price}¢  [${i + 1}]`, b.x + b.w / 2, b.y + 40, 19, '#ffe8b0', 900, 'center');
    } else {
      text('best there is ★', 1058, y + 62, 20, '#ffc857', 900, 'center');
    }
  });
  text('B or Esc to go back to the dock', 934, 692, 19, '#9fb9c4', 600, 'center');
}

function drawEnd() {
  if (G.state !== 'end') return;
  const won = G.earned >= DAY.quota;
  ctx.fillStyle = 'rgba(10,16,38,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 330, 128, 660, 500, 0.93);
  text(won ? '🏆 Quota cleared!' : '🌙 Dusk on Heron Lake', W / 2, 192, 46, won ? '#ffd97a' : '#dcebf0', 900, 'center', 'Georgia, serif');
  text(won ? 'The lake keeper counts the coins twice, then pays the bonus.'
           : `${DAY.quota - G.earned} coins short. The fish will still be here tomorrow.`,
    W / 2, 240, 20, '#bcd6de', 600, 'center');
  const rows = [
    ['Coins earned', `${G.earned} / ${DAY.quota}  (${G.coins} in hand)`],
    ['Fish counted', `${G.caught}  (${G.totalKg.toFixed(1)} kg)`],
    ['Species found', `${G.discovered.size} of 12`],
    ['Best catch', G.best ? `${G.best.species.name} · ${G.best.kg.toFixed(2)} kg · ${G.best.coins}¢` : '—'],
    ['Lines snapped / fish lost', `${G.snapped} / ${G.escaped}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 306 + i * 52;
    text(k, W / 2 - 260, y, 22, '#9fb9c4', 700);
    text(v, W / 2 + 260, y, 24, '#ffffff', 900, 'right');
  });
  const b = { x: W / 2 - 150, y: 548, w: 300, h: 58, fn: () => resetDay() };
  G.buttons.push(b);
  rr(b.x, b.y, b.w, b.h, 14); ctx.fillStyle = '#e8833a'; ctx.fill();
  text('▶  Fish another day', W / 2, b.y + 30, 25, '#fff', 900, 'center');
}

// ---------- staged frames for screenshots (?shot=cover|fight|catch|shop) ----------
// Each one puts the real game into a real state with a seeded lake, then lets
// the normal render loop draw it. Nothing here paints a fake picture.
function stageShot(kind) {
  resetDay();
  const byId = (id) => SPECIES.find((s) => s.id === id);
  const seedLog = [
    ['perch', 0.84, 14, '07:12'], ['trout', 1.62, 41, '08:03'], ['roach', 0.61, 10, '08:47'],
    ['pike', 3.18, 58, '09:36'], ['bream', 1.74, 21, '10:15'], ['tench', 2.05, 36, '11:02'],
    ['koi', 1.94, 88, '12:20'],
  ];
  for (const [id, kg, coins, at] of seedLog) {
    const species = byId(id);
    G.caught++; G.coins += coins; G.earned += coins; G.totalKg += kg; G.discovered.add(id);
    const entry = { species, kg, coins, trophy: id === 'koi', at, n: G.caught };
    G.log.unshift(entry);
    if (!G.best || coins > G.best.coins) G.best = entry;
  }
  if (kind === 'cover') {
    G.state = 'title'; G.dayT = 0.06; G.caught = 0; G.coins = 30; G.earned = 0; G.totalKg = 0; G.log = []; G.discovered.clear();
    G.bobber = { x: 860, y: SURFACE + 4, dip: 0 };
    G.hooked = byId('trout'); G.biteAt = 9; G.waitT = 5;
    // draw the waiting scene behind the title panel
    G.state = 'waiting';
    const realTitle = true;
    G._coverTitle = realTitle;
  } else if (kind === 'fight') {
    G.dayT = 0.34; G.gear = { rod: 1, lure: 1, line: 1 };
    G.hooked = byId('pike');
    G.bobber = { x: 880, y: SURFACE + 4, dip: 1 };
    G.fight = newFight(rng, G.hooked, G.gear, 34);
    G.fight.tension = G.fight.tensionCap * 0.68;
    G.fight.surge = 0.9; G.fight.surgeTarget = 0.9; G.fight.stamina = 0.58;
    G.fight.fishDir = 1;
    G.state = 'fight';
    say('Hooked! Hold to reel, let go when the tension runs hot.');
  } else if (kind === 'catch') {
    G.dayT = 0.52;
    const species = byId('koi');
    G.lastCatch = { species, kg: 2.31, coins: 104, trophy: true };
    G.caught = 8; G.earned += 104; G.coins = 30 + G.earned; G.totalKg += 2.31; G.discovered.add('koi');
    G.state = 'catch';
    sparkle(W / 2, 300, 30);
  } else if (kind === 'shop') {
    G.dayT = 0.58; G.gear = { rod: 1, lure: 2, line: 1 };
    G.state = 'shop';
  }
  window.__shotReady = true;
}

// ---------- main loop ----------
let last = performance.now(), frames = 0;
function frame(now) {
  requestAnimationFrame(frame); // schedule first: one bad frame never freezes the lake
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  G.buttons = [];
  ctx.save();
  if (G.shake > 0) ctx.translate((rng() - 0.5) * G.shake, (rng() - 0.5) * G.shake);
  drawScene();
  drawLineAndFish();
  ctx.restore();
  drawHud();
  drawPower();
  drawFightHud();
  if (G._coverTitle) { const keep = G.state; G.state = 'title'; drawTitle(); G.state = keep; }
  else drawTitle();
  drawCatchCard();
  drawShop();
  drawEnd();
  frames++;
  if (shotMode && frames > 24) window.__shotReady = true;
}

if (shotMode) stageShot(shotMode);
else if (autoMode) { G.state = 'title'; }
window.__game = G;
window.__simulate = async () => (await import('./logic.js')).simulateDay;
requestAnimationFrame(frame);
