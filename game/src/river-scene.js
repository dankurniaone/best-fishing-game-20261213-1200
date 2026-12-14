// The valley: sky by the hour, layered hills, pine banks, the mill,
// alder shade, salmon falls, and water with three readable seams.

import { POOLS } from './river-data.js';

export const W = 1280;
export const H = 800;
export const SURFACE = 392;    // where air meets water

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}

// Dawn gold, midday blue, dusk amber: the sky tells the hatch clock.
export function skyAt(hour) {
  const stops = [
    [6, '#ffb37a', '#7fc4c9'], [9, '#ffe9bb', '#93d2d8'],
    [13, '#cfeef2', '#6fb8cf'], [17, '#ffe3ae', '#8fc9cf'],
    [20, '#f79d65', '#5d7fa8'],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [h0, t0, b0] = stops[i];
    const [h1, t1, b1] = stops[i + 1];
    if (hour >= h0 && hour <= h1) {
      const t = (hour - h0) / (h1 - h0);
      return [lerpColor(t0, t1, t), lerpColor(b0, b1, t)];
    }
  }
  return [stops[stops.length - 1][1], stops[stops.length - 1][2]];
}

function ridge(ctx, base, amp, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const peaks = [];
  for (let x = 0; x <= W; x += 80) peaks.push([x, base - rnd() * amp]);
  ctx.lineTo(0, peaks[0][1]);
  for (let i = 1; i < peaks.length; i++) {
    const [x, y] = peaks[i];
    const [px, py] = peaks[i - 1];
    ctx.quadraticCurveTo(px + 40, Math.min(py, y) - 26, x, y);
  }
  ctx.lineTo(W, SURFACE);
  ctx.closePath();
  ctx.fill();
  return peaks;
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(x - 2.5, y - h * 0.16, 5, h * 0.16);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const ty = y - h * (0.12 + i * 0.3);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + w / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function pineBank(ctx, seed, color, yBase, count, hMin, hMax) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < count; i++) {
    const x = rnd() * W;
    const y = yBase + rnd() * 26;
    pine(ctx, x, y, hMin + rnd() * (hMax - hMin), color);
  }
}

function millHouse(ctx, x, y, time) {
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(x, y - 92, 118, 92);
  ctx.fillStyle = '#6e5138';
  for (let i = 0; i < 5; i++) ctx.fillRect(x, y - 92 + i * 19, 118, 3);
  ctx.fillStyle = '#54402c';
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 92); ctx.lineTo(x + 59, y - 142); ctx.lineTo(x + 132, y - 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 16, y - 72, 22, 26);
  ctx.fillRect(x + 74, y - 72, 22, 26);
  ctx.fillStyle = '#3c2d1e';
  ctx.fillRect(x + 46, y - 48, 26, 48);
  // the wheel turns, slowly, all day
  const cx = x + 138, cy = y - 34;
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const a = time * 0.5 + (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 6; i++) {
    const fx = cx - 30 + ((time * 60 + i * 37) % 90);
    ctx.beginPath(); ctx.ellipse(fx, SURFACE + 6 + (i % 3) * 5, 13, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function falls(ctx, x, time) {
  // stepped rock shelves, water spilling shelf to shelf
  const shelves = [
    [x - 78, SURFACE - 34, 230, 36], [x - 52, SURFACE - 78, 196, 46],
    [x - 24, SURFACE - 124, 158, 48],
  ];
  for (const [sx, sy, sw, sh] of shelves) {
    ctx.fillStyle = '#54665c';
    ctx.beginPath();
    ctx.moveTo(sx, sy + sh);
    ctx.lineTo(sx + 16, sy);
    ctx.lineTo(sx + sw - 20, sy + 6);
    ctx.lineTo(sx + sw, sy + sh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(sx + 16, sy, sw - 36, 5);
    ctx.fillStyle = 'rgba(30,60,50,0.5)';
    for (let i = 0; i < 4; i++) ctx.fillRect(sx + 24 + i * (sw / 4), sy + 12, 5, sh - 16);
  }
  for (let i = 0; i < 3; i++) {
    const fx = x + 2 + i * 40;
    const top = SURFACE - 122 + i * 8;
    const g = ctx.createLinearGradient(0, top, 0, SURFACE + 8);
    g.addColorStop(0, 'rgba(240,252,252,0.95)');
    g.addColorStop(1, 'rgba(170,225,228,0.7)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(fx, top);
    ctx.quadraticCurveTo(fx + 4, (top + SURFACE) / 2, fx - 5, SURFACE + 6);
    ctx.lineTo(fx + 17, SURFACE + 6);
    ctx.quadraticCurveTo(fx + 15, (top + SURFACE) / 2, fx + 15, top);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let j = 0; j < 4; j++) {
      const fy = top + 6 + ((time * 280 + j * 41 + i * 17) % 118);
      ctx.fillRect(fx + 4, fy, 3, 15);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 7; i++) {
    const mx = x - 16 + ((time * 34 + i * 29) % 150);
    ctx.beginPath(); ctx.ellipse(mx, SURFACE + 4 + (i % 3) * 6, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function alderTree(ctx, x, y, h, lean) {
  ctx.strokeStyle = '#4f3b28';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.4, y - h * 0.55, x + lean, y - h);
  ctx.stroke();
  const blobs = [[0, 0, 52], [-42, 26, 38], [44, 22, 40], [-16, -34, 40], [26, -30, 36]];
  for (const [dx, dy, r] of blobs) {
    ctx.fillStyle = 'rgba(52,110,66,0.92)';
    ctx.beginPath(); ctx.arc(x + lean + dx, y - h + dy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(96,160,92,0.55)';
    ctx.beginPath(); ctx.arc(x + lean + dx - r * 0.3, y - h + dy - r * 0.32, r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawValley(ctx, day, time) {
  const pool = POOLS[day.pool];
  const [skyTop, skyBot] = skyAt(day.hour);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE);
  g.addColorStop(0, skyTop);
  g.addColorStop(1, skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SURFACE);
  // sun riding the day arc
  const sunT = (day.hour - 6) / 14;
  const sunX = 140 + sunT * 1000;
  const sunY = 300 - Math.sin(sunT * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,240,190,0.95)');
  glow.addColorStop(0.25, 'rgba(255,220,150,0.5)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  // clouds drifting with the weather
  ctx.fillStyle = day.weather === 'rain' ? 'rgba(90,110,125,0.85)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 + time * (7 + i * 2)) % (W + 260)) - 130;
    const cy = 58 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (day.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,230,240,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const rx = (i * 173 + time * 420) % W;
      const ry = (i * 97 + time * 640) % SURFACE;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 17); ctx.stroke();
    }
  }
  // hills, far then near, snow on the far ridge
  const farPeaks = ridge(ctx, 318, 150, pool.far, 12345 + day.pool * 777);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [x, y] of farPeaks) {
    if (y > 215) continue;
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 24); ctx.lineTo(x, y - 4); ctx.lineTo(x + 26, y + 24);
    ctx.lineTo(x + 10, y + 15); ctx.lineTo(x, y + 22); ctx.lineTo(x - 12, y + 14);
    ctx.closePath(); ctx.fill();
  }
  ridge(ctx, 368, 96, pool.hill, 987 + day.pool * 331);
  pineBank(ctx, 555 + day.pool * 91, 'rgba(38,84,56,0.85)', 372, 46, 34, 72);
  // pool landmarks
  if (pool.id === 'mill') millHouse(ctx, 952, SURFACE + 2, time);
  if (pool.id === 'stairs') falls(ctx, 1010, time);
  if (pool.id === 'alder') {
    alderTree(ctx, 1052, SURFACE + 4, 210, -66);
    alderTree(ctx, 1196, SURFACE + 4, 168, -40);
    alderTree(ctx, 84, SURFACE + 4, 150, 48);
  }
  if (pool.id === 'black') {
    ctx.fillStyle = '#31463f';
    ctx.beginPath();
    ctx.moveTo(980, SURFACE); ctx.lineTo(1080, SURFACE - 190);
    ctx.lineTo(1180, SURFACE - 120); ctx.lineTo(1280, SURFACE - 210);
    ctx.lineTo(1280, SURFACE); ctx.closePath(); ctx.fill();
    pineBank(ctx, 777, '#223d31', 300, 12, 40, 80);
  }
  if (pool.id === 'heron') {
    // the heron the pool is named for, patient as stone
    const hx = 1096, hy = SURFACE - 4;
    ctx.strokeStyle = '#5d7482';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 3, hy - 44); ctx.stroke();
    ctx.fillStyle = '#7d97a6';
    ctx.beginPath(); ctx.ellipse(hx + 8, hy - 56, 30, 15, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7d97a6';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(hx + 26, hy - 62);
    ctx.quadraticCurveTo(hx + 44, hy - 84, hx + 34, hy - 98);
    ctx.stroke();
    ctx.fillStyle = '#e8b34a';
    ctx.beginPath();
    ctx.moveTo(hx + 34, hy - 102); ctx.lineTo(hx + 66, hy - 94); ctx.lineTo(hx + 36, hy - 90);
    ctx.closePath(); ctx.fill();
  }
  // morning mist lying on the water
  if (day.hour < 9 || day.hour > 18.4) {
    ctx.fillStyle = 'rgba(255,246,230,0.35)';
    for (let i = 0; i < 4; i++) {
      const mx = ((i * 397 + time * 16) % (W + 300)) - 150;
      ctx.beginPath();
      ctx.ellipse(mx, SURFACE - 16 - i * 13, 190, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The three seams: fast centre, slower edge, eddy running back.
// y bands the fly can land in; foam streaks show the speed honestly.
export const SEAM_Y = [SURFACE + 74, SURFACE + 178, SURFACE + 292];

export function drawWater(ctx, day, time) {
  const pool = POOLS[day.pool];
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  g.addColorStop(0, pool.water[0]);
  g.addColorStop(1, pool.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // sun glitter path
  const sunT = (day.hour - 6) / 14;
  const sunX = 140 + sunT * 1000;
  ctx.fillStyle = 'rgba(255,240,190,0.16)';
  for (let i = 0; i < 26; i++) {
    const gy = SURFACE + 14 + i * 15;
    const spread = 26 + i * 7;
    const gx = sunX + Math.sin(time * 2.2 + i * 1.7) * spread * 0.5;
    ctx.beginPath();
    ctx.ellipse(gx, gy, spread * 0.55, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // seam bands and their foam
  const labels = ['fast seam', 'soft edge', 'back eddy'];
  for (let s = 0; s < 3; s++) {
    const y = SEAM_Y[s];
    ctx.fillStyle = s === 2 ? 'rgba(10,50,60,0.22)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(0, y - 42, W, 84);
    const speed = pool.seams[s] * 130;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      const fx = (((i * 211 + s * 67 + time * speed) % (W + 160)) + W + 160) % (W + 160) - 80;
      const fy = y - 30 + ((i * 37 + s * 19) % 62);
      const len = 20 + Math.abs(pool.seams[s]) * 34;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + (speed >= 0 ? len : -len), fy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(235,250,248,0.62)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(labels[s] + (s === 2 ? ' ↩' : ' →'), W - 18, y + 34);
  }
  // surface line and riffle sparkle
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE + Math.sin(x * 0.02 + time * 2.6) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // rocks the angler and the fish share
  const rocks = [[150, 726, 120, 40], [470, 762, 150, 34], [880, 742, 170, 42], [1150, 700, 130, 36]];
  for (const [rx, ry, rw, rh] of rocks) {
    ctx.fillStyle = '#5d6e66';
    ctx.beginPath(); ctx.ellipse(rx, ry, rw / 2, rh / 2, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(rx - rw * 0.16, ry - rh * 0.3, rw * 0.26, rh * 0.2, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(rx, ry + 4, rw * 0.62, rh * 0.34, 0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  // reeds in the near foreground
  ctx.strokeStyle = 'rgba(46,96,62,0.9)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const rx = (i * 173) % W;
    const sway = Math.sin(time * 1.8 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(rx, H + 4);
    ctx.quadraticCurveTo(rx + sway * 0.4, H - 52, rx + sway, H - 96 - (i % 4) * 14);
    ctx.stroke();
  }
}

// A rise ring: where a fish is feeding, and how big it sounds.
export function drawRiseRing(ctx, x, y, t, big) {
  for (let i = 0; i < 3; i++) {
    const p = ((t * 0.55 + i / 3) % 1);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - p)).toFixed(3) + ')';
    ctx.lineWidth = 2.6 - p * 1.4;
    ctx.beginPath();
    ctx.ellipse(x, y, 12 + p * (big ? 74 : 46), 4 + p * (big ? 20 : 13), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(x, y, 5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawSplash(ctx, x, y, power, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const n = 7 + Math.floor(power * 8);
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.12 + (i / n) * 0.76);
    const r = (16 + power * 40) * (0.7 + 0.3 * Math.sin(time * 13 + i * 2.4));
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.35, y - Math.sin(a) * r * 0.3);
    ctx.lineTo(x + Math.cos(a) * r, y - Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 26 + power * 46, 7 + power * 9, 0, 0, Math.PI * 2);
  ctx.stroke();
}
