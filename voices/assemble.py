"""Assemble per-line clips into one voiceover at their target start times.
Usage: python assemble.py lines.json clipdir out.wav [--gap 0.35] [--tail 1.5]
Each clip starts at max(target start, previous end + gap). Prints the actual start of every line."""
import json, sys, argparse, numpy as np, soundfile as sf
ap = argparse.ArgumentParser(); ap.add_argument("lines"); ap.add_argument("clips"); ap.add_argument("out"); ap.add_argument("--gap", type=float, default=0.35); ap.add_argument("--tail", type=float, default=1.5); ap.add_argument("--max-gap", type=float, default=None, help="pull a line earlier so silence before it never exceeds this (keeps pacing tight)")
a = ap.parse_args(); lines = json.load(open(a.lines))
def trim(w, sr, thr=0.01):  # trim leading/trailing silence
    idx = np.where(np.abs(w) > thr)[0]; return w if not len(idx) else w[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.08 * sr)]
clips, sr = [], None
for L in lines:
    w, s = sf.read(f"{a.clips}/{L['id']}.wav", dtype="float32"); sr = sr or s; clips.append(trim(w if w.ndim == 1 else w.mean(1), s))
t, placed = 0.0, []
for L, w in zip(lines, clips):
    st = max(L["start"], t + a.gap if placed else L["start"])
    if placed and a.max_gap is not None and st - t > a.max_gap and not L.get("hold"): st = t + a.max_gap
    placed.append(st); t = st + len(w) / sr
    print(f"{L['id']:16s} target {L['start']:6.2f}  actual {st:6.2f}  len {len(w)/sr:5.2f}  end {t:6.2f}")
out = np.zeros(int((t + a.tail) * sr), np.float32)
for st, w in zip(placed, clips): i = int(st * sr); out[i:i + len(w)] += w
out /= max(1e-6, np.abs(out).max()) / 0.89
sf.write(a.out, out, sr); json.dump([{**L, "actual": round(p, 3)} for L, p in zip(lines, placed)], open(a.out.replace(".wav", "_placed.json"), "w"), indent=1)
print(f"wrote {a.out} ({len(out)/sr:.1f}s)")
