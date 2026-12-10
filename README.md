# Human, Perhaps · 人乎？ — a digital Chinese Room

Homepage for an interactive Q&A art installation and research project, after
Roald Dahl’s *The Great Automatic Grammatizator* and John Searle’s Chinese Room
argument. A hand-painted vintage typewriter sits at the centre of the page; its
marked keys (thin white outline) are the navigation — press one to uncover a
question.

Plain HTML, CSS and ES modules. No build step, no dependencies.

## Run locally

ES modules need to be served over http (opening the file directly won’t work):

```bash
python3 -m http.server 5178
```

Then open <http://localhost:5178>. Add `?debug` to the URL to show every key’s
interaction region in red.

Deploys as-is to any static host (Vercel, GitHub Pages, Netlify).

## Project structure

```
index.html                     homepage
question.html                  question page (placeholder for this stage)
data/
  questions.js                 question bank — bilingual text per question ID
  keymap.js                    which key opens which question (+ hit-region tuning)
assets/
  css/main.css                 all styles
  js/
    main.js                    homepage bootstrap
    question.js                question page
    i18n.js                    English / 中文 strings and language switch
    sound.js                   synthesised mechanical key sound (Web Audio)
    typewriter/
      layout.js                keyboard geometry: rows, key sizes, spacing
      illustration.js          the painted body, paper, carriage + watercolour filters
      keyboard.js              round keys, stems, interaction regions
      interaction.js           press / release, typing on the sheet, opening a question
```

## Common edits

**Change which keys are active, or what they open** — `data/keymap.js`:

```js
export const ACTIVE_KEYS = {
  W: { question: 'q01' },
  K: { question: 'q07', hit: { r: 30, dy: 2 } }, // optional hit-region tuning
};
```

Any legend printed on a key works as an ID (`'A'`–`'Z'`, `'0'`–`'9'`, `';'`, `'?'`…).

**Edit or add questions** — `data/questions.js`. Each entry has `en` and `zh` text;
the ID is what appears in the URL (`question.html?q=q07`).

**Rename the project / change the text on the paper** — `assets/js/i18n.js`
(`paper`, `docTitle`, `plate`, `colophon`).

**Move or resize keys** — `assets/js/typewriter/layout.js`. Keys, stems and
interaction regions are all generated from the same numbers inside one SVG
coordinate system, so they stay aligned at every screen size.

## Interaction

- Marked keys respond to hover, sink when pressed with a short mechanical clack,
  type their letter onto the sheet, feed the paper up and open their question.
- Typing on a physical keyboard presses the matching keys and types onto the sheet.
- Tab moves between marked keys; Enter or Space opens the focused one.
- Respects `prefers-reduced-motion`.

## Not yet built

Audio recording, transcription, cloud storage and the research database.

## Palette

Forest green `#4A5D42` (typewriter body, with `#6B8262` / `#33432F` washes), Coffee `#371E13`, Maroon `#5E2A25`,
Creme `#E1D3A9`, Clay Dust `#C0AA8A`, on a warm paper ground `#F1E5CB`.
