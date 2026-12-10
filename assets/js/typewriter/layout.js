/**
 * Typewriter geometry, in SVG user units.
 *
 * The whole illustration lives in one SVG coordinate space (VIEWBOX). Keys,
 * their stems and their interaction regions are all generated from the rows
 * below, so they stay aligned at any rendered size.
 */
export const VIEWBOX = { x: 60, y: 30, w: 880, h: 1045 };

/** Small legend printed above the main legend on the number row. */
export const SHIFT_LEGENDS = {
  1: '!', 2: '"', 3: '#', 4: '$', 5: '%', 6: '_', 7: '&', 8: '\'', 9: '(', 0: ')', '-': '*',
};

/**
 * Keyboard rows, back (top) to front (bottom). Front rows sit lower and are
 * drawn a touch larger, for a gentle top-down perspective.
 *   y      – centre line of the row
 *   r      – key radius
 *   pitch  – centre-to-centre spacing
 *   center – x of the middle of the row's main keys
 *   keys   – space-separated legends (also the key IDs)
 *   before / after – function keys at the row ends; gap is in pitches
 */
export const ROWS = [
  {
    y: 712, r: 19, pitch: 50, center: 488,
    keys: '1 2 3 4 5 6 7 8 9 0 -',
    after: [{ id: 'MARGIN', glyph: 'margin', gap: 1.15 }],
  },
  {
    y: 778, r: 20, pitch: 52, center: 494,
    keys: 'Q W E R T Y U I O P ½',
    after: [{ id: 'BACKSPACE', glyph: 'backspace', gap: 1.05 }],
  },
  {
    y: 844, r: 21, pitch: 54, center: 510,
    keys: 'A S D F G H J K L ; :',
    before: [{ id: 'LOCK', glyph: 'lock', gap: 1.05 }],
  },
  {
    y: 910, r: 22, pitch: 56, center: 500,
    keys: 'Z X C V B N M , . ?',
    before: [{ id: 'SHIFT_L', glyph: 'shift', gap: 1.12 }],
    after: [{ id: 'SHIFT_R', glyph: 'shift', gap: 1.12 }],
  },
];

export const SPACE_BAR = { x: 300, y: 952, w: 400, h: 16 };

/** Where the stems disappear into the base of the machine. */
export const STEM_BOTTOM = 992;

/** Expand ROWS into a flat list of positioned keys. */
export function computeKeys(rows = ROWS) {
  const keys = [];
  rows.forEach((row, rowIndex) => {
    const legends = row.keys.split(' ');
    const first = row.center - ((legends.length - 1) / 2) * row.pitch;
    const last = first + (legends.length - 1) * row.pitch;

    let x = first;
    (row.before ?? []).forEach((k) => {
      x -= row.pitch * k.gap;
      keys.push({ ...k, kind: 'function', row: rowIndex, x, y: row.y, r: row.r, pitch: row.pitch });
    });

    legends.forEach((label, i) => {
      keys.push({
        id: label, label, kind: 'char', shift: SHIFT_LEGENDS[label],
        row: rowIndex, x: first + i * row.pitch, y: row.y, r: row.r, pitch: row.pitch,
      });
    });

    x = last;
    (row.after ?? []).forEach((k) => {
      x += row.pitch * k.gap;
      keys.push({ ...k, kind: 'function', row: rowIndex, x, y: row.y, r: row.r, pitch: row.pitch });
    });
  });
  return keys;
}
