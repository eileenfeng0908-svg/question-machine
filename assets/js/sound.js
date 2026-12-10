/**
 * Mechanical typewriter sounds, synthesised with the Web Audio API so no
 * audio files are needed. A key press is a bright tick as the key bottoms
 * out, then the sharper slap of the typebar on the platen, with only a
 * whisper of body underneath: crisp, not a drum.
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

function burst(c, at, { freq, q, gain, decay, type = 'bandpass' }) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = type;
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.0008);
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

/** A single key strike. `heavy` for the space bar / return. */
export function clack({ heavy = false } = {}) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.002;
  const v = 0.9 + Math.random() * 0.2; // no two strikes alike
  if (heavy) {
    burst(c, t, { freq: 2600 * v, q: 0.8, gain: 0.24, decay: 0.022 });
    burst(c, t + 0.014, { freq: 1500 * v, q: 1.4, gain: 0.2, decay: 0.045 });
    thunk(c, t + 0.012, { from: 380, to: 220, gain: 0.07, decay: 0.04 });
    return;
  }
  // the key bottoming out: a bright, very short tick
  burst(c, t, { freq: 2400, q: 0.7, gain: 0.22, decay: 0.012, type: 'highpass' });
  // the typebar hitting the platen: the sharp "tak"
  burst(c, t + 0.011 + Math.random() * 0.005, { freq: 4300 * v, q: 3.2, gain: 0.5, decay: 0.026 });
  // a faint metallic ring from the frame
  thunk(c, t + 0.012, { from: 2900 * v, to: 2600 * v, gain: 0.025, decay: 0.035 });
  // just a hint of body, high enough not to boom
  thunk(c, t + 0.011, { from: 620, to: 380, gain: 0.05, decay: 0.025 });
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
