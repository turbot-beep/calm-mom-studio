# Post-render validator

A validated prompt does not guarantee a correct render. Audit the actual footage before anyone calls it done.

1. **Extract frames.** At least 4 per second for each raw clip, before captions or grain:
   `ffmpeg -i clip.mp4 -vf "fps=4,scale=480:-2,tile=6x6" sheet_%02d.png`. Zoom into hands, feet and every tracked object.
2. **Fill the ledger.** For each beat, write what is really visible next to the declared `after` state: every object's count, place and holder, footwear per foot, posture, zone.
3. **Check the seams.** Compare the last frame of each clip with the first frame of the next. If a clip is only wrong at its start or end, trimming it (`trim_start` in the world state) is free; rerun the checker with the trim before building on it.
4. **Check the motion.** Walking in place, sliding feet, hands passing through props, anyone idle for more than a second, faces or ages drifting.
5. **Check the sound.** Transcribe every line and compare it with the script. Say so if nobody has listened to it.
6. **Check the product.** Approved artwork only, legible, correct price and link.
7. **Decide per clip, not per video.** PASS keeps it. FAIL regenerates only that clip, after its cause is understood.
8. **Record it.** Each new kind of error goes into `known-generation-errors.json` with its likely cause, the correction, whether the correction was confirmed on real footage, and the prevention rule. If the checker could have caught it, add the check and extend `tests/known-bad.json`.

Report what was checked and what was not. "No errors found at 4 frames per second" is honest; "no errors" is not.
