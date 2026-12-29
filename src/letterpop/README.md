# Letter Pop (`src/letterpop`): in progress

A new game for the English letters. The child hears a letter's name (or the sound of a letter pair) and pops, matches,
flips or draws the right one. A wizard-hat cat is the helper. Working name; the parent may rename it.
Design: `docs/superpowers/specs/2026-12-29-letter-pop-design.md` (decisions and build status).
Branch: `feature/letter-pop`. **Not playable yet:** there is no page, no screen and no canvas.

## The game

- **Teaches:** the 26 letters, upper and lower case, by name; 20 letter pairs by sound (`ch sh th wh qu ck ng nk ee oo oa
  ow ou oi oy aw ai ay ea igh`; `au` left out by the parent); 15 sound sequences (`sha`, `che`, `thu`…).
- **Seven modes**, which open by what the child knows (never by a switch):

| Mode | The child… | Opens after |
| --- | --- | --- |
| Pop the name | pops the balls that hold the named letter | start |
| Match pairs | drags a big letter onto its little partner | 4 known |
| Pop the other case | sees one case and pops the other | 4 known |
| Memory flip | flips cards to find a letter and its partner | 6 known |
| Trace to pop | traces the letter on the board to pop its ball | 6 known |
| Draw to pop | draws the letter from memory | 10 known and 5 trace wins |
| Pop the sound | pops the pair or sequence that the voice says | its pair is known |

- **Adaptive order:** `a m s t p n`, then `i o u e`, then the rest. A group opens when all but one of the last group are
  known; 10 right answers in a row open the next group at once. Aim: one mistake in five. A mistake comes back after about 3
  rounds, then about 8. Look-alikes (`b d p q`, `n u`, `m w`, `g q`) come one at a time and are wrong answers only when the
  child's own mistakes say so. Lower case first; upper case after 4 known items.
- **Telemetry and "learning from more kids":** each device adapts to its own child and keeps a local log that the parent can
  export. A later script (`scripts/letterpop/analyse.ts`) will read exports from several children and suggest a new default
  order. There is no server.
- **Helper:** the clock workshop's cat in a green wizard hat, five poses: idle, happy (on success), pounce (popping), oops
  (a mistake), drawing.

## Code added

| Path | What it is |
| --- | --- |
| `src/shared/spacing.ts` (+ test) | The repeat spacing rule, **moved** from Space Cat (a second game needs it); Space Cat now imports it from here (`saveFormat.ts`, `store.ts`, `logic/predict.ts`, `logic/ladder/mix.ts`) |
| `content/items.ts` | The 61 items (letters, pairs, sequences), their voice ids, look-alikes; reuses the English course's sound units and voice ids |
| `data/lines.ts` | The 14 game voice lines, how a TTS voice says each letter name and sequence |
| `logic/order.ts` | The groups in the order they open |
| `logic/state.ts` | The state (tallies, streak, confusions by direction, mode wins), what is open, `afterAnswer` |
| `logic/pick.ts` | The next item, and the wrong answers |
| `logic/modes.ts` | When each mode opens, the choice of the next mode |
| `logic/rounds.ts` | A round as data (balls, cards, the voice, the right ones) |
| `logic/types.ts`, `testkit.ts` | Shared types; test helpers |
| `content/items.test.ts`, `logic/logic.test.ts`, `voiceFiles.test.ts` | 27 tests |
| `scripts/letterpop/make-stubs.ts` | Makes the stub voice clips with a local BlueTTS server (voice Tamar, English) |

## Assets added

| Path | What it is |
| --- | --- |
| `src/letterpop/assets/img/cat-{idle,happy,pounce,oops,drawing}.webp` | The five cat sprites, cut out of the cyan; one common crop (521 × 640), so poses swap in place |
| `src/letterpop/assets/audio/voice/*.mp3` (47) | **Stub voices, not final:** 18 letter names (`ln-*`), 15 sequences (`sq-*`), 14 game lines (`lp-*`) |
| `asset-sources/letterpop/` | The chosen Gemini takes (`cat-*-take.png`), the prompts, `cutout.py`, and `STUBS.md` (every stub) |
| Reused, not copied | The English course's sound clips (`snd-*`) and its 8 real letter names (`ln-b d h m n p u w`); for the mockup only, the English sky and orb |

## Before it can ship

- **The voices must be generated and reviewed** (the stubs are text-to-speech placeholders). The merge PR must say so.
- Built since: the save and telemetry, the controller, the play surface, the screens, the page entry (`letterpop/`), the home card,
  the parent part, `scripts/letterpop/analyse.ts` (pools exports and suggests a better order), boundary rules. See the spec's build status.
- Run it: `npm run dev`, then `/alef/letterpop/`. `VITE_LETTERPOP_TEST=1` adds `data-right` to the balls (test hooks, like Space Cat's).
- Open: the voices are stubs (see `asset-sources/letterpop/STUBS.md`).
