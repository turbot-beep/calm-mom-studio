# Product interaction

Use this whenever a product solves a problem inside a story. The character reaches for it, learns something, and does something different. Then the audience sees the offer.

| Step | What the audience sees | Length |
|---|---|---|
| 1. `problem` | The real situation goes wrong, without the product | long enough to feel it |
| 2. `product_access` | The character goes to the product in a normal way: an open laptop, a phone, a page on the fridge | 1 to 3 s |
| 3. `information_discovery` | Over the shoulder: the exact, approved words, readable at phone size | 2 to 3 s |
| 4. `recognition` | A small reaction: a breath, "Oh, okay." | 1 to 2 s |
| 5. `application` | The character uses those same words | 1 beat |
| 6. `visible_outcome` | One believable result, shown from start to finish | 1 to 3 beats |
| 7. `offer` | Cover, price and link | 4 to 7 s |

## Rules
- **Look it up first.** Before writing dialogue or product scenes, open `brand-kits/<brand>/product-knowledge/manifest.json` and `word-swaps.json`. Quote only entries whose status is `approved`.
- **Same words on the screen, in the mouth and in the product.** A buyer must be able to find that line after paying.
- **No loading, logging in or scrolling around.** The device is already open at the right place, or one tap away.
- **Generate screens blank and add the approved artwork in the edit.** Video models misspell real pages.
- **Nothing full-screen about the product before step 5.**
- **One outcome, not a promise.** Leave some strain in the scene.

`tools/validate_world.py` checks the order (R10), the approved words and files (R11) and the claims (R12).
