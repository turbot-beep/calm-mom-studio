import time, copy, torch, soundfile as sf
from chatterbox.tts import ChatterboxTTS
D = "/tmp/claude-0/s/594471651948/scratchpad/picks"; torch.set_num_threads(4)
m = ChatterboxTTS.from_pretrained(device="cpu"); DEF = copy.deepcopy(m.conds)
L = [("a1", "What did you DO?! That was my MOTHER'S vase!", dict(exaggeration=1.4, cfg_weight=0.3, temperature=0.9)),
     ("a2", "Don't you LIE to me! Go to your room. NOW!", dict(exaggeration=1.5, cfg_weight=0.3, temperature=0.9)),
     ("c1", "Stop. Don't move. Are you hurt?", dict(exaggeration=0.5, cfg_weight=0.5, temperature=0.8))]
for vid in ("1029", "1061", "1079"):
    m.conds = copy.deepcopy(DEF)
    for k, text, kw in L:
        for j in range(2 if k != "c1" else 1):
            torch.manual_seed(11 + 5 * j); t0 = time.time()
            w = m.generate(text, audio_prompt_path=f"{D}/ref_{vid}.wav", **kw)
            sf.write(f"{D}/{vid}_{k}_t{j}.wav", w.squeeze(0).cpu().numpy(), m.sr); print(vid, k, j, f"{w.shape[-1]/m.sr:.1f}s {time.time()-t0:.0f}s", flush=True)
