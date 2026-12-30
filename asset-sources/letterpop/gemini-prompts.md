# Letter Pop: the wizard-hat cat (prompts for Gemini "nano banana")

The helper is the clock workshop's cat (`src/clock/assets/img/cat-idle.webp`, `cat-happy.webp`) wearing the English
course's green wizard hat. Rules: `docs/minigame-rules/art-generation.md` (one subject, flat background far from the
subject's colours, no text, then remove the background and the specks). Attach `cat-idle.webp` as the style reference
in every prompt below. Make the first pose, pick the take, then attach the chosen take too for the other poses.

Common block (paste at the start of each prompt):

> Use the attached cat as the exact style reference: chunky dark-brown outline, flat orange tabby cat with darker
> orange stripes, cream belly and muzzle, pink inner ears, simple friendly face, soft flat colours with only slight
> shading, children's sticker style. The same cat, the same proportions, the same line weight. Add a small pointed
> wizard hat, deep forest green with a cream band and one small cream star, sitting between the ears and leaning
> slightly back. One character only, full body, centred, with space around it. Background: one flat solid cyan
> (#00FFFF), no gradient, no shadow on the ground, no floor, no props, no text, no letters, no emoji, no sparkles or
> dots around the cat.

1. **Idle.** The common block, then: "Standing on its hind legs, three-quarter view facing left like the reference,
   front paws down, tail curved up, a calm smile, eyes open."
2. **Happy.** "The same cat in the same pose, but joyful: eyes closed in happy arches, a big open smile, both front
   paws raised, tail up."
3. **Pounce.** "The same cat leaping to the left in a pounce, front paws stretched out ahead, body stretched, hat
   tilted back, eyes wide and focused."
4. **Oops.** "The same cat standing, one front paw over its mouth, eyes wide and surprised, ears slightly back, hat
   crooked. No stars, no spirals."
5. **Drawing.** "The same cat seen from the side kneeling, one front paw stretched forward to the left and held out
   flat as if it were drawing on a board in front of it, concentrating, tongue not visible."

Notes for the parent: ask for 4 takes of pose 1 and pick one before the rest. Keep the files as PNG with the
background in place; I cut the cyan out. Do not let Gemini add a ground shadow, a hat with text, or a wand (a wand
means "magic", and this game has no magic).

## Chosen takes

- **Idle (2026-12-29):** `cat-idle-take.png`, the parent's pick among Gemini's takes of prompt 1, background still cyan
  (not yet cut out). Differences from the clock cat to watch in the other poses: green eyes, a cream tail tip, a
  slightly more detailed coat. Keep all poses in the same chat with this image attached so the cat stays the same.
- **Happy (2026-12-29):** `cat-happy-take.png`, the parent's pick. Same frame, size and position as the idle take, so the
  game can swap the two in place.
- **Pounce (2026-12-29):** `cat-pounce-take.png`, the parent's pick. The head sits at the same place as in idle and happy.
  The left front paw reaches out to the left; the game can aim the pounce by rotating the sprite a little.
- **Oops (2026-12-29):** `cat-oops-take.png`, the parent's pick. Same frame as idle; the paw over the mouth is the whole
  expression, so the game needs no extra marks around the head.
- **Drawing (2026-12-29):** `cat-drawing-take.png`, the parent's pick. Seated side view with the left paw stretched out
  flat; the head is a little lower and further left than in the other four, so the sprite is placed by its paw, not by its
  head. All five takes are in place; the next step is to cut the cyan out.

## Cut-out (2026-12-29)

`asset-sources/letterpop/cutout.py` keys out the cyan (soft edge, cyan removed from the edge pixels) and crops all five
takes to one common box, so the poses keep their places. Output: `src/letterpop/assets/img/cat-<pose>.webp`
(521 x 640). Run it from the repository root (it reads the takes, and takes a path for a review sheet).
