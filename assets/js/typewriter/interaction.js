/**
 * How the typewriter behaves. It has three modes:
 *
 *  questions  Only the marked keys respond. Pressing one (pointer, or Enter /
 *             Space on a focused key) clacks, strikes its letter onto the
 *             sheet, feeds the paper and opens a question. Nothing else on
 *             the page makes a sound.
 *  typing     "Type your own question": every key works, from the visitor's
 *             own keyboard (an off-screen textarea, so Chinese input methods
 *             and phone keyboards work too) or by tapping the drawn keys.
 *             Lines wrap, the bell rings near the margin and the paper feeds
 *             up line by line.
 *  off        The question view is showing; the machine is still.
 */
import { clack, ding } from '../sound.js';
import { C } from './illustration.js';

const PRESS_MS = 110;
const LINE = { x: 340, y: 406, height: 28, width: 322 };
const LATIN_ADVANCE = 10.4;
const WIDE_ADVANCE = 17.6;        // Chinese characters and other full-width glyphs
const BELL_BEFORE = 6 * LATIN_ADVANCE;
const TOP_VISIBLE = 104;          // lines fed above this have left the visible sheet
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const PHYSICAL = {
  ' ': 'SPACE', Backspace: 'BACKSPACE', CapsLock: 'LOCK', Shift: 'SHIFT_L', Enter: 'MARGIN',
  '!': '1', '"': '2', '#': '3', '$': '4', '%': '5', _: '6', '&': '7', '\'': '8', '(': '9', ')': '0', '*': '-',
};
const HEAVY = new Set(['SPACE', 'SHIFT_L', 'SHIFT_R', 'LOCK', 'MARGIN']);

const advance = (ch) => (/[⺀-鿿豈-﫿＀-￯　-〿]/.test(ch) ? WIDE_ADVANCE : LATIN_ADVANCE);
const widthOf = (str) => [...str].reduce((w, ch) => w + advance(ch), 0);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Break text into the lines the carriage would type. */
function wrap(text) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const ch of para) {
      if (widthOf(line + ch) <= LINE.width) { line += ch; continue; }
      if (ch === ' ') { lines.push(line); line = ''; continue; }
      const cut = line.lastIndexOf(' ');
      if (cut > 0 && advance(ch) === LATIN_ADVANCE) {
        lines.push(line.slice(0, cut));
        line = line.slice(cut + 1) + ch;
      } else {
        lines.push(line);
        line = ch;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function setupInteraction(svg, keyEls, { input, onOpen, onLocked }) {
  const lineHost = svg.querySelector('#tw-paper-line');
  lineHost.innerHTML = '<g class="tw-typed-lines"></g>';
  const linesEl = lineHost.firstElementChild;

  let mode = 'questions';
  let leaving = false;
  let shift = false;
  let lock = false;
  let lastWidth = 0;

  /* ----- the sheet ----- */
  function render(text, { caret = true } = {}) {
    const lines = text ? wrap(text) : [];
    const last = lines.length - 1;
    const first = Math.max(0, last - Math.floor((LINE.y - TOP_VISIBLE) / LINE.height));
    let out = '';
    for (let i = first; i <= last; i++) {
      let x = LINE.x;
      const y = LINE.y + i * LINE.height;
      for (const ch of lines[i]) {
        if (ch !== ' ') {
          out += `<text x="${x.toFixed(1)}" y="${y}" font-size="17" fill="${C.inkSoft}"
            fill-opacity="${(0.72 + Math.random() * 0.28).toFixed(2)}" class="tw-typed">${esc(ch)}</text>`;
        }
        x += advance(ch);
      }
    }
    const lastLine = lines[last] ?? '';
    const cx = LINE.x + widthOf(lastLine) - 1;
    const cy = LINE.y + Math.max(0, last) * LINE.height;
    linesEl.innerHTML = `<g filter="url(#f-typed)">${out}</g>
      ${caret ? `<path class="tw-caret" d="M${cx} ${cy + 4} h${LATIN_ADVANCE - 1.5}" stroke="${C.maroon}" stroke-width="1.6"/>` : ''}`;
    // feed the paper up so the line being typed always sits at the platen
    linesEl.style.transform = `translateY(${-Math.max(0, last) * LINE.height}px)`;

    // the bell, once per line, as the carriage nears the right margin
    const w = widthOf(lastLine);
    if (mode === 'typing' && w >= LINE.width - BELL_BEFORE && lastWidth < LINE.width - BELL_BEFORE) ding();
    lastWidth = w;
  }

  /* ----- keys going down and up ----- */
  function press(el, { sound = true } = {}) {
    if (!el) return;
    el.classList.add('is-pressed');
    el._pressedAt = performance.now();
    if (sound) clack({ heavy: HEAVY.has(el.dataset.key) });
  }

  function release(el) {
    if (!el || !el.classList.contains('is-pressed')) return;
    const wait = Math.max(0, PRESS_MS - (performance.now() - (el._pressedAt ?? 0)));
    setTimeout(() => el.classList.remove('is-pressed'), wait);
  }

  const tap = (el) => { press(el); setTimeout(() => release(el), PRESS_MS); };

  /* ----- questions mode ----- */
  function open(el) {
    if (leaving || mode !== 'questions') return;
    if (!svg.classList.contains('is-ready')) { onLocked?.(); return; }
    leaving = true;
    render(el.dataset.key, { caret: false });
    setTimeout(() => {
      svg.classList.add('is-feeding');
      onOpen(el.dataset.key);
    }, reducedMotion() ? 120 : 380);
  }

  /* ----- typing mode: a drawn key was tapped ----- */
  function typeKey(id) {
    let v = input.value;
    if (id === 'SHIFT_L' || id === 'SHIFT_R') { shift = !shift; return; }
    if (id === 'LOCK') { lock = !lock; return; }
    if (id === 'BACKSPACE') v = [...v].slice(0, -1).join('');
    else if (id === 'MARGIN') v += '\n';
    else if (id === 'SPACE') v += ' ';
    else {
      const upper = shift !== lock;
      v += upper ? id : id.toLowerCase();
      shift = false;
    }
    if (input.maxLength > 0 && v.length > input.maxLength) return;
    input.value = v;
    render(v);
  }

  /* ----- pointer ----- */
  const keyFrom = (target) => {
    const el = target.closest?.('.tw-key');
    if (!el) return null;
    if (mode === 'typing') return el;
    return mode === 'questions' && el.classList.contains('is-active') ? el : null;
  };
  let pointerKey = null;

  svg.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const el = keyFrom(e.target);
    if (!el) {
      // tapping the sheet while typing brings up the phone's own keyboard
      if (mode === 'typing' && e.target.closest?.('.tw-feed')) input.focus({ preventScroll: true });
      return;
    }
    if (mode === 'questions' && !svg.classList.contains('is-ready')) return;
    if (mode === 'typing') e.preventDefault(); // keep focus where the visitor's keyboard is
    pointerKey = el;
    press(el);
    if (mode === 'typing') typeKey(el.dataset.key);
  });
  const lift = () => { release(pointerKey); pointerKey = null; };
  svg.addEventListener('pointerup', lift);
  svg.addEventListener('pointercancel', lift);
  svg.addEventListener('pointerleave', lift);
  svg.addEventListener('click', (e) => {
    const el = mode === 'questions' && keyFrom(e.target);
    if (el) open(el);
  });

  /* ----- the visitor's own keyboard ----- */
  const drawnKeyFor = (e) => {
    const id = PHYSICAL[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : null);
    return id ? keyEls.get(id) : null;
  };

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (mode === 'questions') {
      const focused = document.activeElement?.closest?.('.tw-key.is-active');
      if (focused && (e.key === 'Enter' || e.key === ' ') && !leaving) {
        e.preventDefault();
        if (!e.repeat) { tap(focused); open(focused); }
      }
      return; // every other key stays silent on the homepage
    }

    if (mode === 'typing') {
      if (e.key === 'Tab' || e.key === 'Escape') return;
      if (document.activeElement !== input) input.focus({ preventScroll: true });
      const el = drawnKeyFor(e);
      if (e.repeat) { if (e.key === 'Backspace') clack(); return; }
      if (el) press(el);
      else if (e.key === 'Process' || e.key.length === 1) clack(); // input methods, symbols
    }
  });
  window.addEventListener('keyup', (e) => {
    if (mode === 'typing') release(drawnKeyFor(e));
  });
  input.addEventListener('input', () => { if (mode === 'typing') render(input.value); });

  /* ----- switching modes ----- */
  return {
    setMode(next) {
      mode = next;
      svg.classList.toggle('is-typing', next === 'typing');
      shift = false;
      lock = false;
      if (next === 'typing') {
        render(input.value);
        if (matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });
      } else {
        input.blur();
        if (next === 'questions') render('', { caret: false });
      }
    },
    clearSheet({ quiet = false } = {}) {
      input.value = '';
      lastWidth = 0;
      render('');
      if (!quiet) clack({ heavy: true });
    },
    /** Back from a question: un-feed the paper and wake the keys up. */
    reset() {
      leaving = false;
      svg.classList.remove('is-feeding');
      keyEls.forEach((el) => el.classList.remove('is-pressed'));
      if (mode === 'questions') render('', { caret: false });
    },
  };
}
