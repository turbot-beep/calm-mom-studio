# Creative standard: story, acting, rhetoric, conversion

Every video's job is to help a tired parent feel seen, show ONE better phrase working, and make *The Calm Mom
Cheat Code* the natural next step. No shame, no fear, no fake urgency, no invented results.

## The 8 beats (`beat` on every shot; template `anticipation_to_reframe` for ~60 s)
| beat | ~time | job | screen grammar |
|---|---|---|---|
| hook | 0–5 s | open a loop in < 3 s; a concrete object + a reversal ("It wasn't the cracker…") | insert / push_in, `crack` or `clock_tick`, one SFX hit |
| identification | 5–13 | 3 concrete frustrations she recognises (cold coffee, laundry, buzzing phone) | quick cuts 1–2 s, clutter 2–3, `tally` |
| wall | 13–21 | love vs. how she sounds when overwhelmed; what she already tried (anaphora) | tension palette, `overwhelm`, `fading_words` |
| epiphany | 21–29 | "What if they don't need X? What if they need Y?" (the Big Domino) | `giant_world`/child POV, `stillness`, realization palette |
| demonstration | 29–38 | the exact phrase said on screen by the parent voice | kneel to eye level, two_shot, interaction, warmth rising |
| transformation | 38–46 | "Same X. Same Y. Different Z." — hold the payoff | stamps, `warm_bloom`, joy palette, captions off |
| product_bridge | 46–53 | the problem recurs: bedtime? bath? the next meltdown? | whip transitions, 1–1.5 s each, stamp questions |
| cta | 53–end | reveal on the name, count up 73, show one asset, "link in bio" | product_stage, `dipWhite`, `soft_reveal`, `counter`, `pop` |

## Story templates (10) — `catalog_slice --group story_templates`
anticipation_to_reframe · external_internal_conflict · wrong_right_demo · repair_after_frustration ·
two_choice_transition · bedtime_resistance · recurring_daily_struggle · caregiver_perspective_shift ·
boundary_with_empathy · before_after_callback. Each lists its beats and when to use it (`--describe story_templates ID`).

## Emotional acting
- Use **emotional sequences** (`actor.sequence`) for arcs inside one shot, e.g. `frustration_to_calm`
  (frustrated_freeze → eyes_close_open → kneel_open), `sadness_to_comfort`, `tired_to_snuggle`, `refusal_to_choice` (15 total).
- Tension = quick cuts, clutter, cool palette. Always follow chaos with a **stillness** beat (`stillness` effect, locked camera, 2–5 s).
- Expressions land on the word: split a shot at the word (the aligner snaps cuts to word starts) or use `expressions: [[t, id]]`.
- Lower the parent to the child's eye level before the phrase (`kneel_down`, `kneel_open`, `parent_kneels_child_looks`).
- Child feelings are real: cry → sniffle → settle; never mock or punish the child on screen.

## Rhetoric checklist (one or more per script)
| device | example |
|---|---|
| antithesis | "She just didn't love the way she sounded." |
| anaphora | "She'd tried reasoning. She'd tried bargaining. She'd tried the stern voice…" |
| parallelism / tricolon | "Same bedtime. Same tired toddler. Different ending." |
| reframe question | "What if one more didn't mean I'm not tired?" |
| concrete detail | cold coffee, the dragon book three times, the big slide |
| callback | open and close on the same object (cracker, bedtime, the slide) |
Repeat the memorable line as an on-screen `stamp`, and set `captions: false` on that shot.

## Conversion rules (Brunson-style, honest)
Hook → backstory/identification → wall → epiphany (Big Domino: "they need to feel understood") → new vehicle (the
phrase) → result → offer. The offer is the product as the shortcut to more moments like the one just shown.
- Facts only from `assets/product/product.json` (73 phrase swaps, cheat sheet, repair guide, 18 fridge cards).
- CTA: "link in bio". Backup comment keyword: SCRIPTS. No pricing changes, no new funnel, no countdowns,
  no testimonials, no "guaranteed", no claims about child outcomes.
- Product art: real files only for finals. Mockups are labelled "ILLUSTRATIVE MOCKUP — NOT FINAL PRODUCT ART".

## Casting and variety
Rotate families by `sequence` (all six skin tones across any six videos), **one skin tone per family, always**.
Vary sets, children's ages/genders and the caregiver (mother, father, grandparent) across a series.


## Retention editing (owner standard, Dec 2026)
Reference: two owner-supplied talking-head shorts (35-37 s, 9:16). Almost no hard cuts (2-4 per video), yet the
picture or the text changes every ~1-1.5 s. What they do, and how the studio reproduces it in 2D:

| reference technique | studio equivalent (automatic) |
|---|---|
| one word at a time, centred over the subject, small white italic | `caption_style: "kinetic"` (`library/kinetic.js`) |
| keyword lands huge with a yellow/pink/purple gradient, small lead-in word on top, next words run underneath | caption word `pop: true`, 1 per ~5 words, spread through the line (`tools/retention_pass.py`) |
| punch-in / punch-out between takes, slow pushes | shot `reframes: [{at, z, kind: snap\|push}]`, leaning to the focus face |
| hard jump cuts to a new framing or the other face every ~1-1.5 s (third reference, Dec 2026: illustrated 9:16 explainer) | **default `--style hard`**: shot `reframes: [{at, z, kind: "cut", on?, dx?}]` + a short push after each cut; cycles speaker close-up / wide / listener reaction / recomposed medium, every cut changes zoom by ≥ 0.2 |
| motion-blur whip between locations | `transition: whip` / `zoom` punch (alternating, .16 s, + soft swish) on every location change without a set transition |
| pop-up cards / icons / UI beside the subject | existing stamps, props, product presentations; the CTA pill bumps every 1.5 s |
| brisk delivery | `tools/speed_plan.py --factor 1.2` (pitch-preserving, re-rendered natively at 24 fps) |

Rules: an on-screen change (cut, reframe, keyword pop, stamp, effect, product beat) at least every 1.8 s target / 2.0 s
hard limit, and the picture itself (captions not counted) changes at least every 2.4 s. Never cover the product page or
cover with captions (product shots put captions at `caption_y` 0.84). Never change the story, lines, cast or product art
in the pass. `--style soft` keeps the older eased punch-ins only. Stamp shots (`captions: false`) carry their own text, so they get no kinetic words.

### Short cut-downs (10 s / 30 s)
`tools/cutdown.py --keep id,id,...,v2d:2.3` builds a short edit from an approved fast plan: same shots, same locked
voiceover sliced at shot boundaries (no new lines), cold-open shot marked `hook`, always ending on the CTA end card.
Then run `retention_pass.py` and preview as usual. Current picks: 10 s = hook line + the phrase-swap dialogue + CTA;
30 s = hook + "what if" turn + the swap + brand + product page + CTA.
