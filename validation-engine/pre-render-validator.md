# Pre-render validator

Run this before submitting any paid video generation, for any brand or category. No generation is submitted while a check says FAIL.

1. **Read the past mistakes.** Search `known-generation-errors.json` for entries whose `applies_when` matches this production, and carry their `prevention` lines into the prompts.
2. **Write the world state.** One JSON file per production, in the shape of `world-state-schema.json`: zones, characters, objects, and beat by beat the state before, the action, its cause, and the state after. Write each `after` by hand from the storyboard. Never copy it from the checker's output, or the check proves nothing.
   - Every choice, request or hand-over gets an `interactions` record: dialogue, gaze, pointing target, chosen and received object, action, result (`semantic-continuity.yaml`). Stage the gesture with `gesture-object-alignment.yaml`.
   - Every spoken line gets a `delivery` note, and each version an arc in `emotional_arcs` (`emotional-progression.yaml`).
   - Product scenes follow `../storytelling-frameworks/product-interaction.md`. Set `product.brand_kit` so wording is checked against the approved list.
   - Two versions on one screen use `../editing-presets/sequential-split-screen.yaml` and a `playback` block.
   - A shot designated TRUE FIRST-PERSON POV sets `viewpoint.mode: true_first_person` and follows `../cinematography/camera-presets/true-first-person-eye-pov.md`. **Reject every outside angle** before the declared handoff: in the storyboard, the draft, the stills and the prompt.
   - First-person shots follow `camera-viewpoint.yaml` and `../cinematography/hooks/subjective-intensity-pov.md`.
3. **Run the checker.** `python3 tools/validate_world.py <world-state.json> --json <report.json>`
   `python3 tools/world_model.py check <world-state.json>` runs the same rules plus the world model, clip by clip. Use it for normal work; use this one for the full rule table.
   - exit 0: ready to quote
   - exit 1: a rule failed. Fix the story, not the rule, and rerun
   - exit 2: only approved product assets are missing. Clips that do not show them may go ahead; anything that shows them waits
4. **Inspect every start image at full zoom.** Count each tracked object (left and right shoes separately), check hands, and look for leftover props. The world state must match the image, not the prompt that made it.
5. **Read each prompt against its beats.** Same hand, same side, same order. The checker confirms that props are named; it cannot read meaning.
6. **Quote, then stop.** Present the storyboard, this report and the exact credit quote. Wait for approval. Start at the lowest resolution; higher resolution only after the preview is approved.

| Rule | Where it is defined |
|---|---|
| R1 to R5 permanence, physics, wardrobe, space, cause | `physical-continuity.yaml` |
| R6 to R9 motivation, dialogue, emotion, parallel versions | `behavioral-realism.yaml` |
| R10 to R12 product cause and effect, approved assets, honest claims | `product-causality.yaml` |
| S1 words, eyes, hands and results agree | `semantic-continuity.yaml` |
| G1 one readable target per gesture | `gesture-object-alignment.yaml` |
| E1 how feeling builds and settles | `emotional-progression.yaml` |
| Q1 one panel plays at a time | `../editing-presets/sequential-split-screen.yaml` |
| V1 first-person shots and the cut into the next scene | `camera-viewpoint.yaml` |
| V2 true first-person: the camera never leaves the eyes | `camera-viewpoint.yaml` |
| L1 safe zones and overlapping voices, P1 prompt load and coverage | `tools/validate_world.py` |

`tests/known-bad.json` is a rejected video encoded as data. After changing a rule or the checker, run `python3 validation-engine/tests/run_tests.py`. It checks that a good story passes and that each planted mistake fails its own rule.
