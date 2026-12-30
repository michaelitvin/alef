# Letter Pop: the English letters (design, draft)

Working name; the parent may rename it. A new game (its own page, save and parent part), not a screen of English Spell
Quest. Status: draft for the parent. Next: image budget, mockups from parts, then the rule-by-rule review and the plan
(see CLAUDE.md, *Minigame Design Rules*).

## What it teaches

The 26 letters, upper and lower case, by **name** (the parent's decision, 2026-12-29), and the letter pairs that make
one sound. Hearing a letter's name and seeing both of its cases is the whole skill. Sounds of the pairs come from the
existing sound clips. Not in this game: words, spelling, blending (English Spell Quest does those).

Content:
- Single letters: a to z, each as `Aa`.
- Pairs: `ch sh th wh qu ck ng nk` and the vowel teams that the units file has: `ea ou oi oy aw ai ay ee oa ow oo igh`.
  **`au` is not in the units file** (`aw` is). Open question 1.
- Pairs have no name that a child knows, so the voice says the **sound** of a pair, not its spelling.
  Example: "sh" is asked with `snd-sh`. This is the one place where the game says a sound and not a name.

## The modes

One round = a spoken question + a screen of moving or still targets. All modes share one round engine; a mode is a
"round kind" that makes the targets and judges the answer (the same plug-in idea as Space Cat's `content.ts`).

| Mode | Parent's idea | What the child does |
| --- | --- | --- |
| **Pop the name** | 1 | The voice says a letter's name. Balls with letters (upper, lower, or either: set per level) float up. He pops the right ones. |
| **Pop the other case** | 2 | One big letter in one case shows (and is named). He pops only the balls that hold the same letter in the other case. |
| **Draw to pop** | 3 | The board sits at the bottom (portrait) or on one side (landscape). Letters drift slowly in from the other side. He draws the named letter in the right case, and that ball pops. |
| **Trace to pop** (easy draw) | 4 | The same, but the letter shows as a dotted outline on the board and he traces it. First level of Draw. |
| **Pop the sound** | 4 (sound) | The voice says the sound of a pair or of a pair plus a vowel (`cha`, `sha`, `too`). Balls hold sequences. |
| **Match pairs** | 1 (new) | Upper and lower balls float. He drags one onto its partner and they merge. No spoken question needed; the first merge is demonstrated. |
| **Memory flip** | 7 (new) | Cards face down. A card flips and shows a letter and says its name. Pairs: `A` with `a`, in later levels a pair with its sound. |

Kept for later (the parent's choice): letter -> picture word ("Pop the sound" with pictures), as a separate game or an
advanced level.

Modes unlock by level, not by switch (rule: all content on by default; the adaptive rules decide). The order of modes
for a new child: Pop the name -> Match pairs -> Pop the other case -> Memory flip -> Trace -> Draw -> Pop the sound.

## The order of letters (adaptive)

- Start with the easiest letters first. "Easiest" is a **fixed first order** that the parent can read: letters with
  few look-alikes and common sounds (for example `a m s t p n`), then the rest in groups. The group order is data
  (`logic/order.ts`), so the parent can change it.
- A letter enters play when the letters before it are known: for each letter the game keeps the predicted mistake rate
  (`src/shared/adaptive.ts`: `predictedMistakeRate`, `pickNearTarget`) and aims at about 1 mistake in 5.
- Look-alikes (`b d p q`, `n u`, `m w`) enter only after each of them is known on its own, and then come as a
  pair. Confusions are recorded by direction (asked, tapped) and the confused letter joins the board when its pair
  is asked.
- A mistake comes back after about 3 rounds, then about 8 (the shared spacing rule); never the same item twice in a row.
- Placement looks like normal play: the first rounds ask letters up the order, and 10 right in a row skip a group.
  A short probe upward every few play days.
- "Adapt as more kids learn": **I read this as "as this child learns more"** (open question 2).

## What we reuse (nothing is copied)

| Need | From |
| --- | --- |
| Pages, staging prefix, shell, pause, house, parent gate, voice queue, audio kit | `src/shared/` (`stagingStorage`, `shell`, `HomeButton`, `parentGate`, `gameAudio`) |
| Game shape: controller + bridge hook + canvas engine + screens + save + telemetry + parent part | `src/spacecat/` as the model (`controller.ts`, `usePlay.ts`, `canvas/`, `saveFormat.ts`, `telemetryLog.ts`, `parent/`) |
| Difficulty and spacing | `src/shared/adaptive.ts`, `src/spacecat/logic/spacing.ts` (move the spacing rule to `shared` if two games use it) |
| Letters, sound units, sound clips | `src/spellquest/english/content/units.ts`, `snd-*` clips |
| Letter strokes for Draw and Trace, and the stroke judge | `src/spellquest/english/data/strokes.ts`, `src/spellquest/policies/latinRow.ts`, `policies/draw.ts` |
| Latin font, glyph centring | `src/shared/latinText.ts`, `latinMeasure.ts` |
| English look (green), art, music | English Spell Quest's recoloured art, one more colour mapping if the parent wants another look |
| Home card and path station | `src/components/home/` (add a card like `SpaceCatCard.tsx`), `vite.config.ts` entry, `src/parent/registry.ts` |

A boundary rule (dependency-cruiser) lets the new game import `spellquest/english/content` and `data` but not its
controller or screens. If that import is not allowed today, move the letter data to `src/shared/` (a small refactor,
done first, as its own task).

## New assets

- **Voice, letter names:** `ln-*` has 8 of 26 clips (b d h m n p u w). Needs 18 more (`a c e f g i j k l o q r s t v x y z`)
  in the same voice and the same take style, then review on the review page. Upper and lower case use one name.
- **Voice, game lines:** the question lines ("pop the ...", "draw the ...", "find its partner", praise, hints, the
  first-time explanations), in the English course's voice and the feminine take where the game speaks to a girl
  (rules: `voice-wording.md`, `voice-delivery.md`, `pronunciation.md`; the line texts are checked there before
  recording). Number: to be counted in the line table.
- **Sounds for sequences** (`cha`, `sha`, `too`): not recorded today. Either record about 40 sequence clips or build
  them from the sound clips with a short gap (sounds worse). Open question 3.
- **Pictures:** reuse the English art (balls, a wizard or cat as the helper) and the green recolour. New: the
  ball/bubble with a letter, the pop effect, the card back and the drawing board. Image budget: open question 4.
  No emoji; icons are SVG.
- **Music and effects:** reuse the shared kit and the coded effects. A new pop, a merge, a flip. No music during
  questions (rule).

## Rules that shape the design (checked against `docs/minigame-rules/`)

- No written text on child screens; the letters are learning content (allowed on the English course; no Hebrew).
  The question is spoken, then asked again after any explanation.
- Balls are at least 56 CSS px and respond on finger-down. Moving targets are hard to tap on a real tablet: speed
  adapts, never shows the change, and **each ball moves on its own timing with no straight rows**; two answers never
  overlap (geometry test at each screen size).
- One wrong pop costs at most one heart per wave (action-game rule); the right ball glows and its name plays again.
  Wrong answers come only from letters he has learned and are clearly different, except the deliberate look-alike pairs.
- Draw: layout by screen shape (landscape on its side, portrait upright; the board moves, the round stays). Marks
  (the dot of `i` and `j`, the cross of `t` and `f`) in any order. Accept the parent-approved stroke orders.
- Pause button top-left in play, house on the cover, pause and end screens, parent gate (2 s hold + year).
- Demo for each new mode at the moment he first needs it, and the demo's round is his first round.
- Rewards at several paces (points per answer, kept total, a rare prize); digits only if marked for the no-text scan.
- Telemetry per item and per mode (asked, tapped, time, position, assets), exportable, with a size limit; confusions
  by direction. The parent's part: the letters he knows, the confusions, and switches that turn content **off** only.
- Verify with the no-text scan, the audio-versus-caption audit (if captions are used), real touch events for every
  drag and draw, and the `/verify` skill at phone and tablet sizes.

## Tasks (independent ones can run in parallel)

1. Shared refactor: letters and strokes importable by a second game (if the boundary rule needs it).
2. `logic/`: the letter order, the prediction and pick, the round kinds (pure, with unit tests).
3. Controller, bridge hook, save and telemetry (on `memorySavePort` and `instantSleeper`).
4. Canvas engine: floating balls, popping, geometry at all screen shapes; then the board for Draw and Trace.
5. Screens, cover, pause, end, and the demos.
6. Voice: the 18 letter names, the game lines, the sequences; the review page; the asset-source records in
   `asset-sources/letterpop/`.
7. Home card, page entry, parent part, docs (README, GLOSSARY, CLAUDE.md map).
8. QA agent: a findings list only; other agents fix.

## Decisions (the parent, 2026-12-29)

1. `au` stays out for now.
2. "Adapt as more kids learn" means: each device adapts to its own child, and the game logs telemetry (see
   [ADR 0004](../../adr/0004-one-telemetry-log-per-game.md)). The parent exports the logs; a script
   (`scripts/letterpop/analyse.ts`, like Space Cat's) reads exports from several children and suggests a new default
   letter order. The default order lives in data, so a later release can change it. No server.
3. Build all the tools; **voices are placeholders**. A script makes stub clips with a TTS tool (the parent named
   "BlueTTS"; how to call it is open) into the same file names and ids that the real voices will use. Every stub is
   listed in `asset-sources/letterpop/STUBS.md`, and the PR description says that the voices must be generated and
   reviewed on the review page before release. A test fails the release build while a stub is shipped as final.
4. Art: reuse what exists (Space Cat's cat ships and background, English Spell Quest's recoloured art, the shared
   look). If the mock needs a picture that does not exist, I write a prompt for Gemini (nano banana) for the parent to
   run; no paid generation by me.
5. The helper is a cat. The Space Cat pictures (by Igor, used with his permission, see `asset-sources/spacecat/`) are
   the first candidate; the mockup shows whether they fit a letter game.
6. First letters: `a m s t p n`, then `i o u e`, then the rest.
7. Start with lower case only; add upper case after 4 letters are known.

Still open: the name (working name Letter Pop), how stub TTS is called, the sequence clips (`cha`, `sha`, `too`: stubs
for a small first set).

## Not in version 1

Letter -> picture word, building pairs from single letters, hidden-letter hunt, the catch-the-letters game, a slow-motion
mode. (The parent held these on 2026-12-29.)

## Build status (2026-12-29)

The mockup (four screens, from the real parts) was approved by the parent the same day.

Done, on `feature/letter-pop`:
- The five cat sprites, cut out (`src/letterpop/assets/img/`).
- `src/shared/spacing.ts`: the spacing rule moved out of Space Cat (a second game needs it).
- `src/letterpop/content/items.ts`, `logic/` (order, state, pick, modes, rounds) with tests: 26 letters by name, 20 pairs by
  sound, 15 sequences; the order of the groups; look-alikes held back; lower case first, upper after 4 known items; a mode
  opens by what he knows; a streak of 10 opens a group.
- `scripts/letterpop/make-stubs.ts` and 47 stub voice clips (BlueTTS, Tamar, English), listed in
  `asset-sources/letterpop/STUBS.md`. **Not final: the voices must be generated and reviewed before release.**
  A test checks that every id has a clip and that every stub is listed. It does not fail while stubs exist (that would stop
  every deploy), so the merge PR must say it.

Built after that (steps 1-4, and the checks of step 5):
- Save `alef-letterpop`, store, save port, telemetry log (`alef-letterpop-telemetry`), the `PlayController` on `Sleeper`.
- The play surface: balls that drift up with their own timing (`field.ts`: positions are pure functions of time; a test checks
  no overlap at four screen shapes), popping on finger-down, drag-to-merge, memory cards, the drawing board.
- Screens (cover, play, pause cover, end), the audio on the shared kit, the cat's poses, `letterpop/index.html`, the build
  entry, the home card, the parent part, `scripts/letterpop/analyse.ts`, boundary rules, knip.
- Playwright run at tablet and phone size with touch: every mode but pop-the-sound and trace was driven to the end of a
  run with no page error. Not done: a listening check of the stub voices, a QA pass by another agent.

Judgement calls made while building (the parent can change any):
- **No hearts.** A run is 8 rounds. A round with a mistake or a hint counts as a mistake for the spacing; a time-out
  (45 s) counts as a time-out. A hint glows the right ball after 12 s.
- **Points**: 10 for a clean round, 5 for a helped one. A new best shows a cup.
- **Draw and Trace do not ask for the dots** of `i` and `j`; one wrong stroke is forgiven.
- **Balls rise** from the bottom and wrap to the top (the field is a sky); speed follows the predicted mistake rate.
- The parent section has no switches: it shows the groups and what he knows. The adaptive rules decide.
- `unlockAudio` now ignores a rejected `resume()` (Howler replaces a 48 kHz context on the first sound file; the pending resume then
  rejected with "AudioContext is closed", a page error on every game that played a sound first).

Still to do before release: generate and review the voices (18 letter names, 15 sequences, 14 lines; the stubs are BlueTTS),
check the licence of the BlueTTS model weights, and listen to every clip.
