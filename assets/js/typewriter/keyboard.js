/**
 * Draws the round vintage keys, their stems and the space bar, and places
 * an invisible interaction region on every key: the marked keys' regions
 * open questions, the others only wake up in "type your own question". All positions come
 * from layout.js, all key → question assignments from data/keymap.js.
 */
import { computeKeys, SPACE_BAR, STEM_BOTTOM } from './layout.js';
import { C } from './illustration.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function glyph(name, r) {
  const k = r / 21;
  const s = `stroke="${C.ink}" stroke-width="${1.8}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  switch (name) {
    case 'shift':
      return `<path transform="scale(${k})" d="M0 -8 L7 -1 H3 V7 H-3 V-1 H-7 Z" ${s}/>`;
    case 'lock':
      return `<path transform="scale(${k})" d="M0 -9 L7 -2 H3 V4 H-3 V-2 H-7 Z M-4 8 H4" ${s}/>`;
    case 'backspace':
      return `<path transform="scale(${k})" d="M7 0 H-7 M-3 -4.5 L-7 0 L-3 4.5" ${s}/>`;
    case 'margin':
      return `<text class="tw-key-small" y="${r * 0.18}" text-anchor="middle" font-size="${r * 0.5}" fill="${C.ink}">M·R</text>`;
    default:
      return '';
  }
}

function legend(key) {
  const r = key.r;
  if (key.kind === 'function') return glyph(key.glyph, r);
  if (key.shift) {
    return `<text class="tw-key-legend" y="${-r * 0.12}" text-anchor="middle" font-size="${r * 0.5}" fill="${C.ink}">${esc(key.shift)}</text>
            <text class="tw-key-legend" y="${r * 0.48}" text-anchor="middle" font-size="${r * 0.62}" fill="${C.ink}">${esc(key.label)}</text>`;
  }
  return `<text class="tw-key-legend" y="${r * 0.33}" text-anchor="middle" font-size="${r * 0.95}" fill="${C.ink}">${esc(key.label)}</text>`;
}

function keyMarkup(key, active, label) {
  const { r } = key;
  const cap = r * 0.8;
  const hit = {
    r: active?.hit?.r ?? Math.min(key.pitch / 2, 30),
    dx: active?.hit?.dx ?? 0,
    dy: active?.hit?.dy ?? 0,
  };

  const attrs = active
    ? `class="tw-key is-active" tabindex="-1" role="link" aria-label="${esc(label)}"`
    : 'class="tw-key" aria-hidden="true"';

  return `
  <g ${attrs} data-key="${esc(key.id)}" transform="translate(${key.x} ${key.y})">
    <g class="tw-key-motion">
      <ellipse class="tw-key-shadow" cx="1.5" cy="${r * 0.62}" rx="${r * 0.95}" ry="${r * 0.42}" fill="${C.ink}"/>
      <g class="tw-key-body" filter="url(#f-key)">
        <circle r="${r}" fill="${C.ink}"/>
        <path d="M${-r * 0.78} ${-r * 0.5} A${r * 0.92} ${r * 0.92} 0 0 1 ${r * 0.35} ${-r * 0.86}" stroke="${C.metal}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.8"/>
        <circle r="${cap}" fill="${C.creamShade}"/>
        <circle class="tw-key-cap" cx="${-r * 0.05}" cy="${-r * 0.07}" r="${cap * 0.9}" fill="${C.cream}"/>
        ${legend(key)}
      </g>
      ${active ? `<circle class="tw-key-halo" r="${r + 5.5}"/><circle class="tw-key-outline" r="${r + 2.2}" filter="url(#f-ink)"/>` : ''}
    </g>
    <circle class="tw-key-hit" cx="${hit.dx}" cy="${hit.dy}" r="${hit.r}"/>
  </g>`;
}

function stemMarkup(key) {
  const top = key.y + key.r * 0.4;
  const slant = (key.x - 500) * 0.03; // stems lean gently outwards toward the base
  const d = `M${key.x.toFixed(1)} ${top.toFixed(1)} L${(key.x + slant).toFixed(1)} ${STEM_BOTTOM}`;
  return `<path d="${d}" stroke="${C.ink}" stroke-width="5.2"/><path d="${d}" stroke="${C.metal}" stroke-width="2.4"/>`;
}

function spaceBarMarkup() {
  const { x, y, w, h } = SPACE_BAR;
  return `
  <g class="tw-key tw-space" data-key="SPACE" aria-hidden="true">
    <g class="tw-key-motion">
      <g filter="url(#f-key)">
        <rect x="${x + 2}" y="${y + 5}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.ink}" opacity="0.35"/>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.ink}"/>
        <rect x="${x + 4}" y="${y + 3}" width="${w - 8}" height="${h - 7}" rx="${(h - 7) / 2}" fill="${C.cream}"/>
      </g>
    </g>
    <rect class="tw-key-hit" x="${x - 4}" y="${y - 6}" width="${w + 8}" height="${h + 12}" rx="${(h + 12) / 2}"/>
  </g>`;
}

/**
 * Render keys into the SVG.
 * @returns {Map<string, SVGGElement>} key ID → key element
 */
export function renderKeyboard(svg, { activeKeys, labelFor }) {
  const keys = computeKeys();
  const stems = keys.map(stemMarkup).join('');
  const { x, y, w } = SPACE_BAR;
  const arms = [[x + 14, x - 12], [x + w - 14, x + w + 12]]
    .map(([a, b]) => `M${a} ${y + 10} L${b} ${STEM_BOTTOM}`).join(' ');

  svg.querySelector('#tw-stems').innerHTML = `
    <g filter="url(#f-ink)" fill="none" stroke-linecap="round">
      ${stems}
      <path d="${arms}" stroke="${C.ink}" stroke-width="5.2"/><path d="${arms}" stroke="${C.metal}" stroke-width="2.4"/>
    </g>`;

  // Back rows first so nearer keys overlap the stems of farther ones.
  const markup = keys
    .sort((a, b) => a.row - b.row)
    .map((k) => {
      const active = activeKeys[k.id];
      const label = active ? labelFor(k.id) : '';
      return keyMarkup(k, active, label);
    })
    .join('');
  svg.querySelector('#tw-keys').innerHTML = spaceBarMarkup() + markup;

  const map = new Map();
  svg.querySelectorAll('.tw-key').forEach((el) => map.set(el.dataset.key, el));
  return map;
}

/** Update accessible labels after a language switch. */
export function relabelKeys(keyEls, { activeKeys, labelFor }) {
  for (const [id, el] of keyEls) {
    if (activeKeys[id]) el.setAttribute('aria-label', labelFor(id));
  }
}

/** Unlock (or lock) the marked keys: outlines appear and they join the tab order. */
export function setKeysReady(svg, keyEls, ready) {
  svg.classList.toggle('is-ready', ready);
  for (const el of keyEls.values()) {
    if (el.classList.contains('is-active')) el.setAttribute('tabindex', ready ? '0' : '-1');
  }
}
