// Sunset Drift GP — tuning constants, palette and the starting grid.
export const VIEW = { width: 1280, height: 720 };
export const SEGMENT_LENGTH = 200;
export const RUMBLE = 3;
export const ROAD_WIDTH = 2100;
export const CAMERA_HEIGHT = 1050;
export const CAMERA_DEPTH = 0.84;
export const DRAW_DISTANCE = 170;
export const FOG_DENSITY = 5;
export const TOTAL_LAPS = 3;
export const MAX_SPEED = SEGMENT_LENGTH * 62;
export const ACCEL = MAX_SPEED / 4.2;
export const BRAKING = -MAX_SPEED / 1.1;
export const DECEL = -MAX_SPEED / 6;
export const OFFROAD_DECEL = -MAX_SPEED / 1.4;
export const OFFROAD_LIMIT = MAX_SPEED / 3.4;
export const CENTRIFUGAL = 0.31;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

export const PALETTE = {
  skyTop: '#2b1a5e', skyMid: '#8e2a72', skyLow: '#ff7e47', sun: '#ffd76a',
  sea: '#1d6f8e', hillFar: '#4a2a6e', hillNear: '#2e5d4b',
  roadA: '#4b4b5c', roadB: '#444454', lane: '#f7f3e3',
  grassA: '#2ea36a', grassB: '#27955e', sandA: '#e8b96f', sandB: '#dfae5c',
  rumbleA: '#f4f1e6', rumbleB: '#e33e4e', fog: '#f49a6b',
};

// Eight racers, distinct by colour and helmet stripe. You are coral red.
export const RACERS = [
  { name: 'YOU', color: '#ff4757', dark: '#c0392b', helmet: '#ffe66d', skill: 1 },
  { name: 'MIA', color: '#2ed3c6', dark: '#159a8c', helmet: '#ffffff', skill: 0.965 },
  { name: 'KENJI', color: '#3b82f6', dark: '#1d4ed8', helmet: '#fbbf24', skill: 0.955 },
  { name: 'ZOE', color: '#a855f7', dark: '#7e22ce', helmet: '#f9a8d4', skill: 0.945 },
  { name: 'OMAR', color: '#f59e0b', dark: '#b45309', helmet: '#111827', skill: 0.935 },
  { name: 'LENA', color: '#22c55e', dark: '#15803d', helmet: '#fef08a', skill: 0.925 },
  { name: 'RUI', color: '#ec4899', dark: '#be185d', helmet: '#a5f3fc', skill: 0.915 },
  { name: 'IVAN', color: '#f8fafc', dark: '#64748b', helmet: '#ef4444', skill: 0.905 },
];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const half1 = (w1 * pct) / 2, half2 = (w2 * pct) / 2;
  return !(x1 + half1 < x2 - half2 || x1 - half1 > x2 + half2);
};
export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}
