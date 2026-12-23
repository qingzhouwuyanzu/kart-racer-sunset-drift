// All kart and roadside art is drawn with canvas shapes: rear-view karts
// with drivers, spoilers and exhaust flames, palms, billboards and signs.
import { clamp } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const { steer = 0, drift = 0, boost = 0, shield = false, spin = 0, bounce = 0, name = null } = opts;
  const h = w * 0.62;
  const top = y - h + bounce;
  ctx.save();
  ctx.translate(x, y);
  if (spin) ctx.rotate(Math.sin(spin * 14) * 0.5);
  else ctx.rotate(clamp(steer * 0.06 + drift * 0.22, -0.3, 0.3));
  ctx.translate(-x, -y);

  // Shadow and drift smoke.
  ctx.fillStyle = 'rgba(20,10,30,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + w * 0.02, w * 0.52, w * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  if (Math.abs(drift) > 0.15) {
    ctx.fillStyle = 'rgba(240,240,245,0.26)';
    for (let i = 0; i < 5; i++) {
      const sx = x - Math.sign(drift) * w * (0.3 + i * 0.14);
      ctx.beginPath(); ctx.arc(sx, y - w * 0.05 - i * w * 0.03, w * (0.06 + i * 0.022), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Boost flames from twin exhausts.
  if (boost > 0) {
    for (const side of [-1, 1]) {
      const fx = x + side * w * 0.2, fy = y - w * 0.1;
      const len = w * (0.2 + boost * 0.16);
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + len);
      grad.addColorStop(0, '#fff7ae'); grad.addColorStop(0.4, '#ffb340'); grad.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.07, fy); ctx.lineTo(fx + w * 0.07, fy); ctx.lineTo(fx, fy + len);
      ctx.closePath(); ctx.fill();
    }
  }
  // Rear tyres, big and chunky, with hubs.
  for (const side of [-1, 1]) {
    const tx = x + side * w * 0.42 - w * 0.11;
    ctx.fillStyle = '#17171f';
    roundRect(ctx, tx, y - w * 0.3, w * 0.22, w * 0.3, w * 0.06); ctx.fill();
    ctx.fillStyle = '#3a3a48';
    roundRect(ctx, tx + w * 0.03, y - w * 0.27, w * 0.16, w * 0.06, w * 0.03); ctx.fill();
    ctx.fillStyle = '#d7dbe2';
    ctx.beginPath(); ctx.arc(tx + w * 0.11, y - w * 0.13, w * 0.055, 0, Math.PI * 2); ctx.fill();
    // Front tyres peeking out, turned with the steering.
    const fx = x + side * w * 0.36 + steer * w * 0.05;
    ctx.fillStyle = '#1d1d28';
    roundRect(ctx, fx - w * 0.07, y - w * 0.42, w * 0.14, w * 0.2, w * 0.05); ctx.fill();
  }
  // Body: nose cone, side pods and rear deck in the racer's colour.
  const bodyGrad = ctx.createLinearGradient(x, top, x, y);
  bodyGrad.addColorStop(0, racer.color); bodyGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.16, top + h * 0.34);
  ctx.lineTo(x + w * 0.16, top + h * 0.34);
  ctx.lineTo(x + w * 0.44, y - w * 0.16);
  ctx.lineTo(x + w * 0.4, y - w * 0.04);
  ctx.lineTo(x - w * 0.4, y - w * 0.04);
  ctx.lineTo(x - w * 0.44, y - w * 0.16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.045, top + h * 0.36); ctx.lineTo(x + w * 0.045, top + h * 0.36);
  ctx.lineTo(x + w * 0.09, y - w * 0.06); ctx.lineTo(x - w * 0.09, y - w * 0.06);
  ctx.closePath(); ctx.fill();
  // Number roundel and exhaust pipes.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y - w * 0.17, w * 0.085, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22222e';
  ctx.font = `900 ${Math.max(9, w * 0.11)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.number || 7), x, y - w * 0.165);
  ctx.fillStyle = '#9aa3b2';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(x + side * w * 0.2, y - w * 0.09, w * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2a36';
    ctx.beginPath(); ctx.arc(x + side * w * 0.2, y - w * 0.09, w * 0.028, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa3b2';
  }
  // Driver: suit, arms to the wheel, helmet with stripe and visor.
  ctx.fillStyle = racer.dark;
  roundRect(ctx, x - w * 0.15, top + h * 0.3, w * 0.3, h * 0.34, w * 0.07); ctx.fill();
  ctx.strokeStyle = racer.dark; ctx.lineWidth = w * 0.075; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * w * 0.13, top + h * 0.4);
    ctx.lineTo(x + side * w * 0.19 + steer * w * 0.04, top + h * 0.52);
    ctx.stroke();
  }
  ctx.strokeStyle = '#22222e'; ctx.lineWidth = w * 0.035;
  ctx.beginPath(); ctx.ellipse(x + steer * w * 0.04, top + h * 0.52, w * 0.13, w * 0.07, steer * 0.4, 0, Math.PI * 2); ctx.stroke();
  const hy = top + h * 0.2, hr = w * 0.165;
  const helmGrad = ctx.createRadialGradient(x - hr * 0.4, hy - hr * 0.5, hr * 0.2, x, hy, hr * 1.3);
  helmGrad.addColorStop(0, '#ffffff'); helmGrad.addColorStop(0.35, racer.helmet); helmGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = helmGrad;
  ctx.beginPath(); ctx.arc(x, hy, hr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.color;
  ctx.beginPath(); ctx.arc(x, hy, hr, Math.PI * 1.18, Math.PI * 1.82); ctx.lineTo(x, hy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(20,24,40,0.9)';
  roundRect(ctx, x - hr * 0.82, hy - hr * 0.12, hr * 1.64, hr * 0.42, hr * 0.2); ctx.fill();
  ctx.fillStyle = 'rgba(160,220,255,0.75)';
  roundRect(ctx, x - hr * 0.7, hy - hr * 0.04, hr * 0.62, hr * 0.16, hr * 0.08); ctx.fill();
  // Spoiler on struts above the rear deck.
  ctx.fillStyle = '#22222e';
  ctx.fillRect(x - w * 0.2, top + h * 0.42, w * 0.045, h * 0.2);
  ctx.fillRect(x + w * 0.155, top + h * 0.42, w * 0.045, h * 0.2);
  ctx.fillStyle = racer.dark;
  roundRect(ctx, x - w * 0.4, top + h * 0.36, w * 0.8, h * 0.11, w * 0.04); ctx.fill();
  ctx.fillStyle = racer.color;
  roundRect(ctx, x - w * 0.4, top + h * 0.36, w * 0.8, h * 0.045, w * 0.03); ctx.fill();

  if (shield) {
    ctx.strokeStyle = 'rgba(120,220,255,0.9)'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.fillStyle = 'rgba(120,220,255,0.16)';
    ctx.beginPath(); ctx.ellipse(x, y - h * 0.42, w * 0.62, h * 0.62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(x - w * 0.34, y - h * 0.78, w * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (name && w > 46) {
    ctx.font = `800 ${clamp(w * 0.13, 11, 19)}px system-ui, sans-serif`;
    const tw = ctx.measureText(name).width + 16;
    ctx.fillStyle = 'rgba(18,14,38,0.72)';
    roundRect(ctx, x - tw / 2, top - h * 0.34, tw, clamp(w * 0.2, 18, 27), 9); ctx.fill();
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(x - tw / 2 + 11, top - h * 0.34 + clamp(w * 0.2, 18, 27) / 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, x + 6, top - h * 0.34 + clamp(w * 0.2, 18, 27) / 2 + 1);
  }
}

export function drawItemBox(ctx, x, y, size, t) {
  const bob = Math.sin(t * 3 + x * 0.01) * size * 0.08;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(t * 2) * 0.12);
  ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = size * 0.45;
  const grad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ffe66d'); grad.addColorStop(0.55, '#ff9f43'); grad.addColorStop(1, '#ff6b81');
  ctx.fillStyle = grad;
  roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.18); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(2, size * 0.06); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${size * 0.72}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.04);
  ctx.restore();
}

export function drawPeel(ctx, x, y, size) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,10,30,0.3)';
  ctx.beginPath(); ctx.ellipse(0, size * 0.12, size * 0.55, size * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd32a';
  for (const a of [-0.9, -0.35, 0.25, 0.85]) {
    ctx.save(); ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(size * 0.16, -size * 0.55, size * 0.05, -size * 0.85);
    ctx.quadraticCurveTo(-size * 0.12, -size * 0.5, 0, 0); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8a6d1f';
  ctx.beginPath(); ctx.arc(0, 0, size * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawSprite(ctx, kind, x, y, scale, opts = {}) {
  const s = scale;
  if (s < 2) return;
  ctx.save(); ctx.translate(x, y);
  if (kind === 'palm') {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.18, -s * 0.6, s * 0.34, -s * 1.05); ctx.stroke();
    ctx.strokeStyle = '#1e9e62'; ctx.lineWidth = s * 0.07;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.08 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(s * 0.34, -s * 1.05);
      ctx.quadraticCurveTo(s * 0.34 + Math.cos(a) * s * 0.55, -s * 1.05 - Math.sin(a) * s * 0.42,
        s * 0.34 + Math.cos(a) * s * 0.85, -s * 1.05 - Math.sin(a) * s * 0.42 + s * 0.34);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.98, s * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.95, s * 0.08, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'pine') {
    ctx.fillStyle = '#6b4423'; ctx.fillRect(-s * 0.05, -s * 0.35, s * 0.1, s * 0.35);
    ctx.fillStyle = '#17694a';
    for (let i = 0; i < 3; i++) {
      const wdt = s * (0.85 - i * 0.22), yy = -s * (0.3 + i * 0.42);
      ctx.beginPath(); ctx.moveTo(-wdt / 2, yy); ctx.lineTo(wdt / 2, yy); ctx.lineTo(0, yy - s * 0.62); ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'cactus') {
    ctx.fillStyle = '#2f9e63';
    roundRect(ctx, -s * 0.11, -s * 0.95, s * 0.22, s * 0.95, s * 0.11); ctx.fill();
    roundRect(ctx, -s * 0.42, -s * 0.72, s * 0.16, s * 0.42, s * 0.08); ctx.fill();
    roundRect(ctx, s * 0.26, -s * 0.82, s * 0.16, s * 0.5, s * 0.08); ctx.fill();
    ctx.fillStyle = '#ff6b81';
    ctx.beginPath(); ctx.arc(0, -s * 0.98, s * 0.09, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'rock') {
    ctx.fillStyle = '#8d8fa3';
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, 0); ctx.lineTo(-s * 0.3, -s * 0.42); ctx.lineTo(s * 0.08, -s * 0.58);
    ctx.lineTo(s * 0.48, -s * 0.28); ctx.lineTo(s * 0.52, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.42); ctx.lineTo(s * 0.08, -s * 0.58); ctx.lineTo(s * 0.2, -s * 0.3); ctx.lineTo(-s * 0.1, -s * 0.22); ctx.closePath(); ctx.fill();
  } else if (kind === 'flag') {
    ctx.fillStyle = '#e8e8f0'; ctx.fillRect(-s * 0.025, -s * 1.15, s * 0.05, s * 1.15);
    const cols = ['#ff4757', '#ffd32a', '#2ed3c6', '#a855f7'];
    ctx.fillStyle = cols[Math.abs(Math.round(x)) % 4];
    ctx.beginPath(); ctx.moveTo(0, -s * 1.15); ctx.lineTo(s * 0.55, -s * 1.0); ctx.lineTo(0, -s * 0.85); ctx.closePath(); ctx.fill();
  } else if (kind === 'billboard' || kind === 'sign') {
    const wdt = s * (kind === 'sign' ? 1.9 : 2.5), hgt = s * 0.95;
    ctx.fillStyle = '#4a3a2e';
    ctx.fillRect(-wdt * 0.34, -s * 0.75, s * 0.09, s * 0.75);
    ctx.fillRect(wdt * 0.25, -s * 0.75, s * 0.09, s * 0.75);
    const grad = ctx.createLinearGradient(0, -s * 0.75 - hgt, 0, -s * 0.75);
    if (kind === 'sign') { grad.addColorStop(0, '#ffd32a'); grad.addColorStop(1, '#ff9f43'); }
    else { grad.addColorStop(0, '#7c3aed'); grad.addColorStop(1, '#db2777'); }
    ctx.fillStyle = grad;
    roundRect(ctx, -wdt / 2, -s * 0.75 - hgt, wdt, hgt, s * 0.1); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, s * 0.045); ctx.stroke();
    ctx.fillStyle = kind === 'sign' ? '#3a2403' : '#ffffff';
    ctx.font = `900 ${s * (kind === 'sign' ? 0.34 : 0.44)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(opts.text || 'GP', 0, -s * 0.75 - hgt / 2);
    if (kind === 'sign') {
      ctx.font = `900 ${s * 0.4}px system-ui, sans-serif`;
      ctx.fillText('◀', 0, -s * 0.75 - hgt * 0.18);
    }
  }
  ctx.restore();
}

export function drawArch(ctx, x1, x2, y, scale, text) {
  const hgt = scale * 2.6;
  ctx.save();
  ctx.fillStyle = '#2b2b3d';
  const postW = Math.max(6, scale * 0.16);
  ctx.fillRect(x1 - postW / 2, y - hgt, postW, hgt);
  ctx.fillRect(x2 - postW / 2, y - hgt, postW, hgt);
  // Checkered banner across the road.
  const bw = x2 - x1, bh = scale * 0.62, top = y - hgt;
  const cell = bh / 2;
  for (let row = 0; row < 2; row++) {
    for (let cx = 0; cx * cell < bw; cx++) {
      ctx.fillStyle = (cx + row) % 2 ? '#17171f' : '#ffffff';
      ctx.fillRect(x1 + cx * cell, top + row * cell, Math.min(cell, bw - cx * cell), cell);
    }
  }
  ctx.fillStyle = '#ff4757';
  ctx.fillRect(x1, top + bh, bw, Math.max(4, scale * 0.14));
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${clamp(scale * 0.5, 12, 44)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6;
  ctx.fillText(text, (x1 + x2) / 2, top + bh + scale * 0.42);
  ctx.restore();
}
