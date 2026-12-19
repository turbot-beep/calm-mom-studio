# Series format (owner standard, Dec 2026)

The owner sent three high-performing reference shorts (33 s, 51 s and 61 s, 9:16, flat-colour stick-figure animation).
This file records what they do, what our videos were missing, and the format we use from now on.

## What the references do
| | reference | our V2 videos |
|---|---|---|
| first second | an **angry parent line**, in dialogue: "What did you do?!", "No! Don't you lie to me!", "What did you do to my car?!" | a calm narrator line ("It wasn't the broken cracker…") |
| who carries the story | **dialogue only**, in speech bubbles. No narrator until a 2-line closing card | mostly narrator, dialogue only in the demo |
| the upset parent | shown on screen, loud and red (red shout bubble, angry pose, warning icon) | only described ("nearly broke her patience") |
| structure | **the same moment twice**: the reaction that goes wrong, then the one that works, side by side or one after the other | only the good reaction |
| scenarios | real, everyday, escalating: a broken vase, a failed test, cookies, a party, a crashed car, dropping out, losing a job | real, everyday (good), but one scenario per video |
| payoff | a consequence you feel: years later the kid **stops telling** the yelling parent; the other kid calls home | product bridge |
| on-screen tracking | counters that change ("TOLD MOM 0 / 3", "AGE 6 → 16 → 30") | none |
| ending | a 2-line truth card ("Kids don't stop making mistakes. / They stop telling you."), then a question ("Which parents did you have?") and **"Part 2: The First Lie →"** | product end card |
| series | numbered parts with the next title named on screen, plus "To be continued…" | standalone videos |
| edit | slow camera, almost no reframes: the contrast and the dialogue hold attention | jump cuts every 1.3 s |

They all perform although their lengths differ, because **the emotion lands in the first second and is a moment
every parent has lived.**

## Format v2 (owner notes, Dec 2026): split screen, valuable object, real anger
- **Scenario: something of value to the parent breaks** (grandma's vase, the parent's phone, the work laptop, the new
  car), because that is what makes the rage believable. Snacks and toys are too small.
- **Split screen:** THE SNAP (red, top) and THE SWAP (teal, bottom) play the same moment on one clock. The panel that
  is talking is lit with a coloured frame; the other is dimmed. Shot field `split: {top, bottom, active, labels?, tag?,
  crop_y?}`; each panel holds the usual scene fields and is validated like a shot. One spoken line per shot, so the
  voiceover and alignment pipeline is unchanged. Dialogue goes in `speech` / `shout` bubbles (captions off on split shots).
- **Real anger:** shot `delivery: "angry" | "annoyed"`. `voices/speak_takes.py` makes 4-5 takes of that line with the
  same locked voice at a higher sampling temperature, keeps the most intense, then applies a heat chain (slight pitch
  lift and speed, presence, compression, soft clip). Write the line the way it would be yelled: short, punchy, with "!" and "?!".
- **Payoff in the same video:** "1 WEEK LATER", where the snap kid hides the next accident and the swap kid brings it
  to the parent. Then the one-line truth, brand, and end card with the next part.
- Example: `examples/the-vase-part1/plan.json` (Part 1 · The Vase; next: Part 2 · The Laptop).

## The format from now on
1. **Cold open on the snap (0-3 s).** Open on the parent losing it, in their own voice: an angry pose and expression,
   a speech bubble, a crack or overwhelm effect, and the child crying. No narrator first.
2. **No shame.** The upset parent is relatable, never a villain. One narrator line names it kindly, e.g. "She wasn't a
   bad mom. She was a tired one." Never mock, label or lecture the parent.
3. **Rewind.** A white dip and a REWIND stamp take us back to the same moment, with the same set, cast and problem.
4. **The swap, emotion turned up.** The parent kneels and says the phrase-swap line in dialogue. The child answers,
   and the moment holds: hug, warm bloom, heart, music swell. This is the longest beat.
5. **One-line truth.** "Same cracker. Same tired mom. Different ending." (stamp).
6. **Product bridge (one line, verified facts only)**, then the end card with **"link in bio"** and the series tag
   **"NEXT: PART n · <title> →"**.
7. **Series.** Every video is a numbered part. A "PART n · TITLE" pill sits at the top of every story shot, and the end
   card and last line name the next part. Order: Part 1 The Broken Cracker, Part 2 One More (bedtime), Part 3 The Last
   Turn (park).
8. **Length.** The 30 s cut is the main deliverable (the 1.2x speed and retention pass still apply). Longer cuts may
   add a second scenario or a "years later" payoff, but only with lines the owner approves.

Template: `wrong_right_demo` (hook → wall → demonstration → transformation → product_bridge → cta).
Example: `examples/broken-cracker-part1/plan.json`.

Not copied from the references: their channel name, colours, split-screen layout, captions or characters. We use
the structure (snap → rewind → swap → truth → next part) in our own style.
