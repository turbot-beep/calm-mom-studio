import time, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
OUT = "/tmp/claude-0/s/594471651948/scratchpad/voiceopts"; torch.set_num_threads(4)
m = Qwen3TTSModel.from_pretrained("/home/user/models/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32)
WHO = ("A real woman in her late thirties, a mom with a big personality and a DEEP, LOW, rich alto voice with real bass and chest resonance, "
       "a little gravelly and raspy, a strong commanding presence, not a voice actor, totally natural and unpolished.")
V = {
 "D1": WHO + " Life-or-death rage: she has just seen something terrifying and she is ENRAGED and scared at once, roaring from deep in her gut, "
             "voice cracking from the strain, breathing hard, every word hammered out like her child's life depends on it.",
 "D2": WHO + " She is FURIOUS with attitude: loud, sharp and cutting, booming from her chest, punching every single word, "
             "drawing out the key words with disbelief and outrage, the kind of mad that makes the whole house go silent.",
 "D3": WHO + " She completely EXPLODES: a deep, booming, full-volume scream from her diaphragm, raw and ragged, voice breaking and tearing, "
             "shaking with fury, totally out of control, the loudest she has ever yelled in her life.",
}
L = [("a1", "What did you DO?!? That was my MOTHER'S vase!!"), ("a2", "Don't you LIE to me!! Go to your room. NOW!!")]
for v, ins in V.items():
    for k, text in L:
        for j in range(3):
            torch.manual_seed(300 + 11 * j); t0 = time.time()
            w, sr = m.generate_voice_design(text=text, language="English", instruct=ins, temperature=1.0)
            sf.write(f"{OUT}/{v}_{k}_t{j}.wav", w[0], sr); print(v, k, j, f"{len(w[0])/sr:.1f}s {time.time()-t0:.0f}s", flush=True)
