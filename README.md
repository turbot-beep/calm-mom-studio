# Calm Mom Studio

Production repo for **The Calm Mom Cheat Code** short videos.

- `voices/`: the **locked** series cast voices (narrator, mother, father, son, daughter) made with Qwen3-TTS 1.7B, plus the speak and assemble scripts. See `voices/README.md`.
- `voiceover/<episode>/`: each episode's `lines.json`, its generated clips and the assembled `voiceover.wav`.
- `library/`: shared, reusable scenes and presets (cast looks, colour psychology, sets, stress props, acting, product, text). Read `PRODUCTION.md`.
- `projects/<episode>/`: the 2D animation project (story, shot list, scenes) built with the aiTrends 2D Studio (`render.mjs`, `engine/`, `tools/`, `audio/`).

## New videos: script + plan, no code (read `CLAUDE.md`)
```bash
node tools/compile_parenting.mjs --validate examples/<slug>/plan.json
python3 tools/plan_voice.py --plan examples/<slug>/plan.json --out voiceover/<slug>
python3 tools/align_plan.py --plan examples/<slug>/plan.json --voice voiceover/<slug>/voiceover.wav
python3 tools/produce.py --plan examples/<slug>/plan.json --name <slug> --voice voiceover/<slug>/voiceover.wav --mode preview
```
Examples: `examples/broken-cracker` (mother + daughter, kitchen), `examples/bedtime-one-more` (mother + daughter,
bedtime), `examples/park-goodbye` (father + son, playground). Catalog evidence: `docs/gallery/`. Status: `HANDOFF_STATUS.md`.

## Legacy hand-coded episode pipeline (projects/broken-cracker, projects/broken-cracker-cv)
1. Voices: write `voiceover/<ep>/lines.json`, run `voices/speak.py`, then `voices/assemble.py` (see `voices/README.md`).
2. Project: `python3 tools/new_project.py --name <ep> --voice voiceover/<ep>/voiceover.wav --aspect 9:16 --resolution 720p --captions`, then `tools/transcribe.py` for word timings.
3. Scenes: `projects/<ep>/scenes/` and `story/shots.json`. Shared cast outfits are in `scenes/cast.js`.
4. Preview at **480p**: `node render.mjs --project projects/<ep> --scale 0.6667 --out projects/<ep>/build/preview_480p_silent.mp4`, then `python3 audio/mix.py --project projects/<ep> --video projects/<ep>/build/preview_480p_silent.mp4`.
5. Production at **720p**: `node render.mjs --project projects/<ep>`, then `python3 audio/mix.py --project projects/<ep>`.

Setup: `npm install`, `pip install numpy scipy faster-whisper qwen-tts`. On cloud containers, point Playwright at a system Chromium with `CHROME_PATH=/path/to/chromium`.
