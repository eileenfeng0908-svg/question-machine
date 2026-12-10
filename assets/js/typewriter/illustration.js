/**
 * The static, hand-painted parts of the typewriter: body, carriage, paper,
 * ribbon spools and typebar basket. Everything is plain SVG run through a
 * few filters that imitate watercolour on paper — a wobbly ink line,
 * pigment that pools and blooms, darkened wash edges and paper grain — and
 * each wash is laid slightly off its outline, as a painter's would be.
 */

/** Palette — from the colour reference (River Pine, Coffee, Maroon, Creme, Clay Dust…). */
export const C = {
  body: '#4A5D42',      // deep, muted forest green
  bodyLight: '#6B8262',
  bodyDark: '#33432F',
  recess: '#28332A',
  ink: '#211D15',
  inkSoft: '#2C291D',
  metal: '#8C866A',
  metalLight: '#B4AD8E',
  cream: '#EDE3C8',     // between Creme and paper
  creamShade: '#CDBD96',
  paper: '#FBF6E9',
  basket: '#E3D5B1',
  maroon: '#5E2A25',    // Maroon
  clay: '#C0AA8A',      // Clay Dust
  coffee: '#371E13',    // Coffee
};

export function filterDefs() {
  return `
  <defs>
    <!-- Ink: slightly trembling line with a little bleed -->
    <filter id="f-ink" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.3" result="b"/>
      <feComponentTransfer in="b"><feFuncA type="table" tableValues="0 0.85 1 1"/></feComponentTransfer>
    </filter>

    <!-- Watercolour wash: warped edge, blooms, pooled pigment, dark rim, grain -->
    <filter id="f-wash" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="2" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="6" xChannelSelector="R" yChannelSelector="G" result="shape"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.009 0.014" numOctaves="4" seed="9" result="bloomN"/>
      <feColorMatrix in="bloomN" type="matrix" values="0 0 0 0 0.68  0 0 0 0 0.74  0 0 0 0 0.56  1.0 0 0 0 -0.5" result="bloom"/>
      <feComposite in="bloom" in2="shape" operator="in" result="bloomIn"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="21" result="poolN"/>
      <feColorMatrix in="poolN" type="matrix" values="0 0 0 0 0.10  0 0 0 0 0.15  0 0 0 0 0.08  0 1.1 0 0 -0.52" result="pool"/>
      <feComposite in="pool" in2="shape" operator="in" result="poolIn"/>
      <feMorphology in="shape" operator="erode" radius="1.8" result="er"/>
      <feComposite in="shape" in2="er" operator="out" result="edge"/>
      <feGaussianBlur in="edge" stdDeviation="0.9" result="edgeB"/>
      <feColorMatrix in="edgeB" type="matrix" values="0.6 0 0 0 0  0 0.6 0 0 0  0 0 0.6 0 0  0 0 0 0.75 0" result="edgeD"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="5" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.10  0 0 0 0 0.06  0.9 0 0 0 -0.4" result="grain"/>
      <feComposite in="grain" in2="shape" operator="in" result="grainIn"/>
      <feMerge>
        <feMergeNode in="shape"/><feMergeNode in="bloomIn"/><feMergeNode in="poolIn"/>
        <feMergeNode in="edgeD"/><feMergeNode in="grainIn"/>
      </feMerge>
    </filter>

    <!-- Softer wash for the paper sheet and ground shadow -->
    <filter id="f-wash-soft" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="13" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="shape"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="31" result="m"/>
      <feColorMatrix in="m" type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.52  0 0 0 0 0.36  0 0.7 0 0 -0.33" result="mot"/>
      <feComposite in="mot" in2="shape" operator="in" result="motIn"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="6" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.15  0.6 0 0 0 -0.27" result="grain"/>
      <feComposite in="grain" in2="shape" operator="in" result="grainIn"/>
      <feMerge><feMergeNode in="shape"/><feMergeNode in="motIn"/><feMergeNode in="grainIn"/></feMerge>
    </filter>

    <!-- Keys: a lighter touch, so they stay crisp enough to read -->
    <filter id="f-key" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="17" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="shape"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.15  0 0 0 0 0.12  0 0 0 0 0.07  0.8 0 0 0 -0.36" result="grain"/>
      <feComposite in="grain" in2="shape" operator="in" result="grainIn"/>
      <feMerge><feMergeNode in="shape"/><feMergeNode in="grainIn"/></feMerge>
    </filter>

    <!-- Typed letters: uneven ink from a worn ribbon -->
    <filter id="f-typed" x="-5%" y="-20%" width="110%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="8" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 0 1.55" result="holes"/>
      <feComposite in="SourceGraphic" in2="holes" operator="in" result="worn"/>
      <feGaussianBlur in="worn" stdDeviation="0.15"/>
    </filter>
  </defs>`;
}

/** One painted object: an offset watercolour fill under a wobbly ink line. */
function painted(fills, lines, { wash = 'f-wash', offset = [1.6, 1.2], width = 2.1, cls = '' } = {}) {
  return `<g class="${cls}">
    <g filter="url(#${wash})" transform="translate(${offset[0]} ${offset[1]})">${fills}</g>
    <g filter="url(#f-ink)" fill="none" stroke="${C.ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${lines}</g>
  </g>`;
}

const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, extra = '') => `<path d="${d}" ${extra}/>`;

/* ---------- carriage (behind the paper) ---------- */
function carriage() {
  const knob = (x) => {
    const ridges = Array.from({ length: 7 }, (_, i) => x + 9 + i * 6)
      .map((rx) => `<path d="M${rx} 414 V466" stroke="#5A563F" stroke-width="1.6"/>`).join('');
    return { fill: `<rect x="${x}" y="406" width="52" height="66" rx="12" fill="${C.inkSoft}"/>${ridges}`,
             line: `<rect x="${x}" y="406" width="52" height="66" rx="12"/>` };
  };
  const kl = knob(148);
  const kr = knob(800);
  const lever = 'M206 416 C178 404 146 392 116 381 C98 375 82 382 88 396 C94 408 128 412 156 420 C176 426 192 430 206 432 Z';
  const fills = `
    ${path('M190 398 H810 V416 H190 Z', C.bodyDark)}
    <rect x="204" y="410" width="592" height="56" rx="24" fill="${C.inkSoft}"/>
    <path d="M222 423 Q500 416 778 423" stroke="${C.metal}" stroke-width="4" opacity="0.55" fill="none"/>
    ${kl.fill}${kr.fill}
    <rect x="196" y="424" width="14" height="30" rx="3" fill="${C.metal}"/>
    <rect x="790" y="424" width="14" height="30" rx="3" fill="${C.metal}"/>
    ${path(lever, C.inkSoft)}
    <path d="M804 404 C812 394 820 384 832 374" stroke="${C.inkSoft}" stroke-width="7" stroke-linecap="round" fill="none"/>
    <circle cx="834" cy="372" r="7" fill="${C.inkSoft}"/>
    ${[250, 330, 670, 750].map((x) => `<rect x="${x}" y="393" width="10" height="9" rx="2" fill="${C.metal}"/>`).join('')}`;
  const lines = `
    ${line('M190 398 H810 V416 H190 Z')}
    <rect x="204" y="410" width="592" height="56" rx="24"/>
    ${kl.line}${kr.line}
    <rect x="196" y="424" width="14" height="30" rx="3"/>
    <rect x="790" y="424" width="14" height="30" rx="3"/>
    ${line(lever)}
    <circle cx="212" cy="421" r="7.5" fill="${C.metal}"/>
    <circle cx="834" cy="372" r="7"/>
    ${line('M200 402 H800', 'stroke-width="1" opacity="0.5"')}`;
  return painted(fills, lines, { cls: 'tw-carriage' });
}

/* ---------- paper sheet ---------- */
function paper() {
  const d = 'M321 74 C410 70 590 71 679 68 C680 200 681 330 683 452 L317 454 C318 330 319 200 321 74 Z';
  const fills = `${path(d, C.paper)}
    <path d="M322 74 C410 70 590 71 679 68 L679 82 C590 84 410 83 322 87 Z" fill="${C.creamShade}" opacity="0.35"/>`;
  return `<g class="tw-paper-sheet">${painted(fills, line(d), { wash: 'f-wash-soft', width: 1.3, offset: [1, 0.8] })}</g>`;
}

/* ---------- paper bail & alignment scale (in front of the paper) ---------- */
function bail() {
  const ticks = Array.from({ length: 9 }, (_, i) => `M${482 + i * 4.5} 431 V${i % 2 ? 436 : 439}`).join(' ');
  const fills = `
    <rect x="226" y="430" width="548" height="7" rx="3.5" fill="${C.metal}"/>
    <rect x="404" y="426" width="24" height="14" rx="4" fill="${C.inkSoft}"/>
    <rect x="572" y="426" width="24" height="14" rx="4" fill="${C.inkSoft}"/>
    ${path('M474 425 H526 L521 447 H479 Z', C.cream)}`;
  const lines = `
    <rect x="226" y="430" width="548" height="7" rx="3.5"/>
    <rect x="404" y="426" width="24" height="14" rx="4"/>
    <rect x="572" y="426" width="24" height="14" rx="4"/>
    ${line('M474 425 H526 L521 447 H479 Z')}
    ${line(ticks, 'stroke-width="1"')}`;
  return painted(fills, lines, { width: 1.8 });
}

/* ---------- top deck, typebar basket, ribbon, spools ---------- */
function deck() {
  const deckD = 'M228 470 Q500 462 772 470 L832 636 Q500 646 168 636 Z';
  const cx = 500, cy = 472, rx = 148, ry = 124;
  const bowl = `M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} Z`;

  // Typebars fanning out like the reference: dense radial strokes in a band.
  const bars = [];
  for (let i = 0; i <= 46; i++) {
    const a = (6 + (168 * i) / 46) * (Math.PI / 180);
    const c = Math.cos(a), s = Math.sin(a);
    const j = (i % 3) * 0.015;
    bars.push(`M${(cx + rx * (0.9 - j) * c).toFixed(1)} ${(cy + ry * (0.9 - j) * s).toFixed(1)} L${(cx + rx * 0.5 * c).toFixed(1)} ${(cy + ry * 0.5 * s).toFixed(1)}`);
  }
  const knuckles = [];
  for (let i = 0; i <= 46; i += 2) {
    const a = (6 + (168 * i) / 46) * (Math.PI / 180);
    knuckles.push(`<circle cx="${(cx + rx * 0.91 * Math.cos(a)).toFixed(1)}" cy="${(cy + ry * 0.91 * Math.sin(a)).toFixed(1)}" r="2.2"/>`);
  }
  const segment = `M${cx - rx * 0.46} ${cy + 4} A${rx * 0.46} ${ry * 0.46} 0 0 0 ${cx + rx * 0.46} ${cy + 4}`;

  const spool = (x) => ({
    fill: `<ellipse cx="${x}" cy="552" rx="46" ry="34" fill="${C.bodyDark}"/>
           <ellipse cx="${x}" cy="549" rx="33" ry="23" fill="${C.inkSoft}"/>
           <path d="M${x - 26} 541 A30 20 0 0 1 ${x + 18} 533" stroke="${C.metal}" stroke-width="2" fill="none" opacity="0.6"/>
           <ellipse cx="${x}" cy="549" rx="7" ry="5" fill="${C.metalLight}"/>`,
    line: `<ellipse cx="${x}" cy="552" rx="46" ry="34"/><ellipse cx="${x}" cy="549" rx="33" ry="23"/><ellipse cx="${x}" cy="549" rx="7" ry="5"/>`,
  });
  const sl = spool(262), sr = spool(738);

  const fills = `
    ${path(deckD, C.body)}
    ${path('M236 478 Q500 470 764 478 L759 492 Q500 484 241 492 Z', C.bodyLight, 'opacity="0.7"')}
    ${path('M168 636 L228 470 L246 474 L196 630 Z', C.bodyDark, 'opacity="0.45"')}
    ${path('M832 636 L772 470 L754 474 L804 630 Z', C.bodyDark, 'opacity="0.35"')}
    ${path(bowl, C.basket)}
    ${path(`M${cx - rx * 0.5} ${cy} A${rx * 0.5} ${ry * 0.5} 0 0 0 ${cx + rx * 0.5} ${cy} Z`, C.creamShade, 'opacity="0.55"')}
    ${sl.fill}${sr.fill}`;

  const lines = `
    ${line(deckD)}
    ${line(bowl, 'stroke-width="1.8"')}
    <g stroke-width="1" opacity="0.9">${line(bars.join(' '))}</g>
    <g fill="${C.ink}" stroke="none">${knuckles.join('')}</g>
    ${line(segment, 'stroke-width="6"')}
    ${sl.line}${sr.line}`;

  // Ribbon: two-colour (black over maroon) band from spool to type guide.
  const ribbon = `
    <g filter="url(#f-ink)" fill="none" stroke-linecap="round">
      <path d="M290 530 Q400 500 486 488" stroke="${C.ink}" stroke-width="6"/>
      <path d="M290 534 Q400 504 486 492" stroke="${C.maroon}" stroke-width="2.6"/>
      <path d="M710 530 Q600 500 514 488" stroke="${C.ink}" stroke-width="6"/>
      <path d="M710 534 Q600 504 514 492" stroke="${C.maroon}" stroke-width="2.6"/>
    </g>
    <g filter="url(#f-ink)">
      <rect x="482" y="470" width="36" height="30" rx="7" fill="${C.inkSoft}" stroke="${C.ink}" stroke-width="2"/>
      <circle cx="492" cy="486" r="4.5" fill="${C.cream}"/>
      <circle cx="508" cy="486" r="4.5" fill="${C.cream}"/>
      <path d="M500 470 V458" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>
    </g>`;
  return painted(fills, lines, { cls: 'tw-deck' }) + ribbon;
}

/* ---------- front lip with name plate ---------- */
function lip(plateText) {
  const d = 'M158 632 Q500 645 842 632 L848 664 Q500 677 152 664 Z';
  const fills = `${path(d, C.bodyLight)}
    ${path('M158 632 Q500 645 842 632 L843 639 Q500 652 157 639 Z', C.metalLight, 'opacity="0.45"')}
    <rect x="440" y="645" width="120" height="19" rx="4" fill="${C.cream}"/>`;
  const lines = `${line(d)}<rect x="440" y="645" width="120" height="19" rx="4" stroke-width="1.5"/>`;
  return painted(fills, lines) +
    `<text class="tw-plate" x="500" y="658.5" text-anchor="middle" fill="${C.ink}" filter="url(#f-typed)">${plateText}</text>`;
}

/* ---------- keyboard housing ---------- */
function housing() {
  const recess = 'M174 662 L826 662 L862 994 L138 994 Z';
  const wallL = 'M136 658 L178 658 L146 996 L98 996 Q112 820 136 658 Z';
  const wallR = 'M864 658 L822 658 L854 996 L902 996 Q888 820 864 658 Z';
  const fills = `
    ${path(recess, C.recess)}
    ${path('M174 662 H826 L829 694 Q500 706 171 694 Z', C.ink, 'opacity="0.5"')}
    ${path(wallL, C.body)}${path(wallR, C.body)}
    ${path('M138 664 L150 664 Q124 820 112 994 L102 994 Q114 820 138 664 Z', C.bodyLight, 'opacity="0.7"')}
    ${path('M862 664 L850 664 Q876 820 888 994 L898 994 Q886 820 862 664 Z', C.bodyDark, 'opacity="0.5"')}`;
  const lines = `${line(recess, 'stroke-width="1.4"')}${line(wallL)}${line(wallR)}`;
  return painted(fills, lines, { cls: 'tw-housing' });
}

function base() {
  const d = 'M90 986 L910 986 L914 1022 Q500 1033 86 1022 Z';
  const fills = `${path(d, C.body)}
    ${path('M90 986 L910 986 L911 995 Q500 1001 89 995 Z', C.bodyLight, 'opacity="0.7"')}
    <rect x="104" y="1016" width="68" height="18" rx="7" fill="${C.inkSoft}"/>
    <rect x="828" y="1016" width="68" height="18" rx="7" fill="${C.inkSoft}"/>`;
  const lines = `<rect x="104" y="1016" width="68" height="18" rx="7"/><rect x="828" y="1016" width="68" height="18" rx="7"/>${line(d)}`;
  return painted(fills, lines, { cls: 'tw-base' });
}

function groundShadow() {
  return `<ellipse cx="500" cy="1036" rx="440" ry="22" fill="${C.clay}" opacity="0.55" filter="url(#f-wash-soft)"/>`;
}

/**
 * Build the layered SVG markup. The keyboard layer is left empty here and
 * filled by keyboard.js; the paper text by renderPaper().
 */
export function typewriterMarkup({ plateText }) {
  return `
    ${filterDefs()}
    ${groundShadow()}
    ${carriage()}
    <g class="tw-feed">
      ${paper()}
      <g id="tw-paper-text" filter="url(#f-typed)"></g>
      <g id="tw-paper-line"></g>
    </g>
    ${bail()}
    ${deck()}
    ${lip(plateText)}
    ${housing()}
    <g id="tw-stems"></g>
    ${base()}
    <g id="tw-keys"></g>`;
}

/* ---------- typed text on the sheet ---------- */

// Deterministic jitter so the "typed" look is stable between renders.
function rand(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Text whose characters each strike with slightly different pressure. */
export function typedText(str, { x, y, size, anchor = 'middle', seed = 1, cls = '', spacing = 0, ink = 0.85 }) {
  const r = rand(seed * 7919 + 11);
  const chars = [...str].map((ch) => {
    if (ch === ' ') return ' ';
    const op = (ink + r() * (1 - ink)).toFixed(2);
    const dy = ((r() - 0.5) * 1.1).toFixed(2);
    return `<tspan fill-opacity="${op}" dy="${dy}">${ch.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</tspan><tspan dy="${-dy}"></tspan>`;
  }).join('');
  return `<text class="tw-typed ${cls}" x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" letter-spacing="${spacing}" fill="${C.ink}" xml:space="preserve">${chars}</text>`;
}

/** The maker's name on the front plate, in the page's language. */
export function renderPlate(svg, text) {
  const el = svg.querySelector('.tw-plate');
  if (el) el.textContent = text;
}

export function renderPaper(svg, paperStrings) {
  const g = svg.querySelector('#tw-paper-text');
  const p = paperStrings;
  g.innerHTML = [
    // Laid out to sit in the middle of the visible sheet (y ≈ 74–430).
    typedText(p.number, { x: 500, y: 140, size: 15, seed: 1, spacing: 1.6, cls: 'tw-paper-meta', ink: 0.9 }),
    typedText(p.title, { x: 500, y: 202, size: 36, seed: 2, spacing: 0.2, cls: 'tw-paper-title', ink: 0.92 }),
    typedText(p.subtitle, { x: 500, y: 236, size: 19, seed: 3, cls: 'tw-paper-sub', ink: 0.8 }),
    `<path d="M478 266 H522" stroke="${C.inkSoft}" stroke-width="1" opacity="0.45"/>`,
    ...p.poem.lines.map((l, i) => typedText(l, { x: 500, y: 308 + i * 27, size: 18, seed: 4 + i, cls: 'tw-paper-poem', ink: 0.9 })),
    typedText(`— ${p.poem.by}`, { x: 500, y: 308 + p.poem.lines.length * 27 + 16, size: 14, seed: 9, spacing: 0.4, cls: 'tw-paper-meta', ink: 0.9 }),
  ].join('');
}

/* ---------- desk objects beside the machine (wide screens only) ---------- */

/**
 * Coordinates for the desk SVG: the typewriter's own space, widened by 340
 * units on each side, so both drawings share one scale and one desk line.
 */
export const DESK_VIEWBOX = { x: -280, y: 56, w: 1560, h: 1006 };

const at = (x, y, deg, body) => `<g transform="translate(${x} ${y}) rotate(${deg})">${body}</g>`;
const softShadow = (cx, cy, rx, ry) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${C.clay}" opacity="0.42" filter="url(#f-wash-soft)"/>`;

/** An envelope seen from the back: flap closed with a wax seal. */
function envelopeBack(w, h) {
  const box = `M${-w / 2} ${-h / 2} H${w / 2} V${h / 2} H${-w / 2} Z`;
  const flap = `M${-w / 2} ${-h / 2} L0 ${h * 0.14} L${w / 2} ${-h / 2}`;
  const folds = `M${-w / 2} ${h / 2} L${-w * 0.07} ${h * 0.04} M${w / 2} ${h / 2} L${w * 0.07} ${h * 0.04}`;
  const sealY = h * 0.14;
  const blob = `M-17 ${sealY - 2} C-18 ${sealY - 14} -6 ${sealY - 19} 4 ${sealY - 17} C15 ${sealY - 15} 20 ${sealY - 5} 17 ${sealY + 6}
    C15 ${sealY + 16} 3 ${sealY + 20} -7 ${sealY + 17} C-16 ${sealY + 14} -16 ${sealY + 8} -17 ${sealY - 2} Z`;
  const fills = `${path(box, C.paper)}
    <path d="${flap} Z" fill="${C.creamShade}" opacity="0.45"/>
    ${path(blob, C.maroon)}`;
  const lines = `${line(box)}${line(flap)}${line(folds, 'stroke-width="1.2" opacity="0.6"')}
    ${line(blob, 'stroke-width="1.4"')}
    <circle cx="0" cy="${sealY}" r="9" stroke="${C.cream}" stroke-width="1.3" opacity="0.7"/>`;
  return painted(fills, lines, { wash: 'f-wash-soft', width: 1.6, offset: [1.2, 1] });
}

/** An envelope seen from the front: stamp, postmark and a typed address. */
function envelopeFront(w, h) {
  const box = `M${-w / 2} ${-h / 2} H${w / 2} V${h / 2} H${-w / 2} Z`;
  const sx = w / 2 - 48, sy = -h / 2 + 14;
  const stamp = `M${sx} ${sy} h34 v40 h-34 Z`;
  const fills = `${path(box, C.cream)}${path(stamp, C.bodyLight)}
    <rect x="${sx + 5}" y="${sy + 5}" width="24" height="30" fill="${C.body}" opacity="0.55"/>`;
  const lines = `${line(box)}${line(stamp, 'stroke-width="1.2" stroke-dasharray="2.2 2.2"')}
    <circle cx="${sx - 6}" cy="${sy + 22}" r="15" stroke-width="1" opacity="0.55"/>
    ${line(`M${sx - 26} ${sy + 16} h38 M${sx - 28} ${sy + 22} h40 M${sx - 26} ${sy + 28} h38`, 'stroke-width="0.9" opacity="0.45"')}`;
  const address = [[-30, 2, '22 6 34 6 16'], [-30, 18, '30 6 12 6 28'], [-30, 34, '18 6 40']]
    .map(([x, y, dash]) => `<path d="M${x} ${y} h${dash.split(' ').reduce((a, b) => a + +b, 0)}" stroke="${C.ink}" stroke-width="3.2" stroke-dasharray="${dash} 99" opacity="0.72"/>`).join('');
  return painted(fills, lines, { wash: 'f-wash-soft', width: 1.6, offset: [1.2, 1] }) +
    `<g filter="url(#f-typed)">${address}</g>`;
}

/** A slip of paper with a few typed lines on it. */
function typedSlip(w, h, rows) {
  const box = `M${-w / 2} ${-h / 2} H${w / 2} V${h / 2} H${-w / 2} Z`;
  const text = rows.map((dash, i) => {
    const len = dash.split(' ').reduce((a, b) => a + +b, 0);
    return `<path d="M${-w / 2 + 18} ${-h / 2 + 24 + i * 17} h${len}" stroke="${C.ink}" stroke-width="3" stroke-dasharray="${dash} 99" opacity="0.74"/>`;
  }).join('');
  return painted(path(box, C.paper), line(box), { wash: 'f-wash-soft', width: 1.4, offset: [1, 0.8] }) +
    `<g filter="url(#f-typed)">${text}</g>`;
}

/** A pencil, lying flat. */
function pencil() {
  const body = 'M-104 -7 H78 V7 H-104 Z';
  const ferrule = 'M-120 -7.5 H-104 V7.5 H-120 Z';
  const eraser = 'M-133 -7 C-137 -7 -138 -4 -138 0 C-138 4 -137 7 -133 7 H-120 V-7 Z';
  const wood = 'M78 -7 L110 -1.6 L110 1.6 L78 7 Z';
  const lead = 'M104 -2.6 L116 0 L104 2.6 Z';
  const fills = `${path(body, C.bodyLight)}${path(ferrule, C.metalLight)}${path(eraser, '#B9776B')}${path(wood, C.basket)}${path(lead, C.ink)}
    <path d="M-104 -1 H78" stroke="${C.body}" stroke-width="2" opacity="0.6"/>`;
  const lines = `${line(body)}${line(ferrule)}${line('M-113 -7.5 V7.5', 'stroke-width="1"')}${line(eraser)}${line(wood)}`;
  return painted(fills, lines, { width: 1.5, offset: [1, 0.8] });
}

export function deskMarkup() {
  return `
    ${softShadow(-112, 1034, 150, 18)}
    ${at(-122, 968, -9, envelopeFront(236, 148))}
    ${at(-96, 996, 6, envelopeBack(224, 140))}
    ${softShadow(1108, 1036, 150, 16)}
    ${at(1104, 962, 8, typedSlip(188, 96, ['26 6 40 6 18 6 30', '14 6 36 6 22', '32 6 20 6 12']))}
    ${at(1122, 1004, -4, typedSlip(204, 82, ['20 6 30 6 44', '38 6 16 6 26 6 14']))}
    ${at(1098, 1036, -11, pencil())}`;
}
