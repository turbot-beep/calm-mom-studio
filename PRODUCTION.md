# Production playbook: every Calm Mom Cheat Code video

The goal of every video is to **convert viewers into buyers** of *The Calm Mom Cheat Code*. Entertainment and education serve that goal.

## 1. Script architecture (check the script against this before animating)
| beat | time (60 s) | job | Brunson frame |
|---|---|---|---|
| Anticipation hook | 0–5 | open a loop in under 3 s and withhold the answer | the curiosity hook |
| Emotional identification | 5–13 | name 3+ concrete daily frustrations she recognises | backstory |
| Internal conflict | 13–21 | love vs. how she sounds when overwhelmed | the wall / internal journey |
| Belief disruption | 21–29 | "what if they don't need X, they need Y?" | **Big Domino** + epiphany |
| Demonstration | 29–38 | show the new way: one exact phrase, said on screen | the new vehicle |
| Transformation | 38–46 | same problem, different outcome; hold the payoff | result (internal journey resolved) |
| Desire | 46–53 | the problem recurs elsewhere: bedtime, bath, next meltdown | external journey |
| Reveal + CTA | 53–end | product as the natural answer: 73 phrase swaps, assets, link in bio | the offer |
Rhetoric checklist: antithesis, anaphora, parallelism, emotional contrast, and one memorable line. Repeat key phrases as on-screen text (`titleTop`).

## 2. Shared library (`library/`): import, don't copy
| module | what | key presets |
|---|---|---|
| `cast.js` | family looks A–D | `family('B')`: pick ONE per video (vary across videos, never within) |
| `color.js` | colour psychology | `tempMood(temp)` 0 cool tension → 1 warm, `stressGrade(g,k)`, `warmGrade(g,k)` |
| `sets/kitchen.js` | main location | `kitchen(g,t,cam,{temp, clutter, clock, warmth, lamp})`, `kitchenTable`, `plate` |
| `sets/rooms.js` | montage rooms | `bedroom`, `bathroom` (+ `tub`), `hallway` |
| `sets/bigworld.js` | child's-eye storybook world | giant cracker canyon |
| `props.js` | story props + stress props + hand-drawn FX | `cracker`, `crumbs`, `coffeeMug({cold})`, `laundryBasket`, `toys`, `clothesPile`, `fadingWords`, `crayon`, `frustration`, `warmBloom`, `heartPts`, `hug` |
| `acting.js` | character acting | `ACT` poses (slump, raiseHand, stopHand, exhale, handOnChest, explainHard, kneelOpen, kidTantrum, kidFloor…), `act(t, beats)` with blend times (long = hesitation), `sob`, `breathPuff`, `exprAt` |
| `product.js` | the product | `tablet` (digital guide), `samplePage` (legible featured swap), `cheatSheet`, `fridgeCard`, `fridgeDoor`, `countUp` (73), `PRODUCT` (title, count, featured swap) |
| `text.js` | on-screen text | `titleTop` (with scrim), `pill` (CTA) |
Engine expressions added for parenting stories: `exhausted, overwhelmed, frustrated, hesitant, uncertain, exhale, tender, content, sniffle`.

## 3. Visual rules
- **Pacing:** chaos = quick cuts (0.7–2 s), `shake`, clutter, overlapping motion. Stillness = locked or near-locked camera, held pose (`act(..., {still:true})`), 2–5 s holds. Always put a stillness beat right after a chaos beat.
- **Colour:** tension temp 0.1–0.3 + `stressGrade` 0.3–0.5. Brief warm memory 0.7. Connection ramps to 1 + `warmGrade` + `warmBloom`. The product uses the warm cream/coral/gold palette.
- **Environment tells the story:** cold coffee, laundry, toys, a clock showing the time, tally marks for counts.
- **Acting:** expression changes land on the word (`wordTime`). Gestures blend 0.3–0.9 s; a gesture that starts and stops reads as restraint.
- **Product:** reveal on the product's name, count up the number, show each asset (guide, sample page, cheat sheet, fridge cards), CTA pill on "link". Keep the featured swap legible and the rest as placeholders until the real artwork is dropped into `drawCover` / `samplePage`.
- **Captions** on for 9:16; set `"captions": false` on shots whose on-screen text repeats the narration.

## 4. Pipeline (480p preview → 720p production)
1. `voiceover/<ep>/lines.json` (exact script words, target starts) → `voices/speak.py` → `voices/assemble.py`. One TTS model at a time (8 GB each).
2. `tools/new_project.py --aspect 9:16 --resolution 720p --captions` → `tools/transcribe.py` (≥ 90% match).
3. `scenes/cast.js`: `export const { MOM, DAUGHTER, DAD, SON } = family('X');`. Then shots import `/library/...`.
4. Cut shots 0.1–0.2 s before phrases (from `timeline/words.json`); check `--sheet`, then `--stills` at key moments.
5. Preview: `node render.mjs --project projects/<ep> --scale 0.6667 --workers 3 --out projects/<ep>/build/preview_480p_silent.mp4` (~1m45s per minute of video on 4 CPUs) → `audio/mix.py --video …`.
6. Production after approval: `node render.mjs --project projects/<ep>` → `audio/mix.py --project projects/<ep>`.

## 5. Validation (every video)
The modules to read for each kind of scene are listed in `CLAUDE.md`. Product facts and wording come from `brand-kits/parents-are-pals/`.

For an emotionally immersive, high-intensity opening, start from `cinematography/hooks/subjective-intensity-pov.md`.

Before step 5 (preview), check the story with `validation-engine/pre-render-validator.md`. `python3 tools/world_model.py check` runs it together with the world model (`world-model/README.md`). After every render, audit the frames with `validation-engine/post-render-validator.md`. Past errors and how to prevent them are in `validation-engine/known-generation-errors.json`.
