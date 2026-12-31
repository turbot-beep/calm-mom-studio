# Calm Mom Studio

Production repo for **The Calm Mom Cheat Code** short videos.

- `voices/`: the **locked** series cast voices (narrator, mother, father, son, daughter) made with Qwen3-TTS 1.7B, plus the speak and assemble scripts. See `voices/README.md`.
- `voiceover/<episode>/`: each episode's `lines.json`, its generated clips and the assembled `voiceover.wav`.
- `library/`: shared, reusable scenes and presets (cast looks, colour psychology, sets, stress props, acting, product, text). Read `PRODUCTION.md`.
- `projects/<episode>/`: the 2D animation project (story, shot list, scenes) built with the aiTrends 2D Studio (`render.mjs`, `engine/`, `tools/`, `audio/`).
- `cinematography/camera-presets/`: camera setups with their limits, prompt pattern and checks.
- `cinematography/hooks/`: reusable openings with references, building steps, checks and sound recipes.
- `validation-engine/`: continuity, behavior and product rules, plus the log of past generation errors. `tools/validate_world.py` runs them. Needs `pip install pyyaml`.
- `world-model/`: decides which rules a clip needs, remembers states and answers, and compares footage with the plan. `tools/world_model.py` runs it, and `tools/gate.py` stops paid jobs that were not checked and approved.
- `editing-presets/`, `storytelling-frameworks/`, `brand-kits/`: reusable split-screen edit, product-use story steps, and approved product facts and wording per brand.

## Per-episode pipeline
1. Voices: write `voiceover/<ep>/lines.json`, run `voices/speak.py`, then `voices/assemble.py` (see `voices/README.md`).
2. Project: `python3 tools/new_project.py --name <ep> --voice voiceover/<ep>/voiceover.wav --aspect 9:16 --resolution 720p --captions`, then `tools/transcribe.py` for word timings.
3. Scenes: `projects/<ep>/scenes/` and `story/shots.json`. Shared cast outfits are in `scenes/cast.js`.
4. Preview at **480p**: `node render.mjs --project projects/<ep> --scale 0.6667 --out projects/<ep>/build/preview_480p_silent.mp4`, then `python3 audio/mix.py --project projects/<ep> --video projects/<ep>/build/preview_480p_silent.mp4`.
5. Production at **720p**: `node render.mjs --project projects/<ep>`, then `python3 audio/mix.py --project projects/<ep>`.

Setup: `npm install`, `pip install numpy scipy faster-whisper qwen-tts`. On cloud containers, point Playwright at a system Chromium with `CHROME_PATH=/path/to/chromium`.
