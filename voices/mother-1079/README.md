# Mom voice #1079 (owner pick, Dec 2026)

Replaces `voices/mother` for heated parenting videos at the owner's request. Source: CREMA-D actor 1079
(Open Database License); `ref.wav` = her shouting + angry + calm clips. Cloned with Chatterbox (CPU).
```bash
PYTHONPATH=/home/user/cb-pkgs /home/user/.venv-tts/bin/python voices/mother-1079/speak_1079.py voiceover/<slug>/lines.json voiceover/<slug>/clips
python3 voices/mother-1079/pick_takes.py voiceover/<slug>/lines.json voiceover/<slug>/clips   # best take by words, then loudness
python3 voices/mother-1079/trim_tails.py voiceover/<slug>/lines.json voiceover/<slug>/clips   # cut stray end syllables
python3 tools/plan_voice.py --plan examples/<slug>/plan.json --out voiceover/<slug> --skip-tts --max-gap 3
```
Angry = exaggeration 2.0 / cfg 0.2, 5 takes. Annoyed = 1.3 / 0.3, 3 takes. Calm = 0.5 / 0.5, 2 takes. No pitch shifting.
