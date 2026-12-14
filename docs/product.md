# Product: The Calm Mom Cheat Code

Facts and art live in `assets/product/product.json` — the only allowed source for on-screen claims.
```json
{ "verified": false, "facts": { "phrase_swaps": 73, "cheat_sheet": true, "repair_guide": true, "fridge_cards": 18 },
  "cta": "Link in bio", "comment_keyword": "SCRIPTS", "images": { "cover": null, "sample_page": null, ... } }
```
- **Previews** may use the built-in mockups; they carry the label "ILLUSTRATIVE MOCKUP — NOT FINAL PRODUCT ART".
- **Finals** (`--mode final`) fail closed unless `verified: true` (a human confirmed the facts) and a real image file is
  set for every presentation kind the plan uses (except `count_up`). Put files in `assets/product/` (PNG/JPEG/WEBP).
- Never fabricate screenshots, reviews, testimonials, sales numbers, prices, discounts or deadlines.
- Presentations: cover · stack · sample_page (legible featured swap) · cheat_sheet · fridge_cards · repair_guide · count_up · cta.
