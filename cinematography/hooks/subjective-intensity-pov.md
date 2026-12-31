# Hook: subjective intensity, first person

An opening of 4 to 6 seconds seen through the main character's eyes, cut hard into the main story. Use it when a production, for any brand or category, needs an emotionally immersive, high-intensity start. Skip it when the story opens calm, or when the first seconds must show the product or price.

## Reference library
Study how they work, then make something new. Never copy a scene, shot order, line, character, costume, score or sound recording from them.

| Reference | What to learn |
|---|---|
| [The Diving Bell and the Butterfly, first-person scene](https://www.youtube.com/watch?v=2IhVl7AVW4k) | The camera is a person's eyes, not a camera near them. Focus searches before it settles. The world comes to them, and they are not fully in control of it. |
| [The Mask, "I'm late" scene](https://clip.cafe/the-mask-1994/oh-my-god-im-late/) | One clear need against the clock. Frantic energy comes from everyday objects that will not cooperate, and every movement has a reason. |
| [Subjective cinema, StudioBinder](https://www.studiobinder.com/blog/subjective-cinema/), with its Silver Linings Playbook example | Cuts get faster as panic grows. Smooth camera means control, handheld means losing it. Sound can shut the world out and leave only what the character feels. |

Basis: the article was read in full. For the two scenes, only the page text and transcript were read, and the techniques follow the production brief. Watch them before citing anything more specific.

The camera follows `../camera-presets/true-first-person-eye-pov.md`. That preset wins wherever the two differ.

## Build it
1. **One need, one obstacle.** Finish this sentence before writing shots: "I have to ___, but ___."
2. **Three or four looks, each with a reason.** Hands, then the clock, then the person or thing that is not ready, then the grab. Each look answers the one before.
3. **Prefer one continuous take.** Head turns replace cuts, and each look is held about a second or less. If a production does use cuts, shots shorten: start near 1.5 s and end near 0.9 s.
4. **Close things stay large.** Keep an object or hand in the near foreground, with the problem behind it. Let focus jump between them once, not constantly.
5. **Movement comes from the body.** Steps bounce the frame, head turns blur it, looks overshoot slightly and settle. No random shake.
6. **Frustration, not anger.** It lives in breath, speed and fumbling. No shouting, throwing, grabbing a person or looming over a child. A child in view is calm and is never the source of fear.
7. **Cut on the grab.** End on a hand closing on an object. The next shot begins with the same hand on the same object, seen from outside. The jump from inside to outside is the point: we felt it, now we watch it.

## Validate it (rule V1 in `validation-engine/camera-viewpoint.yaml`)
- **Hands:** list what each hand holds in every beat. Something needed later must be put away on screen before the hand is used again.
- **Perspective:** eye level, own hands entering from below, own face never visible. The left wrist enters from the left.
- **Wardrobe:** name sleeves, jewelry and bags in the prompt, on the side where the next shot shows them.
- **Permanence:** an object that is absent after the cut must be put somewhere before it, for example `in:tote`.
- **Handover:** places, postures, clothes, doors, objects and feeling at the end equal the next scene's first state. Read that state from its real first frame.
- **Clock:** a readable time must match any later on-screen clock. Otherwise keep the dial soft.
- **After the render:** count fingers and hands in every shot, follow each object from beat to beat, and compare the frames on both sides of the cut (see E020).

## Sound
Made in code with `audio/sfx.py`, so nothing is borrowed.

| Layer | How |
|---|---|
| Object | `keys`, on every hand movement. Loudest in the first shot and when it is put away. |
| Steps | `footstep`, irregular, 0.35 to 0.4 s apart. They stop when the character stops. |
| Breath | `breath`, in and out, closer together towards the cut. Controlled, never panting or crying. |
| Clock | `tick`, four a second, quiet, rising slightly. |
| Tension | A low pulse whose gaps shrink from about 0.55 to 0.2 s over a soft drone. Add overtones at 90 to 180 Hz so phones can play it. |

Everything stops on the cut frame. The sudden quiet of the next scene makes the transition sharp. Mix from inside the head: a watch gets louder as it nears the face, and the room can go dull for half a second when the problem is noticed. Keep the last second within about 5 dB of the opening second, so it grows without startling.

## Spend as little as possible
1. Build a timing draft with the camera at the character's eyes, with the real sound and the real cut. A plain 3D draft is free. Do not crop outside footage for this.
2. Make a still for the first frame and one for the last. Check hands and wardrobe there, where a retake is cheapest.
3. Film one continuous take. It keeps hands, clothes and light consistent.
