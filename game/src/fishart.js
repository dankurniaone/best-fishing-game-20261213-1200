// Fish art: every species drawn from its own numbers in species.js, so a
// copper bream reads round and copper, a glass eel reads long and pale,
// and the abyss lanternfish carries its own light. Canvas paths only.

export function drawFish(ctx, sp, x, y, len, dir, t, opts = {}) {
  const h = len * sp.depth;
  const wig = Math.sin(t * 6 + x * 0.02) * len * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (sp.glow && !opts.silhouette) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    g.addColorStop(0, sp.glow + '55');
    g.addColorStop(1, sp.glow + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  const body = opts.silhouette ? 'rgba(10,26,44,0.85)' : sp.body;
  const belly = opts.silhouette ? 'rgba(10,26,44,0.85)' : sp.belly;
  const fin = opts.silhouette ? 'rgba(10,26,44,0.9)' : sp.fin;

  if (sp.squid) {
    drawSquid(ctx, sp, len, h, wig, body, fin);
    ctx.restore();
    return;
  }

  // Tail fin, forked by the species number.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * (0.42 + 0.30 * sp.tail + 0.12), -h * (0.55 + sp.tail * 0.5) + wig);
  ctx.lineTo(-len * 0.50, wig * 0.4);
  ctx.lineTo(-len * (0.42 + 0.30 * sp.tail + 0.12), h * (0.55 + sp.tail * 0.5) + wig);
  ctx.closePath();
  ctx.fill();

  // Body: a tapered lens, deeper for bream and grouper, slim for gar.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.18, -h * 0.58, -len * 0.46, -h * 0.10 + wig * 0.5);
  ctx.bezierCurveTo(-len * 0.18, h * 0.58, len * 0.28, h * 0.62, len * 0.5, 0);
  ctx.fill();

  if (!opts.silhouette) {
    ctx.save();
    ctx.clip();
    drawPattern(ctx, sp, len, h);
    ctx.restore();
  }

  // Dorsal fin and pectoral fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.10, -h * (0.44 + 0.42), -len * 0.26, -h * 0.40);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.34, len * 0.08, -h * 0.44);
  ctx.fill();
  ctx.beginPath();
  const flap = Math.sin(t * 8) * 0.25;
  ctx.moveTo(len * 0.16, h * 0.16);
  ctx.quadraticCurveTo(len * 0.02, h * (0.52 + flap), -len * 0.10, h * 0.30);
  ctx.quadraticCurveTo(len * 0.04, h * 0.14, len * 0.16, h * 0.16);
  ctx.fill();

  if (sp.beak) {
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.46, -h * 0.10);
    ctx.lineTo(len * 0.78, -h * 0.02);
    ctx.lineTo(len * 0.46, h * 0.10);
    ctx.closePath();
    ctx.fill();
  }

  // Gill curve and eye.
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.30, 0, h * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10181f';
    ctx.beginPath();
    ctx.arc(len * 0.36, -h * 0.12, Math.max(2.2, len * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(len * 0.36 + len * 0.01, -h * 0.12 - len * 0.01, Math.max(0.9, len * 0.010), 0, Math.PI * 2);
    ctx.fill();
  }

  if (sp.lure && !opts.silhouette) {
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(1.5, len * 0.014);
    ctx.beginPath();
    ctx.moveTo(len * 0.34, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.55, -h * 0.95, len * 0.66, -h * 0.55);
    ctx.stroke();
    const pulse = 0.75 + Math.sin(t * 4) * 0.25;
    ctx.fillStyle = sp.glow;
    ctx.beginPath();
    ctx.arc(len * 0.66, -h * 0.52, len * 0.045 * pulse + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, sp, len, h) {
  ctx.globalAlpha = 0.35;
  if (sp.pattern === 'bars') {
    ctx.fillStyle = sp.fin;
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.28 - i * 0.16);
      ctx.fillRect(bx, -h * 0.6, len * 0.055, h * 1.2);
    }
  } else if (sp.pattern === 'stripe') {
    ctx.fillStyle = sp.fin;
    ctx.fillRect(-len * 0.5, -h * 0.10, len, h * 0.20);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = sp.glow || '#ffffff';
    ctx.fillRect(-len * 0.5, -h * 0.03, len, h * 0.06);
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.fin;
    const spots = [[0.2, -0.2], [0.02, 0.14], [-0.16, -0.12], [-0.3, 0.08], [0.3, 0.12], [-0.05, -0.3]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(len * sx, h * sy, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        ctx.beginPath();
        ctx.arc(len * (0.32 - col * 0.11) + (row % 2) * len * 0.05, h * (-0.3 + row * 0.2), len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawSquid(ctx, sp, len, h, wig, body, fin) {
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.3, -h * 0.7, -len * 0.1, -h * 0.6, -len * 0.3, 0);
  ctx.bezierCurveTo(-len * 0.1, h * 0.6, len * 0.3, h * 0.7, len * 0.5, 0);
  ctx.fill();
  ctx.fillStyle = fin;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-len * 0.18, s * h * 0.3);
    ctx.quadraticCurveTo(-len * 0.42, s * h * 0.95, -len * 0.34, s * h * 0.1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = body;
  ctx.lineWidth = Math.max(2, len * 0.03);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const off = (i - 2.5) * h * 0.16;
    ctx.beginPath();
    ctx.moveTo(len * 0.42, off * 0.5);
    ctx.quadraticCurveTo(len * 0.72, off + wig, len * (0.86 + (i % 2) * 0.14), off * 1.5 + wig * 1.6);
    ctx.stroke();
  }
  ctx.fillStyle = '#10181f';
  ctx.beginPath();
  ctx.arc(len * 0.34, -h * 0.14, Math.max(2.4, len * 0.032), 0, Math.PI * 2);
  ctx.fill();
}
