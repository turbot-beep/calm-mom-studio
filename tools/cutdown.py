#!/usr/bin/env python3
"""Cut a finished (fast, retention-passed) plan down to a short version: 10 s / 30 s edits.

  python3 tools/cutdown.py --plan examples/<slug>-fast/plan.json --voice voiceover/<slug>-fast/voiceover.wav \
      --keep c01,c02,c12,v2d:2.3 --name <slug>-10s [--title "..."]

Keeps the listed shots in order, slices the locked voiceover at the same shot boundaries (no re-voicing,
no new lines), shifts caption words, rebuilds the music cues from the source moods and writes
examples/<name>/plan.json + voiceover/<name>/voiceover.wav. `id:secs` shortens a shot (only for shots
whose speech ends before that point, e.g. the end card). Run tools/retention_pass.py on the result.
"""
import argparse, json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--plan", required=True, type=Path); ap.add_argument("--voice", required=True, type=Path)
ap.add_argument("--keep", required=True); ap.add_argument("--name", required=True); ap.add_argument("--title")
a = ap.parse_args()
src = json.loads(a.plan.read_text()); by = {s["id"]: s for s in src["shots"]}; words = src.get("words", [])
plan = {k: v for k, v in src.items() if k not in ("shots", "words", "music", "retention", "notes")}
shots, out_words, segs, music, t = [], [], [], [], 0.0
def mood_at(x):
    for m in src.get("music", []):
        if m["start"] <= x < m["end"]: return m
    return src["music"][-1] if src.get("music") else None
for item in a.keep.split(","):
    sid, _, cap = item.partition(":")
    if sid not in by: sys.exit(f"cutdown: no shot {sid}")
    s = json.loads(json.dumps(by[sid])); d = s["end"] - s["start"]
    sw = [w for w in words if s["start"] <= w["start"] < s["end"]]
    if cap:
        nd = float(cap)
        if sw and sw[-1]["end"] > s["start"] + nd: sys.exit(f"cutdown: {sid} speech runs to {sw[-1]['end'] - s['start']:.2f}s, can't cut to {nd}")
        d = min(d, nd)
    segs.append((s["start"], s["start"] + d))
    for w in sw:
        w = dict(w); w["start"] = round(w["start"] - s["start"] + t, 3); w["end"] = round(min(w["end"] - s["start"] + t, t + d), 3); out_words.append(w)
    m = mood_at(s["start"])
    if m:
        if music and music[-1]["mood"] == m["mood"]: music[-1]["end"] = round(t + d, 3)
        else: music.append({**m, "start": round(t, 3), "end": round(t + d, 3)})
    s["start"], s["end"] = round(t, 3), round(t + d, 3)
    s["sfx"] = [x for x in s.get("sfx", []) if x["at"] < d - .1] or None
    if s["sfx"] is None: s.pop("sfx")
    for r in s.get("reframes", []): r["at"] = min(r["at"], d)
    s["reframes"] = [r for r in s.get("reframes", []) if r["at"] < d - .2]
    if not s["reframes"]: s.pop("reframes")
    if not shots: s.pop("transition", None); s["beat"] = "hook"   # the cut-down cold-opens on this shot
    shots.append(s); t += d
plan.update(title=a.title or f"{src['title']} - {a.name.rsplit('-', 1)[-1]}", duration=round(t, 3), shots=shots, words=out_words, music=music,
            notes=f"Cut-down of {a.plan} ({a.keep}) by tools/cutdown.py; voiceover sliced from the locked VO, no new lines.")
ex = ROOT / "examples" / a.name; ex.mkdir(parents=True, exist_ok=True); (ex / "plan.json").write_text(json.dumps(plan, indent=1))
vo = ROOT / "voiceover" / a.name; vo.mkdir(parents=True, exist_ok=True)
fl = "".join(f"[0:a]atrim={x:.4f}:{y:.4f},asetpts=PTS-STARTPTS[s{i}];" for i, (x, y) in enumerate(segs))
fl += "".join(f"[s{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=0:a=1[o]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(a.voice), "-filter_complex", fl, "-map", "[o]", str(vo / "voiceover.wav")], check=True)
print(json.dumps({"name": a.name, "duration": plan["duration"], "shots": len(shots)}))
