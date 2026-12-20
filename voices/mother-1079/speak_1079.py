"""Mom voice #1079 (CREMA-D actor, ODbL) cloned with Chatterbox. Usage: speak_1079.py lines.json clips_dir
Generates every 'mother' line: several takes, keeps the one whose words match best, then the loudest/punchiest."""
import sys, json, copy, re, os, time, torch, soundfile as sf, numpy as np
from chatterbox.tts import ChatterboxTTS
HERE = os.path.dirname(os.path.abspath(__file__)); REF = os.path.join(HERE, "ref.wav")
STYLE = {"angry": (5, dict(exaggeration=2.0, cfg_weight=0.2, temperature=0.95)),
         "annoyed": (3, dict(exaggeration=1.3, cfg_weight=0.3, temperature=0.9)),
         None: (2, dict(exaggeration=0.5, cfg_weight=0.5, temperature=0.8))}
lines, out = json.load(open(sys.argv[1])), sys.argv[2]; os.makedirs(out, exist_ok=True); torch.set_num_threads(4)
m = ChatterboxTTS.from_pretrained(device="cpu")
todo = [l for l in lines if l["voice"] == "mother"]
for l in todo:
    n, kw = STYLE.get(l.get("delivery"), STYLE[None])
    for j in range(n):
        torch.manual_seed(40 + 13 * j); t0 = time.time()
        w = m.generate(l["text"], audio_prompt_path=REF, **kw).squeeze(0).cpu().numpy()
        sf.write(f"{out}/{l['id']}.take{j}.wav", w, m.sr); print(l["id"], j, f"{len(w)/m.sr:.1f}s {time.time()-t0:.0f}s", flush=True)
