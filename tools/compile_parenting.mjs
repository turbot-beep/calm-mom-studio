#!/usr/bin/env node
// tools/compile_parenting.mjs — validate a parenting plan.json and compile it into a renderable project.
//   node tools/compile_parenting.mjs --plan FILE --project DIR [--final] [--persist-cast]
//   node tools/compile_parenting.mjs --validate FILE [--final]
//   node tools/compile_parenting.mjs --catalog            (prints the generated catalog JSON)
// Errors are short "path: reason" lines and the process exits non-zero (fail closed).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG, familyFor, sameTone, PROFILES, ACTIONS, OBJECTS, OBJECT_STATES, SETS, SET_TIMES, EXPRESSIONS, CAMERAS, TRANSITIONS, EMOTIONS, EFFECTS, TEXT_STYLES,
  STORY_BEATS, PRESENTATIONS, INTERACTIONS, EMOTIONAL_SEQUENCES, STORY_TEMPLATES, SPEAKERS, MUSIC_MOODS, SFX, AMBIENCE } from '../engine/parenting-catalog.js';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PLAN_VERSIONS = [1, 2];
const fail = (where, msg) => { throw new Error(`${where}: ${msg}`); };
const need = (v, w) => { if (!v || typeof v !== 'object' || Array.isArray(v)) fail(w, 'expected object'); return v; };
const num = (v, w, lo, hi) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) fail(w, `expected number ${lo}..${hi}`); return v; };
const string = (v, w, max = 500) => { if (typeof v !== 'string' || !v.trim() || v.length > max) fail(w, `expected nonempty string up to ${max} chars`); return v; };
const array = (v, w, max = 100) => { if (!Array.isArray(v) || v.length > max) fail(w, `expected array with at most ${max} entries`); return v; };
const choose = (v, a, w) => { if (!a.includes(v)) fail(w, `unknown value ${JSON.stringify(v)}; choose ${a.slice(0, 40).join(', ')}${a.length > 40 ? ' …' : ''}`); return v; };
const own = (o, k) => Object.hasOwn(o, k);
const allowed = (o, keys, w) => { for (const k of Object.keys(o)) if (!keys.includes(k)) fail(w, `unknown field ${k}`); };
const opt = (o, k, fn) => { if (own(o, k)) fn(o[k], k); };
const pair = (v, w, lo = 0, hi = 1) => { if (!Array.isArray(v) || v.length !== 2) fail(w, 'expected [x, y]'); v.forEach(x => num(x, w, lo, hi)); };
const color = (v, w) => { if (!/^#[0-9a-f]{6}$/i.test(v)) fail(w, 'expected #rrggbb'); };
const CAPTION_BAND = [.70, .88];

// ---- product manifest (assets/product/product.json). Final renders require verified real artwork.
export function loadProduct(root = ROOT) {
  const f = path.join(root, 'assets/product/product.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { verified: false, facts: {}, images: {} };
}
// product art may live beside the plan or in the repo's shared assets/ (e.g. real product pages)
const imageBase = (rel, base) => (typeof rel === 'string' && !fs.existsSync(path.resolve(base, rel)) && fs.existsSync(path.resolve(ROOT, rel)) ? ROOT : base);
// image path safety: relative, no traversal, resolves (through symlinks) inside base, decodes as PNG/JPEG/WEBP
export function checkImage(rel, base, w) {
  if (typeof rel !== 'string' || !/^assets\/[a-zA-Z0-9_.\/-]+\.(png|jpe?g|webp)$/i.test(rel) || rel.split('/').includes('..')) fail(w, 'image must be assets/…(png|jpg|webp) without traversal');
  const abs = path.resolve(base, rel); if (!fs.existsSync(abs)) fail(w, `missing image ${rel}`);
  const real = fs.realpathSync(abs), realBase = fs.realpathSync(base);
  if (!real.startsWith(realBase + path.sep)) fail(w, 'image resolves outside the allowed folder (symlink?)');
  if (!fs.statSync(real).isFile()) fail(w, 'image is not a file');
  const h = Buffer.alloc(12); const fd = fs.openSync(real, 'r'); fs.readSync(fd, h, 0, 12, 0); fs.closeSync(fd);
  const ok = (h[0] === 0x89 && h.toString('ascii', 1, 4) === 'PNG') || (h[0] === 0xff && h[1] === 0xd8) || (h.toString('ascii', 0, 4) === 'RIFF' && h.toString('ascii', 8, 12) === 'WEBP');
  if (!ok) fail(w, `${rel} does not decode as PNG/JPEG/WEBP`);
  return real;
}

const PANEL_KEYS = ['set', 'set_options', 'emotion', 'camera', 'camera_prop', 'focus', 'actors', 'props', 'interactions', 'effects', 'texts', 'warmth'];
// split screen: two scenes on one shot clock. Each panel is validated as a one-shot plan with the same cast.
function validateSplit(plan, s, w, d, opts) {
  need(s.split, w + '.split'); allowed(s.split, ['top', 'bottom', 'active', 'labels', 'tag', 'crop_y'], w + '.split');
  choose(s.split.active ?? 'both', ['top', 'bottom', 'both'], w + '.split.active');
  opt(s.split, 'labels', v => { if (!Array.isArray(v) || v.length !== 2) fail(w + '.split.labels', 'expected [top, bottom]'); v.forEach((x, i) => string(x, `${w}.split.labels[${i}]`, 40)); });
  opt(s.split, 'tag', v => string(v, w + '.split.tag', 40)); opt(s.split, 'crop_y', v => num(v, w + '.split.crop_y', 0, .5));
  if (s.captions !== false) fail(w, 'split shots carry their dialogue in speech/shout bubbles: set captions:false');
  if (s.actors || s.props || s.interactions || s.texts || s.product || s.reframes) fail(w, 'put actors/props/interactions/texts inside split.top / split.bottom');
  for (const k of ['top', 'bottom']) {
    const pn = s.split[k], pw = `${w}.split.${k}`; need(pn, pw); allowed(pn, PANEL_KEYS, pw);
    const mini = { version: plan.version, title: 'panel', sequence: plan.sequence, needs: plan.needs, cast: plan.cast, duration: d, captions: false,
      shots: [{ id: `${s.id}_${k}`, start: 0, end: d, line: '', beat: 'hook', ...pn }] };
    try { validatePlan(mini, { ...opts, final: false }); } catch (e) { fail(pw, e.message); }
  }
}
export function validatePlan(plan, { final = false, base = null, product = null } = {}) {
  need(plan, 'plan');
  allowed(plan, ['version', 'title', 'sequence', 'duration', 'aspect', 'resolution', 'fps', 'cast', 'needs', 'template', 'shots', 'music', 'sfx', 'captions', 'caption_style', 'voiceover', 'words', 'notes', 'speed', 'retention'], 'plan');
  opt(plan, 'caption_style', v => choose(v, ['classic', 'kinetic'], 'plan.caption_style'));
  choose(plan.version, PLAN_VERSIONS, 'version'); string(plan.title, 'title', 120); num(plan.duration, 'duration', .5, 3600);
  if (!Number.isInteger(plan.sequence) || plan.sequence < 1) fail('sequence', 'positive integer required');
  opt(plan, 'template', v => choose(v, Object.keys(STORY_TEMPLATES), 'template'));
  opt(plan, 'needs', v => { need(v, 'needs'); allowed(v, ['parent', 'child'], 'needs'); opt(v, 'parent', x => choose(x, ['mother', 'father', 'grandparent', 'caregiver'], 'needs.parent')); opt(v, 'child', x => choose(x, ['girl', 'boy', 'child'], 'needs.child')); });
  const cast = plan.cast || familyFor(plan.sequence, plan.needs || {}); need(cast, 'cast'); if (!Object.keys(cast).length) fail('cast', 'empty');
  for (const [k, v] of Object.entries(cast)) { if (!/^[a-z][a-z0-9_]{0,30}$/.test(k)) fail('cast', 'invalid actor id ' + k); choose(v, Object.keys(PROFILES), `cast.${k}`); }
  if (!sameTone(cast)) fail('cast', 'all family members must share one skin tone (owner rule: never pair a light-skinned caregiver with a dark-skinned child); pick profiles with the same skinIndex');
  const shots = array(plan.shots, 'shots', 1000); if (!shots.length) fail('shots', 'empty');
  let end = 0, hasProduct = false, hasCta = false; const ids = new Set();
  const captionsOn = !!plan.captions;
  for (const [i, s] of shots.entries()) {
    const w = `shots[${i}]${s && s.id ? '(' + s.id + ')' : ''}`; need(s, w);
    allowed(s, ['id', 'start', 'end', 'line', 'speaker', 'beat', 'set', 'set_options', 'emotion', 'camera', 'camera_prop', 'focus', 'actors', 'props', 'interactions', 'effects', 'effect', 'texts', 'warmth', 'headline', 'headline_y', 'headline_size', 'transition', 'product', 'sfx', 'amb', 'captions', 'notes', 'reframes', 'caption_y', 'split', 'delivery'], w);
    opt(s, 'delivery', v => { choose(v, ['angry', 'annoyed', 'neutral'], w + '.delivery'); if (!s.line.trim()) fail(w + '.delivery', 'needs a spoken line'); });
    opt(s, 'caption_y', v => num(v, w + '.caption_y', .3, .9));
    if (s.split !== undefined) validateSplit(plan, s, w, (s.end ?? 0) - (s.start ?? 0), { base, product });
    for (const [j, r] of array(s.reframes || [], w + '.reframes', 24).entries()) { const rw = `${w}.reframes[${j}]`; need(r, rw); allowed(r, ['at', 'z', 'kind', 'duration', 'on', 'dx'], rw); num(r.at, rw + '.at', 0, s.end - s.start); choose(r.kind, ['snap', 'push', 'cut'], rw + '.kind'); num(r.z, rw + '.z', .8, r.kind === 'snap' ? 1.4 : 1.8); opt(r, 'duration', v => num(v, rw + '.duration', .1, s.end - s.start)); opt(r, 'dx', v => num(v, rw + '.dx', -.25, .25)); opt(r, 'on', v => { if (r.kind !== 'cut') fail(rw + '.on', 'only a cut can change the face'); if (!(s.actors || []).some(a => a.id === v)) fail(rw + '.on', `no actor "${v}" in this shot`); }); if (j && r.at < s.reframes[j - 1].at) fail(rw, 'reframes must be in time order'); }
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(s.id || '') || ids.has(s.id)) fail(w, 'invalid/duplicate id'); ids.add(s.id);
    num(s.start, w + '.start', 0, plan.duration); num(s.end, w + '.end', 0, plan.duration);
    if (Math.abs(s.start - end) > .001 || s.end <= s.start) fail(w, 'shots must be contiguous and positive'); end = s.end;
    const d = s.end - s.start; if (typeof s.line !== 'string') fail(w, 'line required (may be empty for a silent hold)');
    opt(s, 'speaker', v => choose(v, SPEAKERS, w + '.speaker'));
    choose(s.beat, STORY_BEATS, w + '.beat'); choose(s.set, Object.keys(SETS), w + '.set'); choose(s.emotion, Object.keys(EMOTIONS), w + '.emotion'); choose(s.camera || 'wide', CAMERAS, w + '.camera');
    opt(s, 'set_options', v => { need(v, w + '.set_options'); allowed(v, ['time', 'clutter', 'hide', 'clock'], w + '.set_options'); opt(v, 'time', x => choose(x, SET_TIMES, w + '.set_options.time')); opt(v, 'clutter', x => num(x, w + '.set_options.clutter', 0, 3)); opt(v, 'clock', x => num(x, w + '.set_options.clock', 0, 86400)); opt(v, 'hide', x => array(x, w + '.set_options.hide', 20).forEach(o => choose(o, Object.keys(OBJECTS), w + '.set_options.hide'))); });
    opt(s, 'warmth', v => num(v, w + '.warmth', 0, 1));
    const seen = new Set(), anchors = Object.keys(SETS[s.set].anchors || {});
    const T = (v, k) => num(v, k, 0, d + 1e-6);
    for (const [j, a] of array(s.actors || [], w + '.actors', 6).entries()) {
      const aw = `${w}.actors[${j}]`; need(a, aw);
      allowed(a, ['id', 'x', 'y', 'anchor', 'to', 'move_at', 'move_duration', 'action', 'track', 'sequence', 'expression', 'expressions', 'scale', 'facing', 'intensity', 'speed', 'at', 'duration', 'breathing', 'look', 'look_at', 'held', 'speaking', 'speak_from', 'speak_to'], aw);
      if (!own(cast, a.id) || seen.has(a.id)) fail(aw, 'unknown or repeated actor ' + a.id); seen.add(a.id);
      if (a.anchor !== undefined) choose(a.anchor, anchors, aw + '.anchor'); else if (a.x === undefined) fail(aw, 'x/y or anchor required');
      opt(a, 'x', v => num(v, aw + '.x', -.3, 1.3)); opt(a, 'y', v => num(v, aw + '.y', 0, 1.3));
      if ([a.action, a.track, a.sequence].filter(x => x !== undefined).length > 1) fail(aw, 'use one of action, track or sequence');
      opt(a, 'action', v => choose(v, Object.keys(ACTIONS), aw + '.action'));
      opt(a, 'sequence', v => choose(v, Object.keys(EMOTIONAL_SEQUENCES), aw + '.sequence'));
      opt(a, 'track', v => { let last = -1; for (const [k, sg] of array(v, aw + '.track', 12).entries()) { const tw = `${aw}.track[${k}]`; need(sg, tw); allowed(sg, ['action', 'at', 'duration', 'expression', 'intensity', 'speed', 'blend'], tw); choose(sg.action, Object.keys(ACTIONS), tw + '.action'); T(sg.at, tw + '.at'); if (sg.at < last) fail(tw, 'track segments must be in time order'); last = sg.at; opt(sg, 'duration', x => num(x, tw + '.duration', .05, d)); opt(sg, 'expression', x => choose(x, EXPRESSIONS, tw + '.expression')); opt(sg, 'intensity', x => num(x, tw + '.intensity', 0, 1)); opt(sg, 'speed', x => num(x, tw + '.speed', .1, 4)); opt(sg, 'blend', x => num(x, tw + '.blend', 0, 2)); } });
      opt(a, 'expression', v => choose(v, EXPRESSIONS, aw + '.expression'));
      opt(a, 'expressions', v => array(v, aw + '.expressions', 12).forEach(e => { if (!Array.isArray(e) || e.length !== 2) fail(aw + '.expressions', 'expected [t, expression]'); T(e[0], aw + '.expressions.t'); choose(e[1], EXPRESSIONS, aw + '.expressions'); }));
      opt(a, 'scale', v => num(v, aw + '.scale', .2, 3)); opt(a, 'intensity', v => num(v, aw + '.intensity', 0, 1)); opt(a, 'speed', v => num(v, aw + '.speed', .1, 4)); opt(a, 'breathing', v => num(v, aw + '.breathing', 0, 1));
      opt(a, 'facing', v => choose(v, [-1, 1], aw + '.facing')); opt(a, 'at', v => T(v, aw + '.at')); opt(a, 'duration', v => num(v, aw + '.duration', .05, d)); opt(a, 'move_at', v => T(v, aw + '.move_at')); opt(a, 'move_duration', v => num(v, aw + '.move_duration', .05, d));
      opt(a, 'held', v => choose(v, ['phone', 'ball', 'paper', 'cup', 'tablet'], aw + '.held'));
      opt(a, 'to', v => pair(v, aw + '.to', -.3, 1.3)); opt(a, 'look', v => pair(v, aw + '.look', -1, 1));
      opt(a, 'speaking', v => { if (typeof v !== 'boolean') fail(aw + '.speaking', 'boolean'); });
      for (const k of ['speak_from', 'speak_to']) opt(a, k, v => T(v, aw + '.' + k));
      if (a.speak_from !== undefined && a.speak_to !== undefined && a.speak_to <= a.speak_from) fail(aw, 'speak_to must be after speak_from');
    }
    for (const a of s.actors || []) opt(a, 'look_at', v => { if (!seen.has(v) || v === a.id) fail(w, `look_at ${v} must be another visible actor`); });
    if (s.focus && !seen.has(s.focus)) fail(w, 'focus must be a visible actor');
    if (['close_up', 'reaction', 'over_shoulder'].includes(s.camera) && !seen.size) fail(w, `camera ${s.camera} needs an actor`);
    if (s.camera === 'over_shoulder' && seen.size < 2) fail(w, 'over_shoulder needs two actors');
    const inInter = new Set();
    for (const [j, it] of array(s.interactions || [], w + '.interactions', 3).entries()) {
      const iw = `${w}.interactions[${j}]`; need(it, iw); allowed(it, ['id', 'a', 'b', 'at', 'duration', 'place', 'side', 'phase'], iw); choose(it.id, Object.keys(INTERACTIONS), iw + '.id');
      for (const r of ['a', 'b']) { if (!seen.has(it[r])) fail(iw, `${r} must be a visible actor`); if (inInter.has(it[r])) fail(iw, `${it[r]} is already in an interaction`); inInter.add(it[r]); }
      if (it.a === it.b) fail(iw, 'a and b must differ'); opt(it, 'at', v => T(v, iw + '.at')); opt(it, 'phase', v => num(v, iw + '.phase', 0, .95)); const vis = 1 - (it.phase || 0); opt(it, 'duration', v => num(v, iw + '.duration', .2, d / vis + 1e-6)); opt(it, 'side', v => choose(v, [-1, 1], iw + '.side'));
      if ((it.at ?? 0) + (it.duration ?? 0) * (1 - (it.phase || 0)) > d + 1e-6) fail(iw, 'interaction runs past the shot end');
    }
    for (const [j, p] of array(s.props || [], w + '.props', 40).entries()) {
      const pw = `${w}.props[${j}]`; need(p, pw); allowed(p, ['id', 'x', 'y', 'size', 'color', 'rotation', 'time', 'state', 'layer', 'flip', 'to', 'at', 'duration', 'from', 'until', 'attach', 'grow', 'image'], pw);
      choose(p.id, Object.keys(OBJECTS), pw + '.id');
      if (p.attach) { need(p.attach, pw + '.attach'); allowed(p.attach, ['actor', 'hand', 'dy'], pw + '.attach'); if (!seen.has(p.attach.actor)) fail(pw, 'attach.actor must be a visible actor'); opt(p.attach, 'hand', v => choose(v, ['F', 'B'], pw + '.attach.hand')); opt(p.attach, 'dy', v => num(v, pw + '.attach.dy', -100, 100)); }
      else { num(p.x, pw + '.x', -.2, 1.2); num(p.y, pw + '.y', -.2, 1.3); }
      opt(p, 'size', v => num(v, pw + '.size', .01, 1.6)); opt(p, 'color', v => color(v, pw + '.color')); opt(p, 'rotation', v => num(v, pw + '.rotation', -7, 7)); opt(p, 'time', v => num(v, pw + '.time', 0, 86400));
      opt(p, 'state', v => choose(v, OBJECT_STATES[OBJECTS[p.id][0]] || [], pw + '.state')); opt(p, 'layer', v => choose(v, ['back', 'mid', 'front'], pw + '.layer')); opt(p, 'flip', v => { if (typeof v !== 'boolean') fail(pw + '.flip', 'boolean'); });
      opt(p, 'to', v => pair(v, pw + '.to', -.2, 1.3)); opt(p, 'at', v => T(v, pw + '.at')); opt(p, 'duration', v => num(v, pw + '.duration', .05, d)); opt(p, 'from', v => T(v, pw + '.from')); opt(p, 'until', v => T(v, pw + '.until')); opt(p, 'grow', v => num(v, pw + '.grow', .1, 10));
      opt(p, 'image', v => { if (base) checkImage(v, base, pw + '.image'); });
    }
    if (s.camera_prop !== undefined && !(Number.isInteger(s.camera_prop) && s.camera_prop >= 0 && s.camera_prop < (s.props || []).length)) fail(w, 'camera_prop must index props');
    for (const [j, e] of array(s.effects || [], w + '.effects', 8).entries()) {
      const ew = `${w}.effects[${j}]`; need(e, ew); allowed(e, ['id', 'at', 'duration', 'actor', 'to', 'x', 'y', 'intensity', 'count', 'seed', 'size', 'time', 'speed'], ew); choose(e.id, EFFECTS, ew + '.id');
      opt(e, 'at', v => T(v, ew + '.at')); opt(e, 'duration', v => num(v, ew + '.duration', .05, d)); for (const k of ['actor', 'to']) opt(e, k, v => { if (!seen.has(v)) fail(ew, `${k} must be a visible actor`); });
      opt(e, 'x', v => num(v, ew + '.x', 0, 1)); opt(e, 'y', v => num(v, ew + '.y', 0, 1)); opt(e, 'intensity', v => num(v, ew + '.intensity', 0, 1.5)); opt(e, 'count', v => num(v, ew + '.count', 1, 12));
    }
    opt(s, 'effect', v => choose(v, EFFECTS, w + '.effect'));   // v1 single-effect field
    const capsHere = captionsOn && s.captions !== false;
    for (const [j, x] of array(s.texts || [], w + '.texts', 8).entries()) {
      const xw = `${w}.texts[${j}]`; need(x, xw); allowed(x, ['text', 'style', 'at', 'until', 'y', 'actor', 'color', 'size', 'rot'], xw); string(x.text, xw + '.text', 140);
      opt(x, 'style', v => choose(v, TEXT_STYLES, xw + '.style')); opt(x, 'at', v => T(v, xw + '.at')); opt(x, 'until', v => T(v, xw + '.until')); opt(x, 'y', v => num(v, xw + '.y', .03, .95)); opt(x, 'color', v => color(v, xw + '.color'));
      if (['speech', 'shout'].includes(x.style || 'title') && !seen.has(x.actor)) fail(xw, `${x.style} text needs a visible actor`);
      if (capsHere && !['speech', 'shout'].includes(x.style || 'title') && (x.y ?? .17) > CAPTION_BAND[0] && (x.y ?? .17) < CAPTION_BAND[1]) fail(xw, `y ${x.y} overlaps the caption band ${CAPTION_BAND.join('–')}; move it or set captions:false on this shot`);
    }
    opt(s, 'headline', v => string(v, w + '.headline', 120)); opt(s, 'headline_y', v => num(v, w + '.headline_y', .05, .70)); opt(s, 'headline_size', v => num(v, w + '.headline_size', .025, .075));
    if (s.transition) { need(s.transition, w + '.transition'); allowed(s.transition, ['type', 'dur', 'dir', 'x', 'y'], w + '.transition'); choose(s.transition.type, TRANSITIONS, w + '.transition.type'); num(s.transition.dur ?? 0, w + '.transition.dur', 0, Math.min(1.5, d)); opt(s.transition, 'dir', v => choose(v, [-1, 1], w + '.transition.dir')); }
    for (const [j, c] of array(s.sfx || [], w + '.sfx', 8).entries()) { const cw = `${w}.sfx[${j}]`; need(c, cw); allowed(c, ['at', 'name', 'gain', 'dur', 'seed', 'pitch'], cw); choose(c.name, SFX, cw + '.name'); T(c.at, cw + '.at'); opt(c, 'gain', v => num(v, cw + '.gain', -40, 0)); opt(c, 'dur', v => num(v, cw + '.dur', .05, 10)); }
    opt(s, 'amb', v => { need(v, w + '.amb'); allowed(v, ['name', 'gain'], w + '.amb'); choose(v.name, AMBIENCE, w + '.amb.name'); opt(v, 'gain', x => num(x, w + '.amb.gain', -40, -6)); });
    if (s.product) {
      hasProduct = true; need(s.product, w + '.product'); allowed(s.product, ['kind', 'title', 'detail', 'cta', 'image', 'heading', 'focus', 'mark'], w + '.product');
      for (const k of ['focus', 'mark']) opt(s.product, k, v => { if (!Array.isArray(v) || v.length !== 4 || v.some(n => typeof n !== 'number' || n < 0 || n > 1) || v[0] + v[2] > 1.001 || v[1] + v[3] > 1.001 || v[2] <= 0 || v[3] <= 0) fail(`${w}.product.${k}`, 'must be [x, y, w, h] inside 0..1 of the page image'); });
      if (['brand', 'end_card'].includes(s.product.kind)) { const prod = product || loadProduct(); if (!prod.images?.logo || !prod.images?.cover) fail(w + '.product', `"${s.product.kind}" needs the real logo and cover in assets/product/product.json images.logo/cover`); } choose(s.product.kind, PRESENTATIONS, w + '.product.kind');
      for (const k of ['title', 'detail', 'cta', 'heading']) opt(s.product, k, v => string(v, `${w}.product.${k}`, 110));
      if (s.product.image && base) checkImage(s.product.image, imageBase(s.product.image, base), w + '.product.image');
      if (final && s.product.kind !== 'count_up') {
        const prod = product || loadProduct();
        if (!prod.verified) fail(w, 'final requires verified product facts (assets/product/product.json "verified": true)');
        if (!['brand', 'end_card'].includes(s.product.kind) && !s.product.image && !prod.images?.[s.product.kind]) fail(w, `final requires real product art for "${s.product.kind}", not the code mockup`);
      }
    }
    if (s.beat === 'cta' && s.product) hasCta = true;
  }
  if (Math.abs(end - plan.duration) > .001) fail('duration', 'must equal last shot end');
  if (shots[0].beat !== 'hook') fail('story', 'first beat must be hook');
  if (final && (!hasProduct || !hasCta)) fail('story', 'sales final requires a product CTA shot');
  choose(plan.aspect || '9:16', ['9:16', '16:9'], 'aspect'); choose(plan.resolution || '720p', ['480p', '720p', '1080p', '1440p', '2160p'], 'resolution'); if (plan.fps !== undefined) choose(plan.fps, [24, 25, 30], 'fps');
  // narration words + music + global sfx
  let lastW = 0;
  for (const [j, x] of array(plan.words || [], 'words', 20000).entries()) { const ww = `words[${j}]`; need(x, ww); string(x.word, ww + '.word', 60); num(x.start, ww + '.start', 0, plan.duration + .5); num(x.end, ww + '.end', x.start, plan.duration + .5); if (x.start < lastW - .05) fail(ww, 'word timestamps must be in order'); lastW = x.start; }
  if (final && plan.captions && !(plan.words || []).length) fail('captions', 'captions require aligned word timestamps (tools/align_plan.py)');
  let mEnd = 0; for (const [j, m] of array(plan.music || [], 'music', 40).entries()) { const mw = `music[${j}]`; need(m, mw); allowed(m, ['start', 'end', 'mood', 'intensity'], mw); num(m.start, mw + '.start', 0, plan.duration); num(m.end, mw + '.end', m.start, plan.duration + 1); choose(m.mood, MUSIC_MOODS, mw + '.mood'); opt(m, 'intensity', v => num(v, mw + '.intensity', 0, 1)); if (m.start < mEnd - .001) fail(mw, 'music sections overlap'); mEnd = m.end; }
  for (const [j, c] of array(plan.sfx || [], 'sfx', 100).entries()) { const cw = `sfx[${j}]`; need(c, cw); allowed(c, ['at', 'name', 'gain', 'dur', 'seed', 'pitch'], cw); choose(c.name, SFX, cw + '.name'); num(c.at, cw + '.at', 0, plan.duration); }
  return cast;
}

const write = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n'); };
const DEFAULT_MUSIC = (d) => [{ start: 0, end: Math.min(d, d * .35), mood: 'mystery', intensity: .3 }, { start: Math.min(d, d * .35), end: d * .75, mood: 'hopeful', intensity: .3 }, { start: d * .75, end: d, mood: 'calm', intensity: .35 }];
export function compile(plan, project, { final = false, assetsDir = null, product = null } = {}) {
  const base = assetsDir || ROOT, prod = product || loadProduct();
  const cast = validatePlan(plan, { final, base, product: prod });
  const mark = path.join(project, '.parenting-generated');
  if (fs.existsSync(project) && fs.readdirSync(project).length && !fs.existsSync(mark)) fail(project, 'refusing to overwrite existing legacy project');
  fs.mkdirSync(project, { recursive: true }); fs.writeFileSync(mark, 'parenting-plan-v2\n');
  // copy referenced artwork (plan images + manifest images) into the project; never follow paths outside base
  const images = {};
  const copyIn = (rel, from) => { const src = checkImage(rel, from, rel); const dest = path.join(project, rel); fs.mkdirSync(path.dirname(dest), { recursive: true }); if (path.resolve(dest) !== src) fs.copyFileSync(src, dest); };
  for (const s of plan.shots) { if (s.product?.image) copyIn(s.product.image, imageBase(s.product.image, base)); for (const p of s.props || []) if (p.image) copyIn(p.image, base); }
  for (const [kind, rel] of Object.entries(prod.images || {})) if (rel) { copyIn(rel, ROOT); images[kind] = rel; }
  const cfg = { title: plan.title, aspect: plan.aspect || '9:16', resolution: plan.resolution || '720p', fps: plan.fps || 24, style: 'storybook', duration: plan.duration,
    voiceover: plan.voiceover || null, captions: !!plan.captions, captionStyle: { mode: plan.caption_style || 'classic' }, bars: 'none', fadeIn: 0, fadeOut: .3, music: { enabled: true, gainDb: -19 }, sfx: { enabled: true, gainDb: -8 }, loudness: -14,
    parentingCast: cast, product: { ...(prod.facts || {}), verified: !!prod.verified, images }, markPlaceholders: true };
  const shots = plan.shots.map(s => ({ id: s.id, start: s.start, end: s.end, line: s.line, speaker: s.speaker || 'narrator', scene: s.notes || s.beat, set: s.set, bars: 'none',
    in: { ...s.transition, type: s.transition?.type === 'match_cut' ? 'cut' : s.transition?.type || 'cut' }, sfx: s.sfx || [], amb: s.amb,
    params: { parenting: { beat: s.beat, emotion: s.emotion, camera: s.camera, camera_prop: s.camera_prop, focus: s.focus, set_options: s.set_options, actors: s.actors, props: s.props, interactions: s.interactions, effects: [...(s.effects || []), ...(s.effect ? [{ id: s.effect }] : [])], texts: s.texts, warmth: s.warmth, headline: s.headline, headline_y: s.headline_y, headline_size: s.headline_size, product: s.product, reframes: s.reframes, caption_y: s.caption_y, split: s.split } },
    vignette: false, captions: s.captions !== false }));
  write(path.join(project, 'config.json'), cfg);
  write(path.join(project, 'story/shots.json'), { title: plan.title, duration: plan.duration, shots, music: plan.music?.length ? plan.music : DEFAULT_MUSIC(plan.duration), sfx: plan.sfx || [] });
  write(path.join(project, 'story/plan.json'), { ...plan, cast });
  write(path.join(project, 'timeline/words.json'), { words: plan.words || [] });
  const loader = path.join(project, 'scenes/parenting.js'); fs.mkdirSync(path.dirname(loader), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'library/scene-loader.js'), loader);   // static loader; plan text is never evaluated as code
  return cfg;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const a = process.argv.slice(2), get = k => a[a.indexOf(k) + 1];
    if (a[0] === '--catalog') console.log(JSON.stringify(CATALOG, null, 2));
    else if (a[0] === '--validate') { const file = path.resolve(a[1]); const plan = JSON.parse(fs.readFileSync(file, 'utf8')); const cast = validatePlan(plan, { final: a.includes('--final'), base: path.dirname(file) }); console.log('Plan valid. Cast:', JSON.stringify(cast)); }
    else {
      if (!a.includes('--plan') || !a.includes('--project')) fail('usage', '--plan FILE --project DIR [--final] [--persist-cast] | --validate FILE | --catalog');
      const file = path.resolve(get('--plan')), plan = JSON.parse(fs.readFileSync(file, 'utf8'));
      compile(plan, path.resolve(get('--project')), { final: a.includes('--final'), assetsDir: path.dirname(file) });
      if (a.includes('--persist-cast') && !plan.cast) { const cast = familyFor(plan.sequence, plan.needs || {}); fs.writeFileSync(file, JSON.stringify({ ...plan, cast }, null, 2) + '\n'); console.log('Persisted cast in plan:', JSON.stringify(cast)); }
      console.log('Plan compiled successfully');
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
