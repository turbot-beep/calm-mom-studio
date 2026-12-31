# World model index

Do not read the modules one by one. `tools/world_model.py` picks the ones a clip needs and prints only what is wrong or open. Open a module only when a result names its rule and the fix is unclear.

| Module (`reasoning/`) | Loads when the clip has | Checks |
|---|---|---|
| physics | an object handled, footwear | R1 R2 R3 |
| causality | any action | R5, C1 what must be true or known first |
| spatial | movement, a door, a filmed clip before it | R4, K1 starts from what was really filmed |
| temporal | something done twice | T1 does the repeat add anything |
| human-behavior | people | R6 |
| intentional | knowledge, something done twice | C1, T1 |
| emotional | a change of feeling | R8 E1, M1 what caused it |
| social | talk between people | R9 |
| semantic | dialogue, a choice | R7 S1 G1 |
| sensory | first person, sound, a door, footwear | V1 V2, H1 missing sound, H2 sound without a source |
| narrative | any action | R10, N1 does the beat add anything |
| `references.yaml` | every prompt | F1 a reference gives only what it is meant to give |

R, S, G, E, Q, V, L and P rules live in `../validation-engine/`. Routing, corrections and spending rules: `core-rules.yaml`.
Known errors: `../validation-engine/known-generation-errors.json`. Solutions to reuse: `knowledge/approved-solutions.json`. Model limits: `knowledge/model-limitations.json`.
