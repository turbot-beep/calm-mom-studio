"""Cut trailing junk after the last scripted word (Chatterbox at high exaggeration can add a syllable). system python3."""
import sys, json, re, subprocess, numpy as np
from faster_whisper import WhisperModel
lines, out = json.load(open(sys.argv[1])), sys.argv[2]
wm = WhisperModel("small", device="cpu", compute_type="int8"); norm = lambda s: re.sub(r"[^a-z]", "", s.lower())
for l in (l for l in lines if l["voice"] == "mother"):
    f = f"{out}/{l['id']}.wav"
    a = np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error","-i",f,"-ar","16000","-ac","1","-f","s16le","-"],capture_output=True).stdout,np.int16).astype(np.float32)/32768
    words = [w for s in wm.transcribe(a, word_timestamps=True)[0] for w in s.words if norm(w.word)]
    n = len([w for w in l["text"].split() if norm(w)])
    if len(words) > n:
        end = min(words[n - 1].end + 0.18, (words[n].start + words[n - 1].end) / 2 + 0.05)
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",f,"-af",f"atrim=0:{end:.3f},afade=t=out:st={end-0.06:.3f}:d=0.06",f+".tmp.wav"]); subprocess.run(["mv",f+".tmp.wav",f])
        print(l["id"], "trimmed at", round(end, 2), "dropped:", " ".join(w.word for w in words[n:]))
