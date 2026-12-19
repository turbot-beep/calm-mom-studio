#!/usr/bin/env python3
"""Align a plan to recorded narration: retime shots to the real line starts and add caption word timestamps.

  python3 tools/align_plan.py --plan P --voice VO.wav [--placed VO_placed.json] [--out P] [--no-words]

Retiming: every placed clip whose text starts a shot's `line` anchors that shot's start to the clip's actual
start; all other shot boundaries move by piecewise-linear interpolation; the plan ends at the audio's end.
Words: faster-whisper (tools/transcribe.py) aligned to the plan's own line text, so captions keep the script's spelling.
"""
import argparse, json, re, subprocess, sys, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("’", "'")).split()
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--plan", required=True, type=Path); ap.add_argument("--voice", required=True, type=Path); ap.add_argument("--placed", type=Path)
ap.add_argument("--out", type=Path); ap.add_argument("--no-words", action="store_true"); ap.add_argument("--model", default="small")
a = ap.parse_args(); plan = json.loads(a.plan.read_text()); voice = a.voice.resolve()
dur = round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(voice)], text=True)), 3)
placed = json.loads((a.placed or voice.with_name(voice.stem + "_placed.json")).read_text())
anchors = [(0.0, 0.0)]
for L in placed:
    first = norm(L["text"])[:4]
    for s in plan["shots"]:
        if s["line"].strip() and norm(s["line"])[:4] == first and s["start"] > anchors[-1][0]: anchors.append((s["start"], L["actual"])); break
anchors.append((plan["duration"], dur))
def remap(t):
    for (p0, q0), (p1, q1) in zip(anchors, anchors[1:]):
        if p0 <= t <= p1: return q0 + (t - p0) * (q1 - q0) / max(1e-6, p1 - p0)
    return t
def scenes(s):   # the shot itself plus any split-screen panels (they share the shot clock)
    return [s] + [s["split"][k] for k in ("top", "bottom") if isinstance(s.get("split"), dict) and k in s["split"]]
for s0 in plan["shots"]:
  k = (remap(s0["end"]) - remap(s0["start"])) / max(1e-6, s0["end"] - s0["start"])
  for s in scenes(s0):
      for x in s.get("actors", []):   # keep in-shot timings proportional
          for f in ["at", "duration", "move_at", "move_duration", "speak_from", "speak_to"]:
              if f in x: x[f] = round(x[f] * k, 3)
          for seg in x.get("track", []):
              seg["at"] = round(seg["at"] * k, 3); seg["duration"] = round(seg["duration"] * k, 3) if "duration" in seg else None
              if seg["duration"] is None: del seg["duration"]
          if "expressions" in x: x["expressions"] = [[round(t * k, 3), e] for t, e in x["expressions"]]
      for group in ["interactions", "effects", "texts", "props", "sfx"]:
          for x in s.get(group, []):
              for f in ["at", "duration", "until", "from"]:
                  if f in x: x[f] = round(x[f] * k, 3)
  s0["_s"], s0["_e"] = round(remap(s0["start"]), 3), round(remap(s0["end"]), 3)
for s in plan["shots"]:
    s["start"], s["end"] = s.pop("_s"), s.pop("_e")
    d = s["end"] - s["start"]
    for x in s.get("actors", []):   # clamp anything the rounding pushed past the shot end
        for f in ["at", "move_at", "speak_from", "speak_to"]:
            if f in x: x[f] = min(x[f], round(d - 0.01, 3))
plan["duration"] = dur; plan["shots"][-1]["end"] = dur
if not a.no_words:
    with tempfile.TemporaryDirectory() as td:
        td = Path(td); (td / "input").mkdir(); (td / "timeline").mkdir()
        (td / "config.json").write_text(json.dumps({"voiceover": str(voice), "title": plan["title"]}))
        (td / "input/script.txt").write_text(" ".join(s["line"].strip() for s in plan["shots"] if s["line"].strip()))
        subprocess.run([sys.executable, str(ROOT / "tools/transcribe.py"), "--project", str(td), "--model", a.model, "--script", str(td / "input/script.txt")], check=True)
        plan["words"] = [{"word": w["word"], "start": round(w["start"], 3), "end": round(w["end"], 3)} for w in json.loads((td / "timeline/words.json").read_text())["words"]]
    # snap every shot that starts a spoken phrase to the first word of its line (sub-line cuts land on the word)
    W, cur, snapped = plan["words"], 0, 0
    for i, s in enumerate(plan["shots"]):
        key = norm(s["line"])[:3]
        if not key or i == 0: continue
        for j in range(cur, len(W) - len(key) + 1):
            if [norm(W[j + q]["word"])[0] if norm(W[j + q]["word"]) else "" for q in range(len(key))] == key:
                t = round(max(W[j]["start"] - 0.06, plan["shots"][i - 1]["start"] + 0.4), 3)
                if abs(t - s["start"]) < 2.5 and t < s["end"] - 0.4: plan["shots"][i - 1]["end"] = s["start"] = t; snapped += 1
                cur = j + len(key); break
    for s0 in plan["shots"]:
      d = s0["end"] - s0["start"]
      for s in scenes(s0):
        for x in s.get("actors", []):
            for f in ["at", "move_at", "speak_from", "speak_to"]:
                if f in x: x[f] = min(x[f], round(d - 0.01, 3))
        for g in ["effects", "texts", "interactions", "sfx", "props"]:
            for x in s.get(g, []):
                if "at" in x: x["at"] = min(x["at"], round(d - 0.1, 3))
                if "duration" in x: x["duration"] = max(0.05, min(x["duration"], round(d - x.get("at", 0) - 0.01, 3)))
    print(f"snapped {snapped} shot starts to word timings")
try: rel = str(voice.relative_to(ROOT))
except ValueError: rel = str(voice)
plan["notes"] = (plan.get("notes", "") + f" | aligned to {rel} ({dur}s, {len(anchors) - 2} anchors)").strip(" |")
(a.out or a.plan).write_text(json.dumps(plan, indent=1) + "\n"); print(f"aligned: {len(anchors) - 2} line anchors, duration {dur}s, {len(plan.get('words', []))} words")
