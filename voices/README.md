# Locked cast voices: The Calm Mom Cheat Code

These five voices are **final**. Do not redesign them. Every episode clones them for every line.

| voice | file | description |
|---|---|---|
| narrator | `narrator/ref.wav` | female, mid 40s, warm low-alto storyteller |
| mother | `mother/ref.wav` | female, early 30s, soft, tender, a little tired |
| father | `father/ref.wav` | male, mid 30s, warm playful baritone |
| son | `son/ref.wav` | boy, about 7, bright and energetic |
| daughter | `daughter/ref.wav` | girl, about 3, tiny toddler voice |

Each folder holds `ref.wav` (the reference clip) and `ref.txt` (its exact transcript). `cast.json` keeps the design prompts for the record only.
Models: Qwen3-TTS-12Hz-1.7B-VoiceDesign (made these once) and **Qwen3-TTS-12Hz-1.7B-Base** (clones them for every line).

## Per-episode workflow
1. Write `voiceover/<episode>/lines.json`: `[{"id", "start" (target seconds), "voice", "text"}]`, using the script's exact words.
2. Speak: `python voices/speak.py voiceover/<episode>/lines.json voiceover/<episode>/clips`
3. Assemble: `python voices/assemble.py voiceover/<episode>/lines.json voiceover/<episode>/clips voiceover/<episode>/voiceover.wav`
4. Make the video from `voiceover.wav` with the 2D studio (`tools/new_project.py`, then `render.mjs`).

Setup: `pip install qwen-tts` from https://github.com/QwenLM/Qwen3-TTS, and download the weights with `hf download Qwen/Qwen3-TTS-12Hz-1.7B-Base --local-dir models/Qwen3-TTS-12Hz-1.7B-Base`. Set `QWEN_BASE` to that folder.
Run one model at a time: each needs about 8 GB of RAM in float32 on CPU.
