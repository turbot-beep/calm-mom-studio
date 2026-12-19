// Node built-in contract tests: fast, no Chromium/FFmpeg.   node --test tests/plan_contract.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { CATALOG, PROFILES, FAMILIES, SKIN, familyFor, sameTone, describe, OBJECTS, SETS, ACTIONS, INTERACTIONS } from '../engine/parenting-catalog.js';
import { validatePlan, compile } from '../tools/compile_parenting.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const EXAMPLES = ['examples/broken-cracker/plan.json', 'examples/bedtime-one-more/plan.json', 'examples/park-goodbye/plan.json', 'examples/legacy-v1-fixture/plan.json', 'examples/bath-time/plan.json', 'examples/mealtime/plan.json', 'examples/getting-dressed/plan.json'];
const sample = load(EXAMPLES[0]);

test('catalog snapshot matches canonical source', () => assert.deepEqual(load('library/catalog.json'), JSON.parse(JSON.stringify(CATALOG))));
test('Master Build minimum counts', () => {
  const min = { objects: 100, sets: 25, profiles: 24, actions: 60, interactions: 20, cameras: 13, transitions: 12, story_templates: 10, emotional_sequences: 15 };
  for (const [k, n] of Object.entries(min)) assert.ok(CATALOG[k].length >= n, `${k}: ${CATALOG[k].length} < ${n}`);
  assert.equal(SKIN.length, 6);
  for (let i = 0; i < 6; i++) assert.ok(Object.values(PROFILES).filter(p => p.skinIndex === i).length >= 4, `tone ${i} under-represented`);
});
test('OWNER RULE: every family shares one skin tone', () => {
  for (const f of FAMILIES) assert.ok(sameTone({ parent: f.parent, child: f.child }), `family ${f.id} mixes tones`);
  for (let s = 1; s <= 48; s++) for (const needs of [{}, { parent: 'mother', child: 'girl' }, { parent: 'father', child: 'boy' }, { parent: 'mother', child: 'boy' }, { parent: 'father', child: 'girl' }]) {
    const c = familyFor(s, needs); assert.ok(sameTone(c), `sequence ${s} ${JSON.stringify(needs)} -> mixed tones`);
    assert.equal(PROFILES[c.parent].kid, false); assert.equal(PROFILES[c.child].kid, true);
  }
});
test('six consecutive sequences show all six skin tones; families are stable', () => {
  for (let start = 1; start <= 12; start++) assert.equal(new Set(Array.from({ length: 6 }, (_, i) => PROFILES[familyFor(start + i).parent].skinIndex)).size, 6);
  for (let i = 1; i <= 24; i++) assert.deepEqual(familyFor(i), familyFor(i));
});
test('mixed-tone cast is rejected', () => {
  const light = Object.keys(PROFILES).find(k => !PROFILES[k].kid && PROFILES[k].skinIndex === 0), dark = Object.keys(PROFILES).find(k => PROFILES[k].kid && PROFILES[k].skinIndex === 5);
  assert.throws(() => validatePlan({ ...structuredClone(sample), cast: { parent: light, child: dark } }), /one skin tone/);
});
for (const ex of EXAMPLES) test(`example validates: ${ex}`, () => assert.doesNotThrow(() => validatePlan(load(ex), { base: path.dirname(path.join(root, ex)) })));
test('three example stories are materially different', () => {
  const sig = EXAMPLES.slice(0, 3).map(load).map(p => ({ cast: JSON.stringify(familyFor(p.sequence, p.needs)), sets: new Set(p.shots.map(s => s.set)), inter: new Set(p.shots.flatMap(s => (s.interactions || []).map(i => i.id))) }));
  assert.equal(new Set(sig.map(s => s.cast)).size, 3);
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const shared = [...sig[i].sets].filter(x => sig[j].sets.has(x) && !['product_stage', 'giant_world'].includes(x)); assert.ok(shared.length < sig[i].sets.size / 2, `stories ${i},${j} share most sets`); }
});
test('bad input rejected: unknown IDs, gaps, caption overlap, path escape', () => {
  const muts = [p => p.shots[0].props[0].id = 'nope', p => p.shots[1].actors[0].action = 'nope', p => p.shots[0].set = 'nope', p => p.shots[1].start += .5,
    p => p.shots[2].camera = 'nope', p => p.shots[14].interactions[0].id = 'nope', p => p.shots[1].effects[0].id = 'nope',
    p => (p.shots[12].captions = true, p.shots[12].texts[0].y = .78), p => p.shots[19].product.image = '../../etc/passwd', p => p.shots[0].extra = 1];
  for (const m of muts) { const p = structuredClone(sample); m(p); assert.throws(() => validatePlan(p, { base: path.join(root, 'examples/broken-cracker') })); }
});
test('final mode fails closed on placeholder product art / unverified facts', () => assert.throws(() => validatePlan(sample, { final: true, base: path.join(root, 'examples/broken-cracker') }), /product|image|verified/i));
test('compiler writes static loader and refuses to overwrite a legacy project', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parenting-contract-'));
  try {
    const project = path.join(tmp, 'new'); compile(structuredClone(sample), project);
    assert.ok(fs.existsSync(path.join(project, '.parenting-generated')));
    assert.equal(fs.readFileSync(path.join(project, 'scenes/parenting.js'), 'utf8'), fs.readFileSync(path.join(root, 'library/scene-loader.js'), 'utf8'));
    const legacy = path.join(tmp, 'legacy'); fs.mkdirSync(legacy); fs.writeFileSync(path.join(legacy, 'keep.txt'), 'preserve');
    assert.throws(() => compile(structuredClone(sample), legacy), /refusing to overwrite/);
    assert.equal(fs.readFileSync(path.join(legacy, 'keep.txt'), 'utf8'), 'preserve');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
test('symlinked image outside the plan folder is rejected', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parenting-link-'));
  try {
    fs.symlinkSync('/etc/hostname', path.join(tmp, 'cover.png'));
    const p = structuredClone(sample); p.shots[19].product.image = 'cover.png';
    assert.throws(() => validatePlan(p, { base: tmp }));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
test('describe() resolves every catalog id', () => {
  for (const g of ['objects', 'sets', 'actions', 'interactions']) for (const id of CATALOG[g]) assert.ok(describe(g, id), `${g}/${id}`);
  assert.equal(Object.keys(OBJECTS).length, CATALOG.objects.length); assert.equal(Object.keys(SETS).length, CATALOG.sets.length);
  assert.ok(Object.keys(ACTIONS).length && Object.keys(INTERACTIONS).length);
});
test('the six production/compact examples cover all six skin tones, one tone per family', () => {
  const tones = ['broken-cracker', 'bedtime-one-more', 'park-goodbye', 'bath-time', 'mealtime', 'getting-dressed'].map(s => load(`examples/${s}/plan.json`)).map(p => { const c = p.cast || familyFor(p.sequence, p.needs || {}); assert.ok(sameTone(c)); return PROFILES[c.parent].skinIndex; });
  assert.equal(new Set(tones).size, 6);
});
// Retention standard (owner, Dec 2026): published cuts are 1.2x and change something on screen every 1-2 s.
const FAST = ['broken-cracker-v2-fast', 'bedtime-one-more-v2-fast', 'park-goodbye-v2-fast'];
test('retention cuts: 1.2x, kinetic captions, an on-screen change at least every 2 s, story + cast kept', () => {
  for (const s of FAST) {
    const p = load(`examples/${s}/plan.json`); validatePlan(p, { base: path.join(root, `examples/${s}`) });
    assert.equal(p.speed, 1.2, s); assert.equal(p.caption_style, 'kinetic', s);
    assert.ok(p.retention && p.retention.max_gap <= 2.0, `${s} max gap ${p.retention?.max_gap}`);
    assert.ok(p.words.some(w => w.pop), `${s} has keyword pops`); assert.ok(p.shots.some(x => x.reframes?.length), `${s} has reframes`);
    const src = load(`examples/${s.replace('-fast', s.startsWith('broken') ? '-ending' : '')}/plan.json`);
    assert.deepEqual(p.shots.map(x => x.line), src.shots.map(x => x.line), `${s} keeps every line`);
    assert.deepEqual(familyFor(p.sequence, p.needs || {}), familyFor(src.sequence, src.needs || {}), `${s} keeps the cast`);
  }
});
test('reframes and caption style are validated', () => {
  const p = load('examples/broken-cracker-v2-fast/plan.json'), base = path.join(root, 'examples/broken-cracker-v2-fast');
  const bad = [q => { q.caption_style = 'wild'; }, q => { q.shots[3].reframes = [{ at: 0, z: 3, kind: 'snap' }]; }, q => { q.shots[3].reframes = [{ at: .5, z: 1.1, kind: 'spin' }]; },
    q => { q.shots[3].reframes = [{ at: .9, z: 1.1, kind: 'snap' }, { at: .2, z: 1, kind: 'snap' }]; }, q => { q.shots[3].caption_y = 2; },
    q => { q.shots[3].reframes = [{ at: .5, z: 2.2, kind: 'cut' }]; }, q => { q.shots[3].reframes = [{ at: .5, z: 1.3, kind: 'cut', on: 'nobody' }]; },
    q => { q.shots[3].reframes = [{ at: .5, z: 1.2, kind: 'snap', on: 'parent' }]; }, q => { q.shots[3].reframes = [{ at: .5, z: 1.3, kind: 'cut', dx: .9 }]; }];
  for (const m of bad) { const q = structuredClone(p); m(q); assert.throws(() => validatePlan(q, { base })); }
  const ok = structuredClone(p); ok.shots[2].reframes = [{ at: .5, z: 1.5, kind: 'cut', on: 'child' }, { at: .51, z: 1.55, kind: 'push', duration: .6 }, { at: 1.2, z: 1, kind: 'cut', dx: -.06 }];
  validatePlan(ok, { base });
});
test('hard-cut style and cut-downs: jump cuts every ~1.3 s, 10 s / 30 s edits keep locked lines and cast', () => {
  for (const s of [...FAST, ...['broken-cracker', 'bedtime-one-more', 'park-goodbye'].flatMap(n => [`${n}-10s`, `${n}-30s`])]) {
    const p = load(`examples/${s}/plan.json`); validatePlan(p, { base: path.join(root, `examples/${s}`) });
    assert.equal(p.retention.style, 'hard', s); assert.ok(p.retention.max_gap <= 2.0, s);
    assert.ok(p.shots.some(x => x.reframes?.some(r => r.kind === 'cut')), `${s} has jump cuts`);
  }
  for (const [n, lim] of [['10s', 12], ['30s', 32]]) for (const b of ['broken-cracker', 'bedtime-one-more', 'park-goodbye']) {
    const p = load(`examples/${b}-${n}/plan.json`), src = load(`examples/${b}-v2-fast/plan.json`);
    assert.ok(p.duration <= lim, `${b}-${n} is ${p.duration}s`); assert.equal(p.shots.at(-1).product?.kind, 'end_card', `${b}-${n} ends on the CTA card`);
    for (const x of p.shots) assert.ok(src.shots.some(y => y.line === x.line), `${b}-${n} line "${x.line}" comes from the approved video`);
    assert.deepEqual(familyFor(p.sequence, p.needs || {}), familyFor(src.sequence, src.needs || {}), `${b}-${n} keeps the cast`);
  }
});

test('split screen + heated delivery: panels validated like shots, bubbles not captions, same cast', () => {
  const p = load('examples/the-vase-part1/plan.json'), base = path.join(root, 'examples/the-vase-part1');
  validatePlan(p, { base });
  const sp = p.shots.filter(s => s.split); assert.ok(sp.length >= 8, 'mostly split shots');
  assert.ok(sp.some(s => s.split.active === 'top') && sp.some(s => s.split.active === 'bottom'), 'both sides speak');
  assert.ok(p.shots.some(s => s.delivery === 'angry'), 'the snap is heated');
  const bad = [q => { q.shots[1].captions = true; }, q => { q.shots[1].split.active = 'left'; }, q => { q.shots[1].split.top.actors[0].id = 'stranger'; },
    q => { q.shots[1].actors = [{ id: 'parent', x: .3, y: .8 }]; }, q => { q.shots[1].split.top.texts = [{ text: 'HEY', style: 'shout', actor: 'nobody' }]; },
    q => { q.shots[1].delivery = 'furious'; }, q => { q.shots[0].delivery = 'angry'; }];
  for (const m of bad) { const q = structuredClone(p); m(q); assert.throws(() => validatePlan(q, { base })); }
});
