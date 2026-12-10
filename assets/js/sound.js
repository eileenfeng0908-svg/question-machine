/**
 * Mechanical typewriter sounds, synthesised with the Web Audio API so no
 * audio files are needed. A key press is three tiny events: the key
 * bottoming out, the typebar striking the platen, and a low body thunk.
 */
let ctx = null;
let noise = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const len = Math.floor(ctx.sampleRate * 0.12);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function burst(c, at, { freq, q, gain, decay }) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.0015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(at, Math.random() * 0.05, decay + 0.02);
}

function thunk(c, at, { from, to, gain, decay }) {
  const o = c.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + decay);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + decay + 0.02);
}

/** A single key strike. `heavy` for the space bar / shift keys. */
export function clack({ heavy = false } = {}) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.002;
  const v = 0.85 + Math.random() * 0.3; // no two strikes alike
  burst(c, t, { freq: (heavy ? 1300 : 1900) * v, q: 1.1, gain: 0.22, decay: 0.035 });
  burst(c, t + 0.022 + Math.random() * 0.01, { freq: 3400 * v, q: 2.2, gain: heavy ? 0.12 : 0.38, decay: 0.05 });
  thunk(c, t + 0.02, { from: heavy ? 150 : 210, to: 60, gain: heavy ? 0.4 : 0.26, decay: 0.08 });
}
