"""Design each cast voice with Qwen3-TTS-1.7B-VoiceDesign -> voices/<name>/ref.wav + ref.txt.
Usage: python design_voices.py [name ...]   (default: all). Pass --takes N for alternatives (take_1.wav ...)."""
import json, sys, os, time, argparse, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument("names", nargs="*"); ap.add_argument("--takes", type=int, default=1); ap.add_argument("--seed", type=int, default=7)
a = ap.parse_args()
cast = {k: v for k, v in json.load(open(f"{HERE}/cast.json")).items() if not k.startswith("_")}
names = a.names or list(cast)
torch.set_num_threads(os.cpu_count())
m = Qwen3TTSModel.from_pretrained(os.environ.get("QWEN_DESIGN", "/home/user/models/Qwen3-TTS-12Hz-1.7B-VoiceDesign"), device_map="cpu", dtype=torch.float32)
for n in names:
    os.makedirs(f"{HERE}/{n}", exist_ok=True)
    for t in range(a.takes):
        torch.manual_seed(a.seed + t); t0 = time.time()
        w, sr = m.generate_voice_design(text=cast[n]["ref_text"], language="English", instruct=cast[n]["instruct"])
        out = f"{HERE}/{n}/ref.wav" if a.takes == 1 else f"{HERE}/{n}/take_{t+1}.wav"
        sf.write(out, w[0], sr); open(f"{HERE}/{n}/ref.txt", "w").write(cast[n]["ref_text"])
        print(f"{n}: {out} {len(w[0])/sr:.1f}s audio in {time.time()-t0:.0f}s", flush=True)
