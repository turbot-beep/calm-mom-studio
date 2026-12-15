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

## Verified source (2026-12-15)
- Owner-supplied product PDF: `assets/product/calm-mom-cheat-code-script-pack.pdf` (32 pages). Logo: `assets/brand/parents-are-pals-logo.png` (cropped only, never recoloured).
- Page renders (unedited, 150 dpi) in `assets/product/pages/` are listed under `pages` in `product.json`. Add more with
  `pdftoppm -r 150 -png -f N -l N assets/product/calm-mom-cheat-code-script-pack.pdf assets/product/pages/pNN`.
- Price, checkout, refund and access terms are NOT verified: never show them.

## V2 conversion endings (replace only the product tail)
`tools/build_v2_ending.py --spec examples/<slug>/v2_spec.json` keeps the original narration bit-for-bit through the
final bridge clip, appends new locked-narrator clips, copies the story shots unchanged and builds the tail shots
(brand → real page close-up → return to the family → end card). Then `align_plan.py` for caption words, then `build_v2_ending.py --spec … --restore` (puts story timings and
caption words back exactly as in the original plan), and `produce.py` as usual.
