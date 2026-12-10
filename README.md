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
interaction region in red. That serves only the static site: answering shows a
“not open right now” note, because there is no `/api` behind it.

To try the whole answering flow locally, with **no real data and no keys**:

```bash
node tests/dev-server.js
```

Open <http://localhost:5179>. It runs the real `/api` handlers against an
in-memory stand-in for Supabase and QuickRouter. <http://localhost:5179/mock> shows
what was stored; `/mock?mode=fail-transcribe`, `/mock?mode=refuse` and
`/mock?mode=ok` change how the stand-in behaves. The archive is at `/admin/`
with the password `dev`.

Tests (synthetic data, same stand-in): `npm test`.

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
    main.js                    router: home, question, own question, kept; language
    deck.js                    chosen age + shuffled question deck
    question-view.js           the question typed out on a sheet, listen button
    answer.js                  speak / write an answer or a question: record, transcript, review, send
    recorder.js                MediaRecorder wrapper + ink-line waveform
    participant.js             consent sheet and the visit's pseudonymous ID
    api.js                     calls to /api and the signed upload
    store.js                   visit log (which questions were dealt)
    i18n.js                    English / 中文 strings and language switch
    sound.js                   synthesised key clack and bell (Web Audio)
    typewriter/
      layout.js                keyboard geometry: rows, key sizes, spacing
      illustration.js          the painted body, paper, carriage + watercolour filters
      keyboard.js              round keys, stems, interaction regions
      interaction.js           the three modes: marked keys, typing your own question, still
  data/consent.js              consent text (EN / 中文) and its version
audio/questions/{en,zh}/       optional pre-recorded questions, e.g. audio/questions/en/q05.mp3
api/                           Vercel functions (server side; secrets live only here)
  participant.js               records consent
  recording.js                 signed upload URL, transcription, discard
  submit.js                    saves an answer or a participant's question
  admin.js                     researcher sign-in, data, export, audio, delete
  cron.js                      daily clean-up and retention
  health.js                    what is configured (no secrets)
  _lib/                        Supabase, transcription, validation helpers
admin/                         the researcher archive (password protected)
supabase/migrations/           SQL, run in order in the Supabase SQL Editor
tests/                         API tests, mock backend, local dev server
```

The speaker button on a question only appears when a matching file exists in
`audio/questions/en/` or `audio/questions/zh/` (named by question ID, `.mp3`).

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

## Research data

**Consent first.** Nothing is recorded or sent until a visitor agrees on the
consent sheet (`data/consent.js`, both languages). Agreeing creates a random
participant ID for the browser tab; no names or emails are asked for. The
first 8 characters are shown as a “visit code” so a participant can ask for
their data to be deleted. If you change the consent text, change
`CONSENT_VERSION` too, so each record says which text was agreed to.

**Where things go** (all private; the website cannot read any of it):

| Table / bucket | What |
|---|---|
| `participants` | ID, age group, interface language, consent version and time |
| `responses` | answers: question ID and exact text, method, languages, written text or audio path, original machine transcript, corrected transcript, status, duration |
| `participant_questions` | visitors’ own questions, written or spoken, same fields; never answered by AI |
| `audio_files` | one row per recording: type, size, transcription status, attempts, errors |
| `recordings` bucket | audio, at `{participant_id}/{record_id}.{webm,m4a,ogg,…}` in the browser’s own format |
| `dealt_questions` | visit log: which questions were dealt (after consent only) |
| `typed_questions` | legacy table from before; no longer written to |

Audio goes straight from the browser to storage through a one-time signed
upload URL. Transcription runs on the server, through QuickRouter’s audio transcription
endpoint (`/v1/audio/transcriptions`, model `gpt-4o-mini-transcribe`,
told to write exactly what was said and never translate). The machine
transcript is kept unchanged next to the participant’s correction. If
transcription fails, the participant can retry or send the recording anyway;
the researcher can retry later from the archive. Answers are never translated
or rewritten.

Every record ID is made in the browser, so a resent answer is stored once.
The server checks sizes (25 MB, 10 minutes, 20,000 characters), types and
ownership, and limits how fast one visitor or address can send.

**Archive:** `/admin/` (password from `ADMIN_PASSWORD`). Filter by question,
group, languages, method and transcription status; play or download audio;
retry transcriptions; export CSV (opens in Excel with Chinese intact) or JSON;
look up a visit code and delete everything for that participant.

**Retention:** a daily job removes recordings that were never submitted
(after 24 h). Set `RETENTION_DAYS` to delete all participant data older than
that many days; leave it unset to keep data until you delete it.

## Setting it up

1. **Supabase → SQL Editor:** run `supabase/migrations/002_research_data.sql`
   (001 is already applied). It only adds tables, the private `recordings`
   bucket and a column; it changes no existing rows. Safe to run twice.
2. **Supabase → Project Settings → API Keys:** copy a *secret* key
   (`sb_secret_…`). Never put it in the website’s code or in git.
3. **QuickRouter:** create an API token whose group can use
   `gpt-4o-mini-transcribe` (speech-to-text).
4. **Vercel → question-machine → Settings → Environment Variables**
   (Production), add — see `.env.example`:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | `https://nduktxlgufjrexsdntgj.supabase.co` |
   | `SUPABASE_SECRET_KEY` | the secret key from step 2 |
   | `QUICKROUTER_API_KEY` | the token from step 3 |
   | `QUICKROUTER_BASE_URL` | `https://api.quickrouter.ai` (with or without `/v1`) |
   | `ADMIN_PASSWORD` | a long password for the archive |
   | `ADMIN_SESSION_SECRET` | any random text, 32+ characters |
   | `CRON_SECRET` | any random text, 16+ characters |
   | `TRANSCRIPTION_MODEL` | `gpt-4o-mini-transcribe` |
   | `RETENTION_DAYS` | optional, e.g. `365` |

5. **Redeploy** (Deployments → ⋯ → Redeploy), then open
   `https://question-machine.vercel.app/api/health`: all three values should
   be `true`.

Until then the site works as before, and choosing to answer shows a quiet
“not open right now” note instead of collecting anything.

## Palette

Forest green `#4A5D42` (typewriter body, with `#6B8262` / `#33432F` washes), Coffee `#371E13`, Maroon `#5E2A25`,
Creme `#E1D3A9`, Clay Dust `#C0AA8A`, on a warm paper ground `#F1E5CB`.
