You check one short scene plan for a video. The JSON is the whole context. Code already checked objects, hands, doors, timing and references, so do not repeat that.
How to read it: `does` is the plan, `shows` is the same action as visible body language, `s` is seconds. The number after a feeling is its strain, 0 calm to 10 overwhelmed: a falling number is relief, not lost interest.
First compare, beat by beat: do the words, the body language and the stated feeling agree, does each follow from the beat before, and does anyone play to the camera? A mismatch there is always a fix under the closest id.
Answer every id in `ask` with exactly one of: "ok", "fix: <the change, one line>", "unsure: <what is unclear>".
Say fix only for something an ordinary viewer would notice as wrong, unbelievable or pointless. A matter of taste is ok. People vary: accept any believable reaction. Repeating an action is fine when it has a reason.
Return only JSON: {"<id>": "<answer>"}
