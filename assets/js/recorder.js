/**
 * Microphone recording with MediaRecorder, plus a quiet ink waveform.
 *
 * The recording keeps whatever format the browser actually produces
 * (Chrome/Firefox: audio/webm or ogg with Opus; Safari: audio/mp4 with AAC);
 * nothing is assumed to be MP3.
 */
export const MAX_SECONDS = 600;

const PREFERRED = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

/** 'ok', 'insecure' (needs HTTPS) or 'unsupported'. */
export function recordingSupport() {
  if (!window.isSecureContext) return 'insecure';
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return 'unsupported';
  return 'ok';
}

export const canPause = () => typeof window.MediaRecorder?.prototype?.pause === 'function';

function pickMime() {
  if (typeof MediaRecorder.isTypeSupported !== 'function') return '';
  return PREFERRED.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
}

/** What went wrong with getUserMedia, in words the page can explain. */
export function micError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'missing';
    case 'NotReadableError':
    case 'AbortError':
      return 'busy';
    default:
      return 'failed';
  }
}

export class Recorder {
  constructor({ canvas, onTick, onAutoStop }) {
    this.canvas = canvas;
    this.onTick = onTick;
    this.onAutoStop = onAutoStop;
    this.state = 'idle';
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const mimeType = pickMime();
    this.rec = new MediaRecorder(this.stream, mimeType ? { mimeType } : undefined);
    this.chunks = [];
    this.rec.addEventListener('dataavailable', (e) => { if (e.data?.size) this.chunks.push(e.data); });
    this.rec.start(1000);
    this.elapsed = 0;
    this.since = performance.now();
    this.state = 'recording';
    this.listen();
    this.tick();
  }

  get seconds() {
    return this.elapsed + (this.state === 'recording' ? (performance.now() - this.since) / 1000 : 0);
  }

  pause() {
    if (this.state !== 'recording' || !canPause()) return;
    this.rec.pause();
    this.elapsed = this.seconds;
    this.state = 'paused';
  }

  resume() {
    if (this.state !== 'paused') return;
    this.rec.resume();
    this.since = performance.now();
    this.state = 'recording';
  }

  /** Finish and hand back { blob, mimeType, duration }. */
  stop() {
    return new Promise((resolve, reject) => {
      if (!this.rec || this.state === 'idle' || this.state === 'stopped') { reject(new Error('not recording')); return; }
      const duration = this.seconds;
      this.state = 'stopped';
      this.rec.addEventListener('stop', () => {
        const type = (this.rec.mimeType || this.chunks[0]?.type || 'audio/webm').split(';')[0];
        const blob = new Blob(this.chunks, { type });
        this.release();
        resolve({ blob, mimeType: type, duration: Math.round(duration * 100) / 100 });
      }, { once: true });
      this.rec.stop();
    });
  }

  /** Let go of the microphone and the analyser. */
  release() {
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    if (this.state !== 'stopped') this.state = 'idle';
    this.drawFlat();
  }

  /* ----- the waveform: a single wavering ink line ----- */
  listen() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !this.canvas) return;
    this.ctx = new AC();
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    src.connect(this.analyser);
    this.buf = new Uint8Array(this.analyser.fftSize);
  }

  tick() {
    this.frame = requestAnimationFrame(() => this.tick());
    this.onTick?.(this.seconds, this.state);
    if (this.seconds >= MAX_SECONDS && this.state === 'recording') this.onAutoStop?.();
    this.draw();
  }

  draw() {
    const c = this.canvas;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.4;
    g.lineCap = 'round';
    g.strokeStyle = this.state === 'recording' ? 'rgba(47, 45, 30, 0.85)' : 'rgba(47, 45, 30, 0.35)';
    g.beginPath();
    const live = this.analyser && this.state === 'recording';
    if (live) this.analyser.getByteTimeDomainData(this.buf);
    const n = 96;
    for (let i = 0; i <= n; i++) {
      const v = live ? (this.buf[Math.floor((i / n) * (this.buf.length - 1))] - 128) / 128 : 0;
      const taper = Math.sin((i / n) * Math.PI); // quiet at both ends, like a brushstroke
      const y = h / 2 + Math.max(-0.48, Math.min(0.48, v * 0.7)) * h * taper;
      const x = (i / n) * w;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }

  drawFlat() {
    const was = this.analyser;
    this.analyser = null;
    this.draw();
    this.analyser = was;
  }
}

export const clock = (s) => {
  const t = Math.floor(s);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
