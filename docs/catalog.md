# Catalog guide

Canonical source: `engine/parenting-catalog.js`. Snapshot: `library/catalog.json` (tests fail if stale; regenerate
with `node tools/compile_parenting.mjs --catalog > library/catalog.json`). Query, don't read:
```bash
node tools/catalog_slice.mjs --list
node tools/catalog_slice.mjs --group objects --match cup
node tools/catalog_slice.mjs --group actions --tag comfort
node tools/catalog_slice.mjs --describe interactions comfort_during_crying
```
| group | count | evidence |
|---|---|---|
| profiles (6 skin tones × mothers, fathers, grandparents, girls, boys) | 26 | `docs/gallery/profiles_tone0..5.png` |
| families (fixed, same-tone; any other parent/child need is built same-tone) | 12 | contract test |
| objects (food, drinks, toys, clothing, hygiene, home, outdoor, product) with states | 138 | `objects_sheet_01.png` |
| sets (home rooms, outdoor, public places, giant world, product stage) × 4 times of day | 33 | `sets_sheet_01/02.png` |
| actions (micro-acting: sighs, slumps, breaths, kneels, comfort, child emotions, routines) | 110 | `actions_sheet_01.png` |
| interactions (paired acting with IK hand contacts, approach, hand-offs, side-by-side) | 20 | `interactions_sheet_01..03.png` |
| expressions (35 incl. aliases), cameras 13, transitions 12, emotions 6, effects 11, text styles 5 | | example previews |
| story beats 8, presentations 8, speakers 5, music moods 11, SFX 45, ambience 9 | | `docs/sound-design.md` |
| story templates 10, emotional sequences 15 | | `docs/creative-standard.md` |

## Casting rule (owner directive)
Every family on screen shares ONE skin tone. `familyFor(sequence, needs)` rotates through all six tones over any six
consecutive sequences and never mixes tones; `sameTone()` is checked by the validator for explicit casts.

## Adding to the catalog (once, for every future video)
1. Add the entry (object shape/state, set layers, action poses, interaction contacts …).
2. Render evidence: `node tools/gallery.mjs` and look at the sheet.
3. Regenerate the snapshot, run `node --test tests/plan_contract.mjs` and `python3 tests/render_smoke.py`.
Contact presets: `{who, hand, to, dx, dy, u:[u0,u1], meet?}` — `meet` brings both hands to a point both arms reach;
`together` places the pair side by side facing the same way.
