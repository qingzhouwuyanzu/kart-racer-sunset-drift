// Sunset Drift GP — game loop and state machine, plus deterministic
// ?shot= scenes (start grid, mid-race boost, drift, finish) for screenshots.
import { VIEW, SEGMENT_LENGTH, MAX_SPEED, TOTAL_LAPS } from './config.js';
import { createRace, resetGrid, updateRace, useItem, burstConfetti } from './race.js';
import { renderRace } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawResults } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { ITEMS } from './items.js';
import { findSegment } from './track.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const race = createRace();
const audio = createAudio();
let skyOffset = 0, hillOffset = 0, last = performance.now(), frozen = false;

function startCountdown() {
  resetGrid(race);
  race.state = 'countdown';
  race.countdown = 3.999;
  audio.unlock();
  status.textContent = 'On the grid. Countdown started.';
}
const input = createInput(canvas, (action) => {
  if (frozen) return;
  audio.unlock();
  if (action === 'confirm') {
    if (race.state === 'title' || race.state === 'finished') startCountdown();
  } else if (action === 'item') useItem(race);
  else if (action === 'restart') startCountdown();
  else if (action === 'pause') {
    if (race.state === 'racing') { race.state = 'paused'; race.message = '⏸ PAUSED — P to resume'; race.messageTime = 99; }
    else if (race.state === 'paused') { race.state = 'racing'; race.messageTime = 0; }
  } else if (action === 'mute') {
    race.message = audio.toggleMute() ? '🔇 Sound off' : '🔊 Sound on';
    race.messageTime = 1.4;
  }
});

function placeRival(kart, aheadSegments, offset, totalDelta) {
  kart.z = (race.position + aheadSegments * SEGMENT_LENGTH) % race.track.trackLength;
  if (kart.z < 0) kart.z += race.track.trackLength;
  kart.offset = offset;
  kart.speed = MAX_SPEED * kart.racer.skill;
  kart.total = race.playerTotal + totalDelta;
  kart.finishTime = null;
  kart.spinTimer = 0;
}
function syncSegments() {
  for (const seg of race.track.segments) seg.karts = [];
  for (const kart of race.rivals) findSegment(race.track, kart.z).karts.push(kart);
}

// Frozen, deterministic scenes so screenshots show the real game at its best.
function setupShot(name) {
  frozen = true;
  resetGrid(race);
  const track = race.track;
  if (name === 'start') {
    race.state = 'countdown';
    race.countdown = 2.4;
    race.playerX = 0.32;
  } else if (name === 'play') {
    race.state = 'racing';
    race.position = 110 * SEGMENT_LENGTH;
    race.playerX = -0.18;
    race.speed = MAX_SPEED * 1.28;
    race.boostTimer = 1.6;
    race.lap = 2; race.raceTime = 74.6; race.lapTime = 21.3; race.bestLap = 49.8;
    race.playerTotal = track.trackLength + race.position;
    race.item = ITEMS.chili;
    race.message = '🌶 TURBO CHILI BOOST!';
    race.messageTime = 3;
    const ahead = [[9, -0.4], [15, 0.35]];
    const behind = [[-6, 0.55], [-11, -0.5], [-17, 0.1], [-24, -0.35], [-32, 0.45]];
    race.rivals.forEach((kart, i) => {
      const spot = i < 2 ? ahead[i] : behind[i - 2];
      placeRival(kart, spot[0], spot[1], spot[0] * SEGMENT_LENGTH);
    });
    race.playerPlace = 3;
  } else if (name === 'drift') {
    race.state = 'racing';
    race.position = (track.hairpinStart + 26) * SEGMENT_LENGTH;
    race.playerX = -0.55;
    race.speed = MAX_SPEED * 0.86;
    race.steerVisual = -1;
    race.drifting = true;
    race.driftCharge = 1.65;
    race.driftTier = 2;
    race.shieldTimer = 4.2;
    race.lap = 3; race.raceTime = 128.4; race.lapTime = 18.9; race.bestLap = 47.2;
    race.playerTotal = 2 * track.trackLength + race.position;
    race.item = ITEMS.peel;
    race.message = '🔔 FINAL LAP — ORANGE DRIFT!';
    race.messageTime = 3;
    const spots = [[19, 0.1], [-5, 0.6], [-10, -0.15], [-16, 0.45], [-23, -0.5], [-30, 0.2], [-38, -0.3]];
    race.rivals.forEach((kart, i) => placeRival(kart, spots[i][0], spots[i][1], spots[i][0] * SEGMENT_LENGTH));
    race.rivals[1].spinTimer = 1.1;
    race.peels = [{ z: race.position + 17 * SEGMENT_LENGTH, offset: 0.05, bornAt: 0 }];
    race.playerPlace = 2;
    for (let i = 0; i < 26; i++) {
      race.particles.push({
        x: 500 + Math.random() * 300, y: 640 + Math.random() * 34,
        vx: 120 + Math.random() * 160, vy: -30 - Math.random() * 80,
        life: 0.45, maxLife: 0.45, color: i % 3 ? '#fb923c' : '#ffe66d', size: 4 + Math.random() * 4,
      });
    }
  } else if (name === 'finish') {
    race.state = 'finished';
    race.position = 4 * SEGMENT_LENGTH;
    race.playerX = 0;
    race.speed = MAX_SPEED * 0.7;
    race.lap = TOTAL_LAPS;
    race.raceTime = 149.7; race.finishTime = 149.7; race.bestLap = 47.2;
    race.playerTotal = TOTAL_LAPS * track.trackLength;
    race.item = null;
    const gaps = [2.4, 4.1, 6.8, 9.3, 12.6, 16.2, 21.5];
    race.rivals.forEach((kart, i) => {
      placeRival(kart, -8 - i * 6, (i % 2 ? 0.45 : -0.45), -(8 + i * 6) * SEGMENT_LENGTH);
      kart.finishTime = race.finishTime + gaps[i];
    });
    race.results = null;
    race.playerPlace = 1;
    burstConfetti(race);
    race.particles.forEach((p) => { p.y += 240 + Math.random() * 200; });
  } else {
    race.state = 'title';
  }
  syncSegments();
  draw(0);
}

function draw(t) {
  ctx.save();
  if (race.shake > 0 && race.state === 'racing') {
    ctx.translate((Math.random() - 0.5) * race.shake * 7, (Math.random() - 0.5) * race.shake * 5);
  }
  renderRace(ctx, race, skyOffset, hillOffset);
  ctx.restore();
  if (race.state === 'title') drawTitle(ctx, race, t);
  else if (race.state === 'countdown') { drawHud(ctx, race); drawCountdown(ctx, race); }
  else if (race.state === 'finished') { drawHud(ctx, race); drawResults(ctx, race); }
  else drawHud(ctx, race);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    const playerSegment = findSegment(race.track, race.position + 900);
    const speedRatio = race.speed / MAX_SPEED;
    skyOffset += playerSegment.curve * speedRatio * dt * 0.14;
    hillOffset += playerSegment.curve * speedRatio * dt * 0.3;
    if (race.state === 'title') race.raceTime += dt; // grid idles behind the title
    updateRace(race, input, dt);
    for (const event of race.events) {
      if (event === 'beep') audio.beep(false);
      else if (event === 'go') audio.beep(true);
      else if (event === 'pickup') audio.pickup();
      else if (event === 'boost') audio.boost();
      else if (event === 'bump') audio.bump();
      else if (event === 'spin') audio.spin();
      else if (event === 'driftReady') audio.driftReady();
      else if (event === 'fanfare') { audio.fanfare(); burstConfetti(race); }
    }
    audio.setEngine(speedRatio, race.state === 'racing' || race.state === 'countdown');
    if (race.state === 'racing' && Math.floor(race.raceTime * 2) !== Math.floor((race.raceTime - dt) * 2)) {
      status.textContent = `Lap ${race.lap} of ${TOTAL_LAPS}, position ${race.playerPlace} of 8.`;
    }
    draw(now / 1000);
  }
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
else draw(0);
requestAnimationFrame(frame);
