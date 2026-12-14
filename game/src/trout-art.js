// Every fish drawn from its species numbers: body shape, stripe,
// spots, fin sail, pike snout, salmon jaw. Plus the angler in waders.

import { SPECIES } from './river-data.js';

function bodyPath(ctx, len, depth, shape) {
  const h = depth / 2;
  ctx.beginPath();
  if (shape === 'pike') {
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.28, -h * 0.72);
    ctx.lineTo(len * 0.52, -h * 0.18);            // long duckbill snout
    ctx.lineTo(len * 0.5, h * 0.22);
    ctx.quadraticCurveTo(len * 0.1, h, -len * 0.5, h * 0.3);
  } else {
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(-len * 0.18, -h * 1.05, len * 0.18, -h * 0.88);
    ctx.quadraticCurveTo(len * 0.46, -h * 0.55, len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.46, h * 0.6, len * 0.12, h * 0.9);
    ctx.quadraticCurveTo(-len * 0.2, h * 1.02, -len * 0.5, h * 0.28);
  }
  ctx.closePath();
}

function tailFin(ctx, len, depth, color, wag) {
  const h = depth / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.66, -h * 1.15 + wag, -len * 0.7, -h * 1.3 + wag);
  ctx.quadraticCurveTo(-len * 0.6, 0, -len * 0.7, h * 1.3 + wag);
  ctx.quadraticCurveTo(-len * 0.64, h * 0.9 + wag, -len * 0.48, h * 0.25);
  ctx.closePath();
  ctx.fill();
}

function spots(ctx, len, depth, color, seed, pale) {
  ctx.fillStyle = color;
  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 46; i++) {
    const x = (rnd() - 0.52) * len * 0.92;
    const y = (rnd() - 0.62) * depth * 0.95;
    const r = 1.6 + rnd() * (pale ? 4.4 : 3.2);
    ctx.globalAlpha = 0.5 + rnd() * 0.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Draw one fish centred at (x, y), facing right when dir is 1.
// len in px; bend curls the body as a fighting fish bends.
export function drawFish(ctx, speciesId, x, y, len, dir, opts = {}) {
  const sp = SPECIES[speciesId];
  const depth = len * (sp.shape === 'pike' ? 0.19 : sp.shape === 'salmon' ? 0.27 : 0.31);
  const wag = Math.sin((opts.time || 0) * 9 + (opts.phase || 0)) * depth * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate((opts.tilt || 0) * dir);
  tailFin(ctx, len, depth, sp.fin, wag);
  // dorsal fin; the grayling carries a sail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  if (sp.shape === 'sail') {
    ctx.moveTo(-len * 0.18, -depth * 0.42);
    ctx.quadraticCurveTo(0, -depth * 1.5, len * 0.2, -depth * 0.5);
    ctx.quadraticCurveTo(0, -depth * 0.62, -len * 0.18, -depth * 0.42);
  } else {
    ctx.moveTo(-len * 0.14, -depth * 0.44);
    ctx.quadraticCurveTo(len * 0.02, -depth * 0.95, len * 0.16, -depth * 0.46);
    ctx.quadraticCurveTo(0, -depth * 0.55, -len * 0.14, -depth * 0.44);
  }
  ctx.fill();
  // body with a back-to-belly gradient
  const g = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  g.addColorStop(0, sp.back);
  g.addColorStop(0.4, sp.back);
  g.addColorStop(0.56, sp.stripe);
  g.addColorStop(0.72, sp.belly);
  g.addColorStop(1, sp.belly);
  bodyPath(ctx, len, depth, sp.shape);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  bodyPath(ctx, len, depth, sp.shape);
  ctx.clip();
  // lateral stripe
  ctx.fillStyle = sp.stripe;
  ctx.globalAlpha = speciesId === 'rainbow' ? 0.6 : 0.32;
  ctx.fillRect(-len * 0.52, -depth * 0.05, len * 1.04, depth * 0.17);
  ctx.globalAlpha = 1;
  spots(ctx, len, depth, sp.spot, speciesId.length * 31 + len, speciesId === 'pike' || speciesId === 'char');
  // scale sheen
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(-len * 0.3 + i * len * 0.11, depth * 0.08, depth * 0.3, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
  // pectoral fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.22, depth * 0.18);
  ctx.quadraticCurveTo(len * 0.05, depth * 0.75, -len * 0.04, depth * 0.62);
  ctx.quadraticCurveTo(len * 0.1, depth * 0.3, len * 0.22, depth * 0.18);
  ctx.fill();
  // gill curve and eye
  ctx.strokeStyle = 'rgba(20,40,40,0.45)';
  ctx.lineWidth = Math.max(1.6, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, depth * 0.42, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  ctx.fillStyle = '#10222a';
  ctx.beginPath(); ctx.arc(len * 0.4, -depth * 0.14, Math.max(2.4, len * 0.028), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.41, -depth * 0.18, Math.max(1, len * 0.011), 0, Math.PI * 2); ctx.fill();
  // mouth; salmon get the hooked kype
  ctx.strokeStyle = 'rgba(20,40,40,0.6)';
  ctx.lineWidth = Math.max(1.6, len * 0.013);
  ctx.beginPath();
  if (sp.shape === 'salmon') {
    ctx.moveTo(len * 0.5, depth * 0.05);
    ctx.quadraticCurveTo(len * 0.42, depth * 0.3, len * 0.34, depth * 0.22);
  } else if (sp.shape === 'pike') {
    ctx.moveTo(len * 0.52, depth * 0.02);
    ctx.lineTo(len * 0.3, depth * 0.12);
  } else {
    ctx.moveTo(len * 0.5, depth * 0.02);
    ctx.quadraticCurveTo(len * 0.43, depth * 0.14, len * 0.36, depth * 0.1);
  }
  ctx.stroke();
  ctx.restore();
}

// A plain silhouette for fish still under the surface.
export function drawShadowFish(ctx, x, y, len, dir, time, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#0d3f4a';
  const wag = Math.sin(time * 6 + x * 0.01) * len * 0.03;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, wag);
  ctx.quadraticCurveTo(0, -len * 0.16, len * 0.5, 0);
  ctx.quadraticCurveTo(0, len * 0.16, -len * 0.5, wag + len * 0.05);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, wag);
  ctx.lineTo(-len * 0.66, -len * 0.16 + wag);
  ctx.lineTo(-len * 0.62, len * 0.16 + wag);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// The angler standing mid-river. rodBend 0..1, rodAngle in radians.
export function drawAngler(ctx, x, y, rodBend, rodAngle, time) {
  ctx.save();
  ctx.translate(x, y);
  const sway = Math.sin(time * 1.4) * 1.6;
  // waders in the current
  ctx.strokeStyle = '#37505a';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -58); ctx.lineTo(-13, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -58); ctx.lineTo(20, 4); ctx.stroke();
  ctx.fillStyle = '#22333c';
  ctx.fillRect(-24, 2, 24, 8);
  ctx.fillRect(10, 0, 24, 8);
  // jacket and vest with fly boxes
  ctx.fillStyle = '#7a5a36';
  ctx.beginPath();
  ctx.moveTo(-17, -58); ctx.lineTo(-14 + sway, -118); ctx.lineTo(16 + sway, -118);
  ctx.lineTo(18, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6e46';
  ctx.fillRect(-14 + sway, -116, 30, 42);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-10 + sway, -108, 9, 12);
  ctx.fillRect(3 + sway, -108, 9, 12);
  ctx.fillRect(-10 + sway, -90, 9, 10);
  ctx.fillStyle = '#c8543a';
  ctx.fillRect(3 + sway, -90, 9, 10);
  // head, hat, sunglasses
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(2 + sway, -132, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a5d3a';
  ctx.beginPath(); ctx.ellipse(2 + sway, -142, 25, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-11 + sway, -156, 27, 15);
  ctx.fillStyle = '#1c2a30';
  ctx.fillRect(4 + sway, -136, 15, 6);
  // arms to the rod grip
  const gripX = 34 + sway, gripY = -104;
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(10 + sway, -110); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6 + sway, -98); ctx.lineTo(gripX - 12, gripY + 16); ctx.stroke();
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  // landing net on the back
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -112); ctx.lineTo(-34, -66); ctx.stroke();
  ctx.strokeStyle = 'rgba(230,240,235,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-38, -52, 17, 24, 0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // the rod itself, bent by the fish; returns the tip position
  const gx = x + 34 + sway, gy = y - 104;
  const rodLen = 300;
  const tipX = gx + Math.cos(rodAngle) * rodLen;
  const tipY = gy + Math.sin(rodAngle) * rodLen + rodBend * 95;
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx - Math.cos(rodAngle) * 34, gy - Math.sin(rodAngle) * 34);
  ctx.quadraticCurveTo(
    gx + Math.cos(rodAngle) * rodLen * 0.55,
    gy + Math.sin(rodAngle) * rodLen * 0.55 + rodBend * 26,
    tipX, tipY,
  );
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const px = gx + Math.cos(rodAngle) * rodLen * t;
    const py = gy + Math.sin(rodAngle) * rodLen * t + rodBend * 95 * t * t;
    ctx.beginPath(); ctx.arc(px, py + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  // reel
  ctx.fillStyle = '#c8a24a';
  ctx.beginPath(); ctx.arc(gx - 6, gy + 15, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a6428';
  ctx.beginPath(); ctx.arc(gx - 6, gy + 15, 4.5, 0, Math.PI * 2); ctx.fill();
  return { tipX, tipY, gripX: gx, gripY: gy };
}
