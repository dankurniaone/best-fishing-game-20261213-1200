// Interface that stays out of the water: one slim top bar, order tickets
// pinned right, the tension gauge only while a fish is on, and the market
// ledger when the night is done or the player docks with B.

import { W, H } from './sea.js';
import { SHOP, clockLabel, nightFraction, speciesById, tally } from './logic.js';
import { drawFish } from './fishart.js';

const INK = '#eaf6fa';
const DIM = 'rgba(210,235,245,0.72)';
const GOLD = '#ffcf7d';
const PANEL = 'rgba(6,24,38,0.82)';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(140,220,240,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,30,0.78)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = 'rgba(140,220,240,0.35)';
  ctx.fillRect(0, 54, W, 1.6);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText('LANTERN TIDE', 22, 37);
  ctx.fillStyle = DIM;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('night market run', 232, 36);

  const t = tally(state);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(`◉ ${state.coins}`, 470, 37);
  ctx.fillStyle = INK;
  ctx.fillText(`caught ${t.caught}`, 600, 37);
  ctx.fillStyle = DIM;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`${t.kg} kg · ${t.species}/12 species`, 730, 37);

  // Night clock with a moon track.
  const cx = 1010, cw = 240;
  ctx.fillStyle = INK;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(clockLabel(state), W - 22, 37);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(cx, 42, cw - 62, 5, 3);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(cx, 42, (cw - 62) * nightFraction(state), 5, 3);
  ctx.fill();
  ctx.textAlign = 'left';
}

export function drawTickets(ctx, state) {
  const x = W - 252, y = 88, w = 230;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('TONIGHT\'S ORDERS', x + 4, y - 6);
  state.orders.forEach((order, i) => {
    const sp = speciesById(order.speciesId);
    const ty = y + i * 62;
    panel(ctx, x, ty, w, 54, 10);
    drawFish(ctx, sp, x + 42, ty + 27, 62, 1, i * 2.1, { alpha: order.done ? 0.35 : 1 });
    ctx.fillStyle = order.done ? '#8fe3a8' : INK;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(order.done ? `${sp.name} ✓` : sp.name, x + 78, ty + 24);
    ctx.fillStyle = DIM;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`${order.chef} · ${order.got}/${order.need} · +${order.bonus}◉`, x + 78, ty + 43);
  });
}

export function drawTension(ctx, fight) {
  const w = 560, x = (W - w) / 2, y = H - 96;
  panel(ctx, x, y, w, 78, 14);
  ctx.fillStyle = DIM;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('LINE TENSION', x + 20, y + 24);
  const label = fight.tension > 78 ? 'EASE OFF!' : fight.surging ? 'it surges — steer with it' : 'hold to reel';
  ctx.fillStyle = fight.tension > 78 ? '#ff8a6a' : GOLD;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(label, x + w - 20, y + 24);
  ctx.textAlign = 'left';
  const bx = x + 20, bw = w - 40;
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#57d98d');
  grad.addColorStop(0.62, '#ffd166');
  grad.addColorStop(1, '#ff5a4a');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(bx, y + 34, bw, 16, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(bx, y + 34, bw * Math.min(1, fight.tension / 100), 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ff5a4a';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('SNAP', x + w - 20, y + 68);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 15px system-ui, sans-serif';
  const dragName = ['loose', 'steady', 'tight'][fight.drag];
  ctx.fillText(`${fight.species.name} · ${Math.max(0, fight.distance).toFixed(0)} m out · drag ${dragName} (Q/E)`, x + 20, y + 68);
}

export function drawJigRing(ctx, x, y, phase, interest) {
  // The pulse ring shrinks onto the lure; tap SPACE as it lands.
  const r = 14 + phase * 64;
  ctx.strokeStyle = phase < 0.14 ? '#8fe3a8' : 'rgba(160,235,255,0.8)';
  ctx.lineWidth = phase < 0.14 ? 4 : 2.6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,207,125,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.stroke();
  // Interest pips under the lure.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = interest >= (i + 1) / 5 ? GOLD : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(x - 36 + i * 18, y + 44, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawCatchCard(ctx, state, catchInfo, t) {
  const sp = catchInfo.species;
  const w = 620, h = 330, x = (W - w) / 2, y = 190;
  panel(ctx, x, y, w, h, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(catchInfo.orderBonus ? 'ORDER FILLED' : 'LANDED', W / 2, y + 44);
  drawFish(ctx, sp, W / 2, y + 150, 380, 1, t);
  ctx.fillStyle = INK;
  ctx.font = '800 38px Georgia, serif';
  ctx.fillText(sp.name, W / 2, y + 252);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = GOLD;
  const bonus = catchInfo.orderBonus ? `  +  ${catchInfo.orderBonus}◉ order bonus` : '';
  ctx.fillText(`${catchInfo.kg} kg   ·   ${catchInfo.value}◉${bonus}`, W / 2, y + 286);
  ctx.fillStyle = DIM;
  ctx.font = '600 15px system-ui, sans-serif';
  const tt = tally(state);
  ctx.fillText(`night so far: ${tt.caught} caught · ${tt.earned}◉ earned · ${clockLabel(state)}`, W / 2, y + 314);
  ctx.textAlign = 'left';
}

export function drawMarket(ctx, state, t, nightOver) {
  ctx.fillStyle = 'rgba(3,14,24,0.72)';
  ctx.fillRect(0, 0, W, H);
  const w = 880, h = 600, x = (W - w) / 2, y = 108;
  panel(ctx, x, y, w, h, 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText(nightOver ? 'Dawn. The market settles up.' : 'Harbor Market', x + 40, y + 58);
  const tt = tally(state);
  ctx.fillStyle = INK;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`${tt.caught} fish · ${tt.kg} kg · ${tt.species}/12 species · ${tt.ordersDone} orders filled · ${tt.earned}◉ earned`, x + 40, y + 94);
  ctx.fillStyle = DIM;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`purse ${state.coins}◉ · lines snapped ${tt.snaps} · clock ${clockLabel(state)}`, x + 40, y + 120);

  // The night's log, best fish first.
  const best = [...state.caught].sort((a, b) => b.value - a.value).slice(0, 7);
  ctx.fillStyle = DIM;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('THE NIGHT\'S LOG', x + 40, y + 158);
  if (!best.length) {
    ctx.fillStyle = INK;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('Nothing in the tub yet. The lantern is lit, though.', x + 40, y + 186);
  }
  best.forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    const ry = y + 186 + i * 40;
    drawFish(ctx, sp, x + 66, ry - 6, 74, 1, i * 1.7);
    ctx.fillStyle = INK;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(sp.name, x + 118, ry);
    ctx.fillStyle = DIM;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`${c.kg} kg`, x + 330, ry);
    ctx.fillStyle = GOLD;
    ctx.fillText(`${c.value}◉`, x + 410, ry);
  });

  // Shop column.
  const sx = x + 520;
  ctx.fillStyle = DIM;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('GEAR  (keys 1–4)', sx, y + 158);
  SHOP.forEach((item, i) => {
    const ry = y + 174 + i * 84;
    const owned = state.gear[item.id];
    const afford = state.coins >= item.price;
    panel(ctx, sx, ry, 320, 72, 12);
    ctx.fillStyle = owned ? '#8fe3a8' : afford ? INK : 'rgba(210,235,245,0.45)';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${item.name}`, sx + 16, ry + 28);
    ctx.fillStyle = owned ? '#8fe3a8' : GOLD;
    ctx.textAlign = 'right';
    ctx.fillText(owned ? 'fitted' : `${item.price}◉`, sx + 304, ry + 28);
    ctx.textAlign = 'left';
    ctx.fillStyle = DIM;
    ctx.font = '600 13.5px system-ui, sans-serif';
    wrapText(ctx, item.blurb, sx + 16, ry + 50, 292, 17);
  });
  ctx.fillStyle = DIM;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(nightOver ? 'Press R to fish another night.' : 'Press B to head back out. The fish are still there.', x + 40, y + h - 26);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawHelp(ctx, text) {
  ctx.font = '700 17px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  panel(ctx, (W - w) / 2, H - 52, w, 38, 19);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 27);
  ctx.textAlign = 'left';
}

export function drawBanner(ctx, text, sub) {
  ctx.textAlign = 'center';
  ctx.font = '900 64px Georgia, serif';
  ctx.fillStyle = 'rgba(3,16,26,0.55)';
  ctx.fillText(text, W / 2 + 3, 158);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(text, W / 2, 155);
  if (sub) {
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(sub, W / 2, 190);
  }
  ctx.textAlign = 'left';
}
