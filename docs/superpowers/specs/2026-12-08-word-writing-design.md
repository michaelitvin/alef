# Spell Quest: whole-word writing (design)

**Date:** 2026-12-08. **Status:** draft; a builder check ran on 2026-12-08 and its findings are answered here (marked "after the builder check"); the parent answered the two open questions on 2026-12-08 (*The parent's answers*). **Builds on:** [the drawing design](2026-11-07-book2-drawing-design.md)
(stroke data, recognizer, glowing hand, writing lines, fonts, `draw-*` events), [the rehearse design](2026-11-24-spellquest-rehearse-design.md)
(the stage-4 cycle, the drawing judge, the door words), [the English path](2026-11-16-english-path-design.md) (Part 6
writing letters, Part 7 the spell book), [ADR 0008](../../adr/0008-one-engine-two-courses.md) (one engine, two courses), and
[the December tuning](2026-12-07-dec-tuning-design.md) (built in parallel on this branch; see *How it fits the December tuning*).
Read [docs/minigame-rules/](../../minigame-rules/README.md) first: every rule applies.

In this document **"the parent decided"** marks the parent's decisions, **"my call"** marks mine (the parent may correct
them), and *Left to the builder* lists what is open.

## Intent and why

The drawing screens teach one letter: the first letter of a heard word. The child now reads whole words (Hebrew stage 4,
the doors) and writes letters well enough that the parent wants more writing: "drawing is important now; more drawing is
welcome". Longer drawing visits were proposed and the parent rejected them (the December tuning's answers). He wants a
new screen where the child writes **a whole short word**.

Writing a whole word is a different skill from writing its first letter: he must hold the word's spelling in memory,
write its letters in order, keep them on the lines at one size, and use the final form at the end of a Hebrew word. The
English path's research (spec Part *Intent*) found that spelling and handwriting help reading, and that feedback that
shows the right answer helps much more than right or wrong only. So each word goes from copying, through a short look,
to dictation, and the model word comes back at the end so that he sees his word beside it.

## Goals, non-goals, anti-goals

**Goals**
1. A new screen in Spell Quest, in **both courses** (Hebrew and English), where he writes a whole short word, one letter
   in each slot (the parent decided: a separate screen).
2. **Three steps per word** (the parent decided): (1) **copy**: the model word, in the script he must use, is above the
   writing lines, and he writes it below; (2) **flash**: the model shows for about 2 s, fades, and he writes from memory;
   (3) **dictation**: no model; he hears the word and sees its picture, and a hint is there when he needs it.
3. The word's step adapts to him: a word moves up a step when he writes it well, and down when he needs help.
4. In every step it is clear whether he writes in **print or handwriting** (the parent decided).
5. **Hebrew without nikkud** (the parent decided): the words are written as adults write them.

**Non-goals**
- Free writing on one line with no slots (approach B, rejected below).
- Sentences. Hebrew words longer than 4 letters. (English takes the spell book's written words, up to 7 letters: see
  *English: whole words in one place*.)
- English cursive (a non-goal of the English path: the English course is print only).
- Nikkud, dagesh or the ש dot in whole words. The drawing screens keep teaching the marks.
- Same-sound spelling rules (ת/ט, כ/ק, ס/שׂ, א/ע) as their own lesson. The word's own spelling is what he copies and then
  remembers.

**Anti-goals** (a failure even if it works)
- Failing a correct, wobbly word. The recognizer's forgiving tolerances stay, and the lines are told, never failed.
- Dictation as a test that he cannot pass: a word reaches dictation only after he has copied it and written it from a
  flash, and a hint is always there.
- Losing hearts on this screen, or a timer on his writing.
- Text on a child screen other than the learning content (the model word, his letters, the sample letter of the
  script badge: see *The script cue*).
- A change to the Hebrew run below stage 4, or to the English run, other than the new screen in the cycle.

## The screen

The board is the drawing screen's board (`logic/drawLayout.ts` `BOARD`, the dark slate, and `PIC`, the word's picture
beside it). On it, from top to bottom: the **model row** (the model word in the visit's script, when the step shows it),
then the **writing lines** (Hebrew: the drawing's top line, middle line, baseline and the line below; English: the four
Latin lines), and on the lines **one slot per letter**: a framed box, Hebrew from right to left, English from left to
right, each as wide as its letter in that script (placed by measured widths, rule). The slot he writes in glows softly;
the others are faint. In Hebrew, the **script badge** sits beside the lines (see *The script cue*). The hint is the top
bar's question mark, as on every screen. The picture shows in every step.

Sketches (Hebrew, print, the word גמל, camel; the screen is right to left; `[   ]` is an empty slot, `[▒▒▒]` the slot that
glows):

**Step 1, copy.** The model stays above the lines for the whole word.

```
 [pause]                                         [?]   coins  stars  hearts
 ┌──────────────────────────── slate ─────────────────────────┐  ┌────────┐
 │                        ג מ ל          (model, print)          │  │        │
 │  ──────────────────────────────────────────────── top       │  │ camel  │
 │                [   ]   [   ]   [▒▒▒]                 (א)    │  │picture │
 │  ──────────────────────────────────────────────── baseline  │  └────────┘
 │  - - - - - - - - - - - - - - - - - - - - - - - -  below      │
 └──────────────────────────────────────────────────────────────┘
          (א) = the script badge: א in print, or א in handwriting
```

**Step 2, flash.** The same board. The model shows while the word plays and for about 2 s after it, then fades (about
300 ms). His first pen-down also fades it at once. Then the model row is empty.

```
 │                        ג מ ל    → fades after ~2 s, or at his first pen-down   │
 │                [   ]   [   ]   [▒▒▒]                 (א)                        │
```

**Step 3, dictation.** No model row. He hears the word (it plays again when he waits) and sees the picture. The slots
show how many letters the word has (as the spell book's boxes do).

```
 │                       (empty model row)                                       │
 │                [   ]   [   ]   [▒▒▒]                 (א)                        │
```

**How the model is drawn** (my call, after the builder check). The handwriting model is drawn from the stroke data:
the same paths that the glowing hand draws, shown as finished letters (no animation), not set in the Dana Yad font. So the
model and the checker never disagree, and he never copies a form that the checker then fails (anti-goal: never fail a
correct word). The print model may stay in the print font (Sigalit) only for letters whose print stroke data matches the
font's form; the builder checks each letter, and draws any letter that differs from the stroke data too (or all print
letters, if that is simpler). Check especially ף ץ ק in handwriting. The same rule covers the hint's flash and the model
that fades in at the end of a word. English: the Latin stroke data follows Andika's shapes (English Part 6), so the
English model may use the font; the builder checks it the same way.

**The end of every word.** When the last letter is written, the model word fades in above his word (also in copy, where
it is there already), so that he sees his word under the right one. The picture bounces, the voice says the word, a star.

**Final letters.** A word that ends in a final letter (עין, עץ, קוף) has a final-form slot: the stroke data has the 5
finals in both scripts (`data/strokes.ts`), and a final that goes below the baseline (ן ף ץ) has room down to the line
below. When he writes the ordinary form at the end (נ for ן), the checker finds wrong strokes and the hand shows the final
form, as for any wrong stroke.

### The script cue

My call, for the parent's goal 4:
- **Hebrew:** a round **script badge** beside the writing lines, at the start of the lines (the right side): a small cream
  plate with one fixed sample letter, **א**, in the visit's script (drawn as the model is: see *How the model is drawn*). It is
  the same pair that the home path's two drawing stations show (`StationPic`, `glyph` and `hand`), so it is one symbol
  with one meaning across the game. It stays in all three steps, also in dictation, where nothing else shows the script.
- On the **first word of each visit** the voice says the script (`write-print` or `write-hand`), and the badge glows on
  the word "דְּפוּס" or "יָד" (rule: what the voice names glows).
- The model in copy and flash is in the same script as the slots, and the hand of a hint writes in that script.
- **English:** no badge and no spoken cue. The English course is print only, so there is nothing to tell apart (rule:
  remove cues that the child does not need). The model is in the course's print font (Andika).

### The hint

The parent decided that a hint is there in dictation. My call, the same in all steps:
- **First tap** on the question mark: the whole word flashes in the model row in its script for about 2 s, then fades.
  In copy (the model is there), the first tap goes to the second level.
- **Second tap** (in the same word): the glowing hand writes **the next letter only** (the letter of the slot that glows),
  then fades; he writes that letter himself (the drawing's demo, `needsDemo` style, for one slot).
- Every further tap repeats the second level for the slot that glows then.
- A hinted word counts as **helped** (see *Judging*).
- His pen-down removes a hint at once (the flash, the hand): rule *Hints*, "remove the hint at once when he puts the pen
  down". In flash and dictation this also keeps them as memory steps: he cannot copy from a hint while he writes.
- **No automatic hint.** At 8 s without a stroke the voice asks again and says the word (the drawing's idle rule). At 16 s
  the question mark glows, but nothing opens by itself. This is a deliberate exception to the rule "show a hint by itself
  after a long time": in dictation the hint shows the answer, and a hint that opens by itself would turn dictation into
  copying. The merchant's question mark has the same exception (`TopBar` `hintGlow`).

## The flow of one word

1. The board comes: the picture, the lines, the empty slots, the badge (Hebrew), and the model row as its step says.
2. First word of a visit, Hebrew: the script line plays and the badge glows.
3. The first time he meets each step (once per save and course, rule: explain at the moment of first need):
   copy: `demo-write`, while the glowing hand writes the first letter in the first slot; then the hand fades and he
   writes that same letter himself (rule: the demo's round is the first round he plays). Flash: `write-flash` before the
   flash. Dictation: `write-listen`, then `write-help` while the question mark glows.
4. The word plays (`w-<id>` in Hebrew; the English word clip). In flash, the model shows as the word plays, then fades.
5. **Copy only:** before a letter that he has never drawn in this script (no `dr:<letter>:<script>` tally: in Hebrew
   most middle and last letters, such as ר ז מ י ה and the finals, were never asked by the drawing screens), the glowing
   hand writes it in its slot first, as the drawing's per-letter demo does. In flash and dictation no demo plays.
6. He writes letter by letter. Each stroke is judged when the finger lifts, by the drawing's checker for that slot's
   letter. A right stroke turns gold and stays. A wrong stroke fades, the hand shows that one stroke (`draw-again` on the
   first wrong stroke of the word only), and he draws it again. After `DRAW_TRIES` (3) wrong tries of one stroke, the hand
   draws it for him and the letter goes on (no dead end). When a letter is done, a soft `stroke` sound plays and the next
   slot glows.
7. After the last letter: the lines are told at most once per word (the first letter that left the lines: its outside
   part glows orange, and `line-tall`, `line-low` or `line-small` plays; it never fails the word).
8. Done: the `drawn` sound, the model fades in above his word, the picture bounces, the word plays again, a star and the
   streak (as the drawing does). The word's step is updated (silently: no line).

A pause starts the same word again from its first slot (the drawing's resume rule in `buildDraw`).

## One visit

- **3 words a visit** (my call), in both courses, also at the last stage. A word is several letters, so a visit is about
  as long as a drawing visit of 4 letters plus their marks, or a little longer.
- **Order in the visit** (my call): the order of the picking priority below (copy and flash words first, a warm start;
  the dictation or review word after them).
- **Script (Hebrew):** a visit is in one script. The visits alternate: print, then handwriting, then print (the save keeps
  the last one). Handwriting comes at every stage where the screen is open, as the `draw-hand` screen does today. English:
  print always.
- **No hearts are lost** on this screen. The hearts row stays visible and unchanged.
- One star per word, and the streak grows by one per word, as on the drawing screens.

### Which words

- **Hebrew** (my call; the brief said door words, but the door words have no final letter by design, `data/words.ts`): every
  picture word of `WORDS` whose plain spelling has **2 to 4 letters**. That is the 21 door words and 14 word-link words
  (lion, mouse, eye, butterfly, tree, fire, door, island, monkey, banana, strawberry, fish, horse, pineapple): 35 words,
  each with its picture and its approved `w-<id>` clip. Three bring a final letter: עין (ן), עץ (ץ), קוף (ף). No word
  of the game has ם or ך, so four new words come for them (the parent decided: "make it complete"; see *New words for ם
  and ך*). With them the pool has all five finals. The crown (כתר) leaves this screen's pool, because the new king
  (מלך) wears one (see there); the crown stays on the doors and the drawing.
- **Plain spelling:** the full spelling that books without nikkud use (rule: "use the spelling that the child sees in
  books, full spelling, with vav where the reading has it"). For 34 words it is the bare letters of the pointed word. One
  differs: אֹהֶל is written **אוהל** (4 letters). `Word` gets an optional `plain` field for it; the builder checks every word
  against a dictionary's full spelling and adds `plain` where it differs.
- **English** (my call, checked against the content): the real words of his opened stages with **3 or 4 letters** and a
  picture and a voice clip, whose every letter he has written alone (`writtenAlone`, the rule of English Part 6). At
  stage 2 that is up to 13 three-letter words (dog, cup, cat, bug, bus, bag, bed, net, sun, pot, pig; map, fan from stage 1);
  stage 3 adds hat, log, fox, box; stage 4 adds the first four-letter picture words (duck, sock, bell, doll, fish, ring,
  king, sink). A word of two-letter units (duck, fish, ring) has one slot per letter, as the written spell book does.
  So the English screen opens at **stage 2**, as the drawing's whole words do.
- **English from stage 4** (the parent decided that whole words live only here: see *English: whole words in one place*):
  the spell book's written words join the pool: the real words that the spell book asks at his stages (never heart
  words, at most `MAX_BOXES` units, up to 7 letters), every letter written alone. Most have no picture from stage 4 (the
  spell book shows none there), so their dictation is by ear alone, as the spell book's was. The longest word (7 letters)
  is the layout's fit case.
- **Which words come** (my call, `logic/write.ts`, pure):
  - **A visit's 3 words, in this priority** (my call, after the builder check):
    1. up to **2 in-progress words** (at the copy or flash step), those he met longest ago first;
    2. then **1 word due for dictation or review**: a word at the dictation step, or a known word whose rest is over;
    3. then **new words** fill the visit (they enter at copy), shortest first (2-letter Hebrew words before 3, 3 before 4),
       at random within a length.
    If no dictation or review word is due, in-progress words and then new words fill its place. A word in progress comes
    back in the next visit until it moves on.
  - The step is kept **per word, shared across the scripts** (my call, after the builder check): a clean write in print or
    in handwriting counts for the same word. So a word needs **6 clean writes** from copy to known (2 per step), across
    any visits and scripts. The `ww:<word>:<script>` tallies stay per script, for the parent's table and the weak choice.
  - A word that he wrote cleanly 2 times in a row in dictation is **known**. It rests and comes back for one dictation
    write after 3 visits, then 8, then 20 (rule: growing and uneven gaps). A slip there puts it back to flash.
  - Never the same word twice in a visit, and not the word of the drawing visit just before in this cycle.

### New words for ם and ך

The parent decided (2026-12-08): "make it complete". Four new Hebrew picture words of 2–4 letters, two that end in ם and
two in ך, each with a picture and a voice take. The choices are my calls; the parent sees each picture through the review
kit with the word hidden first (rule: "what will the child call this?").

| Final | Word (pointed; plain spelling) | Why |
| --- | --- | --- |
| ם | **סֻלָּם** (ladder; סולם, 4 letters) | One obvious name; an everyday object. The picture is a plain wooden ladder leaning on nothing, unlike the ladder screen's rungs; it never shows on the ladder screen or its station, so it does not act as an icon. |
| ם | **יָם** (sea; ים, 2 letters) | A short word, as the pool's עץ and אש. The picture is open water with waves to the horizon: no sand (else "חוֹף"), no boat (else "סִירָה"), no people. |
| ך | **מֶלֶךְ** (king; מלך, 3 letters) | The name a child gives a figure with a crown, a robe and a sceptre. The crown (כתר) would compete with it, so the crown leaves this screen's pool (it stays on the doors and the drawing). A cartoon king, not a real person. |
| ך | **כְּרִיךְ** (sandwich; כריך, 4 letters) | The word kindergartens teach; cut in two triangles with the filling showing. Bread (לחם) is not chosen for ם, so the two do not compete. Some children say "סֶנְדְּוִויץ'". Kept (the parent's review, 2026-12-12): on this screen he never has to name the picture; the voice says the word in every step (copy, flash and dictation all play it), so a second name does not block him, and the screen teaches the word כריך. The picture review still checks that it reads as a sandwich. |

**Spares** (used only if a chosen picture is rejected; each checked against the word list):
- ם: **לֶחֶם** (bread, a whole loaf; only if the sandwich goes), **גֶּשֶׁם** (rain from a cloud; the rule keeps winter words
  out, so it is the last spare).
- ך: **בֶּרֶךְ** (knee: a child may say "רֶגֶל"), **דֶּרֶךְ** (a path: a child may say "שְׁבִיל" or "כְּבִישׁ").

Not chosen: שׁוּם (garlic: a child says "בָּצָל"), מַיִם (water: "כּוֹס" or "בֶּרֶז"), קוֹסֵם (the player is a wizard: one
character once on a screen), מַלְאָךְ (religious), words with people. None of the chosen pictures can read as innuendo
(rule), none looks like a UI icon or a heart, and none needs snow or a foreign everyday thing.

**Where they go:** only the writing screen's pool. They are not door words (the door words have no final letter by design,
and need syllable data and key pairs: not trivial), and not drawing or word-link words (a first letter or first syllable
only: the drawing's pool and its baseline do not change). The builder puts them in a list beside `WORDS` (or a flag), so
`drawWords`, `wordLinkFor` and the doors never pick them. A new word joins the pool only when its picture and its voice
take have shipped; until then the screen plays without it (as the English doors wait for a picture).

**Budget and review** (rules: art-generation, asset-review): 4 pictures, each from 3 candidates on the Spell Quest
picture-word style sheet (12 image generations), cut out from a flat background; 4 voice takes, 2 candidates each (8
takes), with the nikkud checked in a dictionary and the final consonant audible (מֶלֶךְ, כְּרִיךְ: the final k must be heard).
A spare costs 3 images and 2 takes more, only if needed. The parent agrees the spending limit before generation, and the
spend is recorded. The requests of the chosen takes go to `asset-sources/spellquest/` when they ship.

## Judging: per letter, then the word

The drawing's checker judges each letter in its own slot (approach A): `LetterChecker` per slot, the strokes in letter
units from the slot's origin, a pen lift that splits a stroke accepted, every stroke order that the parent approved
accepted. A tap is no stroke. English dots and crosses (i, j, t, f) follow the Latin row's mark rule (`latinRow.ts`: any
order, also after the next letter). Hebrew words have no marks.

What one word counts as (my call):
- **Clean:** no hint, the hand drew no stroke for him, and at most **1 wrong stroke** in the whole word, which he put right
  himself. (The Hebrew drawing judge of the rehearse design allows the same one corrected try.)
- **Messy:** 2 or more wrong strokes in the word, or the hand drew a stroke for him after `DRAW_TRIES`.
- **Helped:** he used the hint (either level). Helped wins over messy.

**Steps** (my call): the step belongs to the word, in both scripts. A clean write adds 1 to the word's clean count; 2 clean writes in a row move it up a step (copy →
flash → dictation → known). A messy or helped write moves it down one step (not below copy) and sets the count to 0. A
messy write in copy stays in copy.

**Tallies** (the save's `tallies`, through `recordAnswer`):
- `ww:<word>:<script>`: right when clean, a miss when messy, `helped` when helped (counted apart, never as right: rule
  *Parent tracking*).
- `sc:write`: the screen's tally, **one entry per word** (my call): clean = right; messy or helped = a miss. The mastery
  rules read it, but they never halve or skip this screen (see *The run*).
- `dr:<letter>:<script>` for each letter written in **flash or dictation** without a hint: a miss when that letter had 2 or
  more wrong strokes or a hand stroke. These are the same skill as the drawing screens (the letter's shape from memory),
  so a letter that he cannot write inside words gets more weight in the drawing. Copied letters are not recorded there
  (he sees the shape).
- **The stage pass** (my call, after the builder check). English: a write at the **dictation** step (also a known word's
  review) counts in the stage pass and in the word's own features exactly as the English drawing's whole-word rounds do
  today (`drawAnswer` with `asked`: `course.rounds.features(asked, 'draw')` and `isNewStageChoice`); clean is right,
  messy or helped as the drawing counts them. Copy and flash writes do not count (he sees the word). Hebrew: never
  counts (the screen is only at stage 4, the last stage, which does not pass).

**The 1-in-5 rule.** The step rule puts each word at the step he can do; up after 2 clean, down after 1 slip. The builder
checks with a simulation of the step rule and of the picking priority above (2 in progress, 1 dictation or review, new
words to fill) (a child who slips at 30% at the step above his level and 10% at his level)
that a visit's miss rate stays near 1 in 5, and changes "2 clean" to 3 if it does not.

## The save

Both courses use Spell Quest's store factory, so one change serves both saves (`alef-spellquest-he`, `alef-spellquest-en`):
- `writeSteps?: Record<string, WriteRec>`, key `<word>` (one step per word, shared across the scripts), with `WriteRec = { step: 'copy' | 'flash' | 'listen' | 'known'; clean: number; restUntil?: number }`
  (`restUntil`: the write visit number when a known word comes back).
- `writeVisits?: number` (the visits so far, for the rest gaps) and `writeScript?: 'print' | 'hand'` (the script of the
  last Hebrew visit).
- Optional fields, read as `{}`, `0` and `'hand'` (so the first visit is print) when missing: **no version change, no
  migration step**, as for `drawRecent` (optional, read as `{}`); `drawHeld` has its default in the store's fresh save
  (`store.ts`), and the new fields may have theirs there too. Old saves load as they are.
- The progress reset of each course (`parent/reset.ts`, `english/parent/reset.ts`) clears the three fields.
- The tallies `ww:` are new keys in `tallies`: no migration.

## The run: place in the cycle, visits, gating

- **New screen id** `write` (`logic/predict.ts` `ScreenId`), its view `screen: 'write'`, its component
  `components/screens/WordWrite.tsx`, its policy (see *How it is built*).
- **Place in the cycle** (the parent's review, 2026-12-12: letters before words): the **last screen of the cycle** in both
  courses, after the single-letter drawing and after the spell book.
  - Hebrew: **only at stage 4**, in the rehearse cycle (my call, after the builder check): `REHEARSE_ORDER`:
    `… 'ghosts', 'doors', 'spell', 'write'` (the drawing screens come earlier in that order). On production, while the
    spell book is held back: `… 'doors', 'write'`. `ORDER` and `VISIT` (below stage 4) do not change.
  - English `EN_ORDER`: `… 'doors', 'spell', 'draw', 'write'`.
- **When it opens:** Hebrew at stage 4 (writing a whole word after reading whole words; below stage 4 the run is as
  today). English from stage 2, with an **explicit gate**: `enScreensOfStage` returns all of `EN_ORDER` at every stage
  except the ghosts at stage 1, so it must also leave out `write` at stage 1. And only when the word pool has a word: else
  the visit ends at once, as the spell book's visit does when it has no round.
- **Visit lengths:** 3 words in `REHEARSE_VISIT` and `EN_VISIT`; 4 in `SESSION_LENGTH` (a session from the home path:
  about the effort of 10 answers).
- **Never halved nor skipped** (my call, after the builder check; the parent: drawing is important now, more is
  welcome): the pass's mastery rules (`visitLength`, the skip in `nextOf`) never halve or skip `write`, in both courses
  and at every stage. This is a keep of its own on the course's stages (for example `CourseStages.alwaysKeep: ScreenId[]`),
  not tied to `rehearse`, which only Hebrew has.
- **Run length** (rule: every screen comes up in a usual run): the screen costs no hearts, so it does not shorten a run;
  it makes a cycle about 3 minutes longer. Runs end on the broom; the next run starts after it (`runStart`), so the new
  screen comes up in the same runs as the doors, the spell book and (English) the drawing just before it. The builder re-runs the Hebrew and English run simulations and records
  the screens per run.

### Gating

- **The drawing setting.** `write` is a drawing screen: it joins `stages.drawing` in both courses, so the parent's existing
  switch ("Drawing screens in the game") turns it off with the other drawing screens. No new setting (my call: one switch,
  as the rule says, to turn content off). Note for the builder: today `cycleOf` keeps a drawing screen on the drawing
  setting **alone** (`run.ts`); for `write` the setting must be an extra condition beside its stage (`screensOfStage`), not
  a replacement.
- **Production** (my call, the same pattern as the Hebrew spell book, `src/shared/hebrewSpell.ts`): a flag
  `WORD_WRITE_RELEASED` in `src/shared/wordWrite.ts`, and `WORD_WRITE_AVAILABLE` true on staging, the dev server, tests
  and the verify build, or when released. Where it is false: the screen is not in either cycle, not on the home path, not
  a station link, and not in the gallery. It is released when its new voice lines have passed review: set the flag on
  `main`, check on staging, then fast-forward `release`. A test builds the production flag (as `hebrewSpellGate.test.tsx`).
- **English** is held back on production as a whole (`english/available.ts`), so on production only the Hebrew screen
  waits for the flag.
- **Production order** while the Hebrew spell book is held back (the parent's review, 2026-12-12): `… 'doors', 'write'`
  (the spell book is missing). The rehearse order then ends with ghosts, doors, writing: three calm screens. That is acceptable: the run ends on the
  broom, and the next run starts on the cauldron.

## Voice lines

New lines follow `voice-wording.md`: natural spoken words, a feminine take for every line that addresses the child, no
"!", no "…", no "עוֹד" or "קְצָת" (known wrong in Spell Quest), and an impersonal form where it reads naturally (one take
for both). Stability 0.5, tag `warmly`. A native reviewer checks each line in its sequence before generation, and the
parent hears them through the review kit (new kinds of line: rule and review-load practice).

**Hebrew** (`src/spellquest/data/lines.ts`; the masculine text, then the feminine):

| id | where it plays (sequence) | masculine | feminine |
| --- | --- | --- | --- |
| `demo-write` | first copy ever: board → line (the model glows on "לְמַעְלָה") while the hand writes the first letter → the word → he writes | תִּכְתֹּב אֶת כָּל הַמִּלָּה, אוֹת אַחַר אוֹת, כְּמוֹ שֶׁכָּתוּב לְמַעְלָה. | תִּכְתְּבִי אֶת כָּל הַמִּלָּה, אוֹת אַחַר אוֹת, כְּמוֹ שֶׁכָּתוּב לְמַעְלָה. |
| `write-flash` | first flash ever: board → line (the model appears on "הַמִּלָּה") → the word → 2 s → fade | תִּסְתַּכֵּל טוֹב עַל הַמִּלָּה: הִיא תֵּעָלֵם, וְאָז תִּכְתֹּב אוֹתָהּ בְּעַצְמְךָ. | תִּסְתַּכְּלִי טוֹב עַל הַמִּלָּה: הִיא תֵּעָלֵם, וְאָז תִּכְתְּבִי אוֹתָהּ בְּעַצְמֵךְ. |
| `write-listen` | first dictation ever: board → line → the word | הַפַּעַם הַמִּלָּה לֹא כְּתוּבָה. תַּקְשִׁיב, וְתִכְתֹּב אוֹתָהּ: | הַפַּעַם הַמִּלָּה לֹא כְּתוּבָה. תַּקְשִׁיבִי, וְתִכְתְּבִי אוֹתָהּ: |
| `write-help` | after `write-listen` and the word, first dictation only; the question mark glows | צָרִיךְ עֶזְרָה? אֶפְשָׁר לָגַעַת בְּסִימַן הַשְּׁאֵלָה. | (one take: impersonal) |
| `write-print` (2 variations) | first word of a print visit, before the word; the badge glows on "דְּפוּס" | הַפַּעַם כּוֹתְבִים בִּכְתַב דְּפוּס. / עַכְשָׁו כּוֹתְבִים בִּכְתַב דְּפוּס. | (one take: impersonal) |
| `write-hand` (2 variations) | first word of a handwriting visit; the badge glows on "יָד" | הַפַּעַם כּוֹתְבִים בִּכְתַב יָד. / עַכְשָׁו כּוֹתְבִים בִּכְתַב יָד. | (one take: impersonal) |

Reused, no new take: `q-spell` (3 variations, with feminine takes: "תִּכְתֹּב אֶת הַמִּלָּה:", …) when he waits 8 s, then the
word; `draw-again`; `line-tall`, `line-low`, `line-small`; `streak`; the word clips `w-<id>`. `q-spell` has no voice files
yet (the spell book is held back on production); generating them for this screen also serves the spell book's release.

Pronunciation checks (`pronunciation.md`): the feminine future verbs (תִּכְתְּבִי, תִּסְתַּכְּלִי, תַּקְשִׁיבִי) with an open
transliteration that marks the stress; "בִּכְתַב" said "bikhtav"; "תֵּעָלֵם" with its stress on the last syllable.

**English** (`src/spellquest/english/data/lines.ts`, instruction voice, `WARM`):

| id | where | text |
| --- | --- | --- |
| `demo-write` | first copy ever, while the hand writes the first letter | Write the whole word, one letter in each box, just like the word on top. |
| `write-flash` | first flash ever, before the flash | Look at the word. It will hide, and then you write it. |
| `write-listen` | first dictation ever, then the word | This time the word is not there. Listen, and write it: |
| `write-help` | after it; the question mark glows | Need help? Tap the question mark. |

Reused: `q-draw-word` (3 variations) when he waits, `draw-again`, `draw-dot`, `draw-cross`, the word clips. No script line.

**Sounds:** no new sound. `stroke` for a right stroke and a finished letter, `drawn` for the word. The flash's fade is
silent. **Music:** none while he writes (a calm screen, as drawing).

## Images

**Four new images** (the parent decided, 2026-12-08): the pictures of סולם, ים, מלך and כריך (`pw-ladder`, `pw-sea`,
`pw-king`, `pw-sandwich`), see *New words for ם and ך* for the budget and the review. Nothing else is new: the board, the
slots, the lines, the hand and the picture frame are the drawing screen's, and the other word pictures exist (Hebrew
`word-*` and `pw-*`; English `pw-<word>`). Four new voice takes go with them (the words, not lines). The script badge is drawn in code: a cream SVG plate
and the letter in the game's fonts. The home station's picture is drawn in code too (see *Home path*).

## Telemetry

The events go to the course's own log (ADR 0004: `alef-spellquest-he-telemetry` or `alef-spellquest-en-telemetry`) through the run's
`track`, in the compact form of ADR 0007 (a new key list gets its own schema; nothing else changes).
- `write-start {word, script, step, letters}`: a word's board is up (`letters`: the plain spelling).
- `draw-stroke {…as today, screen: 'write', box}`: each judged stroke, the drawing's event with the slot's index. One
  event name keeps the parent's per-letter stroke analysis (the December export's "wrong strokes on ק") over both screens.
- `draw-lines {letter, kind, screen: 'write'}`: the line feedback.
- `write-letter {word, box, letter, wrongStrokes, handStrokes}`: a letter is done.
- `write-hint {word, level: 1 | 2, box}`: a hint tap (level 1 the flash, level 2 the hand). The 16 s glow is
  `write-hint-glow {word}`.
- `write-done {word, script, step, result: 'clean' | 'messy' | 'helped', ms, wrongStrokes, handStrokes, hints}`.
- `write-step {word, script, from, to}`: the word's step changed (also to `known`, and back from a rest).
- The `visit` event of the pass and the abandon events stay as they are.
- **Roll-up:** `runFacts` (`telemetryLog.ts`, both courses) folds `write-done` into a fact for the item
  `ww:<word>:<script>` (right = clean, `helped` apart), so an evicted chunk keeps the word results.
- The test fixtures (`src/shared/__fixtures__/telemetry/generate.ts`) get the new events, so the codec's goldens cover them.

## Parent area

- **Hebrew section** (`src/spellquest/parent/Settings.tsx`) and **English section** (`english/parent/`): a table "Word
  writing": each word that he has met, with its step (copy / from a short look / from dictation / known; one step for
  both scripts), and per script (from the `ww:` tallies) its clean writes out of its writes and its helped writes. The words are shown in their script (parent text may show
  Hebrew and Latin). Known words go to the end.
- The drawing setting's explanation gets one sentence (rule: a label that a parent understands): "Drawing screens in the
  game: … and a word-writing screen at the end of each round of screens: he copies a short word, then writes it after a short look, then from
  dictation. Off turns all of them off." In English the same sentence.
- The per-screen table lists `write` with the other screens (it reads `sc:write`).
- The last-stage line (rehearse) says nothing new: the screen is not only for the last stage in English.

## Home path and gallery

- **Home path:** a station `write` on each path, the last station (the parent's review, 2026-12-12: letters before words;
  Hebrew `stations.ts`: `learn: 'כתיבת מילה שלמה'`; English
  `englishStations.ts`), only where `WORD_WRITE_AVAILABLE`. Its picture is drawn in code: three small framed slots on a line,
  the first with א in print (English: `a`). `StationPath`'s reading count leaves it out, as it leaves out the drawing
  stations.
- **Gallery** (`screens/Gallery.tsx`): `write-copy`, `write-flash`, `write-listen` (Hebrew print, stage 4; English print,
  stage 4, through the `en` override), `write-hand` (Hebrew handwriting, `courses: ['he']`), and `write-long` (the widest
  word at phone size: Hebrew פרפר in handwriting, English `duck`), each with `demo: true` so the step's first-time line
  plays. A new `force` field `step` picks the step.

## How it is built (approach A)

- **One letter per slot, judged per letter**, on the drawing's parts: the stroke data (27 Hebrew letters with the finals,
  52 Latin), `LetterChecker`, the glowing hand (`StrokeAnim`), the writing lines, and the stroke data again for the
  model (see *How the model is drawn*; `DRAW_FONT` only where a letter's font form matches its stroke data). Hebrew handwriting letters are not joined, so a slot per letter fits both scripts.
- **Built from the spell book's written mode** (the parent decided that English whole words live only here): the English
  spell book's written mode (`policies/spellWrite.ts` on `policies/latinRow.ts`) already writes a whole word, one box per
  letter, each judged by its own checker. The writing screen is built by **moving and expanding** that code into the
  writing screen: the row, its board and its checker per box move here and gain the direction, the steps, the model and
  the hint. It is reuse, not a parallel copy: after the move, the spell book has no written mode (see *English: whole
  words in one place*).
- **The row:** the Latin row rules (`policies/latinRow.ts`: a checker per box, the box offsets, a verdict restyles the
  strokes, marks owed) become a row for both directions. The builder moves them to a neutral name (for example
  `policies/letterRow.ts`) and adds the direction; `drawLayout.ts` gets a Hebrew row layout (slots right to left, the
  four Hebrew lines, the model row, the badge), next to `latinLayout`.
- **The policy:** a new pure policy `policies/write.ts` (rule ADR 0005), which runs the row as `stepDraw` does and adds the
  step's model (show, fade, flash), the two hint levels, the per-letter demo of copy, the word's result and the step
  change. It reuses `stepDraw`'s timings (`DRAW_TRIES`, `SETTLE_MS`, `WRONG_MS`, `RING_MS`, `DRAW_IDLE_MS`). The builder
  decides whether the shared part is a function both policies call or a mode of `stepDraw`; the drawing's behaviour and
  its tests must not change.
- **The course seam** (ADR 0008): `CourseRounds.writeWords(ctx, n): WriteItem[]` (each item: id, letters in plain
  spelling, the model text, voice id, picture, direction), Hebrew in `course/hebrew.ts`, English in `english/course.ts`.
  The script comes from the run (Hebrew alternates, English print), not from a course id test.
- **The controller:** `runWriteVisit` beside `runDrawRound` (the hearts untouched, a star per word, the resume rule).

### Approaches

- **A. A slot per letter, checked per letter (chosen, my call).** It reuses every tested part, the recognizer judges a
  known letter in a known place (its strength), and a wrong stroke is shown at once, in place, one stroke at a time. The
  slots tell him how many letters the word has, which is a small help in dictation; the spell book gives the same help.
- **B. A free single line of handwriting (rejected, my call).** He writes the whole word on one line and the game judges
  it after. It needs letter segmentation first (where one letter ends and the next begins), which is unreliable on a
  child's spacing and on Hebrew handwriting forms, and a wrong cut fails a correct word (anti-goal). It also judges late,
  so the hand cannot fix one stroke at the moment he makes it.
- **C. Inside the spell book (rejected: the parent decided on a separate screen).** The Hebrew spell book is held back on
  production, and a separate screen keeps the three steps and the script cue out of the spell book's sound-unit task.
  The English spell book's written mode moves into the new screen instead (the parent's answer 1).
- **D. Longer drawing visits (rejected by the parent, 2026-12-08).**

## English: whole words in one place

The parent decided (2026-12-08, option b): English whole words live **only on the writing screen**.
- **The English drawing** goes back to single letters (the first letter, a capital after stage 3, `qu`, the last `x`)
  wherever the writing screen is open: in every build where `WORD_WRITE_AVAILABLE` is true and the drawing setting is on
  (both screens follow that one setting, so they are open together from stage 2). Where the writing screen is not
  available (a production build before its release flag), the drawing keeps its whole words, so no build loses them.
- **The English spell book** goes back to tiles at every stage: its written mode (stage 4 on) goes away. From stage 4 it
  still has no picture (Part 7), so it stays harder than at stages 1–3.
- **Nothing of substance is lost.** The words that the spell book wrote and the drawing's whole words are written on the
  writing screen, in its dictation step, after copy and flash (the English pool above takes both sets). Their input to the
  stage pass moves with them: a dictation write counts in the stage pass and in the word's features as the drawing's
  whole-word rounds did (decision 4). The spell book's tiles keep their per-unit answers at every stage, so the units'
  stage input goes on there.

### What moves, what goes

- **Code that moves** into the writing screen (and gains the direction, the steps, the model and the hint):
  `policies/spellWrite.ts` (the written word's facts and board) and `policies/latinRow.ts` (the row rules, renamed for
  both directions); `SPELL_BOARD` and the written board of `latinLayout` (`logic/drawLayout.ts`) become the writing
  screen's board.
- **Code that goes:** the written mode of `policies/spell.ts` (`mode: 'write'`, its stroke flow, `SpellView.write`); the
  `WRITE_FROM` branch of `english/logic/spell.ts` (`mode` is always `tiles`); the written slate in
  `components/screens/SpellBook.tsx`; `spellWriting` in `controller.ts` (`runSpellRound`) and the `demo-spell-write`
  choice there; `longSpell: 'write'` (the gallery's `spell-write` entry and `data/spellFixtures.ts`'s written fixture, which
  becomes the writing screen's `write-long`); `wordItem`, `wholeWords`, `WORD_FROM` and `WORD_SHARE` of
  `english/logic/draw.ts` (where the writing screen is open), and the whole-word cues in `latinRound` (`controller.ts`).
- **Tests that move or change:** the written cases of `policies/spell.test.ts`, `english/logic/spell.test.ts`,
  `components/screens/spell.test.tsx`, `english/spellRun.test.tsx` and the spell-write fit in `english/layout.test.ts` move
  to the writing screen's tests; the whole-word cases of `english/logic/draw.test.ts` and `english/drawRun.test.tsx`
  become "letters only where the writing screen is open" (and whole words where it is not).
- **Telemetry:** `spell-drop` loses its written fields (`letter`, `why` with `mode: 'write'`), and `spell-cast` and
  `spell-drop` have `mode: 'tiles'` only from now on. The English drawing's `draw-start`/`draw-done` with a whole word
  (several letters) are no longer sent where the writing screen is open. Old events stay in the logs and the export as
  they are. The test fixtures (`src/shared/__fixtures__/telemetry/generate.ts`) keep `mode: 'write'` for old events.
- **Voice:** `demo-spell-write` retires (marked retired in the review kit, so the review page and the parent's stats hide
  it). `q-draw-word` moves to the writing screen (it was already reused there).
- **Save:** no field becomes unused. The tallies `sc:spell-write` and the `spell:<word>` features of written rounds stay in
  old saves as history; nothing reads `sc:spell-write` any more, and the parent area stops listing it (rule: remove
  retired items from the parent's stats). `demosSeen` may keep `demo-spell-write`: it is never asked again. No migration.

### Text to update (files listed, not edited by this design)

- `docs/superpowers/specs/2026-11-16-english-path-design.md`: Part 6 ("from stage 2, sometimes the whole short word, in
  three boxes", and "every letter before the spell book's written words open"), Part 7 ("then (stage 4 on) he writes the
  word with his finger instead of dragging tiles"; "the written word is checked letter by letter"), and the screens table
  (the spell book's later stages).
- `src/spellquest/english/README.md`: the strokes row ("the drawing board and the written spell book") and *Known
  friction* ("the written lines").
- `src/spellquest/README.md`: the spell book row ("and in English the written form", `policies/spellWrite.ts`, "the
  written spell book share").
- `GLOSSARY.md`: *spell book* ("The English one also has a written form"); a new entry for the writing screen.
- Code comments that state the old rule: the headers of `english/logic/spell.ts`, `english/logic/draw.ts`,
  `policies/spell.ts`, `policies/spellWrite.ts` and `policies/latinRow.ts`.

## How it fits the December tuning

[The December tuning](2026-12-07-dec-tuning-design.md) changes the drawing on this branch (B2: a `dm:` tally per drawn
mark, and a weak slot in each stage-4 drawing visit, chosen by `dr:` and `dm:`). The two designs do not clash:
- The writing screen has its own word picker and its own save fields; it never reads or writes `drawHeld` or
  `drawRecent` (the drawing's hold stays on drawing rounds only).
- Hebrew whole words have no marks, so the writing screen records no `dm:` tally.
- It records `dr:<letter>:<script>` for letters written from memory (flash, dictation). The weak slot of B2 reads `dr:`, so
  a letter that he fails inside words (for example ק in קוף) can become the drawing's weak word. That is wanted: the
  drawing then teaches its strokes alone.
- The tuning's answers say "whole-word drawing comes as a separate minigame, with its own design": this is that design.
- **Order of work:** the tuning is designed but not built yet. Build this design after the tuning's task B2
  (`policies/draw.ts`, `logic/draw.ts`), which it reads (the `dr:` weights) and which touches the same drawing files.
- Both change `course/__snapshots__/hebrewBaseline.test.ts.snap` (this design changes the stage-4 cycle order): update the
  snapshot once, on purpose, with a line in the commit. There is no English baseline snapshot; the English cycle's tests
  (`course/course.test.ts`, `english/logic/stages.test.ts`) change by the new screen in `EN_ORDER`.
- The English drawing's whole-word rounds go (the parent's answer 1). That is English only; the Hebrew drawing and the
  tuning's B2 do not change.

## Tests

Each task runs `npx vitest related --run <files>` and `npx tsc --noEmit`.
- `logic/write.test.ts` (pure): the step rule (2 clean up; messy or helped down; not below copy; known after 2 clean
  dictations; the rest gaps 3, 8, 20 and a slip back to flash); clean, messy and helped from counts; the Hebrew pool (34
  words without the crown, 38 with the four new ones, 2–4 letters, `plain` for אוהל, the finals of עין עץ קוף ים סולם מלך כריך as final forms); the English pool by stage and by letters
  written alone (none at stage 1; duck from stage 4; the spell book's written words from stage 4, up to 7 letters); the
  four new ם ך words only once their picture and take ship, and the crown out of the pool; the picking priority (up to 2 in progress, 1 dictation or review
  word, new words to fill; the fill when none is due); the step shared across scripts (6 clean writes from copy to
  known, in any mix of scripts); shortest new word first; no repeat in a visit; not the drawing's last word; the English
  stage pass only at the dictation step (features and `isNewStageChoice` as the drawing's whole words).
- `policies/write.test.ts`: copy, flash and dictation flows; the flash fades at 2 s or at the first pen-down; hint level 1
  and 2, and the first tap in copy goes to level 2; a hint goes at pen-down; no auto hint, the glow at 16 s; per-slot
  checkers right to left (Hebrew) and left to right (English); a wrong stroke shown by the hand, `DRAW_TRIES`; a נ in a ן
  slot is wrong; the per-letter demo only in copy and only for a letter never drawn; the events and their fields.
- `logic/drawLayout.test.ts`: the Hebrew row (slots by measured width, right to left, the descender room of ן ף ץ, the
  longest word fits at phone size and the slots stay at least 56 CSS px, the badge and the model row clear of the slots).
- Run tests: `writeRun.test.tsx` (Hebrew) and `english/writeRun.test.tsx`, with the helpers of `useRun.test.tsx`: a visit
  of 3 words, a star per word, no heart lost, the step saved, the resume after a pause, print then handwriting visits;
  the model's letters are the stroke data's paths (handwriting ף ץ ק).
- `logic/run.test.ts`, `policies/pass.test.ts`, `course/seam.test.ts`, `course/course.test.ts`: the order with the screen last
  (Hebrew `… 'doors', 'spell', 'write'`, and `… 'doors', 'write'` with the spell book held back; English `… 'spell', 'draw', 'write'`);
  drawing off removes it; below stage 4 (Hebrew, `ORDER` unchanged) and at stage 1 (English, the explicit gate in
  `enScreensOfStage`) it is not there; never halved nor skipped, in both courses (the keep that is not `rehearse`).
- English whole words in one place: the spell book's rounds are `tiles` at every stage; the English drawing has no
  whole word where the writing screen is open, and keeps them where it is not.
- A production-flag test (as `hebrewSpellGate.test.tsx`): with `WORD_WRITE_AVAILABLE` false, no `write` in the cycle, the
  home path, the station link or the gallery.
- `store.test.ts`: a save without the new fields loads with the defaults; reset clears them.
- `data/feminine.test.ts` and `english/data/lines.test.ts`: the new lines. `noText.test.tsx` and the Hebrew no-text scan:
  the model word, the slots' letters and the badge letter are marked as learning content; no Hebrew on the English screen.
- `parent/Settings.test.tsx` and the English parent tests: the table and the sentence.
- QA (its own agent, `/verify`): both courses, phone and tablet, each step from the gallery and in a run, real touch
  strokes, a wrong stroke, both hint levels, a pen-down during a hint, a pause, drawing off, the production flags, and
  the audio order of a whole visit.

## Rule-by-rule check (docs/minigame-rules)

- **communication.md:** all instructions are spoken; the only letters are the learning content (model, slots, his ink) and
  the badge's sample letter, which shows the script he must produce (as the home stations do) and is not a label of
  something else; the model glows when the voice names it; the glowing slot is the thing to act on.
- **voice-wording.md:** lines written as the adult's words in sequence, feminine takes, impersonal where natural, no
  numbers, no game words ("step", "flash" are not spoken), `q-spell` has 3 variations; a native review before generation.
- **voice-delivery.md:** stability 0.5 `warmly`; the 0.7–0.9 s pause inside the two-sentence lines; levels measured; no
  device speech.
- **pronunciation.md:** nikkud checked in a dictionary; the risky feminine verbs and בִּכְתַב listed above; words that the
  voice reads wrong (עוֹד, קְצָת) are not used.
- **music-and-sound.md:** no music while he writes; no new sound; `stroke` and `drawn` keep their meaning; a sound rings
  before the word plays.
- **visuals.md:** each new picture word has one obvious name and does not compete with another word on the screen (the
  crown leaves the pool beside the king; bread is a spare only), no innuendo, no winter word unless no other is left;
  the learning content (slots, model) is the largest element; parts placed by measured widths, the longest
  word checked at phone size; fonts loaded before the screen (Sigalit, the English font); the handwriting model is drawn from the stroke data; no nikkud look-alike
  added (Hebrew words have no marks); the model's fade is a fade, not a jump.
- **art-generation.md:** 4 new pictures on the existing picture-word style sheet, one subject on a flat background, cut
  out; a spending limit agreed first and the spend recorded; the badge and the station picture are built from the
  game's parts and fonts.
- **interaction-controls.md:** the hint is the top bar's question mark; the pause button and the house as everywhere; no
  new button; the badge is not a control (it does not react to a tap, so it does not look like one: no speaker on it).
- **interaction-input.md:** strokes in any order the parent approved, a pen lift splits a stroke, marks in any order
  (English); a tap is no stroke; the slot glows only while he can write; the demo is the round he plays and flows into
  play; landscape and portrait layouts; `touch-action: none` on the board.
- **game-play-learning.md:** letters before words: the screen is the last of the cycle, after the letter drawing and
  the spell book (the parent's review, 2026-12-12); adaptive steps near 1 in 5 (checked by simulation); recent writes decide the step; a word
  that he misses comes back later, not at once (the next visit); the hint is behind the question mark and goes at
  pen-down; **exception:** no automatic hint after 16 s (the question mark glows), because in dictation the hint is the
  answer; no timer (the 2 s flash is a look, not a limit on his writing); no hearts; pace without fixed waits over 350 ms
  except the flash itself; **exception:** the screen opens with the doors (Hebrew stage 4, English stage 2), not "from the
  start", because it writes words that he must first be able to read and letters he must first write alone.
- **game-play-story.md:** the story stays small (the slate, the picture that comes alive); a star per word, the streak;
  the step change is not announced (nothing special happens with it).
- **parent-tracking.md:** per word, per letter and per screen results, helped counted apart, the time per word, the
  assets in the events; the parent's table; the setting's explanation says what the child sees.
- **asset-review.md:** the new lines, the 4 new pictures (word hidden until tapped) and their 4 word takes go through the
  review kit with 2 or more candidates each, and enter the game only after the parent keeps them; `demo-spell-write`
  is marked retired; the requests of the chosen takes are recorded in `asset-sources/spellquest/` and
  `asset-sources/english/`.
- **working-with-the-parent.md:** my calls are listed as mine; the two questions were asked with options and a
  recommendation and are answered; a builder check ran.
- **verification.md:** the no-text scan, touch tests with real touch events, screenshots at phone and tablet sizes, a full
  QA pass with the audio order, before any playtest build.

## Left to the builder

- The exact layout: the model row's height, the slot frame, the badge's size and place at phone size, the gap between
  slots; the shared row module's name and its direction parameter; whether the write policy wraps `stepDraw` or shares
  its row functions.
- The flash time (about 2 s after the word) and the fade (about 300 ms); the end-of-word comparison's look.
- The simulation for the 1-in-5 rule, and 2 or 3 clean writes per step.
- The dictionary check of every Hebrew plain spelling (the `plain` field).
- The run simulations (screens per run, both courses) and the visit's time.
- The station picture's drawing.
- Not in this build (rule: add a mechanic only when the data shows a need): a special response to a same-sound letter in
  dictation (ט for ת). The `draw-stroke` events with `screen: 'write'` show whether he makes such swaps.

## The parent's answers (2026-12-08)

1. **English whole words:** option (b), one place. Whole words live only on the writing screen; the English drawing
   returns to single letters where it is open, and the English spell book returns to tiles at every stage. See *English:
   whole words in one place*.
2. **Final letters ם and ך:** option (b), "make it complete": four new picture words (סולם, ים, מלך, כריך) with their
   pictures and voice takes. See *New words for ם and ך*.

No question is open.
