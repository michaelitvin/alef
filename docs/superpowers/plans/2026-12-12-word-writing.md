# Spell Quest Whole-Word Writing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the approved design `docs/superpowers/specs/2026-12-08-word-writing-design.md` (the parent approved it on
2026-12-12): a new Spell Quest screen `write`, in both courses, where the child writes a whole short word, one letter per
slot, in three steps per word (copy, flash, dictation) that adapt per word; the four new Hebrew picture words for ם and ך;
the new voice lines; the parent's table; the home station and the gallery; and the move of English whole words (the
spell book's written mode, the drawing's whole words) into this screen.

**Architecture:** Pure rules first (ADR 0005). `logic/write.ts` holds the step rule, the word result, the picker and the
Hebrew pool; `english/logic/write.ts` the English pool. `logic/drawLayout.ts` gets `writeLayout` (a row of slots in either
direction, the model row, the script badge). `policies/write.ts` is a new pure policy `stepWrite` on the row rules of
`policies/latinRow.ts` (renamed `letterRow.ts` in Task 13) and reuses the drawing's types, timings and checker; it never
changes `stepDraw`. The course seam gets `writeWords`; the controller gets `runWriteVisit` beside `runDrawRound`; the
screen is `components/screens/WordWrite.tsx`. A production flag `WORD_WRITE_AVAILABLE` (as `HEBREW_SPELL_AVAILABLE`)
hides the screen until its voice lines pass review.

**Tech Stack:** TypeScript, React 19, Zustand persist, SVG screens, Vitest + Testing Library, ESLint, dependency-cruiser,
knip. Assets: the host-local ElevenLabs and Gemini pipelines (`asset-sources/spellquest/tower/README.md`), the review kit
(`tools/review/`).

**Spec:** `docs/superpowers/specs/2026-12-08-word-writing-design.md`. Every implementer reads the spec sections its task
names, `CLAUDE.md`, `src/spellquest/README.md`, and the rules files that `CLAUDE.md` lists for its kind of task
(`docs/minigame-rules/`). Related: `docs/superpowers/specs/2026-12-07-dec-tuning-design.md` (built in parallel on this
branch), ADR 0004, 0005, 0007, 0008.

## Global Constraints

- Branch `feature/dec-tuning`. Each implementer works in its own worktree (`isolation: "worktree"`) branched from the
  current `feature/dec-tuning`, and merges `feature/dec-tuning` into its branch before it starts and before it hands
  back. The orchestrator merges each finished task into `feature/dec-tuning`. No push.
- Node is not on a non-interactive PATH: start each shell with the PATH line of the user's global instructions.
- While you work: `npx vitest related --run <changed files>` and `npx tsc --noEmit`. Before you hand back:
  `npm run check` (type check, lint, depcruise, knip) and `npx vitest run --changed feature/dec-tuning`. A test that times
  out under load: run its file alone before you call it failed. A `*.test.ts` that needs the DOM (or imports a store that
  reads `localStorage`) starts with `// @vitest-environment jsdom`.
- One task ≤ about 40 tool calls. If a task grows past it, stop at a green commit and report what is left.
- The repository is public: no host names, machine paths, URLs, ports or keys in any file or commit message. Write
  host-local things as `<scratch>` or "the host-local pipeline".
- Commit after each task, messages `Word writing: …`, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. git is 2.25: multi-line messages through `git commit -F <file>`.
- Do not edit `src/spellquest/policies/draw.ts` or `src/spellquest/logic/draw.ts` (the December tuning's task B2 changes
  them). Importing their existing exports (`DRAW_TRIES`, `SETTLE_MS`, `WRONG_MS`, `RING_MS`, `DRAW_IDLE_MS`, `DrawLine`,
  `Wait`, `TrackRequest`, `RunPatch`, `drawFeature`, `bare`) is fine. Only Task 13 edits `policies/draw.ts` (one import
  line), after B2 has merged.
- The drawing's behaviour and its tests do not change (spec *How it is built*). The Hebrew drawing and B2 do not change.
- Telemetry (ADR 0007): every `track(` call names its event as a string literal; `src/shared/__fixtures__/telemetry/generate.ts`
  has every event name.
- The child screen shows no text except the learning content: the model word, the slots' letters, his ink, and the badge's
  sample letter (spec *Anti-goals*). Parent-area text is English (it may show Hebrew and Latin words).
- Every number of the spec is a named, exported constant with a test that pins it: `WRITE_VISIT = 3`,
  `WRITE_SESSION = 4`, `CLEAN_TO_STEP = 2` (3 only if Task 2's simulation says so), `REST_GAPS = [3, 8, 20]`,
  `MAX_IN_PROGRESS = 2`, `FLASH_MS = 2000`, `FADE_MS = 300`, `HINT_FLASH_MS = 2000`, `WRITE_GLOW_MS = 16000`, the idle
  time `DRAW_IDLE_MS` (8000), `DRAW_TRIES` (3), `MIN_SLOT_PX = 56`, Hebrew word length 2–4, English 3–4 (stage 2–3) and up
  to 7 (spell-book words from stage 4).
- Lines: no "!", no "…", no "עוֹד" or "קְצָת"; a feminine take for every Hebrew line that addresses the child; stability 0.5,
  tag `warmly` (spec *Voice lines*). Words: stability 1, no tag, text `"<word>."` (as `w-dog`).
- Models: Sonnet implements (the project default). The orchestrator may give Task 6b and Task 10 to Opus if Sonnet stalls
  (CLAUDE.md: Opus for a large engine refactor). Reviews and Task 18 are Opus.

## Plan decisions (where the spec leaves the builder a choice, or is silent)

1. **The model is drawn from the stroke data in both courses and both scripts** (spec: "or all print letters, if that is
   simpler"; English "may" use the font). One code path; the model never differs from what the checker accepts. The
   badge's א is drawn the same way.
2. **`WriteRec` gets two optional fields** that the spec's rules need but its type lacks: `rests?: number` (how many rest
   gaps a known word has passed: picks 3, then 8, then 20) and `last?: number` (the write visit of its last write: "those
   he met longest ago first").
3. **Visit order:** in-progress words, then new words (both are copy or flash), then the dictation or review word (spec
   *One visit*: "copy and flash words first, the dictation or review word after them").
4. **"Not the word of the drawing visit just before":** every word of the last drawing visit of this cycle is avoided.
5. **The badge and the model glow for the whole line** that names them (`write-print`, `write-hand`, `demo-write`), not
   from the named word on: the script word is the last word of its line, and no line has word timings today.
6. **English dictation's stage pass** records `course.rounds.features(asked, 'write')` (the spec says `'draw'` because the
   drawing did it; on this screen the screen feature is `sc:write`).
7. **English magic-e words** (cake, from stage 4) keep the spell book's written rule: one slot per box letter (c, a, k)
   and the faint printed tail `e` after the slots (`WriteItem.tail`).
8. **The English `write-long` gallery entry** is the 7-letter `jumping` (the spell book's written fixture moves here and
   is the layout's fit case); the spec's *Gallery* says `duck`, its *What moves* says the fixture: the fit case wins.
9. **English drawing whole words where the screen is not available:** they stay behind `WORD_WRITE_AVAILABLE` (spec:
   "no build loses them"), so `wordItem`, `wholeWords`, `WORD_FROM`, `WORD_SHARE` and the whole-word cues in
   `latinRound` are gated, not deleted. Delete them in the release that sets `WORD_WRITE_RELEASED`.
10. **Records per word** (`recordAnswer`): `ww:<id>:<script>` (right when clean, miss when messy, `helped` when helped);
    `sc:write` (miss unless clean, no helped flag); `dr:<letter>:<script>` per letter in flash or dictation without a hint
    (miss when the letter had ≥ 2 wrong strokes or a hand stroke); English at the dictation step (or a review) one more
    record with `asked` and `newStage` (Plan decision 6). Never `w:<id>` on Hebrew (it would move the doors' picks).
11. **The new Hebrew words are a `WriteWord` list, not `Word`s** (`Word.first` needs a `MarkId`; כְּרִיךְ starts with a
    sheva, which is none). So `drawWords`, `wordLinkFor` and the doors can never pick them.

## Review Focus

1. **A correct, wobbly letter at the slot's edge** (stroke drawn partly over the next slot): it is judged in the glowing
   slot, never failed for its place. Test in Task 6a (`inBox` is not a fail condition; the stroke goes to the glowing
   slot's checker).
2. **A pause mid-word, a pause during the flash, or a pause while the hint's hand draws:** the same word restarts from its
   first slot, with the model as its step says, and no second step change or record. Test in Task 10.
3. **A word whose picture or voice is missing** (the new ם ך words before they ship; an English word without a clip):
   never in the pool; the visit has fewer words or ends at once, never a silent or empty board. Tests in Task 2, 3, 10.
4. **Drawing switched off in the parent area during a run, or the production build:** `write` leaves the cycle, the
   home path, the station link and the gallery; a run whose last screen was `write` starts the cycle over. Tests in
   Task 8 and 12.
5. **The ordinary form at the end (נ for ן) and a final in the middle:** wrong strokes, the hand shows the final form;
   never accepted. Test in Task 6a (and the layout's descender room in Task 4).

## File map

| File | Task | Change |
| --- | --- | --- |
| `src/spellquest/data/words.ts` | 1 | `WriteWord`, `Word.plain?`, `WRITE_WORDS` (the 4 new words) |
| `src/spellquest/data/lines.ts`, `english/data/lines.ts` | 1 | the new lines |
| `scripts/spellquest/export-audio-catalog.ts` | 1 | exports `w-<id>` of `WRITE_WORDS` |
| `src/spellquest/logic/write.ts` (new) | 2 | step rule, result, picker, Hebrew pool, script alternation |
| `src/spellquest/english/logic/write.ts` (new) | 3 | English pool |
| `src/spellquest/logic/drawLayout.ts` | 4 | `writeLayout` |
| `src/spellquest/store.ts`, `savePort.ts`, `english/store.ts`, `english/savePort.ts`, `parent/reset.ts`, `english/parent/reset.ts` | 5 | save fields and ops |
| `src/spellquest/policies/latinRow.ts`, `policies/write.ts` (new) | 6a, 6b | row in both directions; the write policy |
| `src/spellquest/telemetryLog.ts`, `english/telemetryLog.ts`, `src/shared/__fixtures__/telemetry/generate.ts`, goldens | 7 | roll-up and fixtures |
| `src/shared/wordWrite.ts` (new), `logic/predict.ts`, `logic/run.ts`, `logic/stages.ts`, `english/logic/stages.ts`, `policies/pass.ts`, `course/types.ts`, `course/hebrew.ts`, `english/course.ts`, baseline snapshot | 8 | screen id, cycle, gating, seam |
| `src/spellquest/components/screens/WordWrite.tsx` (new), `screens/Play.tsx`, `spellquest.css` | 9 | the screen |
| `src/spellquest/controller.ts` | 10 | `runWriteVisit` |
| `src/spellquest/parent/Settings.tsx`, `english/parent/*` | 11 | the table, the sentence |
| `src/components/home/stations.ts`, `englishStations.ts`, `StationPic.tsx`, `StationPath.tsx`, `src/spellquest/station.ts`, `screens/Gallery.tsx`, `wordWriteGate.test.tsx` (new) | 12 | home path, gallery, production flag |
| `policies/spell.ts`, `policies/spellWrite.ts` (deleted), `latinRow.ts` → `letterRow.ts`, `english/logic/spell.ts`, `SpellBook.tsx`, `data/spellFixtures.ts`, controller spell part | 13 | spell book back to tiles |
| `english/logic/draw.ts`, controller `latinRound` | 14 | English drawing letters only where `write` is open |
| docs, READMEs, GLOSSARY | 15 | text |
| `.claude/skills/verify/drive.mjs`, `testHooks.ts` | 16 | write checks |

## Order and what can start now

```
NOW (parallel):   T1 ─┬─> T2 ─┬─> T3
                      │       ├─> T5
                      │       └──────┐
                  T4 ─┼──────────────┼─> T6a ─┬─> T6b
                  T7  │              │        └─> T9
                  A1  └─> A2         │
AFTER tuning B1+B2+C merged (and their one snapshot update):
                  T8 (needs T2, T3) ─> T10 (needs T5, T6b, T9) ─┬─> T11 (also T5)  ─┐
                                                                 ├─> T12            │
                                                                 ├─> T13 ─┐         │
                                                                 └─> T14 ─┴─> T15   │
                  T12 ─> T16 ─> T17 (QA) ─> fixes ─> T18 (final review)          <──┘
                  A2 + the parent's review ─> A3 (ship assets) — any time; needed before the release flag
```

- **Start now:** T1, T4, T7, A1 (once the parent agrees the spending limit, gate G0). Then, as each finishes: T2 (after
  T1), T3 and T5 (after T2), T6a (after T2 and T4), T6b and T9 (after T6a), A2 (after T1 and G0).
- **Wait for the December tuning:** T8 waits for B1, B2 and C to merge and for the tuning's one snapshot update
  (`course/__snapshots__/hebrewBaseline.test.ts.snap`), because T8 changes the stage-4 cycle and updates that snapshot
  again, on purpose. T13 waits for B2 (it edits `policies/draw.ts`'s import line). T10 and everything after it follow T8.
- **G0 (the orchestrator, before A1 and A2):** ask the parent to agree the spending limit: 12 images at about $0.15
  (about $1.80), 6 more if a spare is needed; voice at 0.25 credit per character (a few cents). Propose a limit of $5 in
  all. Record the spend in A3.

---

### Task 1: Content data — the plain spellings, the four new words, the new lines (S)

**Files:**
- Modify: `src/spellquest/data/words.ts`, `src/spellquest/data/lines.ts`, `src/spellquest/english/data/lines.ts`,
  `scripts/spellquest/export-audio-catalog.ts`
- Test: `src/spellquest/data/data.test.ts`, `src/spellquest/data/feminine.test.ts`, `src/spellquest/english/data/lines.test.ts`

**Interfaces:**
- Produces: `Word.plain?: string`; `interface WriteWord { id: string; text: string; plain?: string; picture: string }`;
  `WRITE_WORDS: WriteWord[]` = ladder `סֻלָּם` plain `סולם` `pw-ladder`; sea `יָם` `pw-sea`; king `מֶלֶךְ` `pw-king`;
  sandwich `כְּרִיךְ` `pw-sandwich` (texts NFC). Voice ids `w-<id>`.
- Hebrew lines (spec *Voice lines*, exact texts and feminine takes): `demo-write`, `write-flash`, `write-listen` (each
  masculine + feminine), `write-help` (one take, `fe: [null]`), `write-print` and `write-hand` (2 variations each, one
  take, `fe: [null, null]`); all stability 0.5, tag `warmly`. English (`line(id, where, 'I', WARM, [...])`): `demo-write`,
  `write-flash`, `write-listen`, `write-help` with the spec's texts.

- [ ] **Step 1: Write the failing tests.** `data.test.ts`: `tent` has `plain: 'אוהל'`; every other word of `WORDS` has no
  `plain`; `WRITE_WORDS` has the 4 ids above, each `plainOf` ends in a final form (ם, ם, ך, ך), `סולם` for ladder; no id
  of `WRITE_WORDS` is in `WORDS`. `feminine.test.ts`: the new Hebrew lines are covered by its existing sweep (masculine and
  feminine takes, no "!", "…", "עוֹד", "קְצָת"); `write-help`, `write-print`, `write-hand` have no feminine take.
  `english/data/lines.test.ts`: the 4 English ids exist with the spec's texts.
- [ ] **Step 2: Run them** (`npx vitest related --run src/spellquest/data/words.ts src/spellquest/data/lines.ts src/spellquest/english/data/lines.ts`): FAIL.
- [ ] **Step 3: Implement.** `plain` on `tent` only: check every one of the 34 pool words' bare letters against the full
  spelling (spec *Plain spelling*); the spec expects only אוהל to differ. If you find another, add `plain` and say so in
  the commit. Put `WRITE_WORDS` after `WORDS` with a header comment (spec *Where they go*). The export script also emits
  `w-<id>` for `WRITE_WORDS` (where: "Word writing screen").
- [ ] **Step 4: Run the tests and `npx tsc --noEmit`:** PASS. Run `node scripts/spellquest/export-audio-catalog.ts > /dev/null`: exit 0.
- [ ] **Step 5: Commit** `Word writing: plain spellings, the four ם/ך words, the new lines`.

### Task 2: The pure rules — steps, results, picker, Hebrew pool, simulation (M)

**Files:**
- Create: `src/spellquest/logic/write.ts`, `src/spellquest/logic/write.test.ts`, `src/spellquest/logic/write.sim.test.ts`

**Interfaces:**
- Consumes: `WORDS`, `WRITE_WORDS`, `WriteWord` (Task 1); `bare` from `logic/draw.ts` (import only).
- Produces:
  ```ts
  export type WriteStep = 'copy' | 'flash' | 'listen' | 'known'
  export interface WriteRec { step: WriteStep; clean: number; restUntil?: number; rests?: number; last?: number }
  export type WriteResult = 'clean' | 'messy' | 'helped'
  export const CLEAN_TO_STEP: number            // 2
  export const REST_GAPS: readonly number[]     // [3, 8, 20]
  export const MAX_IN_PROGRESS = 2
  export function resultOf(c: { wrongStrokes: number; handStrokes: number; hints: number }): WriteResult
  export function afterWrite(rec: WriteRec | undefined, result: WriteResult, visit: number): WriteRec
  export interface WriteCandidate { id: string; letters: string[] }
  export interface WritePick { id: string; step: 'copy' | 'flash' | 'listen'; review?: true }
  export function pickWriteWords(c: { rng: Rng; pool: WriteCandidate[]; steps: Record<string, WriteRec>; visit: number; avoid: string[]; n: number }): WritePick[]
  export const plainOf: (w: { text: string; plain?: string }) => string
  export function lettersOf(w: { text: string; plain?: string }): string[]   // [...plainOf(w)]
  export function hebrewWritePool(has: (w: WriteWord) => boolean): WriteWord[]
  export function nextScript(last: Script | undefined): Script               // 'hand' or undefined → 'print'; 'print' → 'hand'
  ```

- [ ] **Step 1: Write the failing tests** in `write.test.ts` (spec *Tests*, first bullet), with these assertions:
  - `resultOf`: 0 or 1 wrong stroke, no hand, no hint → clean; 2 wrong → messy; 1 hand stroke → messy; any hint → helped
    (also with 3 wrong strokes).
  - `afterWrite`: undefined + clean → `{step:'copy', clean:1, last}`; copy clean×2 → flash, clean 0; flash clean×2 → listen;
    listen clean×2 → known with `rests: 0`, `restUntil: visit + 3`; messy in flash → copy, clean 0; messy in copy → copy;
    helped in listen → flash; a known word's clean review at `restUntil` → `rests: 1`, `restUntil: visit + 8`, then
    `+ 20`, then `+ 20` again; a slip on review → `{step:'flash', clean:0}`; 6 clean writes from undefined reach known
    (the step is per word, so a test that alternates scripts in the caller still reaches known after 6).
  - `pickWriteWords` (seeded rng): 2 in-progress words (the smaller `last` first), then new words, then 1 due word
    (listen, or known with `restUntil <= visit`, the smaller `last` first); with none due, more in-progress words and then
    new words fill to `n`; new words shortest first (2 letters before 3 before 4); no id twice; no id of `avoid`; a known
    word picked for review has `step: 'listen', review: true`; a pool smaller than `n` gives fewer.
  - `hebrewWritePool(() => true)`: 38 words (34 + 4), no `crown`, every plain spelling 2–4 letters, `tent` letters
    `א ו ה ל`; `eye`, `tree`, `monkey`, `sea`, `ladder`, `king`, `sandwich` end in ן ץ ף ם ם ך ך. `hebrewWritePool((w) => !WRITE_WORDS.includes(w))`: 34.
  - `nextScript`: undefined → print, print → hand, hand → print.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/logic/write.ts`: FAIL.
- [ ] **Step 3: Implement** in `logic/write.ts`. The Hebrew pool: every `WORDS` word with 2–4 plain letters except
  `crown`, then `WRITE_WORDS` filtered by `has` (the run passes "its picture and its `w-<id>` clip are there").
- [ ] **Step 4: The simulation** `write.sim.test.ts` (spec *The 1-in-5 rule*): a child whose true level per word starts
  at copy and rises one step after every 4 of his writes of it; he slips 10% at or below his level and 30% above it; 300
  visits of `n = 3` from a fresh save with the Hebrew pool. Assert that the miss rate of visits 20–300 is within 0.12–0.28.
  If it is not with `CLEAN_TO_STEP = 2`, set it to 3, rerun, and write the measured rates of both into the commit message.
  Use `FULL_SWEEP` (`src/test/fullSweep.ts`) for 2,000 visits on CI, 300 locally.
- [ ] **Step 5: Run** the tests and `npx tsc --noEmit`: PASS.
- [ ] **Step 6: Commit** `Word writing: the step rule, the picker and the Hebrew pool (simulated miss rate …)`.

### Task 3: The English pool (S)

**Files:**
- Create: `src/spellquest/english/logic/write.ts`, `src/spellquest/english/logic/write.test.ts`
- Modify: `src/spellquest/english/logic/spell.ts` (export `spellWords`; no behaviour change)

**Interfaces:**
- Consumes: `writtenAlone` (`english/logic/draw.ts`), `spellWords`, `boxOf`, `MAX_BOXES` (`english/logic/spell.ts`),
  `WriteCandidate` (Task 2).
- Produces:
  ```ts
  export interface EnWriteWord extends WriteCandidate { text: string; voice: string; picture?: string; asked: Choice; tail?: 'e' }
  export function enWritePool(stage: number, tallies: Record<string, Tally>, deps: { picture: PictureOf; voice?: HasVoice }): EnWriteWord[]
  ```

- [ ] **Step 1: Write the failing tests** (spec *Which words*, English): stage 1 → `[]`; stage 2 with every letter written
  alone → the picture words of 3 letters of stages 1–2 that have a picture file and a voice clip (dog, cup, cat, bug, bus,
  bag, bed, net, sun, pot, pig, map, fan when their files exist in the deps); a word with one letter not written alone is
  out; stage 3 adds hat, log, fox, box; stage 4 adds duck, sock, bell, doll, fish, ring, king, sink (4 letters, one slot
  per letter: `duck.letters` = `d u c k`) and the spell book's real words of his stages with ≤ 7 letters and every letter
  written alone, heart words never; `cake` has letters `c a k` and `tail: 'e'`; `asked` is the word's `wordChoice`.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/english/logic/write.ts`: FAIL.
- [ ] **Step 3: Implement.** Letters of a spell-book word = the letters of its boxes (`boxOf(unit).text`), as
  `policies/spellWrite.ts`'s `spellLetters` does today. With `deps.voice` given, a word without its clip is out.
- [ ] **Step 4: Run** the tests and `npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit** `Word writing: the English pool`.

### Task 4: The board — `writeLayout` (M)

**Files:**
- Modify: `src/spellquest/logic/drawLayout.ts`
- Test: `src/spellquest/logic/drawLayout.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface WriteLayout extends DrawLayout {          // `boxes` always set; boxes[0] is the first letter's slot
    dir: 'rtl' | 'ltr'
    /** the model row: one centre per letter, above the lines, and its letter unit (the model's scale) */
    model: { cx: number[]; top: number; u: number }
    /** Hebrew only: the script badge's centre and radius (stage units), at the start of the lines (the right side) */
    badge?: { cx: number; cy: number; r: number }
  }
  export const MIN_SLOT_PX = 56
  export function writeLayout(p: {
    defs: LetterDef[]; dir: 'rtl' | 'ltr'; script: Script; tail?: string
    /** Latin: the course's lines, font and em (as latinLayout); unset: the Hebrew lines (top, mid, base, below) */
    latin?: { lines: CourseWriting['lines']; font: string; unitEm: number; em: (t: string) => number }
  }): WriteLayout
  ```

- [ ] **Step 1: Write the failing tests** (spec *Tests*, `logic/drawLayout.test.ts`): Hebrew `גמל` print: 3 boxes, box 0
  rightmost, each next box to its left, `boxes[i].dx < 0` for i > 0, widths from each letter's `w` (measured, not equal);
  the descender room: a word ending in ן, ף, ץ (print and hand) has `slot.bottom` ≥ the letter's lowest point; the model
  row's bottom is above `lines.top` and clear of every slot; the badge does not overlap a slot or the picture `PIC`; at
  phone scale (844×390: the stage's scale as `layout.test.ts` computes it) every slot of `פרפר` in hand and of `jumping`
  (7 Latin letters) is at least `MIN_SLOT_PX` CSS px wide; English has no badge and boxes left to right.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/logic/drawLayout.ts`: FAIL.
- [ ] **Step 3: Implement** `writeLayout` beside `latinLayout`, on `BOARD` (the drawing's board; the picture stays at
  `PIC`). Latin: build on `latinLayout` (pass `rest: tail`), then add the model row and `dir`. Hebrew: the same box
  arithmetic mirrored (origins from the right), the lines of `drawLayout` (`below` 1.25 in hand, 0.5 in print), extra room
  above for the model row, the badge left of nothing: right of the first slot, inside `BOARD`. `drawLayout` and
  `latinLayout` do not change.
- [ ] **Step 4: Run** the tests and `npx tsc --noEmit`: PASS (also the existing `drawLayout` tests).
- [ ] **Step 5: Commit** `Word writing: the row board in both directions`.

### Task 5: The save (S)

**Files:**
- Modify: `src/spellquest/store.ts`, `src/spellquest/savePort.ts`, `src/spellquest/english/store.ts` and
  `english/savePort.ts` (if they list the port's writes), `src/spellquest/parent/reset.ts`, `src/spellquest/english/parent/reset.ts`
- Test: `src/spellquest/store.test.ts`, `src/spellquest/english/store.test.ts`

**Interfaces:**
- Consumes: `WriteRec` (Task 2), `Script` (`data/strokes.ts`).
- Produces: save fields `writeSteps?: Record<string, WriteRec>`, `writeVisits?: number`, `writeScript?: Script`;
  actions and port writes `setWriteStep(id: string, rec: WriteRec): void` and `noteWriteVisit(script: Script): void`
  (adds 1 to `writeVisits`, sets `writeScript`).

- [ ] **Step 1: Write the failing tests:** a save without the fields loads (no version change, no migration) and reads
  `{}`, `0`, undefined; `setWriteStep` keeps other words; `noteWriteVisit('hand')` → `writeVisits` 1, `writeScript`
  `'hand'`; each course's progress reset clears the three fields; the persisted version number is unchanged.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/store.ts src/spellquest/savePort.ts`: FAIL.
- [ ] **Step 3: Implement** as `drawRecent` (optional, no migration).
- [ ] **Step 4: Run** the tests, `npx vitest run src/spellquest/renameFields.test.ts src/spellquest/savePort.test.ts`, and
  `npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit** `Word writing: the save's step per word, visits and script`.

### Task 6a: The write policy — the row, the strokes, the word's result (L)

**Files:**
- Modify: `src/spellquest/policies/latinRow.ts` (header comment only if needed: its rules are direction-free given each
  box's `dx`; add nothing that `policies/draw.ts` would see change)
- Create: `src/spellquest/policies/write.ts`, `src/spellquest/policies/write.test.ts`

**Interfaces:**
- Consumes: `WriteLayout` (Task 4); `WriteResult`, `WriteRec`, `afterWrite`, `resultOf` (Task 2); from `latinRow.ts`
  `RowStroke`, `afterVerdict`, `dropFaded`, `boxDx`, `shift`, `isTap`, `rowStroke`, `oweMarks`, `takeMark`,
  `missingMarks`, `markLine`; from `policies/draw.ts` (import only) `DRAW_TRIES`, `SETTLE_MS`, `WRONG_MS`, `RING_MS`,
  `DRAW_IDLE_MS`, `DrawInput`, `DrawLine`, `Wait`, `TrackRequest`, `RunPatch`; `drawFeature` (`logic/draw.ts`);
  `LetterChecker`, `lineFeedback` (`logic/recognizer.ts`).
- Produces:
  ```ts
  export const WRITE_GLOW_MS = 16000
  export interface WriteView {
    screen: 'write'; id: string; picture?: string; script: Script; dir: 'rtl' | 'ltr'; letters: string[]; tail?: string
    layout: WriteLayout; at: number                      // the slot that glows (letters.length: all written)
    strokes: RowStroke[]; mode: 'letter' | 'mark' | 'done'
    model: 'on' | 'off' | 'fading' | 'end'               // 'end': faded in above his word at the end
    badge?: { glow: boolean }                            // Hebrew only
    modelGlow?: boolean
    demo?: { id: number; strokes: Pt[][]; hint?: true }  // letter units from slot 0's origin
    lineFx?: { kind: LineKind; box: number; outside?: { from: number; to: number } }
    hintGlow?: boolean; owed?: Pt[][]
  }
  export type WriteSaveOp =
    | { op: 'recordAnswer'; features: string[]; miss: boolean; helped?: true }
    | { op: 'markDemo'; id: 'demo-write' | 'write-flash' | 'write-listen' }
    | { op: 'setWriteStep'; id: string; rec: WriteRec }
  export interface WriteRoundCtx {
    item: { id: string; letters: string[]; voice: string; picture?: string; tail?: string; step: 'copy' | 'flash' | 'listen'; review?: true }
    rec: WriteRec | undefined; visit: number
    script: Script; dir: 'rtl' | 'ltr'; layout: WriteLayout
    defs: LetterDef[]; marks: LetterMark[][]; latinLines?: LatinLines
    lines: { idle: string; script?: string }             // Hebrew: q-spell, write-print|write-hand on the visit's first word; English: q-draw-word
    firstTime: boolean                                   // the step's first-time line is due (demosSeen)
    demoLetters: boolean[]                               // copy only: the hand writes this letter first (never drawn in this script)
    strokeNo: number; demoNo: number
  }
  export interface WriteStepOut {                        // the DrawStep vocabulary
    state: WriteState; view?: WriteView; run?: RunPatch; cue?: true; hush?: boolean; say: DrawLine[]; sfx: ('stroke' | 'drawn')[]
    save: WriteSaveOp[]; track: TrackRequest[]; hintFor?: { id: number; ms: number }; drawn?: true; wait?: Wait; end?: true
    result?: WriteResult
  }
  export function writeRound(c: WriteRoundCtx): WriteState
  export function stepWrite(s: WriteState, ev: DrawInput & { at: number }): WriteStepOut
  ```

This task builds the copy step's flow without its first-time line and without hints; Task 6b adds the model's flash, the
hints, the demos and the lines. Read `stepDraw`'s Latin branch and `policies/spell.ts`'s written branch as the reference;
port, do not import their flow.

- [ ] **Step 1: Write the failing tests** (spec *The flow of one word* 6–8, *Judging*, *Telemetry*), each built from real
  stroke data (`data/strokes.ts`, `english/data/strokes.ts`) shifted into each slot by its `dx`:
  - Hebrew `גמל` print: strokes of ג in slot 0, then מ in slot 1, then ל in slot 2 → each letter done plays `stroke`, the
    next slot glows (`view.at`), after the last: `drawn`, `model: 'end'`, the word voice, `drawn: true`, `end`, result
    clean, save ops `ww:camel:print` right, `sc:write` right, `setWriteStep` with `afterWrite(undefined,'clean',visit)`.
  - English `dog`: left to right, the same; `i`'s dot owed and taken in any order (`english` word `pig`).
  - A wrong stroke fades (`WRONG_MS`), the hand shows that one stroke, `draw-again` only on the word's first wrong stroke;
    after `DRAW_TRIES` wrong tries the hand draws it and the letter goes on; one wrong stroke → clean; two → messy.
  - Review Focus 1: a correct stroke drawn partly over the next slot is judged by the glowing slot's checker and accepted.
  - Review Focus 5: נ written in the last slot of `עין` (expects ן) is wrong strokes; the hand shows ן.
  - The lines are told once per word, on the first letter that left them (`line-tall`/`line-low`/`line-small`), never fail.
  - In flash or dictation without a hint, each letter records `dr:<letter>:<script>` (miss at ≥ 2 wrong strokes or a hand
    stroke); in copy, no `dr:`.
  - Events: `write-start {word, script, step, letters}`, `draw-stroke {…, screen: 'write', box}`, `draw-lines {letter,
    kind, screen: 'write'}`, `write-letter {word, box, letter, wrongStrokes, handStrokes}`, `write-done {word, script,
    step, result, ms, wrongStrokes, handStrokes, hints}`, `write-step {word, script, from, to}` only when the step changed.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/policies/write.ts`: FAIL.
- [ ] **Step 3: Implement** `writeRound` and `stepWrite` for the flow above. A stroke always goes to the glowing slot
  (shifted by `-boxDx(layout, at)` into its letter units); an English stroke may first be a missing mark (`rowStroke`).
- [ ] **Step 4: Run** the tests, `npx vitest run src/spellquest/policies/draw.test.ts` (unchanged, still green), and
  `npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit** `Word writing: the write policy (row, strokes, result)`.

### Task 6b: The write policy — model, flash, hints, demos, lines (L)

**Files:** Modify `src/spellquest/policies/write.ts`; test `src/spellquest/policies/write.test.ts`.

**Interfaces:** Produces the constants `FLASH_MS = 2000`, `FADE_MS = 300`, `HINT_FLASH_MS = 2000`; adds `{ type: 'hint';
auto: boolean }` handling (the run sends `hint` without `auto` for the ? button; `auto` at `WRITE_GLOW_MS` only sets
`hintGlow`), and the `write-hint {word, level, box}` and `write-hint-glow {word}` events.

- [ ] **Step 1: Write the failing tests** (spec *The screen*, *The hint*, *The flow of one word* 1–5, *The script cue*):
  - Copy: `model: 'on'` for the whole word. Flash: `model: 'on'` while the word plays and `FLASH_MS` after, then
    `'fading'` for `FADE_MS`, then `'off'`; his first pen-down fades it at once. Dictation: `'off'` from the start.
  - Hebrew first word of a visit: `lines.script` plays before the word with `badge.glow` true during it; English: no badge.
  - `firstTime` in copy: `demo-write` with `modelGlow`, the hand writes the first letter in slot 0, then he writes it
    (`markDemo demo-write`); in flash: `write-flash` before the flash; in dictation: `write-listen`, the word, then
    `write-help` with `hintGlow` true.
  - Copy, `demoLetters[i]` true: the hand writes letter i in its slot before it glows for him; never in flash or dictation.
  - Hint: in flash and dictation the first tap flashes the whole model for `HINT_FLASH_MS` (`write-hint` level 1); the
    second tap the hand writes the glowing slot's letter only (level 2); later taps repeat level 2 for the slot then
    glowing; in copy the first tap is level 2. A pen-down removes a hint at once (the flash, the hand). A hinted word's
    result is `helped`.
  - No automatic hint: at `DRAW_IDLE_MS` the idle line (`lines.idle`) and the word; at `WRITE_GLOW_MS` only `hintGlow`
    (and `write-hint-glow`), no flash, no hand.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/policies/write.ts`: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests and `npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit** `Word writing: the model's flash, the two hint levels, the demos and lines`.

### Task 7: Telemetry roll-up and fixtures (S)

**Files:**
- Modify: `src/spellquest/telemetryLog.ts`, `src/spellquest/english/telemetryLog.ts`, `src/shared/__fixtures__/telemetry/generate.ts`
  (and the goldens it regenerates), the codec's schema list in `src/shared/telemetryCodec.ts` if a new key list needs one
- Test: `src/spellquest/english/telemetryLog.test.ts`, the Hebrew roll-up test beside `telemetryLog.ts` (or
  `src/shared/telemetryRollup.test.ts`), `src/shared/telemetryGoldens.test.ts`, `src/shared/telemetryCodec.test.ts`

**Interfaces:** Consumes the event names and fields of Task 6a/6b (above). Produces: `runFacts` folds `write-done` into a
fact for item `ww:<word>:<script>`: right = `clean`, `helped` counted apart, messy a miss.

- [ ] **Step 1: Write the failing tests:** a chunk with `write-done` results clean, messy, helped rolls up into the
  `ww:` fact of both courses (helped apart); the fixture generator emits `write-start`, `write-letter`, `write-hint`,
  `write-hint-glow`, `write-done`, `write-step` and `draw-stroke`/`draw-lines` with `screen: 'write'`; the codec round
  trip of each is exact.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/telemetryLog.ts src/shared/__fixtures__/telemetry/generate.ts`: FAIL.
- [ ] **Step 3: Implement**; regenerate the goldens the way the generator's header says; add the docs path of the spec to
  each log's `about.docs`.
- [ ] **Step 4: Run** the tests, `npx vitest run src/shared/telemetry*.test.ts`, `npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit** `Word writing: telemetry roll-up and fixtures`.

### Task 8: The screen in the cycle — id, orders, visits, gating, flag, seam (M) — after tuning B1, B2, C

**Files:**
- Create: `src/shared/wordWrite.ts`
- Modify: `src/spellquest/logic/predict.ts` (`ScreenId` gets `'write'`), `logic/run.ts`, `logic/stages.ts`,
  `english/logic/stages.ts`, `policies/pass.ts`, `course/types.ts`, `course/hebrew.ts`, `english/course.ts`,
  every `Record<ScreenId, …>` the type check then flags
- Test: `logic/run.test.ts`, `policies/pass.test.ts`, `course/seam.test.ts`, `course/course.test.ts`,
  `english/logic/stages.test.ts`, `english/logic/runLength.test.ts`, `course/hebrewBaseline.test.ts` (snapshot)

**Interfaces:**
- Consumes: `pickWriteWords`, `hebrewWritePool`, `lettersOf`, `WriteRec` (Task 2); `enWritePool` (Task 3).
- Produces:
  ```ts
  // src/shared/wordWrite.ts
  export const WORD_WRITE_RELEASED = false
  export const WORD_WRITE_AVAILABLE: boolean   // isStaging || DEV || MODE === 'test' || MODE === 'verify' || RELEASED
  // course/types.ts
  export interface WriteItem { id: string; letters: string[]; voice: string; picture?: string; dir: 'rtl' | 'ltr'; tail?: 'e'
    step: 'copy' | 'flash' | 'listen'; review?: true; asked?: Choice }
  export interface WritePickCtx { rng: Rng; steps: Record<string, WriteRec>; visit: number; stage: number; avoid: string[]; tallies: Record<string, Tally> }
  CourseRounds.writeWords(ctx: WritePickCtx, n: number): WriteItem[]
  CourseStages.alwaysKeep?: ScreenId[]          // never halved nor skipped by mastery, at every stage
  ```
  Values: `REHEARSE_ORDER` ends `'ghosts', 'doors', 'spell', 'write'`; `EN_ORDER` ends `'doors', 'spell', 'draw', 'write'`;
  `VISIT.write = REHEARSE_VISIT.write = EN_VISIT.write = 3`; `SESSION_LENGTH.write = 4`; `write` in both courses'
  `drawing` and `alwaysKeep`; Hebrew `screensOfStage(4)` includes `write` when `WORD_WRITE_AVAILABLE`;
  `enScreensOfStage` includes `write` from stage 2 when `WORD_WRITE_AVAILABLE` (the explicit stage-1 gate).

- [ ] **Step 1: Write the failing tests** (spec *The run*, *Gating*, *Tests* fourth bullet): Hebrew `cycleOf(4, true)`
  ends `…, 'doors', 'spell', 'write'`; with the spell book's flag off (mock as `hebrewSpellGate.test.tsx`) ends
  `…, 'doors', 'write'`; `cycleOf(3, true)` and `ORDER` unchanged (no `write`); `cycleOf(4, false)` has no `write`;
  English `cycleOf(1, true, …)` has no `write`, stage 2 ends `…, 'spell', 'draw', 'write'`; drawing off removes it;
  `runStart` after `write` with drawing turned off starts the cycle over (Review Focus 4); the pass never halves nor
  skips `write` at any stage of either course (mastery tallies that would skip any other screen); `writeWords` of both
  courses returns `WriteItem`s with `dir` `rtl`/`ltr`, Hebrew voice `w-<id>` and the image name, English the picture
  file; the four new Hebrew words only when the course's images and voice have them.
- [ ] **Step 2: Run** `npx vitest related --run` on the changed files: FAIL.
- [ ] **Step 3: Implement.** `cycleOf`: a drawing screen needs `draw`; `write` needs `screensOfStage(stage).includes('write')`
  too (spec *Gating*, "an extra condition beside its stage"; comment it). `kept()` in `pass.ts`: `alwaysKeep` or the
  rehearse keep. Hebrew `writeWords`: `hebrewWritePool((w) => !!IMAGES[w.picture] && !!VOICE_URLS['w-' + w.id])`,
  `pickWriteWords`, then map; English: `enWritePool(stage, tallies, deps)` with the course's picture and voice deps.
- [ ] **Step 4: Update the Hebrew baseline snapshot on purpose** (`npx vitest run src/spellquest/course/hebrewBaseline.test.ts -u`)
  and check that its diff is only the stage-4 cycle and what follows from it. Rerun the run simulations
  (`english/logic/runLength.test.ts`, and the Hebrew one if the baseline has it): note the screens per run of both
  courses in the commit message; adjust a test's expected range only if the spec allows (a cycle about 3 minutes longer).
- [ ] **Step 5: Run** `npm run check` and the tests: PASS.
- [ ] **Step 6: Commit** `Word writing: the write screen in both cycles, its gate and the course seam` with a line
  "Hebrew baseline snapshot updated on purpose: stage 4 ends with write".

> **Note from Task 4 (done, task/ww-t4 8899179):** register a `write` entry in `STAGE_CONTENT_TOP` with top =
> `BOARD.top + 10` (185); `writeLayout` assumes that stage scale (the 56 px slot rule for `jumping` holds only there).
> `latinLayout` gained an optional `minW`.

### Task 9: The screen component — `WordWrite.tsx` (M)

**Files:**
- Create: `src/spellquest/components/screens/WordWrite.tsx`, `src/spellquest/components/screens/write.test.tsx`
- Modify: `src/spellquest/screens/Play.tsx` (render it for `screen: 'write'`, `onStroke` as `Draw`),
  `src/spellquest/spellquest.css`, `src/spellquest/english/noText.test.tsx` and the Hebrew no-text scan
  (`components/screens/screens.test.tsx`) to include the screen

**Interfaces:** Consumes `WriteView` (Task 6a), `WriteLayout` (Task 4), `strokesOf` / the course's `writing.strokesOf`.
Produces `export function WordWrite(p: { view: WriteView; phase: string; onStroke(pts: Pt[]): void }): JSX.Element` and a
small `ScriptBadge` in the same file.

- [ ] **Step 1: Write the failing tests** (spec *The screen*, *How the model is drawn*, *The script cue*): one framed
  slot per letter, Hebrew right to left, English left to right; the slot `view.at` glows, the others faint; the model row
  draws each letter as the paths of its stroke data's first variant (handwriting ף ץ ק: the `d` of each path equals the
  stroke data scaled into the model row), no `<text>` for the model; `model: 'off'` draws none, `'fading'` has the fade
  class (`FADE_MS`), `'end'` draws it above his word; the badge (Hebrew only) is a cream plate with א drawn from the
  stroke data in `view.script`, glowing when `badge.glow`, and is not a button (no handler, no speaker); the picture is
  at `PIC`; the board has `touch-action: none`; the English screen has no Hebrew; every letter shape is marked as
  learning content (`.latin` for English, the Hebrew scan's marker for Hebrew).
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/components/screens/WordWrite.tsx`: FAIL.
- [ ] **Step 3: Implement** on the `Draw` screen's parts (the board, the lines, the hand `StrokeAnim`, the ink, the line
  feedback's orange part, the picture frame). No new sound, no music.
- [ ] **Step 4: Run** the tests, `npx vitest run src/spellquest/components/screens/draw.test.tsx src/spellquest/english/noText.test.tsx`,
  `npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit** `Word writing: the screen`.

### Task 10: The run — `runWriteVisit` (L) — after Task 8

**Files:**
- Modify: `src/spellquest/controller.ts` (`ScreenView` adds `WriteView`; `RunOpts.force.step?: 'copy' | 'flash' | 'listen'`;
  `runScreen` dispatch; `runWriteVisit`; gestures `stroke`, the ? button, `touch`; the resume rule), `src/spellquest/viewTypes.ts` if needed
- Create: `src/spellquest/writeRun.test.tsx`, `src/spellquest/english/writeRun.test.tsx` (with the helpers of
  `useRun.test.tsx` and the English run tests)

**Interfaces:** Consumes `writeWords` (Task 8), `writeRound`/`stepWrite` (Task 6), `writeLayout` (Task 4),
`setWriteStep`/`noteWriteVisit` (Task 5), `nextScript`, `needsDemo`-style tally check for `demoLetters` (a letter with no
`dr:<letter>:<script>` tally in this script).

- [ ] **Step 1: Write the failing tests** (spec *Tests*, run tests; *One visit*): a Hebrew stage-4 visit of 3 words, a
  star per word and the streak +1 per word, no heart lost; the steps saved per word; `writeVisits` +1 per visit;
  print, then handwriting, then print visits (`writeScript`); the visit's first word plays `write-print`/`write-hand`;
  the first copy ever plays `demo-write` once per save (`demosSeen`); a pause mid-word, during the flash and during the
  hint's hand restarts the same word from slot 0 with no second record (Review Focus 2); an empty pool ends the visit at
  once (`visitEmpty`, Review Focus 3); no word of the last drawing visit; English stage 2 visit with `dog`, left to right,
  no script line, the idle line `q-draw-word`; an English dictation write records `features(asked, 'write')` with
  `asked` and `newStage` and can pass the stage; copy and flash writes do not; the gallery's `force.step` picks the step.
- [ ] **Step 2: Run** `npx vitest related --run src/spellquest/controller.ts`: FAIL.
- [ ] **Step 3: Implement** `runWriteVisit` beside `runDrawRound`: at the visit's start `noteWriteVisit(nextScript(...))`
  (Hebrew; English always print); per word build the layout and the round ctx, run `stepWrite` as `drawStep` runs
  `stepDraw` (the same say, sfx, wait, hint and timer handling), apply the save ops (`setWriteStep`, the records of Plan
  decision 10), `streakMoment` per word. Keep the controller's existing structure; if the method grows past about 150
  lines, put the step interpreter in a helper file the controller imports (no `screens/` import from the controller).
- [ ] **Step 4: Run** the tests, `npx vitest run src/spellquest/useRun.test.tsx src/spellquest/english/drawRun.test.tsx`,
  `npm run check`: PASS.
- [ ] **Step 5: Commit** `Word writing: the run plays the write screen`.

### Task 11: The parent area (S) — after Task 5 and Task 8

**Files:** Modify `src/spellquest/parent/Settings.tsx`, `src/spellquest/english/parent/Settings.tsx` (and `Words.tsx`
if the English table goes there); tests `src/spellquest/parent/Settings.test.tsx`, `src/spellquest/english/parent/parent.test.tsx`.

- [ ] **Step 1: Write the failing tests** (spec *Parent area*): a table "Word writing" lists each met word in its script
  (Hebrew plain spelling / Latin), its step (copy / from a short look / from dictation / known; one for both scripts),
  per script its clean writes out of its writes and its helped writes (from `ww:`), known words last; the drawing
  setting's explanation has the spec's sentence in both courses; the per-screen table lists `write` (from `sc:write`) and
  no longer lists `sc:spell-write`.
- [ ] **Step 2: Run** `npx vitest related --run` on the two Settings files: FAIL.
- [ ] **Step 3: Implement.** Keep `parent/index.ts` light (no store, audio or telemetry instance).
- [ ] **Step 4: Run** the tests and `npm run check`: PASS.
- [ ] **Step 5: Commit** `Word writing: the parent's table and the drawing setting's sentence`.

### Task 12: Home path, station link, gallery, production flag (M) — after Task 10

**Files:**
- Modify: `src/components/home/stations.ts`, `src/components/home/englishStations.ts`, `src/components/home/StationPic.tsx`,
  `src/components/home/StationPath.tsx`, `src/spellquest/station.ts`, `src/spellquest/screens/Gallery.tsx`
- Create: `src/spellquest/wordWriteGate.test.tsx`
- Test: `src/components/home/home.test.tsx`, `src/spellquest/english/stationLink.test.tsx`, the gallery's test

- [ ] **Step 1: Write the failing tests** (spec *Home path and gallery*, *Gating*): a last station `write` on each path
  (Hebrew `learn: 'כתיבת מילה שלמה'`), its picture three small framed slots on a line, the first with א in print
  (English `a`), drawn in code; `StationPath`'s reading count leaves it out; gallery entries `write-copy`, `write-flash`,
  `write-listen` (Hebrew print stage 4; English through `en`), `write-hand` (`courses: ['he']`), `write-long` (Hebrew
  פרפר in hand; English `jumping`, Plan decision 8), each `demo: true` and `step`; `wordWriteGate.test.tsx` with
  `WORD_WRITE_AVAILABLE` false (mocked as `hebrewSpellGate.test.tsx` does): no `write` in either cycle, the home path, the
  station link (`?station=write` → cover) or the gallery.
- [ ] **Step 2: Run** the tests: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests and `npm run check`: PASS.
- [ ] **Step 5: Commit** `Word writing: the home station, the gallery and the production flag`.

### Task 13: English spell book back to tiles; the row module renamed (M) — after B2 and Task 10

**Files:**
- Modify: `src/spellquest/policies/spell.ts` (no `mode: 'write'`, no stroke flow, no `SpellView.write`),
  `src/spellquest/english/logic/spell.ts` (no `WRITE_FROM` branch: always `tiles`), `components/screens/SpellBook.tsx`
  (no written slate), `controller.ts` (`runSpellRound`: no `spellWriting`, no `demo-spell-write`; `longSpell` back to
  `boolean`), `data/spellFixtures.ts` (no `write`), `screens/Gallery.tsx` (no `spell-write` entry),
  `english/data/lines.ts` (`demo-spell-write` removed), `logic/drawLayout.ts` (`SPELL_BOARD` and the spell-write use go if
  unused), the telemetry fields (`spell-drop` loses `letter`/`why` with `mode: 'write'`; the fixtures keep old
  `mode: 'write'` events)
- Delete: `src/spellquest/policies/spellWrite.ts`
- Rename: `policies/latinRow.ts` → `policies/letterRow.ts` (`git mv`), its header for both directions; imports in
  `policies/draw.ts` (one line), `policies/write.ts`
- Test: move or delete the written cases of `policies/spell.test.ts`, `english/logic/spell.test.ts`,
  `components/screens/spell.test.tsx`, `english/spellRun.test.tsx`, the spell-write fit in `english/layout.test.ts`
  (the 7-letter fit is Task 4's `jumping` case)

- [ ] **Step 1: Change the tests first:** the English spell book's rounds are `tiles` at every stage (stages 1–9, with
  every letter written alone); no test references `mode: 'write'` except the telemetry fixtures' old events.
- [ ] **Step 2: Run** them: FAIL where the written mode still exists.
- [ ] **Step 3: Remove the code**; update the code headers of `english/logic/spell.ts`, `policies/spell.ts`,
  `letterRow.ts` (spec *Text to update*, last bullet).
- [ ] **Step 4: The review kit:** `node tools/review/cli.ts <english adapter> retire demo-spell-write "the written spell
  book moved to the writing screen"` (host-local adapter; the log is outside the repo).
- [ ] **Step 5: Run** `npm run check` (knip finds what is left unused) and `npx vitest run --changed feature/dec-tuning`: PASS.
- [ ] **Step 6: Commit** `Word writing: the English spell book is tiles only; letterRow for both directions`.

### Task 14: English drawing letters only where the writing screen is open (S) — after Task 10

**Files:** Modify `src/spellquest/english/logic/draw.ts` (`enDrawWords` takes no whole word when
`WORD_WRITE_AVAILABLE`; its header), `controller.ts` (`latinRound`'s whole-word cues only for a whole-word item);
tests `english/logic/draw.test.ts`, `english/drawRun.test.tsx`.

- [ ] **Step 1: Change the tests first:** with `WORD_WRITE_AVAILABLE` true no round of `enDrawWords` has more than one
  box except `qu` (seeded sweep over stages 2–9); with it mocked false the whole words come as today (Plan decision 9).
- [ ] **Step 2: Run** them: FAIL.
- [ ] **Step 3: Implement** the gate (inject the flag as a parameter of `enDrawWords` so the test needs no module mock,
  or mock as `hebrewSpellGate.test.tsx`).
- [ ] **Step 4: Run** the tests and `npm run check`: PASS.
- [ ] **Step 5: Commit** `Word writing: the English drawing writes single letters where the writing screen is open`.

### Task 15: Docs (S) — after Task 13 and Task 14

**Files:** `docs/superpowers/specs/2026-11-16-english-path-design.md` (Part 6, Part 7, the screens table),
`src/spellquest/english/README.md` (the strokes row, *Known friction*), `src/spellquest/README.md` (the spell book row;
a new row for the writing screen: `policies/write.ts`, `logic/write.ts`, `components/screens/WordWrite.tsx`),
`GLOSSARY.md` (*spell book*; a new entry *writing screen*, with *copy*, *flash*, *dictation* steps), the spec's status
line ("built on feature/dec-tuning, <date>"), and this plan's task checkboxes.

- [ ] **Step 1:** Edit each text as the spec's *Text to update* says, in the files' own style (ASD-STE100 for docs).
- [ ] **Step 2:** `npm run check` (knip and lint read nothing here, but the markdown links must resolve: open each link).
- [ ] **Step 3: Commit** `Word writing: docs`.

### Task 16: The verify driver's write checks (M) — after Task 12

**Files:** Modify `.claude/skills/verify/drive.mjs`, `.claude/skills/verify/SKILL.md` (the check names and the table),
`src/spellquest/testHooks.ts`.

- [ ] **Step 1:** Add a test hook (verify build only, as the existing hooks) that returns the glowing slot's letter
  strokes in page coordinates for the current write view.
- [ ] **Step 2:** Add the checks `spellquestHeWrite` and `spellquestEnWrite` (English needs the staging verify build, as
  `spellquestEnFit`): open each gallery entry `write-*`, write each slot with real touch strokes from the hook, one
  deliberate wrong stroke, both hint levels, a pen-down during a hint, a pause and resume; PASS when the word ends with
  the model shown at the end and a star; screenshots of each step.
- [ ] **Step 3:** Run the two checks once at phone size to see them pass on the current branch.
- [ ] **Step 4: Commit** `Verify: the write screen's checks`.

### Task 17: QA (Opus orchestrated, its own agent; returns findings only) — after Task 16 (and Task 15)

- [ ] Follow `/verify` (`.claude/skills/verify/SKILL.md`): build the verify build and the staging verify build; run
  `spellquestHe`, `spellquestHeWrite`, `spellquestHeStation`, `spellquestHeArea`, `spellquestEnWrite`,
  `spellquestEnFit`, `telemetry` at `phone` and `tablet`.
- [ ] By hand in the browser (touch on), both courses, phone and tablet: each step from the gallery and in a run (Hebrew
  stage 4 seeded save; English stage 2 and stage 4), a wrong stroke, both hint levels, a pen-down during a hint, a pause,
  drawing off (the screen leaves the cycle and the home path), the production flag (a build with
  `WORD_WRITE_AVAILABLE` false: `npx vite build` without staging), and the audio order of a whole visit (from
  `window.__d2audio`: script line → word → strokes … → `drawn` → word; first-time lines once).
- [ ] Look at every screenshot (the checks do not see layout): slots ≥ 56 px at phone size, the badge and the model row
  clear of the slots, the descenders of ן ף ץ ך inside their slot, `jumping` fits.
- [ ] Return a list of findings (severity, steps, screenshot path); no fixes. The orchestrator sends fixes to Sonnet
  agents, one finding group per agent, then reruns the failed checks.

### Task A1: The four pictures (host-local pipeline; M) — start after G0

- [ ] Prompts from `pw-ball`'s in `asset-sources/spellquest/images.json` (gemini-3-pro-image, the tower's style sheet B),
  subjects from the spec's table: `pw-ladder` (a plain wooden ladder, leaning on nothing; no rungs screen look),
  `pw-sea` (open water with waves to the horizon; no sand, no boat, no people), `pw-king` (a cartoon king: crown, robe,
  sceptre; not a real person), `pw-sandwich` (cut in two triangles, the filling showing). 3 candidates each (12
  generations), magenta background, exported and cut out (`tools/export_final.py`).
- [ ] Screen them yourself first (one subject, no text, no innuendo, no UI-icon or heart look); retake a failed one.
- [ ] Add them to the host-local Spell Quest review adapter as hidden-word pictures (`hidden: true`, `nameCheck: true`):
  the parent sees each without its word ("what will the child call this?"). Send the parent the full https review link.
- [ ] Keep a spend line (images made, model, cost) for A3. A rejected picture: retake, then the spare of the spec
  (לֶחֶם, גֶּשֶׁם; בֶּרֶךְ, דֶּרֶךְ) only if the parent rejects it again; a spare changes Task 1's `WRITE_WORDS`.

### Task A2: The voice takes (host-local pipeline; M) — after Task 1 and G0

- [ ] Native review first (rule `voice-wording.md`): an Opus agent told to act as an Israeli kindergarten teacher reads
  each new Hebrew line in its sequence (spec *Voice lines*, the "where" column) and the English lines; fix the text in
  Task 1's files before generation if it objects (a small commit).
- [ ] Export the catalogue (`node scripts/spellquest/export-audio-catalog.ts`) and the English one
  (`scripts/spellquest/english/`); batch files from the `request` objects in `asset-sources/spellquest/audio.json`:
  - Words `w-ladder`, `w-sea`, `w-king`, `w-sandwich`: `eleven_v4`, `he`, the narrator voice, stability 1, `"<word>."`,
    2 takes each; the final consonant heard (מֶלֶךְ, כְּרִיךְ end in a clear k); the stress on the last syllable.
  - Hebrew lines (stability 0.5, `[warmly]`): `demo-write`, `write-flash`, `write-listen` (each masculine and `-f`),
    `write-help`, `write-print-1/2`, `write-hand-1/2`; and `q-spell-1..3` with `-f` if their files do not exist yet;
    2 takes each. Pronunciation (`pronunciation.md`): open transliteration with stress for תִּכְתְּבִי, תִּסְתַּכְּלִי,
    תַּקְשִׁיבִי; בִּכְתַב as "bikhtav"; תֵּעָלֵם stressed on the last syllable.
  - English `demo-write`, `write-flash`, `write-listen`, `write-help` (the English instruction voice, `WARM`), 2 takes.
- [ ] The automatic take check (transcript, length, rhythm) and the stress check; the 0.7–0.9 s pause inside the
  two-sentence lines; the levels measured. Add them to the review adapters (Hebrew and English) with their patterns, so
  the parent hears the new kinds of line (rule: review load) and the 4 words.

### Task A3: Ship the assets (S) — after the parent's review of A1 and A2

- [ ] `node tools/review/cli.ts <adapter> ship` for each game; copy the chosen takes and pictures with the sync scripts
  into `src/spellquest/assets/audio/voice/`, `src/spellquest/assets/img/` (and the English audio folder); trim silence.
- [ ] Record each chosen request in `asset-sources/spellquest/audio.json`, `images.json` and
  `asset-sources/spellquest/english/audio.json` (the README's fields); add the spend line to the spec's *Budget* (or
  the asset-sources README's ledger, where earlier spends are).
- [ ] Tests: `npx vitest run src/spellquest/assets/audioFiles.test.ts src/spellquest/assets/preload.test.ts` and Task 2's
  pool test (38 words once the 4 files exist); `npm run check`.
- [ ] Commit `Word writing: the four pictures, their words and the new voice lines`.
- [ ] The release (not in this plan's build): when the voice lines have passed review, set `WORD_WRITE_RELEASED = true`
  on `main`, check on staging, then fast-forward `release` (spec *Gating*); and delete the gated English whole-word code
  (Plan decision 9).

### Task 18: The final whole-branch review (Opus) — after Task 17's fixes and Task A3 (or with A3 pending, noted)

- [ ] Give a fresh Opus agent the spec, this plan, `CLAUDE.md`, and `git diff origin/main...feature/dec-tuning` limited
  to this plan's files (the tuning's own review is separate). It checks every spec requirement against the code (the
  *Rule-by-rule check* list), the Review Focus items, the boundaries (`.dependency-cruiser.cjs`), that `stepDraw` and its
  tests did not change, the production flag, and the asset records; it runs `npm run check && npm run test:full`.
- [ ] It returns findings by severity; fixes go to Sonnet agents; the reviewer checks the fixes.
- [ ] Then write the state (built, open items, the release step) into this plan and the spec, and start a new session
  for the merge into `main`.
