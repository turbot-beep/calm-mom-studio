# Product knowledge: Parents Are Pals

`manifest.json` is the only source for product names, prices, claims and artwork. `../word-swaps.json` is the only source for product wording.

- Status `approved` may appear in a video. `published` is live on a sales page but not yet approved for ads. `found` needs the owner's yes. `missing` blocks the scene that needs it.
- To add a page: put the file in `private/`, add an entry with its page number, and set `product_match` on every swap it proves.

**This repository is public.** The guide is a paid product, so its PDF and full pages stay in `private/`, which git ignores. Commit only the entry that describes them.
