"""Pick the best take per mother line (system python3: faster-whisper). Usage: pick_takes.py lines.json clips_dir"""
import sys, json, re, os, subprocess, numpy as np
from faster_whisper import WhisperModel
N = {"angry": 5, "annoyed": 3}
lines, out = json.load(open(sys.argv[1])), sys.argv[2]
wm = WhisperModel("small", device="cpu", compute_type="int8"); norm = lambda s: re.sub(r"[^a-z ]", "", s.lower()).split()
load = lambda f: np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error","-i",f,"-ar","16000","-ac","1","-f","s16le","-"],capture_output=True).stdout,np.int16).astype(np.float32)/32768
for l in (l for l in lines if l["voice"] == "mother"):
    best = None
    for j in range(N.get(l.get("delivery"), 2)):
        f = f"{out}/{l['id']}.take{j}.wav"; a = load(f)
        heard = norm(" ".join(s.text for s in wm.transcribe(a)[0])); want = norm(l["text"])
        acc = sum(w in heard for w in want) / len(want); extra = max(0, len(heard) - len(want))
        rms = 20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9)
        score = (round(acc - .1 * extra, 2), rms if l.get("delivery") else -abs(rms + 24))
        print(l["id"], j, round(acc, 2), extra, round(rms, 1), " ".join(heard), flush=True)
        if best is None or score > best[0]: best = (score, f)
    subprocess.run(["cp", best[1], f"{out}/{l['id']}.wav"]); print("PICK", l["id"], best[1], flush=True)
