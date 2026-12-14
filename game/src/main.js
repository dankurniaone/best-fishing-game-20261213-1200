// MOONWELL — fish the flooded clock tower.
// Aim, drop the lure sixty metres past the gears, strike in the ring,
// then haul the fish back up through the same hazards on a singing line.

import { SHAFT, LAYERS, GEARS, UPGRADES, QUOTA, depthToY, layerAt } from './deep-data.js';
import { newGame, step, drop, strike, buy, strikeTarget, biteRadius, tensionLimit, grade } from './deep-rules.js';
import { drawFish, drawGear, drawBell } from './deep-art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = 1280, H = 800;
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let state = newGame(seed);
let keys = {};
let mouseX = null;
let soundOn = true;
let audio = null;

function beep(freq, dur = 0.09, type = 'sine', gain = 0.05) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* silence is fine */ }
}

function pressSpace() {
  if (state.phase === 'aim') { drop(state); beep(520, 0.07, 'triangle'); }
  else if (state.phase === 'drop') {
    if (strike(state)) beep(880, 0.14, 'triangle', 0.08);
    else beep(180, 0.08, 'square', 0.03);
  } else if (state.phase === 'over') {
    state = newGame(seed + Math.floor(Math.random() * 999));
  }
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys[k] = true;
  if (k === ' ') pressSpace();
  if (k === 'q' && state.sonar <= 0 && (state.sonarCd || 0) <= 0) {
    state.sonar = 3;
    state.sonarCd = 7; // the ping needs time to charge again
    beep(1250, 0.18, 'sine', 0.04);
  }
  if (k === 'm') soundOn = !soundOn;
  if (k === 'r' && state.phase === 'over') state = newGame(seed + 1);
  for (const up of UPGRADES) if (k === up.key) { if (buy(state, up.id)) beep(990, 0.1, 'triangle'); }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - r.left) / r.width) * W;
});
canvas.addEventListener('pointerdown', () => pressSpace());

// ---- screenshot presets: real states, posed through the same rules ----
function poseShot(name) {
  state = newGame(seed);
  if (name === 'cover') {
    // Deep eel hooked, hauling up through the Gearworks, line singing.
    const eel = state.fish.find((f) => f.sp.id === 'moon') || state.fish[0];
    eel.x = 545; eel.depth = 37; eel.size = 82;
    state.fish.forEach((f, i) => { if (f !== eel) { f.x = 400 + ((i * 137) % 500); f.depth = [5, 9, 16, 21, 30, 48, 54, 7, 18, 44][i % 10]; } });
    state.hooked = eel;
    state.phase = 'reel';
    state.lure = { x: 600, depth: 36.2, vx: 0 };
    state.tension = 62; state.pulling = true;
    state.coins = 148;
    state.caught = [
      { name: 'Bell Perch', cm: 41, coins: 18, layer: 1 },
      { name: 'Gear Pike', cm: 58, coins: 38, layer: 2 },
      { name: 'Stair Dace', cm: 27, coins: 7, layer: 0 },
    ];
    state.best = state.caught[1];
    state.message = 'Moonwell Eel on! It pulls — ease off, then haul.';
    state.sonar = 2.4;
  } else if (name === 'drop') {
    state.phase = 'drop';
    state.lure = { x: 560, depth: 21, vx: 0 };
    state.sonar = 2.6;
    state.coins = 63;
    state.caught = [{ name: 'Stair Dace', cm: 24, coins: 6, layer: 0 }];
    state.message = 'Sonar ping: Bell Perch below. Strike inside the ring.';
    const perch = state.fish.find((f) => f.sp.id === 'bell') || state.fish[1];
    perch.x = 596; perch.depth = 22.4; perch.dir = -1;
  } else if (name === 'catch') {
    state.phase = 'caught';
    state.phaseTimer = 99;
    state.lastCatch = { name: 'Clockwork Koi', cm: 51, coins: 132, layer: 3 };
    state.coins = 214;
    state.caught = [
      { name: 'Gear Pike', cm: 61, coins: 40, layer: 2 },
      { name: 'Bell Perch', cm: 38, coins: 16, layer: 1 },
      { name: 'Clockwork Koi', cm: 51, coins: 132, layer: 3 },
    ];
    state.best = state.caught[0];
    state.message = 'Clockwork Koi, 51 cm. +132 coins.';
    state.flash = 0.4;
  } else if (name === 'panel') {
    state.phase = 'aim';
    state.aimX = 700;
    state.coins = 96;
    state.caught = [
      { name: 'Moonwell Eel', cm: 74, coins: 78, layer: 3 },
      { name: 'Gear Pike', cm: 55, coins: 36, layer: 2 },
      { name: 'Bell Perch', cm: 44, coins: 19, layer: 1 },
      { name: 'Stair Dace', cm: 29, coins: 8, layer: 0 },
    ];
    state.best = state.caught[0];
    state.upgrades = { line: 1, glow: 1, winch: 0 };
    state.message = 'Shop open at the surface. Keys 1-3 fit upgrades.';
  }
  draw(0);
}
if (params.get('shot')) poseShot(params.get('shot'));

// ---- drawing ----
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(str, x, y, size, color, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function draw(t) {
  // night sky + moon
  const sky = ctx.createLinearGradient(0, 0, 0, SHAFT.surface);
  sky.addColorStop(0, '#0a1730'); sky.addColorStop(1, '#173a5e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f6ecd2';
  ctx.beginPath(); ctx.arc(1120, 62, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a1730';
  ctx.beginPath(); ctx.arc(1106, 52, 30, 0, 7); ctx.fill();
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % W, sy = (i * 61) % 130;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + ((i * 7) % 10) / 18})`;
    ctx.fillRect(sx, sy, 2, 2);
  }

  drawTower(t);
  drawWater(t);
  drawAngler(t);
  drawLineAndLure(t);
  drawHud(t);
  if (state.phase === 'caught' && state.lastCatch) drawCatchCard();
  if (state.phase === 'over') drawOverCard();
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,244,200,${state.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
  statusEl.textContent = state.message;
}

function drawTower(t) {
  // stone walls either side of the shaft
  for (const [x0, x1] of [[0, SHAFT.left], [SHAFT.right, W]]) {
    ctx.fillStyle = '#243447';
    ctx.fillRect(x0, 0, x1 - x0, H);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let y = 30; y < H; y += 46) {
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      for (let x = x0 + ((y / 46) % 2) * 40; x < x1; x += 80) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 46); ctx.stroke();
      }
    }
  }
  // arched windows in the walls, moonlit
  for (const [wx, wy] of [[120, 380], [1085, 300], [1085, 540]]) {
    ctx.fillStyle = '#0e2c47';
    ctx.beginPath();
    ctx.moveTo(wx - 34, wy + 70);
    ctx.lineTo(wx - 34, wy - 20);
    ctx.quadraticCurveTo(wx, wy - 78, wx + 34, wy - 20);
    ctx.lineTo(wx + 34, wy + 70);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3d5a76'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(190,225,255,0.20)';
    ctx.fillRect(wx - 26, wy - 30, 52, 92);
  }
  // clock face high on the left wall
  ctx.save();
  ctx.translate(165, 196);
  ctx.fillStyle = '#e9dfc4';
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a6b3f'; ctx.lineWidth = 6; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#33475e'; ctx.lineWidth = i % 3 === 0 ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
    ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48);
    ctx.stroke();
  }
  const mins = state.timeLeft / 60;
  ctx.strokeStyle = '#1d2f42'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(-Math.PI / 2 + mins * 0.5) * 26, Math.sin(-Math.PI / 2 + mins * 0.5) * 26); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(-Math.PI / 2 + (state.time % 60) / 60 * Math.PI * 2) * 40,
             Math.sin(-Math.PI / 2 + (state.time % 60) / 60 * Math.PI * 2) * 40); ctx.stroke();
  ctx.restore();
  text('the clock is the timer', 165, 254, 13, '#9fb8cc', 'center', 600);
}

function drawWater(t) {
  // layered water
  for (const layer of LAYERS) {
    const y0 = depthToY(layer.from), y1 = depthToY(layer.to);
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, layer.tint);
    g.addColorStop(1, '#081a33');
    ctx.fillStyle = g;
    ctx.fillRect(SHAFT.left, y0, SHAFT.right - SHAFT.left, y1 - y0);
  }
  // moonlight shaft
  const beam = ctx.createLinearGradient(560, SHAFT.surface, 760, SHAFT.floor);
  beam.addColorStop(0, 'rgba(220,240,255,0.20)');
  beam.addColorStop(1, 'rgba(220,240,255,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(560, SHAFT.surface); ctx.lineTo(730, SHAFT.surface);
  ctx.lineTo(860, SHAFT.floor); ctx.lineTo(470, SHAFT.floor);
  ctx.closePath(); ctx.fill();
  // surface ripple
  ctx.strokeStyle = 'rgba(210,240,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = SHAFT.left; x <= SHAFT.right; x += 14) {
    const y = SHAFT.surface + Math.sin(x * 0.05 + t * 2.4) * 2.4;
    if (x === SHAFT.left) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // bells in the gallery, chains in the deep
  drawBell(ctx, 420, depthToY(17), 30, t);
  drawBell(ctx, 880, depthToY(15), 22, t + 2);
  ctx.strokeStyle = 'rgba(180,200,220,0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  for (const cx of [392, 905]) {
    ctx.beginPath(); ctx.moveTo(cx, SHAFT.surface); ctx.lineTo(cx, depthToY(52)); ctx.stroke();
  }
  ctx.setLineDash([]);
  // gears
  for (const g of GEARS) drawGear(ctx, g, g.x, depthToY(g.depth), t);
  for (const layer of LAYERS) {
    const y = depthToY(layer.from) + 16;
    text(layer.name.toUpperCase(), SHAFT.left + 12, y, 13, 'rgba(220,240,255,0.85)', 'left', 800);
    text(`${layer.from} m`, SHAFT.right - 12, y, 13, 'rgba(220,240,255,0.7)', 'right', 700);
  }
  // bubbles
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const bx = SHAFT.left + ((i * 211) % (SHAFT.right - SHAFT.left));
    const by = SHAFT.floor - ((t * (14 + (i % 5) * 4) + i * 97) % (SHAFT.floor - SHAFT.surface));
    ctx.beginPath(); ctx.arc(bx, by, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  // fish, dimmed by murk unless sonar is pinging
  for (const f of state.fish) {
    const layer = layerAt(f.depth);
    const alpha = state.sonar > 0 || state.hooked === f ? 1 : 1 - layer.murk * 0.82;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawFish(ctx, f, f.x, depthToY(f.depth), t, state.hooked === f);
    ctx.restore();
    if (state.sonar > 0 && state.hooked !== f && layer.murk > 0.3) {
      ctx.strokeStyle = 'rgba(140,240,255,0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(f.x, depthToY(f.depth), f.size * 0.85, 0, 7); ctx.stroke();
    }
  }
  // well floor
  ctx.fillStyle = '#12283d';
  ctx.fillRect(SHAFT.left, SHAFT.floor, SHAFT.right - SHAFT.left, H - SHAFT.floor);
  ctx.fillStyle = 'rgba(190,225,255,0.25)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.ellipse(SHAFT.left + 50 + i * 68, SHAFT.floor + 14, 26, 7, 0, 0, 7);
    ctx.fill();
  }
}

function drawAngler(t) {
  const x = state.phase === 'aim' ? state.aimX : state.lure.x;
  // platform
  ctx.fillStyle = '#5d4525';
  ctx.fillRect(SHAFT.left - 6, SHAFT.surface - 14, SHAFT.right - SHAFT.left + 12, 10);
  ctx.fillStyle = '#7a5c33';
  for (let px = SHAFT.left; px < SHAFT.right; px += 62) ctx.fillRect(px, SHAFT.surface - 14, 3, 10);
  // angler silhouette with a lantern
  const ax = Math.max(SHAFT.left + 26, Math.min(SHAFT.right - 26, x - 54));
  const ay = SHAFT.surface - 14;
  ctx.fillStyle = '#12202f';
  ctx.beginPath(); ctx.arc(ax, ay - 66, 14, 0, 7); ctx.fill(); // head
  ctx.fillRect(ax - 20, ay - 78, 40, 6); // hat brim
  ctx.fillRect(ax - 11, ay - 92, 22, 15); // hat crown
  ctx.beginPath(); // coat
  ctx.moveTo(ax - 16, ay); ctx.lineTo(ax - 11, ay - 54); ctx.lineTo(ax + 12, ay - 54); ctx.lineTo(ax + 18, ay);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#12202f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 46); ctx.lineTo(ax + 42, ay - 32); ctx.stroke(); // arm
  // rod
  ctx.strokeStyle = '#2c1f10'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax + 38, ay - 34);
  ctx.quadraticCurveTo(ax + 70, ay - 74, x, ay - 58);
  ctx.stroke();
  // lantern glow
  const glow = ctx.createRadialGradient(ax - 26, ay - 26, 2, ax - 26, ay - 26, 58);
  glow.addColorStop(0, 'rgba(255,205,110,0.85)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(ax - 26, ay - 26, 58, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(ax - 31, ay - 34, 10, 14);
  ctx.strokeStyle = '#12202f'; ctx.lineWidth = 2;
  ctx.strokeRect(ax - 31, ay - 34, 10, 14);
  return { rodTipX: x, rodTipY: ay - 58 };
}

function drawLineAndLure(t) {
  const tipX = state.phase === 'aim' ? state.aimX : state.lure.x;
  const tipY = SHAFT.surface - 72;
  const ly = depthToY(Math.max(0, state.lure.depth));
  if (state.phase === 'aim') {
    // dashed aim line into the deep
    ctx.strokeStyle = 'rgba(255,230,160,0.55)';
    ctx.setLineDash([6, 8]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(state.aimX, SHAFT.surface); ctx.lineTo(state.aimX, depthToY(46)); ctx.stroke();
    ctx.setLineDash([]);
    text('▼ drop here', state.aimX, SHAFT.surface - 92, 15, '#ffe6a0', 'center', 800);
  }
  if (['drop', 'reel'].includes(state.phase)) {
    ctx.strokeStyle = state.phase === 'reel' && state.pulling ? '#ffb3a0' : 'rgba(240,248,255,0.9)';
    ctx.lineWidth = state.phase === 'reel' ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    const sag = state.phase === 'drop' ? 16 : 2;
    ctx.quadraticCurveTo((tipX + state.lure.x) / 2 + sag, (tipY + ly) / 2, state.lure.x, ly);
    ctx.stroke();
    // glowing lure
    const glow = ctx.createRadialGradient(state.lure.x, ly, 1, state.lure.x, ly, 30);
    glow.addColorStop(0, 'rgba(255,240,170,0.95)');
    glow.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(state.lure.x, ly, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe97a';
    ctx.beginPath(); ctx.arc(state.lure.x, ly, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a6b3f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(state.lure.x + 4, ly + 7, 5, 0.4, 4.6); ctx.stroke();
    // strike ring
    if (state.phase === 'drop') {
      const target = strikeTarget(state);
      ctx.strokeStyle = target ? '#8dff9a' : 'rgba(160,220,255,0.45)';
      ctx.lineWidth = target ? 3.4 : 2;
      ctx.setLineDash(target ? [] : [5, 6]);
      ctx.beginPath(); ctx.arc(state.lure.x, ly, biteRadius(state), 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      if (target) text(`STRIKE! ${target.sp.name}`, state.lure.x, ly - biteRadius(state) - 16, 17, '#8dff9a', 'center', 900);
    }
    text(`${Math.round(state.lure.depth)} m`, state.lure.x + 40, ly, 14, 'rgba(220,240,255,0.85)', 'left', 700);
  }
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(8,22,38,0.82)';
  rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,235,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function drawHud(t) {
  text('MOONWELL', 26, 34, 34, '#f6ecd2', 'left', 900);
  text('fish the flooded clock tower', 28, 62, 15, '#9fb8cc', 'left', 600);

  // right rail: coins, quota, log, shop
  const rx = 972, rw = 282;
  panel(rx, 118, rw, 118);
  text('COINS', rx + 18, 142, 13, '#9fb8cc', 'left', 800);
  text(String(state.coins), rx + 18, 176, 40, '#ffd97a', 'left', 900);
  const total = state.caught.reduce((a, c) => a + c.coins, 0);
  text(`quota ${total} / ${QUOTA}`, rx + rw - 18, 142, 15, '#cfe6f5', 'right', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(rx + 18, 198, rw - 36, 12, 6); ctx.fill();
  ctx.fillStyle = total >= QUOTA ? '#8dff9a' : '#ffd97a';
  rr(rx + 18, 198, Math.min(1, total / QUOTA) * (rw - 36), 12, 6); ctx.fill();
  const mins = Math.floor(state.timeLeft / 60), secs = Math.floor(state.timeLeft % 60);
  text(`moon sets in ${mins}:${String(secs).padStart(2, '0')}`, rx + 18, 224, 15, '#cfe6f5', 'left', 700);
  text(`caught ${state.caught.length} · lost ${state.lost}`, rx + rw - 18, 224, 14, '#9fb8cc', 'right', 700);

  panel(rx, 248, rw, 196);
  text('THE NIGHT LOG', rx + 18, 272, 14, '#9fb8cc', 'left', 800);
  const rows = state.caught.slice(-6).reverse();
  if (!rows.length) text('nothing yet — the deep is patient', rx + 18, 302, 14, '#7e97ab', 'left', 600);
  rows.forEach((c, i) => {
    const y = 302 + i * 24;
    text(c.name, rx + 18, y, 15, '#e8f3fb', 'left', 700);
    text(`${c.cm} cm · +${c.coins}`, rx + rw - 18, y, 15, '#ffd97a', 'right', 700);
  });
  if (state.best) text(`best: ${state.best.name} ${state.best.cm} cm`, rx + 18, 426, 14, '#b7a6ff', 'left', 700);

  panel(rx, 456, rw, 158);
  text('SURFACE SHOP · keys 1-3', rx + 18, 480, 14, '#9fb8cc', 'left', 800);
  UPGRADES.forEach((up, i) => {
    const y = 512 + i * 34;
    const lvl = state.upgrades[up.id];
    const cost = up.cost * (lvl + 1);
    const afford = state.coins >= cost && lvl < 2;
    text(`${up.key}  ${up.name} ${'●'.repeat(lvl)}${'○'.repeat(2 - lvl)}`, rx + 18, y, 15, afford ? '#e8f3fb' : '#7e97ab', 'left', 700);
    text(lvl >= 2 ? 'max' : `${cost}c`, rx + rw - 18, y, 15, afford ? '#ffd97a' : '#5f7689', 'right', 800);
    text(up.blurb, rx + 40, y + 15, 12, '#7e97ab', 'left', 600);
  });

  // left rail: how to play
  panel(22, 470, 282, 150);
  text('HOW IT WORKS', 40, 494, 14, '#9fb8cc', 'left', 800);
  const lines = [
    'A/D or mouse — aim & steer',
    'SPACE — drop, then strike in the ring',
    'Hold SPACE — reel up past the gears',
    'Ease off when the fish pulls!',
    'Q — sonar ping through the murk',
  ];
  lines.forEach((l, i) => text(l, 40, 522 + i * 20, 14, '#cfe6f5', 'left', 600));

  // tension meter while reeling
  if (state.phase === 'reel') {
    const mx = 440, mw = 400, my = H - 64;
    panel(mx - 16, my - 34, mw + 32, 66);
    const ratio = state.tension / tensionLimit(state);
    text(state.pulling ? 'IT PULLS — EASE OFF!' : 'LINE TENSION', mx, my - 16, 15,
      state.pulling ? '#ff9d8a' : '#cfe6f5', 'left', 900);
    text(`${Math.round(ratio * 100)}%`, mx + mw, my - 16, 15, ratio > 0.8 ? '#ff9d8a' : '#cfe6f5', 'right', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(mx, my, mw, 14, 7); ctx.fill();
    ctx.fillStyle = ratio > 0.8 ? '#ff6b57' : ratio > 0.55 ? '#ffb35c' : '#8dff9a';
    rr(mx, my, Math.min(1, ratio) * mw, 14, 7); ctx.fill();
  }

  // message bar
  panel(330, H - 44, 620, 34);
  text(state.message, 640, H - 27, 16, '#f2f8fd', 'center', 700);
}

function drawCatchCard() {
  const c = state.lastCatch;
  const x = 440, y = 250, w = 400, h = 190;
  panel(x, y, w, h);
  text('LANDED', 640, y + 36, 15, '#8dff9a', 'center', 900);
  text(c.name, 640, y + 78, 36, '#f6ecd2', 'center', 900);
  text(`${c.cm} cm · from ${LAYERS[c.layer].name}`, 640, y + 118, 17, '#cfe6f5', 'center', 700);
  text(`+${c.coins} coins`, 640, y + 152, 24, '#ffd97a', 'center', 900);
}

function drawOverCard() {
  const total = state.caught.reduce((a, c) => a + c.coins, 0);
  const x = 400, y = 210, w = 480, h = 300;
  panel(x, y, w, h);
  text('THE MOON SETS', 640, y + 44, 16, '#9fb8cc', 'center', 900);
  text(grade(state), 640, y + 118, 84, '#ffd97a', 'center', 900);
  text(`${state.caught.length} fish · ${total} coins of ${QUOTA} quota`, 640, y + 180, 18, '#e8f3fb', 'center', 700);
  if (state.best) text(`best: ${state.best.name}, ${state.best.cm} cm`, 640, y + 212, 16, '#b7a6ff', 'center', 700);
  text('SPACE or R — fish another night', 640, y + 258, 16, '#8dff9a', 'center', 800);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!params.get('shot')) {
    if (mouseX !== null && state.phase === 'aim') state.aimX = Math.max(SHAFT.left + 30, Math.min(SHAFT.right - 30, mouseX));
    const steer = (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
    const before = state.phase;
    step(state, dt, { steer, reel: !!keys[' '] });
    if (before === 'reel' && state.phase === 'caught') beep(1175, 0.2, 'triangle', 0.08);
    if (before !== 'lost' && state.phase === 'lost') beep(140, 0.22, 'sawtooth', 0.05);
  }
  draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
