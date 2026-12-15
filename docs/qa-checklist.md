# QA checklist (every video)

Automated (`produce.py` writes `projects/<slug>/qc.json`; the render fails on errors):
- [ ] plan validates; cast is one skin tone
- [ ] `python3 tests/render_smoke.py <slug>` (if new plan in `examples/`) → 0 runtime warnings (reach, text safe area)
- [ ] duration = VO length; 480×854 preview / 720×1280 final; 24 fps; AAC audio
- [ ] loudness −14 ±1 LUFS, true peak ≤ −1 dBTP; no black segments

Human, on the contact sheet + spot stills:
- [ ] the hook object reads in under 1 s; the first cut is under 2 s
- [ ] every shot's picture matches its words (cuts land on the word)
- [ ] faces readable (eyes, brows, mouth), hands meet in contacts, nobody floats or clips through furniture
- [ ] on-screen text never overlaps captions or runs off the frame
- [ ] a stillness beat follows the chaos; the parent drops to eye level before the phrase
- [ ] the transformation holds ≥ 1.5 s per stamp; warmth rises from wall → transformation
- [ ] product: facts match product.json; mockup label present on previews; CTA says "link in bio"
- [ ] no shame, no false urgency, no testimonials, no guarantees
- [ ] watch the 480p preview start to finish with sound before asking for the 720p final

## Retention standard (owner rule 7)
- [ ] Plan is the `-fast` version: `speed: 1.2`, `caption_style: kinetic`, `retention.max_gap` ≤ 2.0 (produce.py enforces).
- [ ] Keyword pops read cleanly over the characters; no caption covers a product page, cover or the end card.
- [ ] Punch-ins land on the focus face; whips show no ghosting; stamp shots stay clean (no kinetic words).
- [ ] Narration sounds natural at 1.2x (same locked voice, pitch kept).
