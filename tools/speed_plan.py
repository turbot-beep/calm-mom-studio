#!/usr/bin/env python3
"""Speed a finished plan + its narration up (owner standard: 1.2x) without dropping frames.

  python3 tools/speed_plan.py --plan examples/<slug>/plan.json --voice voiceover/<slug>/voiceover.wav \
      --factor 1.2 --name <slug>-fast

The narration is time-stretched with ffmpeg atempo (pitch kept, same locked voice); every timing in the plan
(shots, in-shot acting, interactions, effects, texts, props, sfx, transitions, caption words, music cues) is divided
by the factor, so the video is re-rendered natively at 24 fps rather than frame-skipped. Writes
examples/<name>/plan.json and voiceover/<name>/voiceover.wav. Run tools/retention_pass.py next.
"""
import argparse, json, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--plan", required=True, type=Path); ap.add_argument("--voice", required=True, type=Path)
ap.add_argument("--factor", type=float, default=1.2); ap.add_argument("--name", required=True)
a = ap.parse_args(); F = a.factor; assert 1.0 <= F <= 1.5, "factor must be 1.0-1.5"
plan = json.loads(a.plan.read_text()); r = lambda v: round(v / F, 3)
vdir = ROOT / "voiceover" / a.name; vdir.mkdir(parents=True, exist_ok=True); out_wav = vdir / "voiceover.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(a.voice), "-af", f"atempo={F}", str(out_wav)], check=True)
dur = round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(out_wav)], text=True)), 3)
placed = a.voice.with_name(a.voice.stem + "_placed.json")
if placed.exists():
    P = json.loads(placed.read_text())
    for L in P:
        for k in ("start", "actual"):
            if k in L: L[k] = r(L[k])
    (vdir / "voiceover_placed.json").write_text(json.dumps(P, indent=1))
TIMES = {"at", "duration", "move_at", "move_duration", "speak_from", "speak_to", "from", "until"}
def scale(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in TIMES and isinstance(v, (int, float)): o[k] = r(v)
            elif k == "expressions": o[k] = [[r(t), e] for t, e in v]
            elif k == "handoff" and isinstance(v, dict) and "at" in v: v["at"] = r(v["at"])
            else: scale(v)
    elif isinstance(o, list):
        for x in o: scale(x)
for s in plan["shots"]:
    s["start"], s["end"] = r(s["start"]), r(s["end"])
    for g in ("actors", "interactions", "effects", "texts", "props", "sfx", "reframes"): scale(s.get(g, []))
    for k in ("top", "bottom"): scale((s.get("split") or {}).get(k, {}))   # split-screen panels share the shot clock
    if s.get("transition", {}).get("dur"): s["transition"]["dur"] = round(s["transition"]["dur"] / F, 3)
plan["shots"][-1]["end"] = dur
for w in plan.get("words", []): w["start"], w["end"] = r(w["start"]), r(w["end"])
for m in plan.get("music", []): m["start"], m["end"] = round(m["start"] / F, 2), round(m["end"] / F, 2)
plan["music"][-1]["end"] = dur
plan.update({"duration": dur, "speed": F, "title": plan["title"], "notes": f"{F}x speed of {a.plan} (voice atempo {F}). " + plan.get("notes", "")})
out = ROOT / "examples" / a.name; out.mkdir(parents=True, exist_ok=True); (out / "plan.json").write_text(json.dumps(plan, indent=1))
print(f"{a.name}: {dur}s at {F}x -> {out/'plan.json'}, {out_wav}")
