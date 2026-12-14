"""Speak lines in cast voices by cloning voices/<name>/ref.wav with Qwen3-TTS-1.7B-Base.
Usage: python speak.py lines.json outdir   lines.json = [{"id": "...", "voice": "narrator", "text": "..."}]"""
import json, sys, os, time, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
HERE = os.path.dirname(os.path.abspath(__file__))
lines, outdir = json.load(open(sys.argv[1])), sys.argv[2]; os.makedirs(outdir, exist_ok=True)
torch.set_num_threads(os.cpu_count()); torch.manual_seed(11)
m = Qwen3TTSModel.from_pretrained(os.environ.get("QWEN_BASE", "/home/user/models/Qwen3-TTS-12Hz-1.7B-Base"), device_map="cpu", dtype=torch.float32)
prompts = {}
for L in lines:
    v = L["voice"]
    if v not in prompts:
        prompts[v] = m.create_voice_clone_prompt(ref_audio=f"{HERE}/{v}/ref.wav", ref_text=open(f"{HERE}/{v}/ref.txt").read().strip())
    t0 = time.time()
    w, sr = m.generate_voice_clone(text=L["text"], language="English", voice_clone_prompt=prompts[v])
    sf.write(f"{outdir}/{L['id']}.wav", w[0], sr)
    print(f"{L['id']} [{v}] {len(w[0])/sr:.1f}s in {time.time()-t0:.0f}s", flush=True)
