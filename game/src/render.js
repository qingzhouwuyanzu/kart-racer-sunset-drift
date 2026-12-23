// Pseudo-3D road renderer: projected segments, sunset sky, sea and
// hills, roadside sprites, item boxes, peels, rival karts and your kart.
import {
  VIEW, SEGMENT_LENGTH, ROAD_WIDTH, CAMERA_HEIGHT, CAMERA_DEPTH,
  DRAW_DISTANCE, FOG_DENSITY, PALETTE, RACERS, clamp,
} from './config.js';
import { findSegment } from './track.js';
import { drawKart, drawItemBox, drawPeel, drawSprite, drawArch } from './kart-art.js';

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + (p.screen.scale * p.camera.x * width) / 2);
  p.screen.y = Math.round(height / 2 - (p.screen.scale * p.camera.y * height) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_WIDTH * width) / 2);
}
const expFog = (distance, density) => 1 / Math.pow(Math.E, distance * distance * density);

export function drawSky(ctx, race, skyOffset, hillOffset) {
  const { width, height } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.62);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(0.8, PALETTE.skyLow);
  grad.addColorStop(1, '#ffb36b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  // Stars up top, sun low over the sea.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 173 + 41) % width), sy = (i * 67) % 190;
    ctx.globalAlpha = 0.25 + ((i * 29) % 10) / 14;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  const sunX = width * 0.72 - skyOffset * 30, sunY = height * 0.4;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  sunGrad.addColorStop(0, 'rgba(255,240,180,0.95)');
  sunGrad.addColorStop(0.35, 'rgba(255,190,90,0.75)');
  sunGrad.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 54, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,126,71,0.85)';
  for (let i = 0; i < 3; i++) ctx.fillRect(sunX - 54, sunY + 12 + i * 15, 108, 5);
  // Clouds.
  ctx.fillStyle = 'rgba(255,190,170,0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + 90 - skyOffset * 60) % (width + 240) + width + 240) % (width + 240) - 120;
    const cy = 66 + (i % 3) * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52, cy + 7, 58, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sea band and layered hills on the horizon.
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(0, height * 0.435, width, height * 0.045);
  ctx.fillStyle = 'rgba(255,205,120,0.55)';
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 211 + Math.floor(race.raceTime * 24)) % width);
    ctx.fillRect(wx, height * 0.442 + (i % 5) * 6, 26 + (i % 4) * 12, 3);
  }
  for (const [color, base, amp, speed] of [[PALETTE.hillFar, 0.462, 54, 90], [PALETTE.hillNear, 0.485, 36, 170]]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, height * base);
    for (let x = 0; x <= width; x += 32) {
      const y = height * base - Math.abs(Math.sin((x + hillOffset * speed) * 0.006)) * amp - Math.sin((x + hillOffset * speed) * 0.017) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height * 0.5); ctx.lineTo(0, height * 0.5); ctx.closePath(); ctx.fill();
  }
}

function renderSegment(ctx, width, lanes, x1, y1, w1, x2, y2, w2, color, segment) {
  const r1 = w1 / 7, r2 = w2 / 7, l1 = w1 / 36, l2 = w2 / 36;
  // Ground: grass, or golden sand where the shortcut runs.
  const sand = segment.shortcutSide !== 0;
  ctx.fillStyle = sand ? (color ? PALETTE.sandA : PALETTE.sandB) : (color ? PALETTE.grassA : PALETTE.grassB);
  ctx.fillRect(0, y2, width, y1 - y2);
  polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, color ? PALETTE.rumbleA : PALETTE.rumbleB);
  polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, color ? PALETTE.rumbleA : PALETTE.rumbleB);
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, color ? PALETTE.roadA : PALETTE.roadB);
  if (color) {
    const laneW1 = (w1 * 2) / lanes, laneW2 = (w2 * 2) / lanes;
    let laneX1 = x1 - w1 + laneW1, laneX2 = x2 - w2 + laneW2;
    for (let lane = 1; lane < lanes; lane++) {
      polygon(ctx, laneX1 - l1 / 2, y1, laneX1 + l1 / 2, y1, laneX2 + l2 / 2, y2, laneX2 - l2 / 2, y2, PALETTE.lane);
      laneX1 += laneW1; laneX2 += laneW2;
    }
  }
  // Checkered start line painted across the road.
  if (segment.index === 25 || segment.index === 26) {
    const cells = 10;
    for (let c = 0; c < cells; c++) {
      const t1 = c / cells, t2 = (c + 1) / cells;
      const ax = x1 - w1 + 2 * w1 * t1, bx = x1 - w1 + 2 * w1 * t2;
      const cx = x2 - w2 + 2 * w2 * t2, dx = x2 - w2 + 2 * w2 * t1;
      polygon(ctx, ax, y1, bx, y1, cx, y2, dx, y2, (c + segment.index) % 2 ? '#17171f' : '#ffffff');
    }
  }
  // Boost pad chevrons.
  if (segment.boostPad !== 0) {
    const px1 = x1 + w1 * segment.boostPad, px2 = x2 + w2 * segment.boostPad;
    const pw1 = w1 * 0.42, pw2 = w2 * 0.42;
    polygon(ctx, px1 - pw1, y1, px1 + pw1, y1, px2 + pw2, y2, px2 - pw2, y2, 'rgba(56,189,248,0.75)');
    polygon(ctx, px1 - pw1 * 0.55, y1, px1, y1 - (y1 - y2) * 0.7, px1 + pw1 * 0.55, y1, px1, y1, '#ffffff');
  }
}

export function renderRace(ctx, race, skyOffset, hillOffset) {
  const { width, height } = VIEW;
  const { track } = race;
  const baseSegment = findSegment(track, race.position);
  const basePercent = (race.position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = findSegment(track, race.position + 900);
  const playerPercent = ((race.position + 900) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
  const maxY = height;
  let x = 0, dx = -(baseSegment.curve * basePercent);

  drawSky(ctx, race, skyOffset, hillOffset);

  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = track.segments[(baseSegment.index + n) % track.segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = expFog(n / DRAW_DISTANCE, FOG_DENSITY);
    segment.clip = maxY;
    const camZ = race.position - (segment.looped ? track.trackLength : 0);
    project(segment.p1, race.playerX * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, camZ, width, height);
    project(segment.p2, race.playerX * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, camZ, width, height);
    x += dx; dx += segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxY) continue;
    renderSegment(ctx, width, 3,
      segment.p1.screen.x, segment.p1.screen.y, segment.p1.screen.w,
      segment.p2.screen.x, segment.p2.screen.y, segment.p2.screen.w,
      segment.color, segment);
    drawn.push(segment);
    // maxY is constant in this simplified painter; clip by segment y below.
    segment.clip = segment.p1.screen.y;
  }

  // Painter's algorithm back to front for sprites, boxes, peels, karts.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const segment = drawn[n];
    const scale = segment.p1.screen.scale;
    const spriteScale = (scale * width) / 2;
    for (const sprite of segment.sprites) {
      if (sprite.kind === 'arch') {
        const wHalf = segment.p1.screen.w * 1.25;
        drawArch(ctx, segment.p1.screen.x - wHalf, segment.p1.screen.x + wHalf,
          segment.p1.screen.y, Math.min(150, segment.p1.screen.w * 0.42), 'SUNSET DRIFT GP');
        continue;
      }
      const destX = segment.p1.screen.x + scale * sprite.offset * ROAD_WIDTH * width / 2;
      const destY = segment.p1.screen.y;
      const size = Math.min(sprite.kind === 'billboard' || sprite.kind === 'sign' ? 150 : 240, segment.p1.screen.w * (sprite.kind === 'billboard' || sprite.kind === 'sign' ? 0.42 : 0.72));
      if (destY > segment.clip + size * 2.4) continue;
      drawSprite(ctx, sprite.kind, destX, destY, size, sprite);
    }
    if (segment.itemBoxes) {
      for (const box of segment.itemBoxes) {
        if (race.raceTime - box.takenAt <= 9 && race.state === 'racing') continue;
        const destX = segment.p1.screen.x + scale * box.offset * ROAD_WIDTH * width / 2;
        const size = clamp(segment.p1.screen.w * 0.24, 0, 76);
        if (size > 7) drawItemBox(ctx, destX, segment.p1.screen.y - size * 0.85, size, race.raceTime + segment.index);
      }
    }
    for (const peel of race.peels) {
      if (findSegment(track, peel.z) !== segment) continue;
      const destX = segment.p1.screen.x + scale * peel.offset * ROAD_WIDTH * width / 2;
      const size = clamp(segment.p1.screen.w * 0.22, 0, 72);
      if (size > 6) drawPeel(ctx, destX, segment.p1.screen.y - size * 0.2, size);
    }
    for (const kart of segment.karts) {
      const pct = ((kart.z % SEGMENT_LENGTH) / SEGMENT_LENGTH);
      const kartScale = scale + (segment.p2.screen.scale - scale) * pct;
      const destX = segment.p1.screen.x + (segment.p2.screen.x - segment.p1.screen.x) * pct +
        kartScale * kart.offset * ROAD_WIDTH * width / 2;
      const destY = segment.p1.screen.y + (segment.p2.screen.y - segment.p1.screen.y) * pct;
      const kartW = clamp((segment.p1.screen.w + (segment.p2.screen.w - segment.p1.screen.w) * pct) * 0.36, 0, 330);
      if (kartW < 12) continue;
      drawKart(ctx, destX, destY, kartW, kart.racer, {
        number: kart.number,
        steer: clamp(-segment.curve * 0.12, -1, 1),
        drift: Math.abs(segment.curve) > 5 ? Math.sign(segment.curve) * 0.5 : 0,
        spin: kart.spinTimer > 0 ? kart.spinTimer : 0,
        name: kartW > 70 ? kart.racer.name : null,
        bounce: Math.sin(race.raceTime * 18 + kart.wobble * 4) * kartW * 0.012,
      });
    }
    if (segment.fog < 1) {
      ctx.globalAlpha = (1 - segment.fog) * 0.32;
      ctx.fillStyle = PALETTE.fog;
      ctx.fillRect(0, segment.p2.screen.y, width, segment.p1.screen.y - segment.p2.screen.y + 1);
      ctx.globalAlpha = 1;
    }
  }

  // Speed lines when boosting.
  if (race.boostTimer > 0 && race.state === 'racing') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + race.raceTime * 2;
      const r1 = 300 + (i % 4) * 60, r2 = r1 + 90;
      ctx.beginPath();
      ctx.moveTo(width / 2 + Math.cos(angle) * r1, height / 2 + Math.sin(angle) * r1 * 0.62);
      ctx.lineTo(width / 2 + Math.cos(angle) * r2, height / 2 + Math.sin(angle) * r2 * 0.62);
      ctx.stroke();
    }
  }

  // Your kart, big at the bottom, leaning with steering and drift.
  const speedRatio = race.speed / (SEGMENT_LENGTH * 62);
  const bounce = Math.sin(race.raceTime * (10 + speedRatio * 16)) * (1 + speedRatio * 3) +
    (race.offroad && !race.onShortcut ? Math.sin(race.raceTime * 47) * 4 : 0);
  const shakeX = race.shake > 0 ? (Math.random() - 0.5) * race.shake * 16 : 0;
  drawKart(ctx, width / 2 + shakeX, height - 52 + bounce, 332, RACERS[0], {
    number: 7,
    steer: race.steerVisual,
    drift: race.drifting ? race.steerVisual : 0,
    boost: race.boostTimer > 0 ? 1 : 0,
    shield: race.shieldTimer > 0,
    spin: race.spinTimer > 0 ? race.spinTimer : 0,
  });

  // Drift sparks and confetti particles in screen space.
  for (const p of race.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    if (p.confetti) {
      ctx.translate(p.x, p.y); ctx.rotate((p.angle || 0) + p.life * 3);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
