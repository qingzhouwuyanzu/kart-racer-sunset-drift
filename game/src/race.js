// Race simulation: player physics with drift-boost, seven AI rivals on
// racing lines, item pickups and effects, laps, positions and finishing.
import {
  SEGMENT_LENGTH, MAX_SPEED, ACCEL, BRAKING, DECEL, OFFROAD_DECEL,
  OFFROAD_LIMIT, CENTRIFUGAL, TOTAL_LAPS, RACERS, clamp, overlap,
} from './config.js';
import { buildTrack, findSegment, increase } from './track.js';
import { rollItem } from './items.js';

export function createRace() {
  const track = buildTrack();
  const race = {
    track, state: 'title', // title | countdown | racing | paused | finished
    position: 0, playerX: 0, speed: 0, steerVisual: 0,
    lap: 1, raceTime: 0, lapTime: 0, bestLap: null, lastLap: null,
    countdown: 3.999, message: '', messageTime: 0,
    item: null, boostTimer: 0, shieldTimer: 0, spinTimer: 0, shake: 0,
    drifting: false, driftCharge: 0, driftTier: 0, offroad: false, onShortcut: false,
    playerTotal: 0, playerPlace: 8, finishTime: null, results: null,
    peels: [], particles: [], rivals: [], events: [],
  };
  resetGrid(race);
  return race;
}

export function resetGrid(race) {
  const { track } = race;
  race.position = 0; race.playerX = 0.32; race.speed = 0; race.steerVisual = 0;
  race.lap = 1; race.raceTime = 0; race.lapTime = 0; race.bestLap = null; race.lastLap = null;
  race.countdown = 3.999; race.message = ''; race.messageTime = 0;
  race.item = null; race.boostTimer = 0; race.shieldTimer = 0; race.spinTimer = 0; race.shake = 0;
  race.drifting = false; race.driftCharge = 0; race.driftTier = 0;
  race.playerTotal = 0; race.playerPlace = 8; race.finishTime = null; race.results = null;
  race.peels = []; race.particles = []; race.events = [];
  for (const seg of track.segments) {
    seg.karts = [];
    if (seg.itemBoxes) seg.itemBoxes.forEach((b) => { b.takenAt = -99; });
  }
  // Staggered grid ahead of you: two columns, fastest at the front.
  race.rivals = RACERS.slice(1).map((racer, i) => {
    const row = Math.floor(i / 2);
    const z = (14 - row * 4) * SEGMENT_LENGTH + (i % 2) * SEGMENT_LENGTH;
    return {
      racer, number: i + 2, z, offset: i % 2 === 0 ? -0.42 : 0.42,
      speed: 0, total: z, lap: 1, spinTimer: 0, finishTime: null,
      wobble: i * 1.7, aggression: 0.6 + (i % 3) * 0.2,
    };
  });
  syncKartSegments(race);
  updatePlaces(race);
}

function syncKartSegments(race) {
  for (const seg of race.track.segments) seg.karts = [];
  for (const kart of race.rivals) findSegment(race.track, kart.z).karts.push(kart);
}

export function standings(race) {
  const rows = [
    { name: 'YOU', racer: RACERS[0], total: race.playerTotal, isPlayer: true, finishTime: race.finishTime },
    ...race.rivals.map((k) => ({ name: k.racer.name, racer: k.racer, total: k.total, isPlayer: false, finishTime: k.finishTime })),
  ];
  rows.sort((a, b) => {
    if (a.finishTime != null && b.finishTime != null) return a.finishTime - b.finishTime;
    if (a.finishTime != null) return -1;
    if (b.finishTime != null) return 1;
    return b.total - a.total;
  });
  return rows;
}
function updatePlaces(race) {
  race.playerPlace = standings(race).findIndex((r) => r.isPlayer) + 1;
}

function say(race, text, seconds = 2.2) {
  race.message = text; race.messageTime = seconds;
}
export function useItem(race) {
  if (race.state !== 'racing' || !race.item || race.spinTimer > 0) return;
  const item = race.item;
  race.item = null;
  if (item.id === 'chili') {
    race.boostTimer = Math.max(race.boostTimer, 2.2);
    say(race, '🌶 TURBO CHILI!');
    race.events.push('boost');
  } else if (item.id === 'shield') {
    race.shieldTimer = 7;
    say(race, '🫧 BUBBLE SHIELD ON');
    race.events.push('pickup');
  } else {
    const z = increase(race.position + 900, -SEGMENT_LENGTH * 6, race.track.trackLength);
    race.peels.push({ z, offset: race.playerX, bornAt: race.raceTime });
    say(race, '🍌 SLIP PEEL DROPPED');
    race.events.push('pickup');
  }
}

function spinKart(race, kart) {
  if (kart.spinTimer > 0) return;
  kart.spinTimer = 1.5;
  say(race, `${kart.racer.name} SPUN OUT!`, 1.6);
  race.events.push('spin');
}
function spinPlayer(race) {
  if (race.shieldTimer > 0 || race.spinTimer > 0) return;
  race.spinTimer = 1.4;
  race.speed *= 0.35;
  say(race, '💫 YOU SPUN OUT!');
  race.events.push('spin');
}

function updateRivals(race, dt) {
  const { track } = race;
  for (const kart of race.rivals) {
    const seg = findSegment(track, kart.z);
    let target = MAX_SPEED * kart.racer.skill;
    target *= 1 - Math.min(0.34, Math.abs(seg.curve) * 0.038) * (1.15 - kart.aggression * 0.3);
    // Gentle rubber-banding keeps the pack in sight and comebacks alive.
    const gap = kart.total - race.playerTotal;
    if (gap > track.trackLength * 0.35) target *= 0.94;
    if (gap < -track.trackLength * 0.35) target *= 1.045;
    if (kart.spinTimer > 0) { kart.spinTimer -= dt; target = MAX_SPEED * 0.12; }
    kart.speed += clamp(target - kart.speed, -MAX_SPEED * dt * 0.9, ACCEL * 0.82 * dt);
    // Racing line: apex inside the curve, plus a personal wobble.
    const line = clamp(-seg.curve * 0.09, -0.62, 0.62) + Math.sin(race.raceTime * 0.7 + kart.wobble) * 0.16;
    kart.offset += clamp(line - kart.offset, -dt * 0.55, dt * 0.55);
    // Dodge a peel if it is right ahead, sometimes too late.
    for (const peel of race.peels) {
      let dz = peel.z - kart.z;
      if (dz < -track.trackLength / 2) dz += track.trackLength;
      if (dz > 0 && dz < SEGMENT_LENGTH * 5 && Math.abs(peel.offset - kart.offset) < 0.4) {
        kart.offset += (kart.offset < peel.offset ? -1 : 1) * dt * 0.8;
      }
      if (Math.abs(dz) < SEGMENT_LENGTH * 0.7 && Math.abs(peel.offset - kart.offset) < 0.34 && kart.spinTimer <= 0) {
        spinKart(race, kart);
        peel.z = -99999;
      }
    }
    const oldTotal = kart.total;
    kart.z = increase(kart.z, dt * kart.speed, track.trackLength);
    kart.total += dt * kart.speed;
    kart.lap = Math.min(TOTAL_LAPS, Math.floor(kart.total / track.trackLength) + 1);
    if (kart.finishTime == null && kart.total >= TOTAL_LAPS * track.trackLength) {
      kart.finishTime = race.raceTime + (TOTAL_LAPS * track.trackLength - oldTotal) / Math.max(1, kart.speed);
    }
  }
  race.peels = race.peels.filter((p) => p.z > -9000);
  syncKartSegments(race);
}

export function updateRace(race, input, dt) {
  const { track } = race;
  race.events = [];
  if (race.messageTime > 0) race.messageTime -= dt;
  if (race.shake > 0) race.shake = Math.max(0, race.shake - dt * 2.4);
  updateParticles(race, dt);

  if (race.state === 'countdown') {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    const after = Math.ceil(race.countdown);
    if (after !== before && after >= 0) race.events.push(after === 0 ? 'go' : 'beep');
    if (race.countdown <= 0) {
      race.state = 'racing';
      say(race, 'GO! GO! GO!', 1.2);
    }
    return;
  }
  if (race.state !== 'racing') return;

  race.raceTime += dt;
  race.lapTime += dt;
  const playerSegment = findSegment(track, race.position + 900);
  const speedRatio = race.speed / MAX_SPEED;
  const steer = race.spinTimer > 0 ? 0 : input.steer;
  race.steerVisual += (steer - race.steerVisual) * Math.min(1, dt * 10);

  // Drift: hold Shift and steer at speed to charge, release for boost.
  const wantDrift = input.keys.drift && steer !== 0 && speedRatio > 0.42 && race.spinTimer <= 0;
  if (wantDrift) {
    if (!race.drifting) { race.drifting = true; race.driftCharge = 0; race.driftTier = 0; }
    race.driftCharge += dt * (0.75 + Math.abs(playerSegment.curve) * 0.07);
    const tier = race.driftCharge > 1.5 ? 2 : race.driftCharge > 0.7 ? 1 : 0;
    if (tier > race.driftTier) { race.driftTier = tier; race.events.push('driftReady'); }
    spawnSparks(race, tier);
  } else if (race.drifting) {
    race.drifting = false;
    if (race.driftCharge > 0.7) {
      race.boostTimer = Math.max(race.boostTimer, race.driftTier === 2 ? 1.7 : 1.0);
      say(race, race.driftTier === 2 ? '🔥 ORANGE DRIFT BOOST!' : '💨 DRIFT BOOST!', 1.4);
      race.events.push('boost');
    }
    race.driftCharge = 0; race.driftTier = 0;
  }

  const dx = dt * 2.15 * speedRatio * (race.drifting ? 1.45 : 1);
  race.playerX = clamp(race.playerX + dx * steer, -2.6, 2.6);
  race.playerX -= dx * speedRatio * playerSegment.curve * CENTRIFUGAL;

  const boosting = race.boostTimer > 0;
  if (boosting) race.boostTimer -= dt;
  if (race.shieldTimer > 0) race.shieldTimer -= dt;
  if (race.spinTimer > 0) race.spinTimer -= dt;
  const topSpeed = MAX_SPEED * (boosting ? 1.42 : 1);

  if (input.keys.up || boosting) race.speed += (boosting ? ACCEL * 1.7 : ACCEL) * dt;
  else race.speed += DECEL * dt;
  if (input.keys.down) race.speed += BRAKING * dt;

  race.offroad = Math.abs(race.playerX) > 1;
  race.onShortcut = race.offroad && playerSegment.shortcutSide !== 0 &&
    Math.sign(race.playerX) === playerSegment.shortcutSide && Math.abs(race.playerX) < 2.1;
  if (race.onShortcut && !race._shortcutSaid) {
    race._shortcutSaid = true;
    say(race, '🏖 SAND SHORTCUT!', 1.8);
  }
  if (race.offroad && !race.onShortcut && race.speed > OFFROAD_LIMIT) {
    race.speed += OFFROAD_DECEL * dt;
    race.shake = Math.max(race.shake, 0.35);
  }
  race.speed = clamp(race.speed, 0, topSpeed);
  if (!boosting && race.speed > MAX_SPEED) race.speed = Math.max(MAX_SPEED, race.speed - ACCEL * 1.4 * dt);

  // Boost pads kick you forward when you clip the chevrons.
  if (playerSegment.boostPad !== 0 && overlap(race.playerX, 0.62, playerSegment.boostPad, 0.85)) {
    if (race.boostTimer < 0.55) { race.boostTimer = 0.9; race.events.push('boost'); }
  }

  // Item boxes: drive through one to pick an item up.
  if (playerSegment.itemBoxes && !race.item) {
    for (const box of playerSegment.itemBoxes) {
      if (race.raceTime - box.takenAt > 9 && overlap(race.playerX, 0.66, box.offset, 0.5)) {
        box.takenAt = race.raceTime;
        race.item = rollItem(race.playerPlace, RACERS.length);
        say(race, `${race.item.icon} ${race.item.name} — SPACE TO USE`, 2.4);
        race.events.push('pickup');
        break;
      }
    }
  }
  // Your own dropped peels (after a grace period) and rivals' chaos.
  for (const peel of race.peels) {
    let dz = peel.z - (race.position + 900);
    if (dz < -track.trackLength / 2) dz += track.trackLength;
    if (dz > track.trackLength / 2) dz -= track.trackLength;
    if (Math.abs(dz) < SEGMENT_LENGTH * 0.6 && Math.abs(peel.offset - race.playerX) < 0.32 &&
        race.raceTime - peel.bornAt > 4) {
      peel.z = -99999;
      spinPlayer(race);
    }
  }
  race.peels = race.peels.filter((p) => p.z > -9000);

  // Kart-to-kart contact: a shield spins them, otherwise you both check up.
  for (const kart of playerSegment.karts) {
    if (race.speed > kart.speed && overlap(race.playerX, 0.62, kart.offset, 0.62, 0.82)) {
      if (race.shieldTimer > 0 || boosting) {
        spinKart(race, kart);
        race.playerX += race.playerX < kart.offset ? -0.14 : 0.14;
      } else {
        race.speed = kart.speed * 0.88;
        race.shake = 0.8;
        race.events.push('bump');
        race.playerX += race.playerX < kart.offset ? -0.2 : 0.2;
      }
    }
  }

  const oldPosition = race.position;
  race.position = increase(race.position, dt * race.speed, track.trackLength);
  race.playerTotal += dt * race.speed;
  if (race.position < oldPosition && race.speed > 0) {
    // Crossed the finish line.
    race.lastLap = race.lapTime;
    if (race.bestLap == null || race.lapTime < race.bestLap) race.bestLap = race.lapTime;
    race.lapTime = 0;
    race._shortcutSaid = false;
    if (race.lap >= TOTAL_LAPS) {
      race.finishTime = race.raceTime;
      race.state = 'finished';
      race.results = standings(race);
      race.events.push('fanfare');
      say(race, '🏁 FINISH!', 4);
    } else {
      race.lap += 1;
      say(race, race.lap === TOTAL_LAPS ? '🔔 FINAL LAP!' : `LAP ${race.lap} / ${TOTAL_LAPS}`, 2.2);
      race.events.push('beep');
    }
  }

  updateRivals(race, dt);
  updatePlaces(race);
}

function spawnSparks(race, tier) {
  const colors = ['#e5e7eb', '#38bdf8', '#fb923c'];
  for (let i = 0; i < 3; i++) {
    race.particles.push({
      x: 640 + (Math.random() - 0.5) * 260, y: 655 + Math.random() * 18,
      vx: (Math.random() - 0.5) * 260 - race.steerVisual * 180, vy: -40 - Math.random() * 90,
      life: 0.45, maxLife: 0.45, color: colors[tier], size: 3 + tier * 2 + Math.random() * 3,
    });
  }
}
function updateParticles(race, dt) {
  for (const p of race.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; p.life -= dt;
  }
  race.particles = race.particles.filter((p) => p.life > 0);
}
export function burstConfetti(race) {
  const colors = ['#ff4757', '#ffd32a', '#2ed3c6', '#a855f7', '#3b82f6', '#ffffff'];
  for (let i = 0; i < 140; i++) {
    race.particles.push({
      x: Math.random() * 1280, y: -20 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 90, vy: 90 + Math.random() * 150,
      life: 3.4, maxLife: 3.4, color: colors[i % colors.length], size: 5 + Math.random() * 6,
      confetti: true, angle: Math.random() * Math.PI,
    });
  }
}
