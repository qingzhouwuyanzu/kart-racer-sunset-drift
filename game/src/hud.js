// HUD and screens: lap counter, position, timer, speedometer, item
// slot, circuit minimap, drift charge, title, countdown and results.
import { VIEW, TOTAL_LAPS, MAX_SPEED, RACERS, clamp, formatTime, ordinal } from './config.js';
import { drawItemIcon } from './items.js';
import { standings } from './race.js';

function pill(ctx, x, y, w, h, fill = 'rgba(18,14,38,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
}
function label(ctx, text, x, y, size, color = '#ffffff', align = 'center', weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// Stylised circuit outline; dots ride it by total race distance.
const CIRCUIT = [
  [0.5, 0.92], [0.78, 0.86], [0.92, 0.66], [0.84, 0.42], [0.62, 0.3],
  [0.66, 0.12], [0.42, 0.08], [0.24, 0.2], [0.3, 0.42], [0.14, 0.58],
  [0.2, 0.82], [0.36, 0.9],
];
function circuitPoint(t) {
  const n = CIRCUIT.length;
  const f = ((t % 1) + 1) % 1 * n;
  const i = Math.floor(f), frac = f - i;
  const a = CIRCUIT[i % n], b = CIRCUIT[(i + 1) % n];
  return [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac];
}
export function drawMinimap(ctx, race, x, y, size) {
  pill(ctx, x, y, size, size * 0.82);
  label(ctx, 'SUNSET COAST', x + size / 2, y + 16, 13, '#ffd76a');
  const mx = x + 14, my = y + 28, mw = size - 28, mh = size * 0.82 - 42;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  CIRCUIT.forEach(([cx, cy], i) => {
    const px = mx + cx * mw, py = my + cy * mh;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#4b4b5c'; ctx.lineWidth = 4; ctx.stroke();
  const rows = standings(race);
  for (const row of [...rows].reverse()) {
    const [cx, cy] = circuitPoint(row.total / race.track.trackLength);
    const px = mx + cx * mw, py = my + cy * mh;
    ctx.fillStyle = row.racer.color;
    ctx.beginPath(); ctx.arc(px, py, row.isPlayer ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  }
}

export function drawHud(ctx, race) {
  const { width, height } = VIEW;
  // Lap counter and position, big and readable at a glance.
  pill(ctx, width / 2 - 252, 16, 238, 74);
  label(ctx, 'LAP', width / 2 - 196, 38, 19, '#ffd76a');
  label(ctx, `${Math.min(race.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`, width / 2 - 196, 70, 36);
  label(ctx, 'TIME', width / 2 - 84, 38, 19, '#ffd76a');
  label(ctx, formatTime(race.raceTime), width / 2 - 84, 70, 30);
  pill(ctx, width / 2 + 14, 16, 238, 74, race.playerPlace === 1 ? 'rgba(146,96,4,0.88)' : 'rgba(18,14,38,0.78)');
  label(ctx, 'POSITION', width / 2 + 92, 38, 19, '#ffd76a');
  label(ctx, `${ordinal(race.playerPlace)}`, width / 2 + 92, 70, 38, race.playerPlace === 1 ? '#ffe66d' : '#ffffff');
  label(ctx, `of ${RACERS.length}`, width / 2 + 196, 70, 22, '#cbd5e1');
  if (race.bestLap != null) {
    pill(ctx, width / 2 - 112, 98, 224, 34);
    label(ctx, `BEST LAP  ${formatTime(race.bestLap)}`, width / 2, 116, 18, '#a5f3fc');
  }

  drawMinimap(ctx, race, 18, 16, 196);

  // Item slot, bottom left: what you picked up and how to use it.
  pill(ctx, 18, height - 138, 196, 120);
  label(ctx, 'ITEM', 116, height - 118, 16, '#ffd76a');
  drawItemIcon(ctx, race.item, 56, height - 66, 64);
  if (race.item) {
    label(ctx, race.item.name, 150, height - 84, 15, race.item.color);
    label(ctx, 'SPACE', 150, height - 58, 16, '#ffffff');
    label(ctx, 'to use', 150, height - 38, 14, '#cbd5e1', 'center', 600);
  } else {
    label(ctx, 'drive through', 146, height - 80, 15, '#cbd5e1', 'center', 600);
    label(ctx, 'a ? box', 146, height - 58, 15, '#cbd5e1', 'center', 600);
  }

  // Speedometer, bottom right.
  const kmh = Math.round((race.speed / MAX_SPEED) * 168);
  const cx = width - 118, cy = height - 104;
  ctx.fillStyle = 'rgba(18,14,38,0.78)';
  ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();
  const ratio = clamp(race.speed / (MAX_SPEED * 1.42), 0, 1);
  ctx.strokeStyle = race.boostTimer > 0 ? '#fb923c' : '#2ed3c6';
  ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, 68, Math.PI * 0.78, Math.PI * 0.78 + ratio * Math.PI * 1.44);
  ctx.stroke();
  label(ctx, String(kmh), cx, cy - 8, 46, race.boostTimer > 0 ? '#ffb36b' : '#ffffff');
  label(ctx, 'km/h', cx, cy + 28, 17, '#cbd5e1');
  if (race.boostTimer > 0) label(ctx, 'BOOST!', cx, cy + 56, 19, '#fb923c');
  if (race.shieldTimer > 0) { pill(ctx, cx - 86, cy - 124, 172, 36); label(ctx, `🫧 SHIELD ${race.shieldTimer.toFixed(0)}s`, cx, cy - 105, 19, '#7dd3fc'); }

  // Drift charge bar, centre bottom.
  if (race.drifting || race.driftCharge > 0) {
    const w = 340, x = width / 2 - w / 2, y = height - 44;
    pill(ctx, x - 12, y - 26, w + 24, 52);
    label(ctx, race.driftTier === 2 ? 'ORANGE BOOST READY!' : race.driftTier === 1 ? 'BLUE BOOST READY' : 'DRIFTING…', width / 2, y - 8, 17,
      race.driftTier === 2 ? '#fb923c' : race.driftTier === 1 ? '#38bdf8' : '#e5e7eb');
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.roundRect(x, y + 4, w, 13, 7); ctx.fill();
    ctx.fillStyle = race.driftTier === 2 ? '#fb923c' : race.driftTier === 1 ? '#38bdf8' : '#e5e7eb';
    ctx.beginPath(); ctx.roundRect(x, y + 4, w * clamp(race.driftCharge / 1.5, 0, 1), 13, 7); ctx.fill();
  }

  // Centre message banner.
  if (race.messageTime > 0 && race.message) {
    ctx.save();
    ctx.globalAlpha = clamp(race.messageTime / 0.4, 0, 1);
    ctx.font = '900 44px system-ui, sans-serif';
    const tw = ctx.measureText(race.message).width + 56;
    pill(ctx, width / 2 - tw / 2, 148, tw, 66, 'rgba(90,20,60,0.85)');
    label(ctx, race.message, width / 2, 182, 40, '#ffe66d');
    ctx.restore();
  }
}

export function drawTitle(ctx, race, t) {
  const { width, height } = VIEW;
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(24,8,48,0.72)');
  shade.addColorStop(0.45, 'rgba(24,8,48,0.18)');
  shade.addColorStop(1, 'rgba(24,8,48,0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(40,0,60,0.8)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(0, 70, 0, 210);
  grad.addColorStop(0, '#ffe66d'); grad.addColorStop(0.55, '#ff9f43'); grad.addColorStop(1, '#ff4757');
  ctx.fillStyle = grad;
  ctx.font = '900 104px system-ui, sans-serif';
  ctx.fillText('SUNSET DRIFT', width / 2, 158);
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('G R A N D   P R I X', width / 2, 238);
  ctx.shadowBlur = 8;
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('8 karts · 3 laps · items, drifts & a sand shortcut', width / 2, 288);
  ctx.restore();

  pill(ctx, width / 2 - 360, 468, 720, 118, 'rgba(18,14,38,0.86)');
  label(ctx, '↑ / W  accelerate      ← → / A D  steer      ↓ / S  brake', width / 2, 502, 24);
  label(ctx, 'SHIFT + steer  drift-boost      SPACE  use item      R  restart', width / 2, 540, 24, '#a5f3fc');
  const pulse = 0.72 + Math.sin(t * 4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  label(ctx, '▶  PRESS ENTER OR CLICK TO RACE', width / 2, 634, 34, '#ffe66d');
  ctx.restore();
  // Grid legend: who you are up against.
  RACERS.forEach((racer, i) => {
    const x = width / 2 - 350 + i * 100;
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(x, 676, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    label(ctx, racer.name, x, 702, 15, i === 0 ? '#ffe66d' : '#ffffff');
  });
}

export function drawCountdown(ctx, race) {
  const { width, height } = VIEW;
  const n = Math.ceil(race.countdown);
  label(ctx, 'SUNSET DRIFT GP — ON THE GRID', width / 2, 132, 30, '#ffe66d');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24;
  label(ctx, n > 0 ? String(n) : 'GO!', width / 2, height / 2 - 24, 175, n === 1 ? '#ff4757' : '#ffffff');
  ctx.restore();
  // Start lights.
  for (let i = 0; i < 3; i++) {
    const lit = race.countdown <= 3 - i;
    ctx.fillStyle = lit ? '#ff4757' : 'rgba(30,20,40,0.85)';
    ctx.beginPath(); ctx.arc(width / 2 - 64 + i * 64, 196, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  }
  label(ctx, 'Hold ↑ to rev — SHIFT + steer drifts, SPACE uses your item', width / 2, height - 168, 23, '#ffffff');
}

export function drawResults(ctx, race) {
  const { width, height } = VIEW;
  const rows = race.results || standings(race);
  const place = rows.findIndex((r) => r.isPlayer) + 1;
  ctx.fillStyle = 'rgba(16,8,36,0.45)';
  ctx.fillRect(0, 0, width, height);
  pill(ctx, width / 2 - 330, 74, 660, 500, 'rgba(18,14,44,0.94)');
  label(ctx, place === 1 ? '🏆 YOU WIN!' : `🏁 FINISHED ${ordinal(place).toUpperCase()}`, width / 2, 128, 54,
    place === 1 ? '#ffe66d' : '#ffffff');
  label(ctx, `Your time ${formatTime(race.finishTime)}   ·   Best lap ${formatTime(race.bestLap)}`, width / 2, 172, 24, '#a5f3fc');
  rows.forEach((row, i) => {
    const y = 224 + i * 40;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,214,106,0.22)';
      ctx.beginPath(); ctx.roundRect(width / 2 - 300, y - 18, 600, 36, 10); ctx.fill();
    }
    label(ctx, ordinal(i + 1), width / 2 - 252, y, 25, i === 0 ? '#ffe66d' : '#cbd5e1', 'center');
    ctx.fillStyle = row.racer.color;
    ctx.beginPath(); ctx.arc(width / 2 - 196, y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, row.name, width / 2 - 168, y, 26, row.isPlayer ? '#ffe66d' : '#ffffff', 'left');
    label(ctx, row.finishTime != null ? formatTime(row.finishTime) : 'still racing…',
      width / 2 + 280, y, 23, '#cbd5e1', 'right', 700);
  });
  label(ctx, 'Press ENTER or R to race again', width / 2, 600, 27, '#ffe66d');
}
