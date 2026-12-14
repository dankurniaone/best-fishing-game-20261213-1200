// MOONWELL art: tower stone, gears, bells, and five fish silhouettes.

export function drawFish(ctx, f, x, y, t, hooked) {
  const s = f.size;
  const dir = hooked ? 1 : f.dir;
  const wig = Math.sin(t * 7 + f.phase) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wig * 0.35);
  const sp = f.sp;
  ctx.fillStyle = sp.color;
  ctx.strokeStyle = 'rgba(6,24,38,0.55)';
  ctx.lineWidth = 2;

  if (sp.shape === 'eel') {
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const px = -s * 0.9 + (i / 10) * s * 1.8;
      const py = Math.sin(i * 0.9 + t * 6 + f.phase) * s * 0.16;
      const w = s * 0.20 * Math.sin((i / 10) * Math.PI) + 2;
      if (i === 0) ctx.moveTo(px, py - w); else ctx.lineTo(px, py - w);
    }
    for (let i = 10; i >= 0; i--) {
      const px = -s * 0.9 + (i / 10) * s * 1.8;
      const py = Math.sin(i * 0.9 + t * 6 + f.phase) * s * 0.16;
      const w = s * 0.20 * Math.sin((i / 10) * Math.PI) + 2;
      ctx.lineTo(px, py + w);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // glowing lure-light on the eel's brow
    ctx.fillStyle = '#fff6bf';
    ctx.beginPath(); ctx.arc(s * 0.82, -s * 0.30, 4.5, 0, 7); ctx.fill();
  } else {
    const len = sp.shape === 'long' ? s * 1.5 : sp.shape === 'round' ? s * 1.05 : s * 1.25;
    const h = sp.shape === 'round' ? s * 0.78 : sp.shape === 'long' ? s * 0.34 : s * 0.46;
    // tail
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(-len * 0.72, -h * 0.62 + wig * s * 0.4);
    ctx.lineTo(-len * 0.66, 0);
    ctx.lineTo(-len * 0.72, h * 0.62 + wig * s * 0.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // body
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.34, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.56, 0, len * 0.34, h * 0.42);
    ctx.quadraticCurveTo(-len * 0.1, h, -len * 0.5, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // belly
    ctx.fillStyle = sp.belly;
    ctx.beginPath();
    ctx.moveTo(-len * 0.34, h * 0.18);
    ctx.quadraticCurveTo(0, h * 0.72, len * 0.36, h * 0.16);
    ctx.quadraticCurveTo(0, h * 0.34, -len * 0.34, h * 0.18);
    ctx.closePath(); ctx.fill();
    // dorsal fin
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, -h * 0.72);
    ctx.quadraticCurveTo(0, -h * 1.25, len * 0.18, -h * 0.66);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (sp.id === 'koi') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-len * 0.05, -h * 0.2, s * 0.16, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(len * 0.22, h * 0.24, s * 0.11, 0, 7); ctx.fill();
    }
    if (sp.id === 'gear') {
      ctx.strokeStyle = 'rgba(6,24,38,0.7)';
      ctx.beginPath(); ctx.arc(len * 0.05, 0, s * 0.17, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(len * 0.05, 0, s * 0.07, 0, 7); ctx.stroke();
    }
  }
  // eye + mouth
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(s * 0.52, -s * 0.10, Math.max(2.6, s * 0.07), 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(s * 0.54, -s * 0.13, Math.max(1, s * 0.025), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(6,24,38,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s * 0.66, s * 0.05, s * 0.10, -0.7, 0.9); ctx.stroke();
  ctx.restore();
}

export function drawGear(ctx, g, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * g.spin);
  ctx.fillStyle = '#8a6b3f';
  ctx.strokeStyle = '#5d4525';
  ctx.lineWidth = 2;
  const teeth = 9;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? g.r : g.r * 0.82;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9a45c';
  ctx.beginPath(); ctx.arc(0, 0, g.r * 0.55, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3d2c16';
  ctx.beginPath(); ctx.arc(0, 0, g.r * 0.18, 0, 7); ctx.fill();
  ctx.restore();
  // hazard ring
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,90,0.35)';
  ctx.setLineDash([5, 7]);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, g.r + 7, 0, 7); ctx.stroke();
  ctx.restore();
}

export function drawBell(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 0.8 + x) * 0.05);
  ctx.strokeStyle = 'rgba(220,200,160,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.lineTo(0, -s * 0.5); ctx.stroke();
  const grad = ctx.createLinearGradient(-s, 0, s, 0);
  grad.addColorStop(0, '#a87f3d'); grad.addColorStop(0.5, '#e8c97a'); grad.addColorStop(1, '#8a652c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, -s * 0.5);
  ctx.quadraticCurveTo(-s * 0.55, s * 0.25, -s * 0.72, s * 0.55);
  ctx.lineTo(s * 0.72, s * 0.55);
  ctx.quadraticCurveTo(s * 0.55, s * 0.25, s * 0.32, -s * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e5226';
  ctx.beginPath(); ctx.arc(0, s * 0.68, s * 0.16, 0, 7); ctx.fill();
  ctx.restore();
}
