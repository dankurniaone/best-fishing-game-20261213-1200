// The night sea: moon, harbor lights, the boat and its lantern, four
// depth bands with a ruler, and the sonar silhouettes drifting in them.

import { BANDS } from './species.js';
import { drawFish } from './fishart.js';

export const W = 1280;
export const H = 800;
export const WATERLINE = 240;

export function bandY(band) {
  const b = BANDS[band];
  return { top: b.top * H, bottom: b.bottom * H, mid: (b.top + b.bottom) / 2 * H };
}

function starField(ctx, t) {
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 130; i++) {
    const x = (i * 173.3) % W;
    const y = (i * 97.7) % 210;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
    ctx.globalAlpha = tw * (1 - y / 260);
    const r = i % 9 === 0 ? 2 : 1.2;
    ctx.fillRect(x, y, r, r);
  }
  ctx.globalAlpha = 1;
}

function moonAndHarbor(ctx, t) {
  const mx = 918, my = 88;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 150);
  halo.addColorStop(0, 'rgba(255,244,200,0.35)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 160, my - 160, 320, 320);
  ctx.fillStyle = '#f7ecc4';
  ctx.beginPath();
  ctx.arc(mx, my, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,190,140,0.5)';
  for (const [cx, cy, cr] of [[-12, -8, 8], [14, 10, 6], [4, -20, 5], [-20, 14, 5]]) {
    ctx.beginPath();
    ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Harbor town on the far shore, windows lit for the night market.
  ctx.fillStyle = '#12283c';
  ctx.beginPath();
  ctx.moveTo(760, WATERLINE);
  ctx.lineTo(820, 196); ctx.lineTo(900, 206); ctx.lineTo(985, 188);
  ctx.lineTo(1080, 202); ctx.lineTo(1180, 192); ctx.lineTo(1280, 208);
  ctx.lineTo(1280, WATERLINE);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 46; i++) {
    const x = 800 + (i * 47.3) % 460;
    const y = 206 + (i * 29.1) % 26;
    ctx.fillStyle = i % 5 === 0 ? '#ffd98a' : 'rgba(255,217,138,0.55)';
    ctx.fillRect(x, y, 3.4, 4.4);
  }
  // Lighthouse sweep, slow.
  const lx = 1236, ly = 150;
  ctx.fillStyle = '#1b3a52';
  ctx.fillRect(lx - 7, ly, 14, WATERLINE - ly);
  ctx.fillStyle = '#e8f4ff';
  ctx.fillRect(lx - 5, ly - 9, 10, 9);
  const ang = Math.sin(t * 0.16) * 0.5 + 2.6;
  const beam = ctx.createLinearGradient(lx, ly, lx + Math.cos(ang) * 420, ly + Math.sin(ang) * 420);
  beam.addColorStop(0, 'rgba(220,240,255,0.20)');
  beam.addColorStop(1, 'rgba(220,240,255,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 4);
  ctx.lineTo(lx + Math.cos(ang - 0.05) * 430, ly + Math.sin(ang - 0.05) * 430);
  ctx.lineTo(lx + Math.cos(ang + 0.05) * 430, ly + Math.sin(ang + 0.05) * 430);
  ctx.closePath();
  ctx.fill();
}

function water(ctx, t, nightFrac) {
  const grad = ctx.createLinearGradient(0, WATERLINE, 0, H);
  grad.addColorStop(0, '#155e75');
  grad.addColorStop(0.35, '#0d4460');
  grad.addColorStop(0.7, '#082c47');
  grad.addColorStop(1, '#041a30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATERLINE, W, H - WATERLINE);
  for (const b of BANDS) {
    ctx.fillStyle = b.tint;
    ctx.fillRect(0, b.top * H, W, (b.bottom - b.top) * H);
  }
  // Moon glitter path.
  for (let i = 0; i < 60; i++) {
    const y = WATERLINE + 8 + i * 8.6;
    const spread = 18 + i * 2.1;
    const x = 918 + Math.sin(i * 12.9 + t * 1.4) * spread * 0.5;
    ctx.fillStyle = `rgba(255,240,190,${0.13 - i * 0.0018})`;
    ctx.fillRect(x - spread / 2, y, spread, 2.4);
  }
  // Surface wave line.
  ctx.strokeStyle = 'rgba(190,235,245,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATERLINE + Math.sin(x * 0.02 + t * 1.8) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Plankton sparkle, brighter as the night deepens.
  ctx.fillStyle = '#9fe8ff';
  for (let i = 0; i < 90; i++) {
    const x = (i * 149.7 + Math.sin(t * 0.4 + i) * 8) % W;
    const y = WATERLINE + 30 + ((i * 83.3) % (H - WATERLINE - 60));
    ctx.globalAlpha = (0.10 + nightFrac * 0.3) * (0.5 + 0.5 * Math.sin(t * 2 + i * 2.3));
    ctx.fillRect(x, y, 2.2, 2.2);
  }
  ctx.globalAlpha = 1;
  // Kelp silhouettes along the floor.
  ctx.strokeStyle = 'rgba(16,60,52,0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 40 + i * 82 + (i % 3) * 17;
    const sway = Math.sin(t * 0.9 + i * 1.3) * 12;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - 60, x + sway * 1.7, H - 105 - (i % 4) * 16);
    ctx.stroke();
  }
}

export function drawBoat(ctx, t, rodTip) {
  const bob = Math.sin(t * 1.3) * 3;
  const bx = 96, by = WATERLINE + 16 + bob;
  // Lantern glow spilling on the water.
  const glow = ctx.createRadialGradient(bx + 150, by - 118, 6, bx + 150, by - 118, 260);
  glow.addColorStop(0, 'rgba(255,196,96,0.42)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(bx - 120, by - 380, 560, 520);
  // Hull.
  ctx.fillStyle = '#5d3b26';
  ctx.beginPath();
  ctx.moveTo(bx, by - 26);
  ctx.lineTo(bx + 262, by - 26);
  ctx.lineTo(bx + 226, by + 26);
  ctx.lineTo(bx + 38, by + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a4e30';
  ctx.fillRect(bx - 4, by - 34, 272, 10);
  ctx.fillStyle = '#3f2817';
  for (let i = 0; i < 5; i++) ctx.fillRect(bx + 26 + i * 48, by - 14, 4, 34);
  // Crates and the catch tub.
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(bx + 18, by - 62, 44, 30);
  ctx.strokeStyle = '#5d3b26';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + 18, by - 62, 44, 30);
  ctx.fillStyle = '#31566b';
  ctx.beginPath();
  ctx.moveTo(bx + 196, by - 34);
  ctx.lineTo(bx + 248, by - 34);
  ctx.lineTo(bx + 240, by - 66);
  ctx.lineTo(bx + 204, by - 66);
  ctx.closePath();
  ctx.fill();
  // Mast, lantern, fisher.
  ctx.strokeStyle = '#3f2817';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(bx + 150, by - 30);
  ctx.lineTo(bx + 150, by - 150);
  ctx.stroke();
  const swing = Math.sin(t * 1.7) * 5;
  ctx.strokeStyle = '#2c1c0f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + 150, by - 148);
  ctx.lineTo(bx + 150 + swing, by - 126);
  ctx.stroke();
  ctx.fillStyle = '#2c1c0f';
  ctx.fillRect(bx + 140 + swing, by - 128, 20, 26);
  ctx.fillStyle = '#ffcf7d';
  ctx.fillRect(bx + 144 + swing, by - 123, 12, 16);
  // Fisher: coat, hat, arms to the rod.
  const fx = bx + 104, fy = by - 34;
  ctx.strokeStyle = '#20303c';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(fx - 4, fy - 52);
  ctx.stroke();
  ctx.fillStyle = '#c65a3a';
  ctx.beginPath();
  ctx.arc(fx - 5, fy - 66, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a3b24';
  ctx.fillRect(fx - 24, fy - 76, 38, 6);
  ctx.beginPath();
  ctx.arc(fx - 5, fy - 76, 13, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#20303c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(fx - 2, fy - 46);
  ctx.lineTo(fx + 34, fy - 34);
  ctx.stroke();
  // Rod, bent toward the tip the caller gives us.
  ctx.strokeStyle = '#2c1c0f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fx + 20, fy - 30);
  ctx.quadraticCurveTo(fx + 120, fy - 118, rodTip.x, rodTip.y);
  ctx.stroke();
  return { x: bx + 150 + swing, y: by - 112 };
}

export function drawSonar(ctx, blips, t, selectedBand, lanternGear) {
  for (const blip of blips) {
    const y = bandY(blip.band).mid + Math.sin(t * 0.8 + blip.phase) * 16;
    const x = blip.x + Math.sin(t * blip.speed + blip.phase) * 60;
    const lit = blip.band === selectedBand || lanternGear;
    drawFish(ctx, blip.species, x, y, blip.len, blip.dir, t + blip.phase, {
      silhouette: !lit,
      alpha: lit ? 0.95 : 0.55,
    });
    if (lit) {
      ctx.strokeStyle = 'rgba(140,240,255,0.5)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(x, y, blip.len * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

export function drawDepthRuler(ctx, selectedBand) {
  const x = W - 118;
  ctx.font = '600 15px system-ui, sans-serif';
  BANDS.forEach((b, i) => {
    const { top, bottom, mid } = bandY(i);
    if (i === selectedBand) {
      ctx.fillStyle = 'rgba(255,207,125,0.16)';
      ctx.fillRect(0, top, W, bottom - top);
      ctx.strokeStyle = 'rgba(255,207,125,0.55)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(1, top + 1, W - 2, bottom - top - 2);
    }
    ctx.fillStyle = i === selectedBand ? '#ffcf7d' : 'rgba(200,228,240,0.62)';
    ctx.textAlign = 'left';
    ctx.fillText(b.name.toUpperCase(), x, mid + 5);
    ctx.fillStyle = 'rgba(200,228,240,0.4)';
    ctx.fillRect(x - 14, top, 8, 2);
  });
}

export function drawSea(ctx, t, nightFrac) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATERLINE);
  sky.addColorStop(0, '#0a1830');
  sky.addColorStop(0.7, '#173a55');
  sky.addColorStop(1, '#2a5a72');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATERLINE);
  starField(ctx, t);
  moonAndHarbor(ctx, t);
  water(ctx, t, nightFrac);
}
