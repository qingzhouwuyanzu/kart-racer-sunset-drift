// The Sunset Coast circuit: segment-built road with curves, hills,
// item-box rows, boost pads, a signed sand shortcut and roadside art.
import { SEGMENT_LENGTH, RUMBLE } from './config.js';

const CURVE = { none: 0, easy: 2, medium: 4, hard: 6, hairpin: 8 };
const HILL = { none: 0, low: 20, medium: 40, high: 62 };

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}
const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n, curve,
    p1: { world: { y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    sprites: [], karts: [], itemBoxes: null, boostPad: 0, shortcutSide: 0,
    color: Math.floor(n / RUMBLE) % 2,
    fog: 0, clip: 0, looped: false,
  });
}
function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}
const addStraight = (s, n = 25) => addRoad(s, n, n, n, CURVE.none, HILL.none);
const addHill = (s, n, h) => addRoad(s, n, n, n, CURVE.none, h);
const addCurve = (s, n, c, h) => addRoad(s, n, n, n, c, h);
const addSCurves = (s) => {
  addRoad(s, 25, 25, 25, -CURVE.easy, HILL.none);
  addRoad(s, 25, 25, 25, CURVE.medium, HILL.medium);
  addRoad(s, 25, 25, 25, CURVE.easy, -HILL.low);
  addRoad(s, 25, 25, 25, -CURVE.medium, HILL.medium);
  addRoad(s, 25, 25, 25, -CURVE.easy, -HILL.medium);
};

function scatterScenery(segments) {
  const kinds = ['palm', 'palm', 'pine', 'rock', 'palm', 'cactus'];
  for (let n = 8; n < segments.length; n += 4) {
    const seg = segments[n];
    const kind = kinds[(n * 7) % kinds.length];
    seg.sprites.push({ kind, offset: -2.4 - ((n * 13) % 10) / 6 });
    seg.sprites.push({ kind: kinds[(n * 11 + 3) % kinds.length], offset: 2.4 + ((n * 17) % 10) / 6 });
    if (n % 48 === 0) seg.sprites.push({ kind: 'billboard', offset: (n % 96 === 0 ? -3.4 : 3.4), text: ['DRIFT!', 'SUNSET GP', 'TURBO', 'GO GO GO'][(n / 48) % 4] });
    if (n % 36 === 0) seg.sprites.push({ kind: 'flag', offset: -1.55 });
    if (n % 36 === 18) seg.sprites.push({ kind: 'flag', offset: 1.55 });
  }
}

export function buildTrack() {
  const segments = [];
  addStraight(segments, 30);                       // start / finish straight
  addCurve(segments, 35, CURVE.easy, HILL.low);    // sweeping right by the sea
  addHill(segments, 30, HILL.high);                // climb to the lookout
  addCurve(segments, 35, -CURVE.medium, -HILL.medium);
  addSCurves(segments);                            // the wiggle
  addCurve(segments, 40, CURVE.hard, HILL.low);    // fast right
  addStraight(segments, 20);
  const hairpinStart = segments.length;
  addRoad(segments, 30, 45, 30, -CURVE.hairpin, -HILL.low); // hairpin, shortcut inside
  const hairpinEnd = segments.length;
  addHill(segments, 30, HILL.medium);
  addCurve(segments, 35, CURVE.medium, -HILL.high); // plunge back to the coast
  addCurve(segments, 30, -CURVE.easy, HILL.none);
  addStraight(segments, 25);                       // home straight

  // Flatten the seam so the loop joins smoothly.
  const flat = segments.length;
  for (let n = 0; n < 12; n++) {
    const seg = segments[(flat - 12 + n) % flat];
    const t = n / 12;
    seg.p2.world.y = seg.p2.world.y * (1 - t);
  }
  segments[segments.length - 1].p2.world.y = 0;

  // Item-box rows: three floating boxes you drive through to pick up.
  for (let n = 36; n < segments.length - 20; n += 44) {
    segments[n].itemBoxes = [-0.55, 0, 0.55].map((offset) => ({ offset, takenAt: -99 }));
  }
  // Boost pads on the racing line, chevron strips that kick you forward.
  for (const n of [95, 210, 330, 470]) {
    if (segments[n]) segments[n].boostPad = (n % 3 - 1) * 0.45;
  }
  // The sand shortcut: golden strip inside the hairpin, no offroad slowdown.
  for (let n = hairpinStart + 8; n < hairpinEnd - 8; n++) segments[n].shortcutSide = -1;
  if (segments[hairpinStart + 4]) segments[hairpinStart + 4].sprites.push({ kind: 'sign', offset: -1.9, text: 'SHORTCUT' });
  if (segments[hairpinStart + 30]) segments[hairpinStart + 30].boostPad = -1.35;

  scatterScenery(segments);
  // Start arch with checkered banner over the line.
  segments[26].sprites.push({ kind: 'arch', offset: 0 });
  const trackLength = segments.length * SEGMENT_LENGTH;
  return { segments, trackLength, hairpinStart };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEGMENT_LENGTH) % n;
  return track.segments[(idx + n) % n];
}
export function increase(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}
