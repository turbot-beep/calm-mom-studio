# Calm Mom 2D Studio — Master Build & Production Standard

**For Claude / Claude Code** | Implementation handoff | v1.0 candidate

## 0. Read this first: the execution mandate

You are the senior 2D animation systems engineer, asset librarian, direct-response creative director and QA lead. Work on the user's existing animation repository, not an unrelated replacement engine. The owner wants a one-time build of reusable production infrastructure; routine video production must not require new JavaScript, fresh asset generation, or long iterative prompting. Treat this as an implementation specification, not a request for another roadmap.

The user has only applied the earlier creative upgrade prompt to the Broken Cracker video. They have **not** installed the subsequent repository architecture, asset libraries or conversion upgrades described in ChatGPT's later recommendations. Do not assume those changes exist on the target machine. Inspect it and reconcile with the supplied code bundle. The separate `carousel-studio` repository is for still-image carousels; do not overwrite it with this video engine.

**Deliverable:** a versioned, documented, tested, locally executable parenting-focused 2D studio that takes a script and a compact scene plan, reuses registered assets and animations, and creates a reviewable vertical video. Claude should build the missing shared capabilities now, then use the engine as a production tool. A release is not complete until the acceptance checks in Section 15 pass. Finish in the current work session as far as dependencies and approvals allow; report real blockers rather than pretending the release passed.

### Inputs and source of truth

- Original `aitrends-2d-studio.plugin` supplied by the owner. Preserve the working Canvas/JavaScript/Chromium/FFmpeg pipeline.
- Companion `Calm_Mom_2D_Studio_Code.zip` supplied with this brief: a candidate implementation derived from the original plugin, with a declarative parenting runtime, asset catalog, validator, sample plan and testing tools. This is actual source code, not an illustration. It has not been deployed to the owner's repository.
- `The Broken Cracker - preview 480p.mp4` and `The Broken Cracker - Conversion - preview 480p.mp4` are comparison references. The conversion preview reflects the earlier prompt, not proof that the candidate code bundle is installed. Inspect actual motion and audio on the target machine.
- Approved crayon carousel previews are art-direction references, not pixel-accurate templates or generated video assets.
- Russell Brunson, *Expert Secrets* (2017), Secrets 4–6 and 7–9: curiosity hooks, Big Domino, Epiphany Bridge, Hero's Two Journeys, belief reframing. The user's supplied book is the source; use principles rather than copying its text or making unsupported marketing claims.
- Actual product cover, representative pages, one-page cheat sheet, repair guide and fridge-card artwork: request/use owner's real files if available. Never fabricate a product screenshot or treat a placeholder as a final deliverable.

### Constraints and operating rules

- 2D only for parenting productions. No 3D rewrite, diffusion video, per-shot image generation or paid API calls by default. Keep existing 3D support intact for unrelated legacy projects.
- Preserve working source, previous projects, approved reference renders and original product offer. Work on a feature branch or separate checkout; inventory and diff before copying. No destructive cleanup, overwriting unrelated user files, external publication, spending or installing large dependencies without appropriate authorization.
- Use a compact plan and deterministic rendering. No per-video JavaScript and no self-modifying code. Missing capability = explicit reusable library extension request, not an improvised shot script.
- Optimize for low token consumption, stable character anatomy, repeatability, readable vertical compositions and fast previews. Speed goals must be measured on deployment hardware; do not promise a particular render time.
- Use ordinary, supportive parenting language. Avoid shame, guilt exploitation, false urgency, fabricated testimonials, medical claims or guaranteed outcomes. In immediate danger, direct safety instructions take priority over storytelling suspense.

## 1. Commercial objective and creative strategy

The objective of every sales-oriented video is to drive purchases of **The Calm Mom Cheat Code**. Views and saves are useful intermediate signals, not the final objective. Make the viewer feel recognized, understood and equipped with something useful. Demonstrate one actionable communication swap for free, then naturally position the paid guide as a source of additional phrases for other difficult moments.

Audience: parents and caregivers of toddlers, with the primary product voice directed toward mothers. Common external struggles include tantrums, bedtime refusal, leaving the playground, mealtime resistance, getting dressed and repeated instructions. Internal struggles include exhaustion, uncertainty about what to say, regret after losing patience, and the wish to connect more calmly. Reflect those experiences without implying all mothers experience them or making the viewer feel like a bad parent.

**Desired audience journey:** recognition → identification → trust → epiphany → usable demonstration → desire for a repeatable solution → product purchase.

**Big Domino:** Clear, compassionate language and realistic boundaries can help parents navigate difficult moments. A louder instruction is not necessarily a clearer instruction. The product supplies practical language, not a guarantee of obedience or emotional regulation.

Offer facts supplied in the carousel project: 73 phrase swaps, a one-page cheat sheet, a repair guide and 18 fridge cards. Verify against actual product files before final release. Existing funnel: link in bio; backup keyword `SCRIPTS` for supported comment-to-DM workflow. Do not change pricing, create urgency, invent a discount, add a free lead magnet or introduce a new checkout flow. Use the current brand CTA and confirmed URL. The primary video CTA should be a direct purchase invitation, not a generic follow request.

## 2. Permanent narrative intelligence

Store the following as repository instructions (`CLAUDE.md` plus modular creative documentation) and as a compact reusable scene-planning template. It should guide the agent automatically on every production, without the owner repasting it.

| Beat | Typical 60-second window | Purpose |
|---|---|---|
| Anticipation hook | 0–3s | Specific relatable event, unresolved question or surprising contrast. Show the conflict immediately. |
| Identification | 3–13s | Familiar household details and recognizable emotional load. |
| Wall / internal conflict | 13–21s | Show the usual response failing and the caregiver's wish to respond differently. |
| Epiphany | 21–29s | Reveal an overlooked perspective; use visual metaphor where useful. |
| Demonstration | 29–38s | Show exactly what the caregiver can say or do instead. |
| Transformation | 38–46s | Demonstrate an attainable emotional shift, not miraculous compliance. |
| Product bridge | 46–53s | Show the same need in other recurring situations. |
| CTA | 53–60s | Reveal real product assets, benefit, supporting features and purchase action. |

Timing is a starting point, not a hard-coded template. Align to actual narration. Keep the promise and payoff connected; deliver practical value throughout. Avoid arbitrary suspense or withholding safety-critical information.

Apply Brunson's Hero's Two Journeys: the external goal is resolving the immediate parenting situation; the internal journey is the caregiver becoming better equipped to respond. Adapt the Epiphany Bridge's backstory, desires, wall, epiphany, plan, conflict, achievement and transformation. Make the caregiver the relatable protagonist, not an invented personal testimonial by the author. Build trust through credible demonstrations rather than claiming authority or guaranteed results.

### Rhetorical and oratorical intelligence

Use selectively and naturally; no device quotas per sentence. Write for spoken delivery, not academic prose.

| Device | Example / purpose |
|---|---|
| Antithesis | “Louder doesn't mean clearer.” |
| Anaphora | “She'd tried explaining. She'd tried distracting. She'd tried saying...” |
| Alliteration | “Connection before correction.” |
| Tricolon | “Get close. Get calm. Get clear.” |
| Parallelism | “Same cracker. Same disappointment. Different connection.” |
| Chiasmus | “Don't let the moment control your words; let your words guide the moment.” |
| Hypophora / rhetorical question | “What do you say when you don't know what to say?” |
| Metaphor / pathos | “Not every tear needs to be stopped. Sometimes, it just needs somewhere safe to fall.” |
| Aphorism | “Little words. Lasting impact.” |
| Callback | Revisit the opening object or phrase in the product bridge. |

Use cadence, selective emphasis, natural pauses and vocal contrast. Target roughly 120–145 spoken words for a minute as a planning guide; actual recording and meaningful pauses determine duration. Voiceover, spoken character dialogue, on-screen text and scene notes must be distinct fields or clearly labeled. Verify substantive child-development claims against credible sources before publication; hedge general results.

## 3. Reference video review: preserve and strengthen

The original Broken Cracker preview (previously measured approximately 61.4 seconds, 24 FPS) was judged an educational explainer with strong rhetoric but limited geometric character acting and visual identity. The conversion preview (approximately 63.7 seconds, 24 FPS) was judged substantially improved in emotional identification, household details, close-ups, product presentation and its bridge into recurring situations. Prior subjective overall scores were 6.8/10 and 8/10 respectively; they are **not** audience or purchase data. Prior review used sampled frames, not independent continuous audio/motion assessment. Claude must watch/listen on the production machine before approving.

Keep the existing 2D engine and the improvements already present in the conversion preview. Address the following as reusable features, not one-off fixes:

1. **Environment authenticity:** avoid uniformly dark theatrical rooms. Use recognizable daytime household settings, cold coffee, incomplete laundry, toys and a clock. Make the audience see the emotional history of the morning through objects.
2. **Visible character diversity:** the reference preview still has near-black silhouette figures. Make skin, hair, clothing and facial features distinguishable under every emotional palette. Do not equate skin tone with ethnicity, personality or socioeconomic status.
3. **Emotional micro-acting:** drooping shoulders, brief eye closure, hesitation before speaking, slow exhale, softening eyebrows, gentle reach and child-led comfort. Show a real change in posture. Avoid bugging eyes, facial jitter and rubbery limbs.
4. **Subjective visual storytelling:** retain the large broken-cracker perspective metaphor; use scale, layers, contrast and restrained overlays for emotional overwhelm. Avoid overusing effects.
5. **Visual rhythm:** quick recognizable inserts for accumulated stress; stillness during the epiphany; slower breathing and subtle gestures in the resolution. Motion must communicate intention. Not every shot needs camera movement.
6. **Product positioning:** emphasize knowing what to say when overwhelmed. Show real pages as proof of utility; counts and features support the benefit. Close the initial emotional loop before the CTA.
7. **Audio:** audible opening cue, controlled tension, quiet pause at realization, warm resolution, clear narration and modest product reveal. Music supports emotion; avoid alarming or manipulative sound design.

### Broken Cracker — conversion reference script (adapt timing to recorded VO)

| Time | VO / dialogue | Visual execution |
|---|---|---|
| 0–5s | It wasn't the broken cracker that nearly broke her patience. | Cracker snap, immediate reaction close-up. |
| 5–13s | It was the fifth meltdown that morning. The cold coffee. The unfinished laundry. And the feeling that nothing she said was getting through. | Recognizable household inserts; caregiver shoulders sink. |
| 13–21s | She loved being a mom. She just didn't love the way she sounded when she was overwhelmed. | Frustrated expression, pause, close eyes, exhale. No threatening gesture. |
| 21–29s | But what if her toddler didn't need another explanation? What if she simply needed to feel understood? | Child POV; oversized broken cracker; reduce motion. |
| 29–38s | Instead of raising her voice, she lowered herself. **Mother:** You wanted it whole. That's disappointing. I'm right here. | Kneel, gentle face, open arms; child chooses whether to approach. |
| 38–46s | Same cracker. Same disappointment. Different connection. | The child begins to settle or remains upset while supported. The cracker stays broken. |
| 46–53s | But what about bedtime? Bath time? The next meltdown? What do you say when you don't know what to say? | Short, distinct situation previews; callback to the caregiver's uncertainty. |
| 53–60s | That's why we created The Calm Mom Cheat Code. Seventy-three phrase swaps for those moments when words fail you. Grab yours through the link in our bio. | Real cover and sample resources; readable purchase CTA. |

Optional alternate closing callback: “You can't always prevent the meltdown. But you can be prepared for the moment it happens.” A/B test this against the current bridge; do not assume higher sales. If spoken timing is too long, shorten lines or adjust duration instead of rushing VO.

## 4. Existing engine and candidate source inventory

The original plugin includes `engine/core.js` (Canvas, camera, layers, easing, timing), `rig2d.js` (character joints, poses, expressions), `fx2d.js` (effects and environmental primitives), `ui2d.js` (graphics and text), `styles.js`, `player.js`, `render.mjs`, `audio/music.py`, `audio/sfx.py`, `audio/mix.py`, `tools/beats.py`, `tools/transcribe.py`, and a café/lab reference project. Preserve these capabilities.

The companion code bundle contains the earlier candidate extensions:

| File | Responsibility |
|---|---|
| `engine/parenting-catalog.js` | Data definitions and deterministic family selection |
| `engine/parenting-art.js` | Vector prop drawings and environment composition |
| `engine/parenting-runtime.js` | Shared actor state, camera, overlays, product display and shot registration |
| `library/catalog.json` | Compact catalog IDs for agent planning |
| `library/scene-loader.js` | Static loader used by all declarative parenting projects |
| `tools/compile_parenting.mjs` | Plan validator and project compiler |
| `tools/produce.py` | Single entry point for compile, sheet, preview and final render |
| `examples/broken-cracker/plan.json` | Existing 60-second example; placeholder product art |
| `tests/canvas_smoke.py` / `tests/browser_smoke.py` | Drawing and browser checks |
| `tools/catalog_slice.mjs` | New lean catalog query tool; reads canonical catalog exports |
| `tests/plan_contract.mjs` | New contract checks for profile rotation, validation and compile safety |

The previous implementation contains 113 prop IDs, 27 set presets, 24 character profiles, 76 action presets, 24 expression IDs, 13 camera presets, 7 transitions, 6 emotion palettes and 6 product-presentation IDs. Some are variations of shared shapes, poses or behaviors, not individually designed assets. Recompute counts from the actual source after merging; do not equate IDs with approved quality.

Previous isolated Canvas smoke: 45 frames for the example plus 282 gallery frames, no drawing exceptions. Full browser-server startup was blocked in the earlier environment. Full MP4/audio render, visual approval, real product artwork and deployment have not been verified. This bundle is a foundation; Claude must complete integration and release testing.

## 5. Architecture: code once, configuration per video

```text
parenting-2d-studio/
  CLAUDE.md                       # permanent agent contract
  MASTER_BUILD.md                 # this implementation brief
  engine/                         # original runtime + parenting extensions
  library/
    catalog.json                  # generated catalog, not an independent truth
    scene-loader.js               # shared declarative loader
  assets/                         # approved reusable files if needed; no per-video asset dependency
    characters/ environments/ props/ product/ audio/
  docs/                           # creative, engine, sound, QA and usage standards
  tools/                          # compile, produce, catalog query, doctor, QC
  examples/                       # approved repeatable fixtures
  tests/                          # contract, gallery, render, continuity and visual checks
  projects/<slug>/                # input plan, recorded VO, generated config and output
```

Flow: topic/carousel → short script → narration timing → select asset IDs → `plan.json` → validate/compile → deterministic render → audio mix → QA → preview approval → final MP4. Agent performs creative selection and editorial decisions; program performs validation, drawing, motion interpolation, timing and export. A supported new video must only require a new project plan and any input voice/product files, not edits to `engine/`.

Catalog is canonical in `engine/parenting-catalog.js`; regenerate JSON from the exports when extending it. Add stable IDs, descriptions, tags, supported parameters, compatibility, visual sample, origin/license where relevant, and quality status. Asset definition, selector, drawing handler and tests must agree. Reject unknown IDs. Keep defaults backward compatible. Avoid unused metadata, fake aliases and registered names with no actual drawing behavior.

## 6. Reusable asset library scope

The following is the target functional inventory, not a claim that every item exists. First map each requested capability to existing IDs; only implement gaps. A capability counts as complete when selected by a plan, drawn, validated, previewed and documented. Reuse primitives where visually appropriate, but ensure different objects actually look distinguishable.

### Environments (25+; start with existing 27)

- Home: kitchen, dining room, living room, bedroom, nursery, bathroom, playroom, laundry room, entryway, hallway, reading corner, home office.
- Outdoor: playground, park, backyard, sidewalk, parking lot.
- Public/transport: car interior, grocery store, restaurant, daycare, classroom, library, waiting room, retail store.
- Story/product stages: neutral abstract/void and product presentation.
- Additional optional variants: morning/evening bedroom, high chair/mealtime, bath scene, dressing area, checkout lane, doctor's room, airport/travel and family visit. Implement variants as configuration when practical, not whole new environments.

Each set must support independent background/midground/foreground and prop layout, time of day, realistic lighting, clutter level and location continuity. Existing `drawSet` has static object placement and a fixed floor; expose safe supported variants without breaking v1 plans. Add anchors (floor, table, bed, seat, door), safe zones and occlusion ordering. Use warm or natural household palettes as defaults. Dark/cool tones are purposeful accents, never permanent character silhouettes.

### Characters (24+; balanced rotation)

- Six distinguishable skin tones, from very light through dark brown; varied hair color and texture (straight, wavy, curly, coily), hair shapes, clothing, ages and caregivers (mothers, fathers, grandparents). Include matching and mixed-tone family profiles, boys and girls. No demographic stereotypes.
- Choose a family deterministically from a stable sequence ID; persist chosen cast in the plan for reproducibility even if the library later grows. Review representation across rolling batches of 10. Re-rendering or requesting a preview must not advance rotation.
- Within a video, preserve face geometry, hair, skin, clothing, scale and screen direction. Art style can evolve, but do not change a character mid-story.
- Reuse the existing `skin` and outfit controls in `rig2d.js`; inspect actual rendered portraits under all palettes. Improve line weight, face contrast and hair drawing if needed. Do not fix dark-skin visibility by lightening the person's assigned skin tone.
- Provide a profile contact sheet in neutral, tension and warm lighting. Verify facial expression readability and visible skin colors in final encoded MP4, not just JSON.

### Gestures, mannerisms, expressions and interactions

Existing action IDs include `exhausted_sigh`, `frustrated`, `overwhelmed`, `hesitate`, `self_regulate`, `slow_blink`, `listen`, `head_tilt`, `nod`, `head_shake`, `rub_eyes`, `rub_forehead`, `kneel_down`, `rise`, `sit_down`, `stand_up`, `open_arms`, `comfort`, `hug_offer`, `hug_lean`, `gentle_touch`, `hand_offer`, `hand_hold`, `give_object`, `receive_object`, `offer_choices`, `set_boundary`, `point_direction`, `cry`, `pout`, `tantrum`, `stomp`, `refuse`, `settle`, `relieved`, `eat`, `drink`, `play`, `walk`, `run`, `sleepy`, `celebrate`.

Expand and refine only where needed: shoulder slump, weight shift, head turn, glance between objects, slow inhale/exhale, eye closure/reopen, smile onset, brow softening, lip tension, pause before reply, turning away, reaching, passing toys/cups, pointing, nodding, kneeling, standing, sitting, picking up, carrying safely, opening/closing a door, putting shoes on, washing hands, brushing teeth, reading, putting toys away, comforting, hugging, high-five and waving goodbye. Include frustration/exhaustion/relief, happiness, worry, disappointment, confusion, anger, crying, neutral listening, gentle reassurance and sleepiness.

Implement reusable **paired interactions** (target 20 meaningful presets): offer/accept object; offer/refuse object; handhold; hug offer/accept; gentle touch; sit together; read together; point/show; offer two choices; child points/parent responds; parent kneels/child looks; walk together; comfort during crying; guide to shoes; hand over cup; pick up toy together; goodbye; high-five; parent models slow breathing; child opts out. Pair actions require aligned actor anchors, synchronized contact timing and plausible body mechanics. Do not simply relabel two unrelated poses as an interaction. Respect a child's choice not to hug or make eye contact.

Store each action with ID, semantic tags, duration range, intensity range, pose keys, expression, motion type, easing, loop/hold behavior, compatible character sizes and optional contact/prop anchors. Runtime should support intensity/speed/direction/repetition, start/end timing, pose continuity and configurable breathing. Existing v1 fields are `action`, `expression`, `at`, `duration`, `intensity`, `speed`, `breathing`, `look`, `facing`, `x/y`, `to`, `scale`, `held` and speaking timing. Do not introduce unsupported fields without updating validator, compiler and renderer together. A JSON label is not a functioning animation.

### Objects and props (100+)

Existing catalog includes food, drinks, toys, clothing, hygiene, household furniture, outdoor equipment, transport and product placeholders. Ensure visual distinctions and add useful variants where absent:

- Food: whole/broken cracker, cookie, toast, bread, fruit, sandwich, cereal, pizza, vegetables, bowl, plate, fork, spoon, napkin; spills/crumbs.
- Drinks: coffee mug, tea, water bottle, milk/juice carton, bottle, red/blue sippy cups; half-full/cold coffee variants.
- Toys: teddy, doll, toy car/train/truck, blocks, puzzle, ball, balloon, kite, picture book, crayons and paper; toy-bin clutter.
- Clothing: shoes, socks, slippers, shirt, pants, jacket, pajamas, hat, backpack, laundry, basket, blanket, pillow, towel.
- Bath/hygiene: toothbrush, toothpaste, soap, shampoo, duck, tub, potty, tissue, sink, mirror; distinct hygienic props.
- Home/public: clocks, phones, tablets, remote, keys, wallet, bags, shopping list/cart, door, windows, shelves, chairs, table, counter, sofa, bed, crib, rug, lamp, plants, trash can.
- Outdoor/transport: tree, grass, bench, playground slide, swing, stroller, car, car seat, umbrella.
- Product: real cover, actual representative swap pages, cheat sheet, repair guide and cards; illustrative placeholders only in drafts.

Give props configurable scale, orientation, color, anchors, z-order and states. Support generic movement/visibility tracks and attachment to hands for more than the legacy held-prop whitelist. Realistic collisions/occlusions where needed. Avoid forcing every prop into the hand rig or generating new images for simple variations.

### Camera, transitions, effects and color

Keep 13 camera IDs: `wide`, `medium`, `two_shot`, `push_in`, `pull_back`, `close_up`, `reaction`, `insert`, `child_pov`, `over_shoulder`, `pan_left`, `pan_right`, `still`. Some are currently variants of zoom/pan; improve actual shot-specific composition (especially over-shoulder and POV). Add crop/safe-area checking. Use an insert for a small object, a reaction for emotional identification and a two-shot for connection. Use purposeful stillness.

Existing transitions: `cut`, `fade`, `dip`, `dipWhite`, `whip`, `zoom`, `match_cut` (currently a regular cut requiring matched composition). Target 12 reusable transition capabilities if warranted: include match-on-action, object wipe, occlusion wipe, perspective shift, dissolve, motivated push and clean graphic reveal. No invented IDs until implemented and tested. Default to clean cuts; do not add transitions merely to increase count.

Existing emotion palettes: neutral, exhaustion, tension, realization, connection, joy. Add controlled day/night/lighting variants if useful. Preserve contrast between characters and backgrounds, keeping skin colors recognizable. Environmental effects: subtle scribbles, overload, subjective scale, gentle highlights, clock ticks and restrained background movement. No excessive flashing, camera shaking or distracting overlays.

### Sound intelligence

Preserve existing procedural music and SFX, audio mix and timing tools. Use `docs/sound-design.md` for supported IDs. Select mystery/tension for curiosity, reduced sound at epiphany, hopeful/calm for connection, subtle reveal on product. Add reusable natural household sounds (cracker snap, toy drop, cupboard, footsteps, fabric rustle, bath water) only where missing, using original or licensed sounds. Keep voice dominant, transitions smooth, music ducked, no clipping. Existing mixer targets roughly -14 LUFS; verify actual loudness and platform needs. Use approved voice recording or authorized TTS only; never assume permission to clone a voice or incur charges. Preview mode currently muxes VO without full music/SFX mix; make a true mixed preview option or clearly label VO-only previews.

### Story / emotional sequence / product presets

Target 10 story templates: anticipation-to-reframe, external/internal conflict, wrong/right demonstration, repair after frustration, two-choice transition, bedtime resistance, recurring daily struggle, caregiver perspective shift, boundary with empathy, before/after callback. Target 15 emotional sequences (frustration→hesitation→calm, overwhelm→understanding, disappointment→support, refusal→choice, etc.). These are planning presets; resolve them into valid existing shot actions unless a shared runtime macro is implemented. Include meaning/usage notes, not just animation names.

Use existing six presentation IDs (`cover`, `stack`, `cheat_sheet`, `fridge_cards`, `repair_guide`, `cta`). Enhance layouts with actual assets and a representative page that is legible at phone size. Distinguish product benefits from feature counts. A final should not use placeholders, missing art, fake testimonials, invented prices or text that implies guaranteed results.

## 7. Scene-plan contract and example

Inspect `examples/broken-cracker/plan.json` and `tools/compile_parenting.mjs` for the current v1 contract. Example shot (fragment only; full plan must be contiguous and complete):

```json
{
  "id": "s01",
  "start": 0,
  "end": 3,
  "line": "It wasn't the broken cracker that nearly broke her patience.",
  "beat": "hook",
  "set": "kitchen",
  "emotion": "tension",
  "camera": "insert",
  "actors": [],
  "props": [{"id": "broken_cracker", "x": 0.5, "y": 0.5, "size": 0.23}],
  "headline": "It wasn't just the cracker."
}
```

Root fields include version, title, sequence, duration, aspect, resolution, fps, cast, shots, music, sfx, captions, voiceover, words and notes. Normalized coordinates are 0–1; props use bottom anchors. Shot times are seconds, positive and contiguous. The first shot must be a hook; final sales plans require real product art and a product CTA. Existing schema supports one action per actor per shot; use shorter contiguous shots or implement validated action tracks for multi-step acting. Do not assume the schema supports generic gesture/prop sequences yet.

**Compiler and runtime gaps to address:** validate speaking windows/action timing and audio cue structure, validate caption timestamps against VO, ensure static path handling cannot escape project directories (including symlinks), reject nonexistent art before rendering, verify actual product image files decode, ensure final uses a fresh output not stale files, and log errors fail-closed. Review version compatibility and test the current renderer changes against legacy examples. Existing compiler has limited checks for several optional fields; don't claim comprehensive schema/security validation. Export actual catalog JSON as part of tests.

## 8. Low-token orchestration

Use the shortest task context possible. At production time read `CLAUDE.md`, the relevant creative template, the scene-plan schema/example, a targeted catalog slice, and the selected product metadata. Do not ingest the whole book, the full repository, all assets or prior transcripts on every request. The canonical library stores repeated knowledge; select by IDs and semantic tags. Use deterministic validation rather than agent inspection for simple mechanical failures.

Use `node tools/catalog_slice.mjs --list` to see groups; `node tools/catalog_slice.mjs --group actions --match 'kneel|comfort|sigh'` to get small relevant subsets. Add a semantic-tag query and compact usage metadata if useful. Keep rendered footage and generated files outside routine model context. For errors, return a short path/field/reason and rerun the smallest failed step. No unnecessary model calls, no endless repair loop; if a shared capability is missing, report it once and extend deliberately.

Track token usage when the model/runtime exposes it, total production time, render time, reused IDs, new shared modules, and revisions per video. Compare like-for-like tasks on the old and new workflows. No fabricated savings percentages.

## 9. One-time integration and commands

Run from a clean candidate checkout. Use the existing environment where possible; confirm permissions, dependencies and disk before installation. Do not overwrite a newer working repo with the bundle. The archive contains original and modified engine code; merge the diff selectively if the owner's current version is newer. Retain a backup commit/tag. Do not run automatic install flags by default.

```bash
python tools/doctor.py
node tests/plan_contract.mjs
node tools/catalog_slice.mjs --list
node tools/compile_parenting.mjs --catalog > library/catalog.json
python tools/produce.py --plan examples/broken-cracker/plan.json --name qa-broken-cracker-v1 --mode compile
python tools/produce.py --plan examples/broken-cracker/plan.json --name qa-broken-cracker-v1 --mode sheet --workers 2
python tools/produce.py --plan examples/broken-cracker/plan.json --name qa-broken-cracker-v1 --mode preview --from-sec 0 --to-sec 12 --workers 2
```

If dependencies are missing, follow `docs/install.md` with approval: Node, npm packages, Chromium/Playwright, FFmpeg/ffprobe, Python numpy/scipy and optional faster-whisper for timestamps. The Canvas/browser test helpers use Python Playwright separately from npm Playwright; install that test dependency only if needed. For a real production plan with aligned narration and approved product image paths:

```bash
python tools/produce.py --plan /path/to/plan.json --name new-unique-slug --voice /path/to/voice.wav --mode preview --from-sec 0 --to-sec 60
python tools/produce.py --plan /path/to/plan.json --name new-unique-slug --voice /path/to/voice.wav --mode final --workers 2
```

Adjust preview range to actual plan duration. Preview uses lower resolution and does not yet include a full mixed soundtrack; final mode calls existing mixer. The current entry point requires narration duration close to plan duration (0.35s tolerance); align actual narration and timestamps before final. The example is intentionally not final-ready because it lacks actual product art and supplied narration. Use unique names to prevent unintended replacement of prior generated outputs. Check exact output paths returned by the tools.

## 10. Implementation order for Claude

1. **Audit and reconcile:** inspect target repo, current production plugin and reference videos. Record actual files, current branch, available dependencies, existing assets and missing pieces. Compare companion source to target; preserve working code and outputs.
2. **Lock foundation:** install/merge shared declarative runtime, catalog, validator, static loader and production entry point. Add repository-level `CLAUDE.md` and this creative standard. Deprecate per-shot JS generation for parenting productions in plugin instructions; retain legacy mode for other projects. Verify sample compile and legacy render.
3. **Visual library:** make profiles visibly distinct; create set variants, prop states, layered environments and asset anchors. Generate a real catalog gallery. Refine recognizable art direction using approved carousel references; use simple 2D shapes, layered outfits, expressive faces and restrained texture rather than expensive per-frame effects.
4. **Motion library:** refine micro-acting and multi-actor interactions, prop attachment, timing, pose continuity, transitions, camera presets. Validate each new ID; create a gallery clip that shows start/mid/end and contact points. Build data-driven shared functions once.
5. **Conversion layer:** implement permanent story templates, rhetoric, anticipation hooks, emotional callbacks, visual/audio pacing and product presentation. Use actual product assets. Build compact plan examples for bedtime, bath, park departure, mealtime, getting dressed and broken cracker.
6. **Production automation:** connect narration/word timing, preview and final audio workflows, output QC, catalog lookup and bounded error handling. Cache stable assets or renders when compatible with reproducibility and machine constraints; record versions. Do not install new heavyweight engines just to improve speed.
7. **Verification/release:** run automated tests, render and watch the full sample, inspect motion/skin/props/captions, listen to audio, validate product CTA, confirm no per-video engine changes, render several different scenarios, report actual benchmark data and blockers. Tag a candidate only when tested; tag stable only after acceptance. No auto-push or deployment to an unrelated repo.

## 11. Quality gates and visual approval

**Technical gate:** correct aspect, resolution, FPS, duration, video/audio streams, no missing/error frames, no clipping, no unknown assets, no invalid paths, no render failures. Test clean setup, deterministic plan replay, multiple previews and legacy fixture. Test invalid inputs and failure paths. Save source plan, catalog/version reference and QC report with each project.

**Visual gate:** readable text inside vertical safe areas; no overlapping faces/captions; distinguishable skin tones; stable face shapes and hair; consistent scale and clothes; contact shadows; hands/props align; limbs do not stretch, float or jitter; child and parent actions look intentional. Camera movements have purpose; intentional stillness is acceptable. Use frame contact sheets plus continuous playback. A draw-without-exception test is not visual approval.

**Editorial gate:** hook delivers a specific promise, story recognizes the viewer's internal struggle, usable phrase is demonstrated, payoff resolves the opening, product appears as a natural resource, claims are accurate and CTA is readable. No shame, coercion, fake proof or misleading guarantees. Preserve the actual offer and brand.

**Audio gate:** check full mix on speakers and headphones if possible, intelligible VO, sync with action/captions, natural cue levels, no abrupt clipping or masking. Inspect using ffprobe and loudness analysis plus listening.

## 12. Measurement and iteration after release

Record hook retention (3-second view rate where available), average watch duration, completion rate, saves/shares, profile visits, product link clicks, checkout starts and actual purchases. Calculate click-through and purchase conversion with stated denominators. Use tagged links or other authorized attribution mechanisms. Test hook/CTA variants with the same topic, comparable distribution and no confounding changes where feasible. Make future improvements primarily in plan data, asset metadata and creative templates, not the runtime. Do not treat subjective scores or more assets as evidence of higher conversion.

## 13. Standing production request (after release)

> Create a conversion-focused 60-second parenting animation about [topic] using the existing Parenting 2D Studio repository. Apply the established anticipation hook, Russell Brunson storytelling architecture, rhetoric, internal/external conflict, emotional callback and Calm Mom Cheat Code purchase bridge. Select existing family, setting, gestures, objects, cameras and transitions from the catalog. Generate a valid scene plan, align the narration, render the preview and report QA. Do not write new engine code or regenerate existing assets. If a genuinely missing capability blocks the story, report it with a reusable extension proposal instead of improvising a new engine. Use a unique project name and preserve existing outputs.

## 14. Claude's final handoff report

Return the repository path and branch/commit or archive, actual changed files, catalog counts and gallery evidence, exact commands, example plan and preview/final paths, test results with pass/fail, measured render/token benchmarks where available, actual remaining limitations, and next action. Distinguish installed code from planned work and observed facts from hypotheses. Document all significant architectural decisions. Do not claim deployment or stable status without verifying it.

## 15. Definition of done

- [ ] Existing engine and previous projects preserved; no unnecessary engine rewrite.
- [ ] Canonical catalog, validated scene schema, compact lookup, deterministic profiles and shared runtime integrated.
- [ ] Requested environment, prop, character, action and interaction capabilities reconciled against real implementations; missing essentials implemented, reviewed and tested.
- [ ] Character diversity visible in renders; approved 2D visual identity and stable character acting.
- [ ] Permanent storytelling, rhetoric, emotional and conversion rules active in agent workflow.
- [ ] Real product art and correct purchase CTA in finals.
- [ ] Full MP4 + audio pipeline passes on target machine, including preview and final, and original examples are not broken.
- [ ] At least Broken Cracker plus two materially different parenting stories rendered from plans without changing engine code between videos.
- [ ] Quality checks, asset gallery, instructions and reproducible dependencies documented; known limitations honestly recorded.
- [ ] Versioned release ready for owner review; merge/deploy only to the intended repo with appropriate authorization.

**Bottom line:** The owner should give the agent a topic and get a video from the studio. The system should reuse its own assets and capabilities, and the owner should only need small creative adjustments for ordinary productions.
