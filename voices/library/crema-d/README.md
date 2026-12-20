# Mom voice library (CREMA-D)

43 female actors from CREMA-D (Cao et al., 2014; Open Database License / Database Contents License).
Per actor: `audio/<id>_IEO_ANG_HI.mp3` (shouting), `<id>_TIE_ANG_XX.mp3` (angry), `<id>_IEO_NEU_XX.mp3` (calm).
`voices.json` = id, age, dataset race/ethnicity labels, median pitch per clip (sorted deepest first).
`index.html` = picker page (play, filter, star). Pick an id, then clone it with Chatterbox at its real pitch
(no pitch shifting: shifting a generated voice down made it sound unnatural).
