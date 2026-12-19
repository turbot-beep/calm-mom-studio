# Calm Mom 2D Studio — standing instructions (read first, every session)

Permanent, configuration-driven 2D production repo for **The Calm Mom Cheat Code** short videos.
**A new video = a script + a `plan.json`. Never write per-video JavaScript.** If a plan needs something the
catalog lacks, add it ONCE to the catalog/runtime (reusable, gallery-rendered, tested), never to a project.

## Owner rules (non-negotiable)
1. **One skin tone per family, always.** A parent and child on screen together share the same skin tone. Never a
   white mother with a Black child or any other mixed-tone family. `familyFor()` only returns same-tone casts and the
   validator rejects mixed casts. Never bypass it, never "fix" it, never hand-write a mixed `cast`.
2. **Voices are locked** (`voices/`: narrator, mother, father, son, daughter, Qwen3-TTS 1.7B clone). Never re-design,
   re-seed or swap them. One TTS model in memory at a time (~8 GB each, CPU).
3. **Preview at 480p, produce at 720p.** Send the 480p full-mix preview for approval before any 720p final. No 1080p.
4. Never fabricate product screenshots, testimonials, results, urgency or guarantees. No shame. Placeholder product
   art is labelled "ILLUSTRATIVE MOCKUP" and `--mode final` refuses it. CTA is "link in bio"; backup keyword SCRIPTS.
   Do not change pricing or invent a funnel. Do not publish, post, spend or claim "deployed".
5. 2D canvas only. No paid APIs, diffusion or per-shot image generation.
6. Work on a branch; commit as `turbot-beep`; no PR unless asked.
7. **Retention edit on every video (owner standard, Dec 2026): 1.2x speed + something changes on screen every 1-2 s.**
   Run `tools/speed_plan.py --factor 1.2` then `tools/retention_pass.py` before any preview. That gives one-word kinetic
   captions with big gradient keyword pops, **hard jump cuts every ~1.3 s** (speaker close-up / wide / listener reaction, default `--style hard`) and whip/zoom punches on location changes; the pass
   fails if any gap > 2.0 s. **Enforced:** `produce.py --mode preview|final` refuses a plan without `speed` ≥ 1.2,
   kinetic captions and a passing retention report (`--legacy-pace` only previews an old plan, never a final).
   Reference analysis and rules: `docs/creative-standard.md` § Retention editing.
8. **Series format (owner standard, Dec 2026):** every video is a numbered part that cold-opens on the parent's snap
   (dialogue, no narrator first), rewinds, lands the swap with the emotion turned up, and ends with a named next part
   + link in bio. 30 s is the main cut. No shame: the upset parent is tired, never a villain. See `docs/series-format.md`.

## The aitrends-2d-studio plugin skills
`make-2d-video` / `render-video` / `new-video` teach hand-written per-shot JS. **For Calm Mom / parenting videos in
this repo that mode is deprecated:** use the plan pipeline below. The skills' guidance on sound
(`video-sound`), styles and QC still applies; legacy mode remains only for the old `projects/broken-cracker*`.

## The pipeline (one entry point)
```
voiceover/<slug>/lines.json  ──tools/plan_voice.py──▶ voiceover.wav (+ _placed.json)       # locked voices
examples/<slug>/plan.json    ──tools/align_plan.py──▶ shots retimed to the real VO + caption words
                             ──tools/speed_plan.py──▶ examples/<slug>-fast/ (1.2x: VO atempo + every timing ÷ 1.2)
                             ──tools/retention_pass.py▶ kinetic captions + keyword pops + reframes + whips (gap ≤ 2 s)
                             ──tools/produce.py────▶ projects/<slug>-fast/ (compiled) → sheet → 480p preview → 720p final + qc.json
```
```bash
node tools/compile_parenting.mjs --validate examples/<slug>/plan.json            # fast, precise errors
python3 tools/plan_voice.py --plan examples/<slug>/plan.json --out voiceover/<slug>  # only if no VO yet
python3 tools/align_plan.py --plan examples/<slug>/plan.json --voice voiceover/<slug>/voiceover.wav   # system python3
python3 tools/speed_plan.py --plan examples/<slug>/plan.json --voice voiceover/<slug>/voiceover.wav --factor 1.2 --name <slug>-fast
python3 tools/retention_pass.py --plan examples/<slug>-fast/plan.json         # prints max gap; fails > 2.0 s
python3 tools/produce.py --plan examples/<slug>-fast/plan.json --name <slug>-fast --voice voiceover/<slug>-fast/voiceover.wav --mode sheet
python3 tools/produce.py ... --mode stills --at 12.4,30.1      # spot checks
python3 tools/produce.py ... --mode preview                    # 480p, full music/SFX/VO mix → projects/<slug>/out/
python3 tools/produce.py ... --mode final                      # 720p; fails closed without verified product facts + real art
python3 tools/cutdown.py --plan examples/<slug>-fast/plan.json --voice voiceover/<slug>-fast/voiceover.wav --keep c01,c02,c12,v2d:2.3 --name <slug>-10s   # 10 s / 30 s edits, then retention_pass + preview
```
`--name` must not be a legacy hand-coded project (the compiler refuses to overwrite one). Use `CHROME_PATH=/opt/pw-browsers/chromium` in cloud containers (produce.py sets it).

## Low-token workflow
- Don't read the catalog source. Query slices: `node tools/catalog_slice.mjs --list | --group actions --match kneel | --group actions --tag comfort | --describe interactions hug_offer_accept`.
- Copy the nearest example plan (`examples/broken-cracker`, `bedtime-one-more`, `park-goodbye`) and edit it.
- Let the validator tell you what is wrong; let `align_plan.py` do the timing; review ONE contact sheet, then spot stills.
- Visual evidence of every catalog entry: `docs/gallery/*.png` (rebuild: `node tools/gallery.mjs`).

## Where things are
| path | what |
|---|---|
| `engine/parenting-catalog.js` | canonical data: profiles/families/skin, objects+states, sets, actions, interactions, cameras, transitions, emotions, effects, text styles, beats, presentations, speakers, music moods, SFX, ambience, story templates, emotional sequences |
| `engine/parenting-art.js` | drawing of objects, rooms, sets, giant world (browser) |
| `engine/parenting-runtime.js` | renders any plan shot: actors, IK contacts, interactions, camera, props, effects, text, product, grade |
| `tools/compile_parenting.mjs` | plan validator + compiler (`--validate`, `--catalog`) |
| `tools/produce.py` | compile / sheet / stills / preview / final / qc |
| `docs/plan-schema.md` | every plan field · `docs/catalog.md` catalog guide · `docs/creative-standard.md` story/rhetoric/conversion rules · `docs/product.md` product + claims · `docs/qa-checklist.md` |
| `projects/broken-cracker*` | legacy hand-coded episodes (keep working; don't convert) |
| `HANDOFF_STATUS.md` | what is done, verified, and blocked |

## Tests (run before committing engine/catalog/tool changes)
```bash
node --test tests/plan_contract.mjs     # catalog snapshot, owner tone rule, validator rejections, compiler safety
python3 tests/render_smoke.py           # every example plan renders every shot with zero runtime warnings
python3 tools/verify_kit.py             # kit integrity (studio-forked files are re-pinned there)
```
After changing the catalog: `node tools/compile_parenting.mjs --catalog > library/catalog.json`.
