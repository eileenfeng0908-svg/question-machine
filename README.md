# Human, Perhaps · 人乎？ — a digital Chinese Room

Homepage for an interactive Q&A art installation and research project, after
Roald Dahl’s *The Great Automatic Grammatizator* and John Searle’s Chinese Room
argument. A hand-painted vintage typewriter sits at the centre of the page; its
marked keys (thin white outline) are the navigation — choose your age, then
press one to uncover a question.

Plain HTML, CSS and ES modules. No build step, no dependencies.

## Run locally

ES modules need to be served over http (opening the file directly won’t work):

```bash
python3 -m http.server 5178
```

Then open <http://localhost:5178>. Add `?debug` to the URL to show every key’s
interaction region in red.

Deploys as-is to any static host (Vercel, GitHub Pages, Netlify).

## How it works

1. The visitor chooses an age group beneath the typewriter: **3–7**, **8–13** or **14+**.
2. The marked keys (H-U-M-A-N) then appear with a thin white outline.
3. Each press deals the next question from a shuffled deck for that age group:
   no key is tied to a question, and nothing repeats until the deck is used up.
   The age and deck last for the visit (sessionStorage); "change" picks a new age.
4. The question opens on the same page (`?q=q04&key=H&age=14%2B`) and types
   itself out letter by letter, with a clack for each letter and a bell at the end.
   The browser's back button returns to the typewriter.
5. Or the visitor chooses **type your own question**: every key then works, from
   their own keyboard (Chinese input methods and phone keyboards included) or by
   tapping the drawn keys, and the paper feeds up line by line.

The page is in one language at a time (English by default, or Chinese):
every text, question and the name on the typewriter's plate follow the switch.

| Age group | Question levels |
|---|---|
| 3–7 | Kindergarten |
| 8–13 | Primary |
| 14+ | General + Experiment |

## Project structure

```
index.html                     homepage
question.html                  redirects old question links to the homepage
data/
  questions.js                 question bank — level + text per question ID
  ages.js                      age groups and which levels each one draws from
  keymap.js                    which keys are marked (+ hit-region tuning)
assets/
  css/main.css                 all styles
  js/
    main.js                    homepage bootstrap: age step, keys, language
    deck.js                    chosen age + shuffled question deck
    question-view.js           the question, typed out on a sheet (placeholder for this stage)
    i18n.js                    English / 中文 strings and language switch
    sound.js                   synthesised key clack and bell (Web Audio)
    typewriter/
      layout.js                keyboard geometry: rows, key sizes, spacing
      illustration.js          the painted body, paper, carriage + watercolour filters
      keyboard.js              round keys, stems, interaction regions
      interaction.js           the three modes: marked keys, typing your own question, still
```

## Common edits

**Edit or add questions** — `data/questions.js`. Each entry has a `level` and
`en` and `zh` text. The ID is what appears in the URL (`?q=q04`).

**Change the age groups or what they see** — `data/ages.js`:

```js
{ id: '14+', label: '14+', levels: ['general', 'experiment'] },
```

**Change which keys are marked** — `data/keymap.js`:

```js
export const MARKED_KEYS = {
  H: {},
  M: { hit: { r: 30, dy: 2 } }, // optional hit-region tuning
};
```

Any legend printed on a key works as an ID (`'A'`–`'Z'`, `'0'`–`'9'`, `';'`, `'?'`…).

**Rename the project / change the text on the paper** — `assets/js/i18n.js`
(`paper`, `docTitle`, `plate`, `colophon`).

**Move or resize keys** — `assets/js/typewriter/layout.js`. Keys, stems and
interaction regions are all generated from the same numbers inside one SVG
coordinate system, so they stay aligned at every screen size.

## Interaction

- Marked keys respond to hover, sink when pressed with a short mechanical clack,
  type their letter onto the sheet, feed the paper up and open a question.
- On the homepage nothing else makes a sound: only choosing a question clacks.
- In "type your own question", every key types; the bell rings near the right
  margin, M·R (or Return) starts a new line, Shift and Lock work on the drawn keys,
  and Esc goes back.
- Tab moves between marked keys; Enter or Space opens the focused one.
- Respects `prefers-reduced-motion`.

## Saving (Supabase)

The site saves to the Supabase project set in `data/supabase.js` (URL and
publishable key; never a secret key) through `assets/js/store.js`:

| Table | One row when… |
|---|---|
| `dealt_questions` | a marked key deals a question (question ID, age group, key, language) |
| `typed_questions` | a visitor presses **done** in "type your own question" (text, age group, language) |

Every row carries a random `session_id` for the visit. The tables and their
rules are in `supabase/schema.sql` (run it in the SQL Editor): the website can
only add rows, never read, change or delete them. Read the data in the
dashboard's Table Editor.

## Not yet built

Audio recording, transcription, cloud storage and the research database.

## Palette

Forest green `#4A5D42` (typewriter body, with `#6B8262` / `#33432F` washes), Coffee `#371E13`, Maroon `#5E2A25`,
Creme `#E1D3A9`, Clay Dust `#C0AA8A`, on a warm paper ground `#F1E5CB`.
