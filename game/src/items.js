// Items you pick up from floating boxes: a comeback boost, a bubble
// shield that spins rivals instead of you, and a slip peel to drop.
export const ITEMS = {
  chili: { id: 'chili', name: 'TURBO CHILI', icon: '🌶', blurb: 'Fiery boost for 2.2s', color: '#ff4757' },
  shield: { id: 'shield', name: 'BUBBLE SHIELD', icon: '🫧', blurb: 'Bump rivals, shrug off peels', color: '#38bdf8' },
  peel: { id: 'peel', name: 'SLIP PEEL', icon: '🍌', blurb: 'Drop it behind you', color: '#ffd32a' },
};

// Comeback weighting: the further back you are, the hotter the chili odds.
export function rollItem(position, totalRacers, rng = Math.random) {
  const behind = totalRacers <= 1 ? 0 : (position - 1) / (totalRacers - 1);
  const chiliChance = 0.3 + behind * 0.42;
  const roll = rng();
  if (roll < chiliChance) return ITEMS.chili;
  if (roll < chiliChance + 0.36) return ITEMS.shield;
  return ITEMS.peel;
}

export function drawItemIcon(ctx, item, x, y, size) {
  ctx.save(); ctx.translate(x, y);
  if (!item) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2); ctx.stroke();
    ctx.restore(); return;
  }
  if (item.id === 'chili') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.3);
    ctx.quadraticCurveTo(size * 0.42, -size * 0.05, size * 0.18, size * 0.42);
    ctx.quadraticCurveTo(size * 0.02, size * 0.5, -size * 0.06, size * 0.34);
    ctx.quadraticCurveTo(-size * 0.3, 0, 0, -size * 0.3);
    ctx.fill();
    ctx.strokeStyle = '#2f9e63'; ctx.lineWidth = size * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -size * 0.3); ctx.quadraticCurveTo(size * 0.1, -size * 0.48, size * 0.3, -size * 0.46); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-size * 0.08, size * 0.02, size * 0.07, size * 0.18, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (item.id === 'shield') {
    const grad = ctx.createRadialGradient(-size * 0.14, -size * 0.16, size * 0.05, 0, 0, size * 0.44);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.4, 'rgba(125,211,252,0.55)');
    grad.addColorStop(1, 'rgba(56,189,248,0.25)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = size * 0.05; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-size * 0.17, -size * 0.2, size * 0.09, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#ffd32a';
    for (const a of [-0.9, -0.35, 0.25, 0.85]) {
      ctx.save(); ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, size * 0.18);
      ctx.quadraticCurveTo(size * 0.17, -size * 0.25, size * 0.06, -size * 0.48);
      ctx.quadraticCurveTo(-size * 0.12, -size * 0.2, 0, size * 0.18);
      ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#8a6d1f';
    ctx.beginPath(); ctx.arc(0, size * 0.18, size * 0.11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
