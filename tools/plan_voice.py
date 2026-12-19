#!/usr/bin/env python3
"""Generate narration for a plan with the LOCKED series voices (voices/<speaker>/ref.wav, Qwen3-TTS Base clone).

  python tools/plan_voice.py --plan P --out voiceover/<slug> [--max-gap 1.2] [--skip-tts]

Each shot with a non-empty `line` becomes one clip in its `speaker` voice (default narrator), targeted at the
shot start. Clips are placed (voices/assemble.py) and written to <out>/voiceover.wav + voiceover_placed.json.
Then run tools/align_plan.py to retime the plan to the real audio and add caption word timestamps.
Runs on CPU; TTS needs ~8 GB RAM, so never run two TTS jobs at once.
"""
import argparse, json, os, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--plan", required=True, type=Path); ap.add_argument("--out", required=True, type=Path)
ap.add_argument("--max-gap", type=float, default=1.2); ap.add_argument("--skip-tts", action="store_true", help="reuse existing clips")
ap.add_argument("--python", default=os.environ.get("TTS_PYTHON", "/home/user/.venv-tts/bin/python"))
a = ap.parse_args(); plan = json.loads(a.plan.read_text()); out = a.out.resolve(); out.mkdir(parents=True, exist_ok=True)
lines = [{"id": s["id"], "start": s["start"], "voice": s.get("speaker", "narrator"), "text": s["line"].strip(), **({"delivery": s["delivery"]} if s.get("delivery") else {})} for s in plan["shots"] if s["line"].strip()]
for L in lines:
    if not (ROOT / "voices" / L["voice"] / "ref.wav").exists(): sys.exit(f"no locked voice for speaker {L['voice']}")
(out / "lines.json").write_text(json.dumps(lines, indent=1))
if not a.skip_tts:
    subprocess.run([a.python, "speak.py", str(out / "lines.json"), str(out / "clips")], cwd=ROOT / "voices", check=True)
    if any(L.get("delivery") in ("angry", "annoyed") for L in lines):   # heated lines: best of N takes + heat chain (same locked voice)
        subprocess.run([a.python, "speak_takes.py", str(out / "lines.json"), str(out / "clips")], cwd=ROOT / "voices", check=True)
subprocess.run([a.python, "assemble.py", str(out / "lines.json"), str(out / "clips"), str(out / "voiceover.wav"), "--max-gap", str(a.max_gap)], cwd=ROOT / "voices", check=True)
print("next: python3 tools/align_plan.py --plan", a.plan, "--voice", out / "voiceover.wav")
