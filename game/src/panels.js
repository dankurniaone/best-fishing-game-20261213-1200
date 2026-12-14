// Interface panels: the top bar, the fly box, the river map with
// log and shop, and the catch card. Big type, readable shrunk.

import { POOLS, FLIES, GEAR, SPECIES, hatchAt, clockLabel, RIVER_GOAL } from './river-data.js';
import { drawFish } from './trout-art.js';
import { W, H } from './river-scene.js';

export function panel(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r || 16);
  ctx.fillStyle = 'rgba(10,44,52,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,235,225,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = (weight || 700) + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, day, passport) {
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(8,40,48,0.92)');
  grad.addColorStop(1, 'rgba(8,40,48,0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 64);
  text(ctx, 'DRIFTLINE', 24, 42, 33, '#ffe9bb', 900);
  text(ctx, 'one river, five pools', 232, 41, 17, 'rgba(220,245,240,0.85)', 600);
  // coins
  ctx.fillStyle = '#f4c95d';
  ctx.beginPath(); ctx.arc(468, 32, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a87c1e';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 468, 38);
  text(ctx, String(day.coins), 490, 42, 27, '#ffffff', 900);
  text(ctx, 'caught ' + day.caught, 596, 42, 27, '#ffffff', 900);
  text(ctx, 'best ' + day.bestCm + ' cm', 772, 41, 19, 'rgba(220,245,240,0.9)', 700);
  // hatch + weather + clock on the right
  const hatch = hatchAt(day.hour);
  const weatherIcon = day.weather === 'sun' ? '☀' : day.weather === 'cloud' ? '☁' : '🌧';
  text(ctx, weatherIcon + ' ' + hatch.name, W - 196, 30, 19, '#ffe9bb', 800, 'right');
  text(ctx, 'passport ' + passport + ' / ' + RIVER_GOAL, W - 196, 54, 16, 'rgba(220,245,240,0.85)', 700, 'right');
  text(ctx, clockLabel(day.hour), W - 24, 44, 34, '#ffffff', 900, 'right');
}

// One fly, drawn the way it sits in the box: body, wing, hackle, hook.
export function drawFly(ctx, fly, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#d8dee2';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-16, 2);
  ctx.quadraticCurveTo(10, 4, 14, 12);
  ctx.quadraticCurveTo(10, 20, 2, 15);
  ctx.stroke();
  ctx.fillStyle = fly.body;
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.4, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fly.wing;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(2, -3);
  ctx.quadraticCurveTo(-4, -22, -15, -25);
  ctx.quadraticCurveTo(-6, -8, -2, -2);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.quadraticCurveTo(6, -20, -2, -27);
  ctx.quadraticCurveTo(10, -10, 9, -2);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = fly.wing;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) {
    const hx = 4 + i * 1.7;
    ctx.beginPath(); ctx.moveTo(hx, 1); ctx.lineTo(hx - 3, 10); ctx.stroke();
  }
  ctx.fillStyle = '#1c2a30';
  ctx.beginPath(); ctx.arc(14, -2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The fly box, bottom left: six flies, the hatch match ringed gold.
export function drawFlyBox(ctx, day) {
  const hatch = hatchAt(day.hour);
  panel(ctx, 18, H - 148, 392, 130, 16);
  text(ctx, 'FLY BOX — ' + hatch.name.toLowerCase(), 36, H - 118, 16, '#ffe9bb', 900);
  text(ctx, hatch.note, 36, H - 96, 15, 'rgba(220,245,240,0.8)', 600);
  FLIES.forEach((fly, i) => {
    const fx = 58 + i * 62;
    const fy = H - 52;
    const owned = fly.price === 0 || day.gear.box;
    if (day.fly === fly.id) {
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(fx, fy - 6, 27, 0, Math.PI * 2); ctx.stroke();
    }
    if (hatch.fly === fly.id) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HATCH', fx, fy - 40);
    }
    ctx.globalAlpha = owned ? 1 : 0.32;
    drawFly(ctx, fly, fx, fy - 4, 1.05);
    ctx.globalAlpha = 1;
    text(ctx, String(i + 1), fx, fy + 26, 14, 'rgba(220,245,240,0.85)', 800, 'center');
  });
}

// Pool strip, top left under the bar: where you are, where you can walk.
export function drawPoolStrip(ctx, day) {
  POOLS.forEach((pool, i) => {
    const x = 18 + i * 196;
    const y = 76;
    ctx.beginPath();
    ctx.roundRect(x, y, 186, 52, 13);
    ctx.fillStyle = i === day.pool ? 'rgba(255,217,106,0.94)' : 'rgba(10,44,52,0.72)';
    ctx.fill();
    const ink = i === day.pool ? '#17333c' : '#e6f5f1';
    text(ctx, pool.name, x + 14, y + 24, 18, ink, 900);
    const key = 'QWERT'[i];
    const sub = i === day.pool ? pool.mood
      : day.stamps[pool.id] ? '✓ stamped · ' + key
      : pool.travelMin === 0 ? 'walk back · ' + key
      : 'walk ' + pool.travelMin + ' min · ' + key;
    text(ctx, sub, x + 14, y + 44, 13.5, i === day.pool ? 'rgba(23,51,60,0.8)' : 'rgba(220,245,240,0.75)', 700);
  });
}

export function meter(ctx, x, y, w, frac, label, rightLabel, dangerAt) {
  panel(ctx, x - 18, y - 44, w + 36, 86, 16);
  text(ctx, label, x, y - 14, 16, 'rgba(220,245,240,0.85)', 900);
  text(ctx, rightLabel, x + w, y - 14, 20, '#ffe9bb', 900, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 17, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(dangerAt || 0.72, '#f4c95d');
  grad.addColorStop(1, '#e2604f');
  ctx.fillStyle = grad;
  const fw = Math.max(10, Math.min(1, frac) * w);
  ctx.beginPath(); ctx.roundRect(x, y, fw, 17, 8); ctx.fill();
  if (dangerAt) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w * dangerAt - 1.5, y - 5, 3, 27);
  }
}

export function banner(ctx, title, sub, time) {
  const pulse = 1 + Math.sin(time * 6) * 0.02;
  ctx.save();
  ctx.translate(W / 2, 196);
  ctx.scale(pulse, pulse);
  ctx.font = '900 47px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(8,40,48,0.85)';
  ctx.strokeText(title, 0, 0);
  ctx.fillStyle = '#fff6dd';
  ctx.fillText(title, 0, 0);
  if (sub) {
    ctx.font = '700 23px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 38);
    ctx.fillStyle = '#ffe9bb';
    ctx.fillText(sub, 0, 38);
  }
  ctx.restore();
}

export function hintBar(ctx, lines) {
  panel(ctx, W / 2 - 330, H - 92, 660, 74, 16);
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, H - 56 + i * 27, 20, i === 0 ? '#ffffff' : 'rgba(220,245,240,0.85)', i === 0 ? 900 : 700, 'center');
  });
}

// The catch card: the fish big, its numbers, keep or release.
export function drawCatchCard(ctx, day, fish, time) {
  const sp = SPECIES[fish.id];
  ctx.fillStyle = 'rgba(6,32,40,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 128, 700, 520, 24);
  text(ctx, 'LANDED AT ' + POOLS[day.pool].name.toUpperCase(), W / 2, 182, 19, '#ffe9bb', 900, 'center');
  text(ctx, sp.name, W / 2, 232, 46, '#ffffff', 900, 'center');
  text(ctx, sp.latin, W / 2, 262, 19, 'rgba(220,245,240,0.75)', 600, 'center');
  const bob = Math.sin(time * 2.4) * 5;
  drawFish(ctx, fish.id, W / 2, 392 + bob, 470, 1, { time, tilt: -0.06 });
  // measuring tape under the fish
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(W / 2 - 235, 492, 470, 15);
  for (let cm = 0; cm <= 80; cm += 10) {
    const tx = W / 2 - 235 + (cm / 80) * 470;
    ctx.fillStyle = '#17333c';
    ctx.fillRect(tx, 492, 2, 9);
    ctx.fillStyle = 'rgba(230,245,241,0.85)';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(cm), tx, 524);
  }
  text(ctx, fish.cm + ' cm · ' + fish.kg.toFixed(1) + ' kg', W / 2, 562, 30, '#ffe9bb', 900, 'center');
  text(ctx, 'K keep and sell · R release for river credit', W / 2, 606, 21, '#ffffff', 800, 'center');
}

// Map + log + shop in one panel: what the day was worth.
export function drawRiverPanel(ctx, day, passport) {
  ctx.fillStyle = 'rgba(6,32,40,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 70, 84, 1140, 632, 24);
  text(ctx, 'THE RIVER PASSPORT', 112, 140, 34, '#ffe9bb', 900);
  text(ctx, passport + ' / ' + RIVER_GOAL + ' · ' + day.caught + ' caught · ' + day.keptKg.toFixed(1) + ' kg kept · best ' + day.bestCm + ' cm',
    112, 172, 20, 'rgba(220,245,240,0.9)', 700);
  // winding river with the five pools
  ctx.strokeStyle = '#57b8c9';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 300);
  ctx.bezierCurveTo(330, 218, 430, 356, 610, 282);
  ctx.bezierCurveTo(770, 216, 900, 330, 1120, 262);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, 294);
  ctx.bezierCurveTo(330, 212, 430, 350, 610, 276);
  ctx.bezierCurveTo(770, 210, 900, 324, 1120, 256);
  ctx.stroke();
  const spots = [[190, 288], [400, 306], [610, 282], [830, 262], [1064, 272]];
  POOLS.forEach((pool, i) => {
    const [x, y] = spots[i];
    ctx.fillStyle = i === day.pool ? '#ffd76a' : '#e6f5f1';
    ctx.beginPath(); ctx.arc(x, y, i === day.pool ? 17 : 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17333c';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(day.stamps[pool.id] ? '✓' : String(i + 1), x, y + 6);
    text(ctx, pool.name, x, y - 30, 19, '#ffffff', 900, 'center');
    text(ctx, pool.mood, x, y + 42, 14.5, 'rgba(220,245,240,0.8)', 600, 'center');
  });
  // log, left half
  text(ctx, 'DAY LOG', 112, 438, 21, '#ffe9bb', 900);
  if (day.log.length === 0) {
    text(ctx, 'No fish yet. The river is patient; be less so.', 112, 472, 18, 'rgba(220,245,240,0.85)', 600);
  }
  day.log.slice(0, 6).forEach((entry, i) => {
    const y = 472 + i * 36;
    drawFish(ctx, entry.species, 158, y - 7, 74, 1, { time: 0 });
    text(ctx, SPECIES[entry.species].name + ' ' + entry.cm + ' cm', 212, y, 19, '#ffffff', 800);
    text(ctx, entry.pool + ' · ' + entry.fly + (entry.kept ? ' · kept' : ' · released'), 212, y + 19, 14.5, 'rgba(220,245,240,0.75)', 600);
    text(ctx, '+' + entry.coins + '¢', 600, y, 20, '#ffd76a', 900, 'right');
  });
  // shop, right half
  text(ctx, 'TACKLE SHOP — keys 1-4', 668, 438, 21, '#ffe9bb', 900);
  GEAR.forEach((gear, i) => {
    const y = 472 + i * 54;
    const owned = day.gear[gear.id];
    text(ctx, (i + 1) + '. ' + gear.name, 668, y, 20, owned ? 'rgba(160,220,180,0.95)' : '#ffffff', 800);
    text(ctx, owned ? 'in the vest ✓' : gear.price + '¢', 1168, y, 20, owned ? '#a0dcb4' : '#ffd76a', 900, 'right');
    text(ctx, gear.note, 668, y + 22, 15, 'rgba(220,245,240,0.75)', 600);
  });
  text(ctx, 'B or Esc back to the water · Q W E R T walk pools', W / 2, 692, 19, '#ffffff', 800, 'center');
}

export function drawDayEnd(ctx, day, passport) {
  ctx.fillStyle = 'rgba(20,24,52,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 150, 600, 470, 24);
  const grade = passport >= RIVER_GOAL ? 'S — full passport' : passport >= 680 ? 'A — a day to tell about'
    : passport >= 460 ? 'B — fish were caught' : passport >= 240 ? 'C — the river kept its secrets'
    : 'D — mostly casting practice';
  text(ctx, 'LAST LIGHT', W / 2, 222, 26, '#ffe9bb', 900, 'center');
  text(ctx, grade, W / 2, 282, 40, '#ffffff', 900, 'center');
  const stamps = Object.keys(day.stamps).length;
  const lines = [
    day.caught + ' fish landed · ' + day.keptKg.toFixed(1) + ' kg kept',
    'best fish ' + day.bestCm + ' cm · ' + stamps + ' of 5 pools stamped',
    day.casts + ' casts · ' + day.rises + ' rises taken · ' + day.refusals + ' refusals',
    'passport ' + passport + ' / ' + RIVER_GOAL + ' · ' + day.coins + '¢ in the tin',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 344 + i * 42, 23, 'rgba(230,245,241,0.95)', 700, 'center'));
  text(ctx, 'Press R for another day on the river', W / 2, 556, 22, '#ffe9bb', 900, 'center');
}
