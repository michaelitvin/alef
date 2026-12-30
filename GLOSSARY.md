# alef

A Hebrew reading game for one young child who cannot read yet, played on a tablet, with a parent who steers the design.
This file holds the domain words only. How a word is built lives in the code and the specs.

## Books and games

**The lessons**:
The reading course: letters, nikkud, syllables, words, sentences, stories; the home's shelf of older activities.
_Avoid_: Book 1

**Spell Quest**:
The wizard's adventure: a run through a fixed cycle of screens, with stakes and a merchant. One engine, two games:
Hebrew Spell Quest and English Spell Quest. Say "Spell Quest" alone only for what both games have.
_Avoid_: Book 2, duel, duel2, the duel game

**Hebrew Spell Quest**:
Spell Quest with the Hebrew course: letters, nikkud and syllables.
_Avoid_: Spell Quest (when you mean only the Hebrew game), Book 2

**English Spell Quest**:
Spell Quest with the English course (`?course=en`): reading and spelling with Latin letters in nine stages, with its own
save, its own home path and its own parent section. It is open on staging, and hidden on production until all nine
stages are reviewed.
_Avoid_: English path (a path is the home's row of stations), English course (that is its content), Book 3, English game

**Clock workshop**:
A separate game about reading an analogue clock, played as a workday of customers.
_Avoid_: clock app

**Letter Pop**:
The English letters game: a cat with a wizard hat names a letter, a pair (sh, ea) or a sequence (sha); he pops, draws, matches or flips it. It teaches the letter names. A *group* is a set of items that open together; the order is adaptive.

**Space Cat**:
A separate game of flying sums: the cat's ship steers to the planet with the right number. Adapted by permission from
Igor's *Space Cat Math*.
_Avoid_: space game

**Home**:
The child's first screen: the cards of the games and the path of open stations.

## Spell Quest: a run

**Run**:
One adventure from the Spell Quest card, from the first screen until the hearts run out. Space Cat has runs too: from its play
triangle until the hearts run out.

**Screen**:
One minigame of Spell Quest (tower, broom, ghosts, cauldron, ladder, doors, draw).
_Avoid_: level, mini-game page

**Tower**:
The first screen of every run: monsters walk at the wizard, and the child beats each one by reading what it carries. A
screen like the others, not a game of its own.
_Avoid_: Book 1, the first duel, the duel (once a game of its own; "duel" is fine for one fight)

**Cycle**:
The fixed order of the open screens. The tower is always first.

**Pass**:
One trip through all the open screens in cycle order. A full pass gives a heart back, except on stage 0.

**Visit**:
One stay on a screen: a set number of rounds, fewer when the screen is mastered.

**Round**:
One question: a cue, an answer and its feedback.

**Wave**:
A group of choices that fall or fly together (broom, tower). One wave costs at most one heart.

**Checkpoint**:
The moment between two screens where the merchant can come.

**Stage**:
How far a Spell Quest game's content has opened. Stage 0 opens only the tower. Passing it opens the next screens.

**Placement**:
A short check at stage 0 that lets a skilled child move on fast.

**Mastered**:
A screen or mark the child has answered right for a long time. A mastered screen gets a shorter visit, or is skipped every other cycle.

**Station**:
A screen as shown on the home path, with a 0–3 rating of recent accuracy.

**Session**:
One visit opened from a station: no hearts at stake, no merchant, then the summary.
_Avoid_: run (a session is not a run)

## Rewards and stakes

**Stakes**:
What the child can lose: the hearts, and with them the run.

**Heart**:
One life of the run. A run starts with 3, and in Spell Quest the hearts do not refill at a new screen. In Space Cat they fill
again at each level.

**Star**:
One right answer, in a total that only grows.

**Coin**:
Spendable money, earned per right answer times the streak multiplier.

**Streak multiplier**:
×1, ×2 or ×3 on coins for right answers in a row. A mistake resets it.

**Merchant**:
A character who sells one heart (a potion) for coins at a checkpoint.

**Potion**:
A heart the merchant sells.

**Crystal**:
The reward moment at the end of a cycle, from stage 4 on.

**Boss**:
A strong opponent at the end of a broom visit or in the tower. Beaten kinds go on the boss shelf.

**Mega spell** (מגה כישוף):
The tower's lightning attack after many right answers. It does not count as reading.

## Teaching moments

**Demo**:
A shown example of how to play a screen, with the pointing hand.

**Dot intro**:
The first meeting with a dotted letter.

**Word link**:
A short moment that ties a syllable to a known word with a picture.

**Explanation**:
A spoken teaching of a mark or a rule, given at first sight and again after repeated mistakes.

**Hint**:
Help the child asks for, or that shows by itself after a long idle time.

**Desirable difficulty**:
Choosing the question nearest a predicted mistake rate of one in five.

## Clock workshop

**Workday**:
One play of the clock workshop: a fixed number of customers, then a summary.

**Customer**:
A character with one clock request that leads into an exercise.

**Exercise**:
A kind of clock task: find, what, set (the short hand, the long hand or both), digital pick, digital set.

**Level** (clock):
A step of the clock course that brings new clock kinds.

**Gear**:
The clock workshop's reward.

**Bonus**:
The short extra game at the end of every workday.

## English Spell Quest

**Course**:
What a run teaches: the Hebrew course (letters, nikkud, syllables) or the English course (sound units and words). One
Spell Quest engine plays both; the course gives it the content ([ADR 0008](docs/adr/0008-one-engine-two-courses.md)). The course is the content;
the game is Hebrew Spell Quest or English Spell Quest.
_Avoid_: language, mode


**Sound unit**:
One letter or a group of letters that makes one sound (`s`, `sh`, `a_e`, `igh`). It is the item the English course tracks, as a mark is in Hebrew. A word is a sequence of sound units.
_Avoid_: phoneme, phonogram

**Heart word**:
A word that breaks the sound rules (`the`, `a`, `I`). It is learned whole, never has a picture key, and is not in placement, nonsense rounds, ladder chains or the spell book.

**Nonsense word**:
A word made from a stage's sound units that is not a real word (`vap`). It makes the child read the sounds, not remember a shape. Monsters in the tower carry them.

**Placement walk**:
The English placement check inside the tower: the monsters walk at a fixed pace (no adaptation) and each answer is credited to the sound units of its word, until the child's stage is found.

**Spell book**:
The screen where the child builds a word in boxes from tiles. Both courses have one. The English one also has a written form: he writes the letters of a word on four lines.

**Blend**:
The hint of English Spell Quest: the word is said as one stretched sound while its sound units light in turn. It plays after every second miss, and for a made word.
_Avoid_: sounding out

## Space Cat

A Space Cat run is made of **rounds** (one sum each) and **levels**.

**Rung**:
One step of the Space Cat ladder. There are 31 rungs in three strands, in one fixed order. Each rung needs some earlier
rungs. The game offers a rung when its needs are passed or placed. The parent can cap the range and switch the kinds
(comparison, jumps, times, divide and the rest) off.
_Avoid_: level, stage

**Strand**:
A line of rungs that build on each other: plus and minus; comparison; counting in jumps and times.

**Frontier**:
The rung he works on now. Most sums come from it.

**Passed**:
A rung he showed that he knows. Its sums come back as review.

**Placed**:
A rung that placement jumped over or confirmed. It counts as passed, but on probation until he answers it again.

**Held**:
A rung he clearly failed. The game does not offer it for a number of play days.

**Play day**:
A visit that starts 12 hours or more after his last answer. Holds and re-checks count play days, not calendar days.

**Probe**:
A round that tests a rung above the frontier. It looks like any other round.

**Level** (Space Cat):
7 right answers; then the hearts fill again. Not the clock's *Level*.

**Lane**:
One of the four columns the planets fly down, each with one number.

**Zoom**:
A flick up that flies the ship to its planet early, for 2 points.

**Ship**:
The cat's ship. There are three; the second opens at level 4, the third at level 7.

**Points**:
Space Cat's count, drawn with a star. They stay inside the game.
_Avoid_: stars (Spell Quest's)

**Missing number**:
A sum with the ring in the place of the first or the second number, not the answer.

## People

**The child**:
The one player. The child cannot read, so every screen speaks and shows, and never writes.
_Avoid_: user, student

**The parent**:
The person who sets the rules, reviews every asset and reads the parent report.

**Parent area**:
One screen for every game (`src/parent/`), behind the parent gate (a 2-second hold, then the parent's year of birth). Each
entry page opens it at its own game's section; each game declares its part in `src/<game>/parent/index.ts`.

**Gate**:
How a parent enters a parent screen: a 2-second hold on the held button, then the parent's year of birth on a number pad. Nothing is stored; a wrong year closes it with no message.
_Avoid_: age gate, login

**Parent area sections**:
Child, Sound, Progress, the open game's own settings and reset, Data, Developer, top to bottom.

**Device settings**:
The one sound setting of the device (effects, music, volume) for every game. It is not a save of one game.

**Play time**:
Minutes the child played each game per day, kept in a small ledger for the Progress section.

**Production / staging**:
What the child plays, and the merged work before it is released. They share one origin, but never one save.
