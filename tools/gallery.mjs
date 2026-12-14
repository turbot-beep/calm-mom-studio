#!/usr/bin/env node
// tools/gallery.mjs — build catalog gallery plans (every profile, set, object, action, interaction) and render
// contact sheets into docs/gallery/. This is the visual evidence that an ID is drawn, not just listed.
//   node tools/gallery.mjs [profiles|sets|objects|actions|interactions|all] [--no-render]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PROFILES, SETS, OBJECTS, ACTIONS, INTERACTIONS, CATALOG } from '../engine/parenting-catalog.js';
import { validatePlan, ROOT } from './compile_parenting.mjs';
const which = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all', noRender = process.argv.includes('--no-render');
const dir = path.join(ROOT, 'tests/gallery'); fs.mkdirSync(dir, { recursive: true });
const plans = {};
const mk = (title, shots, cast, extra = {}) => { let t = 0; const out = shots.map((s, i) => { const d = s.d ?? 1; delete s.d; const r = { id: s.id || `g${String(i + 1).padStart(3, '0')}`, start: +t.toFixed(3), end: +(t + d).toFixed(3), line: '', beat: i === 0 ? 'hook' : 'identification', set: 'void', emotion: 'neutral', camera: 'still', ...s }; t += d; return r; }); return { version: 2, title, sequence: 1, duration: +t.toFixed(3), aspect: '16:9', resolution: '720p', fps: 24, cast, shots: out, captions: false, ...extra }; };
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

// profiles: one plan per skin tone (casts never mix tones), each in neutral / tension / connection lighting
for (let tone = 0; tone < 6; tone++) { const ids = Object.keys(PROFILES).filter(id => PROFILES[id].skinIndex === tone), cast = Object.fromEntries(ids.map((id, i) => [`p${i}`, id]));
  const shots = ['neutral', 'tension', 'connection'].map(em => ({ id: `tone${tone}_${em}`, set: 'living_room', emotion: em, camera: 'still', actors: ids.map((_, k) => ({ id: `p${k}`, x: .14 + k * (.72 / Math.max(1, ids.length - 1)), y: .9, action: ['relaxed', 'glance_down', 'smile_onset', 'listen', 'nod'][k % 5], expression: ['neutral', 'worried', 'content', 'tender', 'smile'][k % 5] })) }));
  plans[`profiles_tone${tone}`] = mk(`Gallery: profiles tone ${tone}`, shots, cast); }
// sets: every set with clutter, plus the kitchen across times of day
{ const shots = Object.keys(SETS).map(id => ({ id: `set_${id}`, set: id, set_options: { clutter: 2 } }));
  for (const time of ['morning', 'evening', 'night']) shots.push({ id: `kitchen_${time}`, set: 'kitchen', set_options: { time, clutter: 1 } });
  plans.sets = mk('Gallery: sets', shots, { p: 'caregiver-01' }); }
// objects: 10 per frame
{ const shots = chunk(Object.keys(OBJECTS), 10).map((ids, i) => ({ id: `obj_${i + 1}_${ids[0]}`, set: 'void', props: ids.map((id, k) => ({ id, x: .1 + (k % 5) * .2, y: k < 5 ? .45 : .88, size: .17 })) }));
  plans.objects = mk('Gallery: objects', shots, { p: 'caregiver-01' }); }
// actions: 6 actors per frame, sampled at 45% of each 2 s shot (start/mid/end via stills)
{ const ids = Object.keys(ACTIONS).filter(a => !['walk', 'run'].includes(a) || true), cast = { a0: 'caregiver-06', a1: 'caregiver-10', a2: 'child-05', a3: 'child-10', a4: 'caregiver-06', a5: 'child-05' };
  const shots = chunk(ids, 6).map((row, i) => ({ id: `act_${i + 1}_${row[0]}`, d: 2, set: 'void', actors: row.map((ac, k) => ({ id: `a${k}`, x: .09 + k * .165, y: .88, action: ac })) }));
  plans.actions = mk('Gallery: actions', shots, cast); }
// interactions: one per shot, 3 s, parent + child
{ const shots = Object.keys(INTERACTIONS).map(id => ({ id: `int_${id}`, d: 3, set: 'living_room', emotion: 'connection', camera: 'two_shot', actors: [{ id: 'parent', x: .4, y: .88 }, { id: 'child', x: .6, y: .88 }], interactions: [{ id, a: 'parent', b: 'child' }] }));
  plans.interactions = mk('Gallery: interactions', shots, { parent: 'caregiver-05', child: 'child-06' }); }

for (const [k, plan] of Object.entries(plans)) {
  if (which !== 'all' && !k.startsWith(which)) continue;
  validatePlan(plan); const file = path.join(dir, `${k}.json`); fs.writeFileSync(file, JSON.stringify(plan, null, 1) + '\n');
  if (noRender) { console.log('wrote', file); continue; }
  const name = `gallery-${k.replace(/_/g, '-')}`, proj = path.join(ROOT, 'projects', name);
  fs.rmSync(proj, { recursive: true, force: true });
  const env = { ...process.env, CHROME_PATH: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' };
  if (k === 'interactions') {
    execFileSync('python3', ['tools/produce.py', '--plan', file, '--name', name, '--mode', 'compile'], { cwd: ROOT, env, stdio: 'inherit' });
    const at = plan.shots.flatMap(s => [.12, .5, .92].map(f => +(s.start + (s.end - s.start) * f).toFixed(2))).join(',');
    execFileSync('node', ['render.mjs', '--project', proj, '--stills', at, '--scale', '.5', '--workers', '3'], { cwd: ROOT, env, stdio: 'inherit' });
    const sheets = path.join(proj, 'build/stills'); for (const f of fs.readdirSync(sheets).filter(f => f.startsWith('sheet'))) fs.copyFileSync(path.join(sheets, f), path.join(ROOT, 'docs/gallery', `${k}_${f}`));
  } else {
    execFileSync('python3', ['tools/produce.py', '--plan', file, '--name', name, '--mode', 'sheet', '--scale', '.5'], { cwd: ROOT, env, stdio: 'inherit' });
    const sheets = path.join(proj, 'build/sheets'); fs.mkdirSync(path.join(ROOT, 'docs/gallery'), { recursive: true });
    for (const f of fs.readdirSync(sheets).filter(f => f.startsWith('sheet'))) fs.copyFileSync(path.join(sheets, f), path.join(ROOT, 'docs/gallery', `${k}_${f}`));
  }
  console.log('gallery', k, 'done');
}
fs.writeFileSync(path.join(ROOT, 'library/catalog.json'), JSON.stringify(CATALOG, null, 2) + '\n');
