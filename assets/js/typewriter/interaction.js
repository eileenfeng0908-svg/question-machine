/**
 * How the typewriter behaves: keys go down and come back up, strike a
 * letter onto the sheet, and — for marked keys — feed the paper and open
 * the question.
 *
 * Pointer: only marked keys (their hit regions) respond.
 * Physical keyboard: every key on the drawing echoes the visitor's typing;
 * Tab reaches the marked keys, and Enter / Space opens the focused one.
 */
import { clack } from '../sound.js';
import { C } from './illustration.js';

const PRESS_MS = 110;
const LINE = { x: 340, y: 406, advance: 10.4, max: 31 };
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const PHYSICAL = {
  ' ': 'SPACE', Backspace: 'BACKSPACE', CapsLock: 'LOCK', Shift: 'SHIFT_L',
  '!': '1', '"': '2', '#': '3', '$': '4', '%': '5', _: '6', '&': '7', '\'': '8', '(': '9', ')': '0', '*': '-',
};

export function setupInteraction(svg, keyEls, { onOpen, onLocked }) {
  const lineEl = svg.querySelector('#tw-paper-line');
  let typed = '';
  let leaving = false;

  function drawLine() {
    const chars = [...typed].slice(-LINE.max);
    const glyphs = chars.map((ch, i) => ch === ' ' ? '' :
      `<text x="${LINE.x + i * LINE.advance}" y="${LINE.y}" font-size="17" fill="${C.inkSoft}"
        fill-opacity="${(0.7 + Math.random() * 0.3).toFixed(2)}" class="tw-typed">${ch.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`).join('');
    const cx = LINE.x + chars.length * LINE.advance - 1;
    lineEl.innerHTML = `<g filter="url(#f-typed)">${glyphs}</g>
      ${chars.length ? `<path class="tw-caret" d="M${cx} ${LINE.y + 4} h${LINE.advance - 1.5}" stroke="${C.maroon}" stroke-width="1.6"/>` : ''}`;
  }

  function strike(ch) {
    if (ch === '\b') typed = [...typed].slice(0, -1).join('');
    else typed += ch;
    drawLine();
  }

  function press(el) {
    if (!el) return;
    el.classList.add('is-pressed');
    el._pressedAt = performance.now();
    const id = el.dataset.key;
    clack({ heavy: id === 'SPACE' || id.startsWith('SHIFT') || id === 'LOCK' });
  }

  function release(el) {
    if (!el || !el.classList.contains('is-pressed')) return;
    const wait = Math.max(0, PRESS_MS - (performance.now() - (el._pressedAt ?? 0)));
    setTimeout(() => el.classList.remove('is-pressed'), wait);
  }

  function charFor(id) {
    if (id === 'SPACE') return ' ';
    if (id === 'BACKSPACE') return '\b';
    if (id.length === 1 || id === '½') return id;
    return null;
  }

  function open(el) {
    if (leaving) return;
    if (!svg.classList.contains('is-ready')) { onLocked?.(); return; }
    leaving = true;
    strike(el.dataset.key);
    const delay = reducedMotion() ? 120 : 380;
    setTimeout(() => {
      svg.classList.add('is-feeding');
      onOpen(el.dataset.key);
    }, delay);
  }

  /* ----- pointer ----- */
  const activeFrom = (target) => target.closest?.('.tw-key.is-active');
  let pointerKey = null;

  svg.addEventListener('pointerdown', (e) => {
    const el = activeFrom(e.target);
    if (!el || e.button > 0) return;
    pointerKey = el;
    press(el);
  });
  const lift = () => { release(pointerKey); pointerKey = null; };
  svg.addEventListener('pointerup', lift);
  svg.addEventListener('pointercancel', lift);
  svg.addEventListener('pointerleave', lift);
  svg.addEventListener('click', (e) => {
    const el = activeFrom(e.target);
    if (el) open(el);
  });

  /* ----- keyboard ----- */
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || leaving) return;
    const focused = activeFrom(document.activeElement ?? document.body);

    if (focused && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      if (!e.repeat) { press(focused); setTimeout(() => release(focused), PRESS_MS); open(focused); }
      return;
    }
    if (e.repeat) return;

    const id = PHYSICAL[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : null);
    const el = id && keyEls.get(id);
    if (!el) return;
    if (e.key === ' ' || e.key === 'Backspace') e.preventDefault();
    press(el);
    const ch = charFor(id);
    if (ch) strike(e.key.length === 1 ? e.key : ch);
  });
  window.addEventListener('keyup', (e) => {
    const id = PHYSICAL[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : null);
    release(id && keyEls.get(id));
  });

  // Coming back via the browser's back button: un-feed the paper.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      leaving = false;
      svg.classList.remove('is-feeding');
      document.body.classList.remove('is-leaving');
      keyEls.forEach((el) => el.classList.remove('is-pressed'));
    }
  });

  drawLine();
}
