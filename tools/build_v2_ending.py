#!/usr/bin/env python3
"""Replace only the product tail of an existing plan + voiceover (V2 conversion endings).

  python3 tools/build_v2_ending.py --spec examples/<slug>-v2/v2_spec.json

The original narration is kept bit-for-bit up to the end of the `keep_through` clip (the final bridge question);
new narrator clips (already spoken with the locked voice) are appended after it. Story shots up to that point are
copied unchanged; the spec's tail shots are timed to the new clips. Originals are never modified.
Then run align_plan.py on the new plan for caption words, and produce.py as usual.
"""
import argparse, copy, json, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
ROOT = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--spec", required=True, type=Path)
ap.add_argument("--restore", action="store_true", help="after align_plan.py: put the story shots + caption words back exactly as in the original plan, and hold the page shot until its line's last word")
a = ap.parse_args(); spec = json.loads(a.spec.read_text()); R = lambda p: ROOT / p
if a.restore:
    v2 = json.loads(R(spec["out_plan"]).read_text()); orig = json.loads(R(spec["plan"]).read_text()); b = {x["id"]: x for x in orig["shots"]}
    sh = v2["shots"]; last = max(i for i, x in enumerate(sh) if x["id"] in b); tail = sh[last + 1]["start"]
    for i in range(last + 1): sh[i] = copy.deepcopy(b[sh[i]["id"]])
    sh[last]["end"] = tail
    v2["words"] = [w for w in orig["words"] if w["start"] < tail - .05] + [w for w in v2["words"] if w["start"] >= tail - .05]
    det = spec["tail_lines"][1]["text"].split()[-1].lower(); ids = {x["id"]: x for x in sh}
    end = [w["end"] for w in v2["words"] if w["word"].lower() == det][-1] + .15
    page, nxt = ids["v2b"], ids["v2c"]; page["end"] = nxt["start"] = round(end, 3); d = nxt["end"] - nxt["start"]
    for it in nxt.get("interactions", []): it["phase"] = round(min(.95, max(0, 1 - (d - .02) / it["duration"])), 3)
    for e in nxt.get("effects", []): e["duration"] = round(d - .02, 2)
    R(spec["out_plan"]).write_text(json.dumps(v2, indent=1)); print("restored story timing/words; page holds to", page["end"]); sys.exit()
plan = json.loads(R(spec["plan"]).read_text()); vo_dir = R(spec["voice_dir"]); placed = json.loads((vo_dir / "voiceover_placed.json").read_text())
audio, sr = sf.read(vo_dir / "voiceover.wav", dtype="float32")
keep = next(i for i, L in enumerate(placed) if L["id"] == spec["keep_through"])
kclip, ksr = sf.read(vo_dir / "clips" / f"{placed[keep]['id']}.wav", dtype="float32"); assert ksr == sr
cut = placed[keep]["actual"] + len(kclip) / sr
out = [audio[: int(round(cut * sr))]]; new_placed = [dict(L) for L in placed[: keep + 1]]; t = cut; times = {}
for L in spec["tail_lines"]:
    clip, csr = sf.read(R(L["clip"]), dtype="float32")
    if clip.ndim > 1: clip = clip.mean(1)
    if audio.ndim > 1: clip = np.stack([clip] * audio.shape[1], 1)
    if csr != sr: sys.exit(f"sample rate mismatch {L['clip']}")
    gap = np.zeros((int(round(L["gap"] * sr)),) + audio.shape[1:], "float32"); start = t + L["gap"]
    out += [gap, clip]; times[L["id"]] = (round(start, 3), round(start + len(clip) / sr, 3)); t = start + len(clip) / sr
    new_placed.append({"id": L["id"], "start": round(start, 3), "voice": "narrator", "text": L["text"], "actual": round(start, 3)})
hold = spec.get("end_hold", 2.8); out.append(np.zeros((int(round(hold * sr)),) + audio.shape[1:], "float32")); total = round(t + hold, 3)
vdir = R(spec["out_voice_dir"]); vdir.mkdir(parents=True, exist_ok=True)
sf.write(vdir / "voiceover.wav", np.concatenate(out), sr); (vdir / "voiceover_placed.json").write_text(json.dumps(new_placed, indent=1))
total = round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(vdir / "voiceover.wav")], text=True)), 3)
# shots: story unchanged through the bridge; tail shots placed on the new clips
cut_shot = next(i for i, s in enumerate(plan["shots"]) if s["id"] == spec["last_story_shot"])
shots = [copy.deepcopy(s) for s in plan["shots"][: cut_shot + 1]]
tail_start = times[spec["tail_lines"][0]["id"]][0] - spec.get("lead", .15)
shots[-1]["end"] = round(tail_start, 3)
byid = {s["id"]: s for s in plan["shots"]}
for k, T in enumerate(spec["tail_shots"]):
    s = copy.deepcopy(byid[T["copy_from"]]) if "copy_from" in T else {}
    for f in ("texts", "transition", "sfx", "headline") if "copy_from" in T else (): s.pop(f, None)
    s.update({k2: v for k2, v in T.items() if k2 not in ("copy_from", "on", "after", "offset")})
    if "on" in T: s["start"] = round(times[T["on"]][0] - spec.get("lead", .15) + T.get("offset", 0), 3)
    else: s["start"] = round(times[T["after"]][1] + .1, 3)   # wordless beat right after that line ends
    shots.append(s)
for s, n in zip(shots[cut_shot + 1:], shots[cut_shot + 2:] + [None]): s["end"] = n["start"] if n else total
for s in shots[cut_shot + 1:]:
    if s["end"] - s["start"] < .5: sys.exit(f"{s['id']} too short")
    if True:
        d = s["end"] - s["start"]
        for it in s.get("interactions", []):   # keep the source length; open part-way (phase) so the beat starts settled
            L = it.get("duration", d); it["at"] = 0; it["duration"] = round(L, 3); it["phase"] = round(min(.95, max(0, 1 - (d - .02) / L)), 3)
        for e in s.get("effects", []): e["at"] = 0; e["duration"] = round(d - .02, 2)
plan.update({"title": spec["title"], "duration": total, "shots": shots, "notes": f"V2 ending: story kept bit-identical to {spec['plan']} through '{spec['keep_through']}' ({cut:.3f}s); new product tail. Spec {a.spec}"})
plan.pop("words", None)
plan["music"] = [m for m in plan["music"] if m["start"] < tail_start] ; plan["music"][-1]["end"] = round(tail_start, 2)
plan["music"].append({"start": round(tail_start, 2), "end": total, "mood": "hopeful", "intensity": .35})
if "voiceover" in plan: plan["voiceover"] = "input/voiceover.wav"
R(spec["out_plan"]).write_text(json.dumps(plan, indent=1)); print(json.dumps({"cut": round(cut, 3), "duration": total, "lines": times}, indent=1))
