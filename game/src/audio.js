// Tiny WebAudio synth: engine hum pitched by speed, countdown beeps,
// pickup arpeggio, boost whoosh and a finish fanfare. No audio files.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx || muted) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
      engine.start();
    } catch { ctx = null; }
    return ctx;
  }
  function tone(freq, dur, type = 'square', vol = 0.12, when = 0, slideTo = null) {
    if (!ensure()) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setEngine(speedRatio, racing) {
      if (!ctx || !engine) return;
      engine.frequency.value = 55 + speedRatio * 165;
      engineGain.gain.value = muted || !racing ? 0 : 0.028 + speedRatio * 0.03;
    },
    beep(final) { tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.14); },
    pickup() { [660, 880, 1320].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, i * 0.07)); },
    boost() { tone(300, 0.45, 'sawtooth', 0.1, 0, 1100); },
    bump() { tone(120, 0.16, 'square', 0.16, 0, 60); },
    spin() { tone(700, 0.55, 'triangle', 0.14, 0, 140); },
    driftReady() { tone(1560, 0.12, 'sine', 0.12); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, i * 0.16)); },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    get muted() { return muted; },
  };
}
