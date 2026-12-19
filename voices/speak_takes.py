"""Heated delivery for the LOCKED voices: several takes of each line, keep the most intense, then a 'heat' chain.

Usage: python speak_takes.py lines.json clipdir    (only lines with "delivery": "angry" | "annoyed" are touched)

The Qwen3-TTS Base clone has no emotion control, so the voice (ref.wav + ref.txt prompt) stays exactly the locked one.
Per line: N takes at a higher sampling temperature (different seeds), scored for intensity (loudness, dynamic punch,
brightness); the winner gets a short heat chain in ffmpeg (slight pitch lift and speed, presence boost, compression,
soft clip). Angry is stronger than annoyed. The un-heated winner is kept as <id>.dry.wav for comparison.
"""
import json, os, subprocess, sys, time
import numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
HERE = os.path.dirname(os.path.abspath(__file__))
TAKES = {"angry": 5, "annoyed": 4}
HEAT = {   # rubberband pitch ratio / tempo, presence dB, compressor ratio, makeup dB
    "angry":   dict(pitch=1.075, tempo=1.06, pres=5, ratio=5, gain=4),
    "annoyed": dict(pitch=1.035, tempo=1.04, pres=3, ratio=3, gain=2),
}
def score(w, sr):
    w = w.astype(np.float32); fr = int(sr * .05); n = len(w) // fr
    if n < 4: return -99
    rms = np.sqrt(np.mean(w[:n * fr].reshape(n, fr) ** 2, axis=1) + 1e-9); db = 20 * np.log10(rms)
    voiced = db[db > db.max() - 30]
    spec = np.abs(np.fft.rfft(w)); f = np.fft.rfftfreq(len(w), 1 / sr); cent = float((spec * f).sum() / (spec.sum() + 1e-9))
    return float(np.mean(voiced) + .6 * np.std(voiced) + cent / 400)   # loud, punchy, bright = shouted
lines = [L for L in json.load(open(sys.argv[1])) if L.get("delivery") in HEAT]
outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
if not lines: print("no heated lines"); sys.exit(0)
torch.set_num_threads(os.cpu_count())
m = Qwen3TTSModel.from_pretrained(os.environ.get("QWEN_BASE", "/home/user/models/Qwen3-TTS-12Hz-1.7B-Base"), device_map="cpu", dtype=torch.float32)
prompts = {}
for L in lines:
    v, kind = L["voice"], L["delivery"]
    if v not in prompts: prompts[v] = m.create_voice_clone_prompt(ref_audio=f"{HERE}/{v}/ref.wav", ref_text=open(f"{HERE}/{v}/ref.txt").read().strip())
    best = None; t0 = time.time()
    for k in range(TAKES[kind]):
        torch.manual_seed(1000 + 17 * k)
        w, sr = m.generate_voice_clone(text=L["text"], language="English", voice_clone_prompt=prompts[v], temperature=1.05, subtalker_temperature=1.0, top_p=.95)
        sc = score(w[0], sr)
        if best is None or sc > best[0]: best = (sc, w[0], sr, k)
    dry = f"{outdir}/{L['id']}.dry.wav"; sf.write(dry, best[1], best[2]); h = HEAT[kind]
    chain = (f"rubberband=pitch={h['pitch']}:tempo={h['tempo']}:formant=preserved,highpass=f=110,equalizer=f=2800:t=q:w=1.2:g={h['pres']},"
             f"acompressor=threshold=-22dB:ratio={h['ratio']}:attack=4:release=80:makeup={h['gain']},asoftclip=type=tanh,alimiter=limit=0.95")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dry, "-af", chain, f"{outdir}/{L['id']}.wav"], check=True)
    print(f"{L['id']} [{v} {kind}] take {best[3]} score {best[0]:.1f} in {time.time() - t0:.0f}s", flush=True)
