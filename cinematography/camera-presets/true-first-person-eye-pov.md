# Camera preset: TRUE FIRST-PERSON POV

The camera **is** the character's eyes. The viewer is the character and never watches the character. Works for any brand, category or character.

Turn it on with `viewpoint.mode: true_first_person` on a clip. The checker then applies rule V2 in `validation-engine/camera-viewpoint.yaml` and rejects every outside angle until the marked cut to third person.

## Camera
| Setting | Value |
|---|---|
| Position | The midpoint of the eyes: about 9 cm in front of and 17 cm above the base of the neck. It rides on the neck, so leaning and walking carry it along. |
| Height | Standing eye level for that person (an adult is about 1.5 to 1.7 m), lower only when they really bend or sit. |
| Movement | Head rotations and steps only. No dolly, crane, orbit, zoom or cut-in. |
| Turns | Up to about 500 degrees a second for a quick look. Overshoot slightly, then settle. |
| View | About 80 degrees top to bottom in a 9:16 frame, so hands at waist height stay in view. |
| Focus | One short refocus when the eyes land on something at a new distance. |
| Takes | One continuous take. Changes of attention are head turns, not cuts. |

## What may be seen of the character
- **Yes:** own hands, wrists, forearms and sleeves, entering from the bottom edge or lower corners. A bag or strap worn on the body, seen from above.
- **No:** face, hair, back of the head, shoulders, torso from outside, whole body, or their reflection.
- The right arm comes from the lower right and the left arm from the lower left. Neither reaches further than an arm's length from the shoulder.
- To read a watch, the wrist rises towards the eyes. The camera does not go to the wrist.

## Quick test for any frame
1. Could this person see this without a mirror or a phone?
2. Do the arms lead back to where the viewer's own shoulders would be?
3. Would another person have to hold the camera to get it? Then reject it.

Apply the test to **every** picture made for the shot: storyboard, timing draft, reference still, first frame, last frame and final footage. A draft made of outside close-ups fails, even when it is labelled as a stand-in.

## Prompt pattern
> First-person view through [character]'s own eyes, at [height] eye level. The camera is their eyes. One continuous take; the view moves only because their head turns and their feet step. Only their own hands and forearms are visible, entering naturally from below: [sleeve, watch, jewelry]. Their face is never visible. No over-the-shoulder view, no outside view of the body.

Then describe **what the eyes do**, in order: "looks down at", "raises the left wrist towards the eyes", "turns the head to". Never "close-up of", "we see her", "camera pushes in" or "cut to".

## Planning it
1. Lay the place out in metres from existing footage: walls, furniture, props, people.
2. Give the character a neck, shoulders and arms. Put the camera at the eyes and move the head from target to target. A plain 3D draft does this for free. Cropped photos cannot, because they were shot from outside.
3. Copy samples of the eye path into `viewpoint.camera_track` and run the checker.

   **Simpler, and proven:** one approved eye-level still as the start frame. List it in `viewpoint.pictures` as `{"id": ..., "view": "eyes", "use": "start_frame", "status": "approved"}`. Then no 3D draft and no camera track is needed.
4. For a paid render, use a first frame that passes the quick test. Never give the model an outside picture of the character as the first or last frame.

## Leaving first person
Only through a declared `handoff`: a hard cut on an action, continued by the same hand on the same object. Everything before that cut stays at the eyes.

## Approved example
Start here: [`../reference-frames/first-person-hands-keys.md`](../reference-frames/first-person-hands-keys.md) has the approved frame and its prompt.

## Reference
[Checkered Ninja 2](https://clip.cafe/checkered-ninja-2-2021/have-seen-lenses-dad-you-dont-wear-contacts), camera position only. Frames were checked at 5 per second:
- 0.0 to 0.5 s is an outside shot. Do not use it as a guide.
- About 0.6 s: both hands rise from the bottom of the frame and hold a box in front of the eyes.
- 1.2 to 1.8 s: a forearm enters from the bottom edge and reaches for a shelf while the view holds its height.

Copy nothing else from it: no characters, design, props, shots or sound.
