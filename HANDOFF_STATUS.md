# Handoff status — Master Build implementation (branch `feature/master-build`)

Backup of the pre-build state: tag `backup/pre-master-build` (commit f77c9b9). Status: **candidate for owner review**;
not stable, not deployed.

## What was built (installed, tested)
| area | implementation |
|---|---|
| Declarative production | `plan.json` → `tools/compile_parenting.mjs` (validate + compile) → `engine/parenting-runtime.js` renders every shot through a static loader (`library/scene-loader.js`). **No per-video JS.** |
| Entry point | `tools/produce.py --mode compile\|sheet\|stills\|preview\|final\|qc` (480p full-mix preview, 720p fail-closed final, `qc.json`) |
| Narration | `tools/plan_voice.py` (plan → locked voices → `voiceover.wav`), `tools/align_plan.py` (retime shots to the real VO, snap cuts to word starts, caption words) |
| Catalog | `engine/parenting-catalog.js`: 138 objects (with states), 33 sets × 4 times of day, 26 profiles in 6 skin tones, 12 same-tone families, 110 actions, 20 interactions (IK hand contacts, hand-offs, side-by-side walking), 35 expressions, 13 cameras, 12 transitions, 6 emotion palettes, 11 effects, 5 text styles, 8 beats, 8 product presentations, 5 speakers, 11 music moods, 45 SFX, 9 ambience beds, 10 story templates, 15 emotional sequences |
| Art | `engine/parenting-art.js` (objects, rooms with per-room wall tints, outdoor sets, giant world); `engine/rig2d.js` extended with skin tones, skin outlines, eye whites, 7 new hair styles + hair colours (legacy output unchanged) |
| Transitions / sound | `engine/player.js` +dissolve, push, wipe, iris; `audio/sfx.py` +10 domestic SFX/ambience |
| Safety | validator: unknown IDs/fields, contiguous timing, caption-band overlap, music overlap, word order, image path traversal/symlinks/magic bytes, **one skin tone per family**; compiler refuses to overwrite hand-coded projects; final mode refuses unverified facts and mockup art |
| Low-token tools | `tools/catalog_slice.mjs --list / --group / --match / --tag / --describe`; `library/catalog.json` snapshot |
| Instructions | `CLAUDE.md` (permanent contract incl. owner rules), `docs/plan-schema.md`, `docs/catalog.md`, `docs/creative-standard.md`, `docs/product.md`, `docs/qa-checklist.md`, `docs/sound-design.md` (+studio section) |
| Evidence | `docs/gallery/*.png` (profiles per tone, sets, objects, actions, interactions; rebuilt by `node tools/gallery.mjs`) |

## Example productions (all rendered from plans with the same engine/catalog)
| plan | cast (same tone) | preview |
|---|---|---|
| `examples/broken-cracker` (reference, 63.7 s, 23 shots) | mother + daughter, tone 2 | `projects/broken-cracker-v2/out/The Broken Cracker - preview 480p.mp4` |
| `examples/bedtime-one-more` (59.5 s, 23 shots) | mother + daughter, tone 1 | `projects/bedtime-one-more/out/One More - preview 480p.mp4` |
| `examples/park-goodbye` (58.9 s, 25 shots) | father + son, tone 3 | `projects/park-goodbye/out/The Last Turn - preview 480p.mp4` |
| `examples/bath-time`, `mealtime`, `getting-dressed` (compact, 18 s, no VO yet) | father+son t4, grandfather+son t5, mother+daughter t0 | smoke-rendered sheets only |
| `examples/legacy-v1-fixture` (bundle v1 plan format) | mother + daughter, tone 0 | smoke-rendered |
| `examples/broken-cracker-v2-ending` (69.0 s) — V2 conversion ending | same cast as original | `projects/broken-cracker-v2-ending/out/` |
| `examples/bedtime-one-more-v2` (64.9 s) — V2 conversion ending | same cast as original | `projects/bedtime-one-more-v2/out/` |
| `examples/park-goodbye-v2` (65.1 s) — V2 conversion ending | same cast as original | `projects/park-goodbye-v2/out/` |
V2 endings (ChatGPT scripts, Drive folder "V2 scripts"): story audio is bit-identical to the original VO through the final bridge question; only the product tail is new (locked narrator voice, `voiceover/v2-tail/`). Built by `tools/build_v2_ending.py`. Originals and their previews are untouched.
Legacy hand-coded projects `projects/broken-cracker` and `projects/broken-cracker-cv` still render (contact sheets re-rendered after all engine changes).

## Tests (see final report for this run's results)
- `node --test tests/plan_contract.mjs` — 19 tests: catalog snapshot, Master Build minimum counts, owner tone rule over 48 sequences × 5 needs, six-tone rotation, mixed cast rejected, all examples validate, stories materially different, 10 invalid-input rejections, final fails closed, compiler/legacy safety, symlink rejection, describe() coverage, six examples cover six tones.
- `python3 tests/render_smoke.py` — every example plan renders every shot in Chromium, probing 8 extra frames per shot; fails on any runtime warning (unreachable hand contact, unsafe text).
- `python3 tools/verify_kit.py` — 29/29 (four studio-forked kit files are re-pinned; do not re-copy them from the plugin kit).

## Blockers / limitations (honest)
1. **Product + logo now supplied (2026-12-15)**: real PDF and Parents Are Pals logo are in `assets/`; `product.json` is `verified: true` for the PDF's contents and lists real cover/logo/page renders. Price, checkout, refund and access terms remain unverified and are never shown. Kinds without real art (stack, cheat_sheet, fridge_cards, repair_guide, cta) still render as labelled mockups and still block `--mode final`.
2. **Mixed-tone families removed by owner directive.** The bundle brief asked for mixed-tone families; the owner forbade a white mother with a Black child. Every family is one tone; the validator enforces it.
3. 720p finals not rendered (blocked by 1; the 480p previews await owner approval per the workflow).
4. The aitrends-2d-studio plugin is a synced claude.ai plugin outside this repo; its per-shot-JS instructions are overridden by `CLAUDE.md` here rather than edited.
5. Acting is pose-blended 2D rigging: readable, but not hand-animated; walking interactions keep actors in place (no travel). Some catalog IDs are colour/label variants of a shared shape (documented as variants).
6. Token usage is not exposed by this runtime, so no token benchmark is claimed. Render times are measured (final report).
7. `tools/doctor.py` reports "npx playwright install chromium" because it doesn't detect `CHROME_PATH`; rendering works with the preinstalled Chromium.

## Retention standard (Dec 2026, owner directive: "this is the new standard")
Every deliverable is 1.2x with the retention edit pass (`tools/speed_plan.py` → `tools/retention_pass.py`), built from
the owner's two reference shorts. `produce.py` refuses previews/finals that skip it. Current deliverables:
`examples/{broken-cracker,bedtime-one-more,park-goodbye}-v2-fast` → 480p previews + 720p finals in `projects/*-v2-fast/out/`.
