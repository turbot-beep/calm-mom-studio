# Post-render validator

A validated prompt does not guarantee a correct render. Audit the actual footage before anyone calls it done.

`python3 tools/world_model.py inspect W CLIP` lists the moments that matter and a command that extracts them. Start there. Go to 4 frames per second when something looks off, and always for clips where things are put on or handed over.

1. **Extract frames.** At least 4 per second for each raw clip, before captions or grain:
   `ffmpeg -i clip.mp4 -vf "fps=4,scale=480:-2,tile=6x6" sheet_%02d.png`. Zoom into hands, feet and every tracked object.
2. **Fill the ledger.** For each beat, write what is really visible next to the declared `after` state: every object's count, place and holder, footwear per foot, posture, zone.
3. **Check the seams.** Compare the last frame of each clip with the first frame of the next. If a clip is only wrong at its start or end, trimming it (`trim_start` in the world state) is free; rerun the checker with the trim before building on it.
4. **Check the meaning.** For each interaction, freeze on the frame where the object is named. Write what the eyes, hand and words really show into its `observed` field, then rerun the checker. Correct props with a wrong gesture still fail.
5. **Check the motion.** Walking in place, sliding feet, hands passing through props, anyone idle for more than a second, faces or ages drifting.
   For a true first-person shot, look at every frame: only hands, forearms, sleeves and worn bags of the character may appear, entering from below. One frame with a face, hair, shoulder or outside view of the body fails the clip.
6. **Check the sound.** Transcribe every line and compare it with the script. Say so if nobody has listened to it.
7. **Check the product.** Approved artwork only, legible, correct price and link.
8. **Decide per clip, not per video.** PASS keeps it. FAIL replaces only the broken seconds, after the cause is understood: try a trim first, then a short bridge clip between two good frames, then the whole clip.
9. **Record it.** Each new kind of error goes into `known-generation-errors.json` with its likely cause, the correction, whether the correction was confirmed on real footage, and the prevention rule. If the checker could have caught it, add the check and a case in `tests/run_tests.py`.

Report what was checked and what was not. "No errors found at 4 frames per second" is honest; "no errors" is not.
