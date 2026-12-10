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

/** The little bell a typewriter rings as the carriage nears the margin. */
export function ding() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.01;
  [[2093, 0.07], [4186, 0.02], [6279, 0.008]].forEach(([f, gain]) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 1.15);
  });
}

/**
 * Browsers only allow sound after a gesture on the page. Try to start audio
 * now (it often may, since the visitor came here by clicking a key); if the
 * browser says no, start it on their first tap or key press instead.
 */
export function primeAudio() {
  const c = audio();
  if (!c || c.state === 'running') return;
  const wake = () => {
    ['pointerdown', 'keydown'].forEach((e) => removeEventListener(e, wake, true));
    audio();
  };
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, wake, true));
}

/** Whether sound can play right now. */
export const audible = () => !!ctx && ctx.state === 'running';
