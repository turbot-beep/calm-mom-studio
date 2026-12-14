#!/usr/bin/env node
// Low-token catalog queries: read a slice instead of the whole catalog. Read-only.
//   node tools/catalog_slice.mjs --list                       group sizes
//   node tools/catalog_slice.mjs --group actions [--match kneel] [--tag comfort] [--limit 20]
//   node tools/catalog_slice.mjs --describe interactions hug_offer_accept
import { CATALOG, describe } from '../engine/parenting-catalog.js';
const a = process.argv.slice(2), usage = 'Usage: --list | --group G [--match RE] [--tag T] [--limit N] | --describe G ID';
try {
  if (a[0] === '--list') console.log(JSON.stringify(Object.fromEntries(Object.entries(CATALOG).map(([k, v]) => [k, v.length]))));
  else if (a[0] === '--describe') { const d = describe(a[1], a[2]); if (!d) throw Error(`unknown ${a[1]}/${a[2]}`); console.log(JSON.stringify(d)); }
  else {
    const o = {}; for (let i = 0; i < a.length; i += 2) { if (!['--group', '--match', '--tag', '--limit'].includes(a[i]) || a[i + 1] === undefined) throw Error(usage); o[a[i]] = a[i + 1]; }
    const g = o['--group']; if (!Object.hasOwn(CATALOG, g)) throw Error(`Unknown group: ${g}. Use --list.`);
    const re = o['--match'] ? new RegExp(o['--match'], 'i') : null, lim = Number(o['--limit'] ?? 1000);
    const found = CATALOG[g].filter(x => (!re || re.test(x)) && (!o['--tag'] || (describe(g, x)?.tags || []).includes(o['--tag'])));
    console.log(found.slice(0, lim).join(' '));
  }
} catch (e) { console.error(e.message); process.exit(2); }
