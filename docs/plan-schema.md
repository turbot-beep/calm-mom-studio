# plan.json schema (version 2; version 1 still accepted)

The validator (`node tools/compile_parenting.mjs --validate PLAN`) is the source of truth: unknown fields and
unknown IDs are errors, with the exact path (`shots[5](b06).effects[0].duration: expected number 0.05..1.42`).
Times inside a shot are **seconds from the shot start**. Positions are **fractions of the frame** (0..1).

## Root
| field | required | notes |
|---|---|---|
| `version` | yes | `2` (`1` = legacy fixture format) |
| `title` | yes | output file name: `<title> - preview 480p.mp4` |
| `sequence` | yes | integer; picks the family via `familyFor(sequence, needs)` (stable, same-tone) |
| `needs` | no | `{parent: mother\|father\|grandparent\|caregiver, child: girl\|boy\|child}` |
| `cast` | no | explicit `{parent: caregiver-NN, child: child-NN}`; **must be one skin tone** (validator enforces) |
| `template` | no | a `story_templates` id (documentation of intent) |
| `duration`, `aspect` (`9:16`/`16:9`), `resolution` (`720p`), `fps` (24) | yes | `align_plan.py` rewrites `duration` to the VO length |
| `captions` | no | burned-in word captions (needs `words`, written by `align_plan.py`) |
| `music` | no | `[{start, end, mood, intensity}]`, non-overlapping; moods from `music_moods`. Default 3-section plan otherwise |
| `sfx` | no | global cues `[{at, name, gain, dur?, seed?, pitch?}]` |
| `words` | no | `[{word, start, end}]` in order (from `align_plan.py`) |
| `voiceover`, `notes` | no | informational |
| `shots` | yes | contiguous: `shots[i].start == shots[i-1].end`, first starts at 0, last ends at `duration` |

## Shot
| field | notes |
|---|---|
| `id`, `start`, `end`, `line` | `line` = the exact spoken words (used for alignment + captions) |
| `speaker` | `narrator` (default) \| `mother` \| `father` \| `son` \| `daughter` — the locked voice for `plan_voice.py` |
| `beat` | `hook, identification, wall, epiphany, demonstration, transformation, product_bridge, cta` |
| `set`, `set_options` | set id; `{time: morning\|day\|evening\|night, clutter: 0-3, hide: [ids], clock: seconds}` |
| `emotion` | palette: `tension, exhaustion, realization, connection, joy, neutral` |
| `camera`, `camera_prop`, `focus` | 13 cameras; `insert` frames `props[camera_prop]`; `close_up/reaction` frame `focus` actor |
| `actors` | see below; ids are cast keys (`parent`, `child`) |
| `props` | see below |
| `interactions` | `[{id, a, b, at?, duration?, side?, place?, phase?}]` — paired acting with hand contacts (IK), approach, transfer. `phase` (0–0.95) opens the shot part-way through, e.g. already hugging in a short beat |
| `effects` | `[{id, at?, duration?, x?, y?, actor?, to?, count?, intensity?, seed?}]` |
| `texts` | `[{text, style: title\|pill\|stamp\|caption_card\|speech, y?, at?, until?, size?, actor?}]` — must avoid the caption band (0.70–0.88) when captions are on; stamps auto-fit the width |
| `product` | `{kind: cover\|stack\|sample_page\|cheat_sheet\|fridge_cards\|repair_guide\|count_up\|cta\|brand\|end_card, title?, detail?, cta?, heading?, image?, focus?, mark?}` — `brand` = owner logo then real cover; `end_card` = logo, product name, cover, SEE WHAT'S INSIDE / LINK IN BIO (both need `images.logo` + `images.cover`); `sample_page` with a real `image` + `focus:[x,y,w,h]` (0–1 of the page) pushes in on that region and `mark:[x,y,w,h]` sweeps a highlighter. Product shots render ungraded (true brand colour). |
| `transition` | `{type, dur, dir?, x?, y?}` — 12 transitions (cut, match_cut, fade, dissolve, dip, dipWhite, flash, whip, zoom, push, wipe, iris) |
| `warmth` | 0..1 warm grade on top of the emotion palette |
| `sfx`, `amb` | shot-relative cues; `amb: {name, gain}` |
| `captions` | `false` on shots whose on-screen text repeats the narration |

## Actor
`{id, x, y | anchor, to?, move_at?, move_duration?, action | track | sequence, expression?, expressions?, scale?, facing?, intensity?, speed?, at?, duration?, breathing?, look?: [x,y], look_at?, held?, speaking?, speak_from?, speak_to?}`
- `action`: one catalog action. `track`: `[{action, at, duration?, expression?}]`. `sequence`: an `emotional_sequences` id.
- `anchor`: a named spot of the set (`left`, `right`, `bed`, `slide`, …: `catalog_slice --describe sets bedroom`).
- `expression` overrides the action's (and an interaction preset's) expression; `expressions: [[t, id], …]` for timed changes.

## Prop
`{id, x, y, size, color?, rotation?, state?, layer?: back|front, flip?, to?, at?, duration?, from?, until?, attach?: {actor, hand, dy}, grow?, image?}`
- `state`: per-object states (`mug: hot|cold`, `laundry_basket: full|overflowing`, `phone: buzzing`, `lamp: on|off`, `bed: made|messy` …).
- `image`: a real PNG/JPEG/WEBP next to the plan (no `..`, no symlinks out of the folder; magic bytes checked).

## Final mode (`--final`)
Requires `assets/product/product.json` with `verified: true`, a real image for every product kind used (except
`count_up`), a CTA shot, and caption `words`. Anything else fails closed.

## Retention fields (written by tools/retention_pass.py)
| field | meaning |
|---|---|
| `caption_style` (plan) | `classic` (bottom, 4-word groups) or `kinetic` (one word mid-frame + keyword pops) |
| `speed` (plan) | playback factor applied by `tools/speed_plan.py` (owner standard 1.2) |
| `retention` (plan) | report: `max_gap`, `events`, `pops`, `reframes`, `whips` |
| `words[].pop` | keyword drawn big with a gradient (kinetic captions) |
| `reframes` (shot) | `[{at, z 0.8–1.4, kind: snap\|push, duration?}]`, in time order; z is relative to the shot camera |
| `caption_y` (shot) | 0.3–0.9, kinetic caption height for this shot |

## Split screen and delivery (series format v2)
| field | meaning |
|---|---|
| `split` | `{top, bottom, active: top\|bottom\|both, labels?: [top, bottom], tag?, crop_y?}`. Each panel is `{set, set_options?, emotion, camera?, focus?, actors, props?, interactions?, effects?, texts?, warmth?}`, validated like a shot with the plan's cast. The shot must set `captions: false` and keep actors/props/texts inside the panels. Each panel shows the band `crop_y`..`crop_y + 0.5` of its 9:16 scene (default 0.34); stand actors at y ≈ 0.75 with `scale` 0.8 when `crop_y` is 0.27. |
| `delivery` | `angry` \| `annoyed` \| `neutral` on a spoken shot: heated takes + heat chain in the same locked voice (`voices/speak_takes.py`). |
| text style `shout` | jagged red burst bubble tied to `actor`, for a snap line |
| objects | `vase`, `broken_vase` (shards + flowers) |
