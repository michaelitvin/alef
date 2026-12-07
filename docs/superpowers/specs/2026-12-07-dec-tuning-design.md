# Spell Quest tuning from the 2026-12-07 export (design)

The parent's decisions (2026-12-07), after the analysis of his telemetry export:

1. English placement check: a stage that has 2 misses never passes. Do **not** add a time rule ("no passing stages
   within minutes of each other" was rejected: he can come back later and really know more).
2. Hebrew Spell Quest, stage 4 (rehearse): more weight to tzeire, kamatz and the ק / א drawing. Make the spell book
   harder: it is almost error-free.

## What the export shows

- English placement: 15 answers, 5 misses, level 7. Stage 4 had 2 misses (duck, fish), but the walk went down to 3 and
  then up past 4 again. In play he then misses stage 3 to 6 skills (duck→dull, fish→fill, jex→yex, fime→fame).
- Hebrew tower: tzeire → holam-male / cholam / segol 5 times, shuruk → holam-male / kamatz 3 times.
- Hebrew drawing: wrong strokes on ק (12) and א (10), mostly `shape`. Failed drawn marks: kamatz `under:T` 9 of 22,
  dagesh + patach `inside:dot+under:bar` 6 of 10. Drawing is already about a third of his Hebrew time (median 67 s a
  visit, most idle events), so the weak items get a larger share **inside** the drawing visits, not more visits.
- Hebrew spell book: 25 words, all in `tiles` mode, 2 mistakes in all.

## A. English placement: a stage with 2 misses is a ceiling

Rule: when a stage has 2 wrong answers in the walk, his level is at most that stage. The walk never asks above it.

The walk table (`docs/superpowers/specs/2026-11-16-english-path-design.md`, Part 4) changes in one cell, plus one line:

| Event | Before his first miss | After it |
|---|---|---|
| right at s | go to s + 2 (at most 9) | if s has 2 right: go to s + 1, **but if s + 1 has 2 wrong, his level is s + 1**; else ask s again |
| wrong at s | ask s again | (no change) if s has 2 wrong: his level is s when s = 1 or s − 1 has a right answer; else go to s − 1 |
| s = 9 has 2 right | level 9 | same |

- Why one cell is enough: a ceiling comes only after a miss, so the jump of the first column never meets one. After the
  walk goes down from a ceiling c, the only way up again is the "2 right" cell at c − 1, which now ends the walk at c.
  If c − 1 also gets 2 wrong, c − 1 is the new (lower) ceiling.
- The 15-answer stop: no change. The stage asked is his level, and the walk never asks above the ceiling.
- The confirming rounds: no change. They ask only stages that the first column jumped over (before any miss), and a
  miss there can only lower the level.
- The real case under the new rule: duck ✗, chim ✓, fish ✗ (stage 4 has 2 wrong: the ceiling; stage 3 has no right
  answer, so go to 3), jex ✗, fox ✓, vap ✓ (stage 3 has 2 right; 4 is the ceiling) → **level 4**, after 6 answers, no
  confirmations. Stages 1 to 3 are seeded; jex's miss stays in his tallies (seeding never lowers a count).
- The spec's Part 4 table gets the same change.

## B. Hebrew stage 4: more rounds for his weak marks and drawings

How the weak items are chosen today, and why tzeire, kamatz, ק and א do not get more rounds:

- Reading (`logic/rounds.ts` `broomTarget`, `weakSubset`): the weak subset is the items with a letter or a syllable
  mix-up of 3 or more (`confusedIds`) plus the syllables of the one weakest vowel group (`weakestGroup`). It never reads
  the tower's mark data (`TowerTallies.confusions`, where the tzeire mix-ups are). A vowel group mixes a weak mark with
  a strong one (tzeire with segol, shuruk with kubutz), and `marksFor` picks the group's mark at random, so a weak
  mark gets half of its group's rounds at most. The gate (`WEAK_GATE` 0.25) turns the subset off when it is really
  weak. In the tower, `pickTarget` aims at 1 in 5 (`pickNearTarget`): a mark well above 0.2 gets almost no weight.
- Drawing (`logic/draw.ts` `drawWords`): a word is weighted by its first **letter** only. A drawn mark has no tally
  (`policies/draw.ts` logs `draw-mark` but records only `dr:<letter>:<script>`), so kamatz never gets weight. At most 1
  weak letter (`WEAK_RATE` 0.35) comes in a visit, and only when the weighted draw happens to pick it.

The change (stage 4 only, driven by his own tallies, no hard-coded letter or mark):

- **Weak reading marks** = the tower marks whose mix-ups as the asked mark total 3 or more (`TowerTallies.confusions`
  row sums). Today: tzeire (5) and shuruk (3). A pure function `weakMarks(tower)` maps the tower ids to the run's ids
  (`tzeire` → `tsere`, `holam-male` → `cholam-male`). Reason: the tower is where he reads marks alone, and the asked
  side is the mark he does not know (the tapped side is only the wrong guess).
- `broomTarget`: the weak subset also takes the syllables whose mark is a weak mark, and `marksFor` picks the weak mark
  of a group (tsere, not segol) in 2 of 3 rounds. `WEAK_GATE` 0.25 → 0.35. Estimate: 0.3 of the rounds near 0.35 and
  0.7 near 0.2 give about 0.25 a visit: still near 1 in 5.
- The tower in the Hebrew run at stage 4: the run passes the weak marks (a new `TowerEmbedded` field); `makeRound` then
  picks among them in `WEAK_SHARE` (0.3) of the rounds, with `pickNearTarget` inside the subset. English passes none.
- **Drawn marks get a tally:** `dm:<zone>:<shape>` (the telemetry's key, for example `dm:under:T` for kamatz). The mark
  judge records each mark of the round: a miss when it failed (the hand drew it), else right. Old rounds stay as they are.
- **A weak slot in each drawing visit:** at stage 4, the second word of a visit is the not-held word with the highest
  predicted rate of its letter and its first-syllable marks (`dr:` and `dm:` together). Today: ק (monkey), an א word,
  a kamatz word, or a dagesh + patach word (ball, house, butterfly). This replaces "at most 1 weak letter, by chance"
  with "exactly 1 weak word". The first word stays his best letter, and the hold (2 misses → 3 visits) stays. A visit
  has 4 words, so the weak share is 1 in 4, and the visits do not get longer or more frequent.
- Kamatz: the export shows it weak in drawing (9 of 22), and only as a wrong guess in the tower. So it gets its weight
  through the drawing slot, not through the reading subset. If the tower later shows kamatz mix-ups of 3, the same rule
  takes it in.

## C. The Hebrew spell book: one step harder

Today (`logic/spell.ts`): only `tiles` mode in Hebrew (`write` is English only). A word has 2 boxes and 3 wrong tiles;
2 wrong tiles are "near" (the box's letter with another vowel, or another letter with the box's vowel); same-sound
tiles are never offered.

The step: **every box gets its own letter with another vowel as a wrong tile**, and that vowel is the one he mixes up
with the box's vowel (`confusions.vowels`, else a random other group). The third wrong tile stays as today. So the
letter alone no longer finds the tile: he must hear the vowel of each syllable. The number of tiles stays (5), so the
layout and the finger size do not change (`interaction-input.md`). Rules checked: the two tiles differ in sound (another
vowel group), the same contrast as the broom's waves and the tower; same-sound tiles stay out (`game-play-learning.md`);
no new line, image or mode.

## How it stays play (rules checked)

No new screen, line, image or mode; the child sees no change (adapt without letting him see it). No timer. Drawing
gets no more visits. The visit stays near 1 mistake in 5. The English placement still looks like normal play. No asset,
so no asset review. The save gets only new tally keys (`dm:`), read as missing: no migration.

## Tasks (each runs `npx vitest related --run <files>` and `npx tsc --noEmit`)

All four are independent. B1, B2 and C each change `course/__snapshots__/hebrewBaseline.test.ts.snap`: build them in
parallel, and update the snapshot once, on purpose, after the merge (say so in the commit). The English baseline must
not move, except by A.

- **A. Placement ceiling.** `english/logic/placement.ts` (`stepPlacement`, the "2 right" branch), the spec table.
  Tests in `english/logic/placement.test.ts`: the real case above gives level 4 after 6 answers; a sweep over every
  answer sequence (2^15) never gives a level above the lowest stage with 2 wrong; the existing cases keep their levels.
- **B1. Weak reading marks.** `logic/rounds.ts` (`weakMarks`, `weakSubset`, `marksFor` at stage 4), `logic/stages.ts`
  (`WEAK_GATE`), `controller.ts` (`ctx()` carries the weak marks from the tower save), `tower/logic/rounds.ts`
  (`makeRound` option), `tower/logic/controller.ts` (`TowerEmbedded`). Tests: `logic/rounds.test.ts` (seeded rng:
  tsere syllables come more often at stage 4 with tzeire mix-ups of 5, not at stage 3; segol-only saves as before),
  `tower/logic/rounds.test.ts` (the weak share; no option: the old choice), the tower baseline unchanged.
- **B2. Drawn-mark tally and the weak slot.** `policies/draw.ts` (record `dm:` per mark), `logic/draw.ts`
  (`drawWords`: the weak slot). Tests: `policies/draw.test.ts` (a failed kamatz records `dm:under:T` as a miss),
  `logic/draw.test.ts` (seeded: the 2nd word is the weakest not-held word; a held letter is skipped; below stage 4 as
  before; 4 different letters a visit).
- **C. Spell book tiles.** `logic/spell.ts`. Tests: `logic/spell.test.ts` (each box has its letter with another vowel
  among the tiles; the vowel follows `confusions.vowels`; still 5 tiles; still no same-sound tile).

Then one QA agent: `/verify` at Hebrew stage 4 (drawing on; spell book on staging), and the English placement from a
fresh save that misses twice at stage 4.

## Open questions for the parent

1. English stages pass fast: stage 8 passed on its first 5 new answers, about 4 minutes after stage 7. Keep this
   fast-forward ("first 5 right") in the English course? (a) keep it; (b) English needs 8 of the last 10 only.
2. With the new rule his placement would give stage 4, not 7. (a) Leave his stage, and let the adaptive choice bring
   back the stage 3 to 6 skills; (b) run the placement again from the parent area (his stage goes down).
   Recommendation: (b), because he misses those skills in play.
