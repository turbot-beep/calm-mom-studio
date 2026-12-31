# World model

It checks a planned video before credits are spent, and the finished footage before anyone calls it done. It works for any brand, look, model or format, because a production is described as people, objects, places, actions and feelings.

## The eight stages
Write one production file per video, as in `../validation-engine/world-state-schema.json`. Optional extra fields: `schemas/scene.schema.json`. `W` is that file.

| Stage | Command | Cost |
|---|---|---|
| 1 Script | `python3 tools/world_model.py check W --stage script` | free, no tokens but the short result |
| 2 Storyboard | `... check W --stage storyboard` | same |
| 3 Prompts and references | `... check W` | same |
| Open questions | `... ask W`, judge them, `... answer W CLIP '{"id": "ok"}'` | a few hundred tokens per clip |
| 4 Stills | `python3 tools/gate.py ready W still:<id>`, only for a new look, angle or place | |
| 5 Before paying | `python3 tools/gate.py ready W CLIP`, then get a quote for exactly the params it prints and tell the person | free |
| 6 Preview | after "Generate for N credits" from the person, submit the `quote_ref` | credits |
| 7 Footage | `... inspect W CLIP`, look at those moments, then `... observe W CLIP SEEN.json` | a few frames |
| 8 Correction | `observe` names the cheapest fix: edit, sound, composite, prompt, new footage last | mostly free |

`check` exits 0 for pass, 1 for fail, 2 for open questions or a missing approved file.

## Three levels of checking
1. **Code** checks everything that has a definite answer. It runs every time and takes under a second.
2. **A small model** answers only the open questions, with `prompt-templates/judge.md`, from a packet that holds nothing else.
3. **A stronger model** looks again with `prompt-templates/judge-deep.md`, only at points the first one flagged. One opinion never blocks a clip; a confirmed one does. The person can always overrule it by answering `ok`.

An answer is stored with a fingerprint of the clip, the people, objects and references it uses, the state it starts from and the rules that were loaded. Change one of them and only the clips it touches are asked about again. Clips marked `existing_footage` are never judged or paid for again.

## Planned and seen
`states.json` holds the planned state after every beat. `observe` adds what the frames show next to it and never overwrites the plan. What nobody looked at is listed as not checked. If a clip ended differently from the plan, the next clip fails K1 until the plan or the footage is corrected.

`SEEN.json`: `{"looked_at": "8 moments", "beats": {"B7": {"t": 1.5, "objects": {"blue_mug": "guest.hand_L"}, "counts": {"mug": 2}, "points_at": "blue_mug", "dialogue": "Blue.", "sounds": ["put_on"], "sync_error_s": 0.05, "view": "eyes"}}, "defects": [{"kind": "small_static_area", "seen": "logo on the mug", "t": 1.2}]}`. `t` is the second in the clip. Kinds are listed under `corrections` in `core-rules.yaml`.

These files live in `.world-model/` next to the production file and are git-ignored.

## The gate
`.claude/settings.json` runs `tools/gate.py` before every paid tool. It refuses a submission unless the exact prompt passed, a quote for it was seen, and the person's own message approved at least that many credits. The approval lasts 24 hours, is used up by what it pays for, and is replaced by the next one. If the gate breaks, it blocks. Tools whose price it cannot read ask the person each time.

**What it cannot stop**, so these need the same steps by hand:
- a session not started in this repository, or started before the gate was added
- agents that do not run Claude Code hooks
- the video service's own website or app, and media made through another service's chat
- someone with shell access editing the ledger. The gate prevents mistakes, not sabotage

`render.mjs` draws videos locally for free, so it has no gate.

## Learning
`python3 tools/world_model.py learn ERROR.json` adds an error to the shared log. It refuses near duplicates, so widen the old entry instead. Without `evidence` an entry stays a `hypothesis`, whatever scope was asked for. A new hard rule needs a test for the mistake and one for a believable scene that must still pass.

Tests: `python3 world-model/regression-tests/run_tests.py` and `python3 validation-engine/tests/run_tests.py`. Both are free. Needs `pip install pyyaml jsonschema`.
