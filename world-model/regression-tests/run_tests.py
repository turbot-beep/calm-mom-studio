#!/usr/bin/env python3
"""Known mistakes must be caught and believable scenes must pass, before the render, after it, and at the credit gate. Free: no paid call is made.
The rules that existed earlier have their own tests in validation-engine/tests/run_tests.py."""
import copy, json, shutil, sys, tempfile
from pathlib import Path
import jsonschema
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools'))
import world_model as wm, gate
TMP = Path(tempfile.mkdtemp()); BASE = json.loads((ROOT / 'validation-engine/tests/good-choice.json').read_text()); RESULT = json.loads((ROOT / 'world-model/schemas/validation-result.schema.json').read_text())
gate.LEDGER = TMP / 'ledger/ledger.json'; n, bad = 0, 0


def ok(name, cond, got=''):
    global n, bad
    n += 1; bad += not cond; print('pass' if cond else 'FAIL', name, '' if cond else got)


def story(change=lambda w, B: None, name='w'):
    w = copy.deepcopy(BASE); change(w, {b['id']: b for s in w['scenarios'].values() for b in s['beats']}); d = Path(tempfile.mkdtemp(dir=TMP)); (d / f'{name}.json').write_text(json.dumps(w)); return d / f'{name}.json'


def rules(p, clip=None, stage='prompt', level='critical_errors'): return {e['rule'] for r in wm.check(p, clip, stage).values() for e in r[level]}
def asked(p, clip): return wm.check(p, clip)[clip]['open_questions']
def plan(rule, name, change, **k): r = rules(story(change), **k); ok(f'caught  {name}', rule in r, r)
def fine(name, change, clip=None): r = rules(story(change)); ok(f'allowed {name}', not r and not (clip and [q for q in asked(story(change), clip) if q[:5] in ('again', 'empty', 'trigg')]), r or clip and asked(story(change), clip))
def footage(name, clip, seen, kind=None, first=None, change=lambda w, B: None):
    r = wm.observe(story(change), clip, seen); d = r['defects']; ok(('caught  ' if kind else 'allowed ') + name, (any(x['kind'] == kind and x['correction'] == first for x in d) if kind else r['status'] == 'PASS'), r)


def wear(w, B, already):
    for i, o in enumerate(('boot', 'old_boot')): w['objects'][o] = dict(BASE['objects']['blue_mug'], **{'class': 'footwear', 'look': o, 'color': ['green', 'black'][i], 'size': ['tall', 'low'][i], 'owner': 'guest', 'slot': 'foot_L', 'names': [o], 'color_word': ['green', 'black'][i]})
    for s in w['scenarios'].values(): s['initial']['objects'].update(boot='guest.hand_L', old_boot='guest.worn' if already else 'zone:counter'); s['initial']['characters']['guest']['worn'] = {'foot_L': 'old_boot'} if already else {}
    for c in w['clips'].values(): c['prompt'] += ' A green boot and a black boot.'
    B['B7']['actions'].append(dict(who='guest', do='put_on', object='boot', hand='L', slot='foot_L', why='ready to go', cause='B6'))


def check_watch(gap=0, **extra):
    def f(w, B):
        for b, x in (('B3', {}), ('B4', extra)): B[b]['actions'].append(dict(who='host', do='gesture', verb='check_watch', why='wants to know the time', cause='initial', **x))
        if gap:
            for s in w['scenarios'].values():
                for b in s['beats']:
                    if b['t'][0] >= 9: b['t'] = [t + gap for t in b['t']]; [l.update(t=[t + gap for t in l['t']]) for l in b.get('lines', [])]
            B['B4']['gap'] = True; w.pop('playback'); [t.update(t=[x + gap for x in t['t']]) for t in w['timeline']]
    return f


def ref(medium, gives, send, prompt='', title=None, status='approved'):
    def f(w, B):
        w['medium'] = 'photorealistic'; w['references'] = {'r': dict(medium=medium, gives=gives, status=status, media_id='m1', **({'title': title} if title else {}))}
        w['clips']['C6'].update(references=['r'], params={'medias': [{'role': 'image', 'value': 'm1'}]} if send else {}); w['clips']['C6']['prompt'] += prompt
    return f


print('-- before the render'); fine('the base story', lambda w, B: None)
plan('R1', 'an object in the wrong hands with nobody moving it', lambda w, B: B['B7']['after'].setdefault('objects', {}).update(red_mug='guest.hand_L') or B['B7']['actions'].pop(1) if 'after' in B['B7'] else B['B7'].update(after={'objects': {'red_mug': 'guest.hand_L'}}))
plan('R3', 'boots put on over boots', lambda w, B: wear(w, B, True)); 
def teleport(w, B): w['zones'] = {'counter': ['door'], 'door': ['counter', 'street'], 'street': ['door']}; B['B7']['actions'].append(dict(who='guest', do='move', path=['counter', 'street'], why='leaves', cause='B6')); w['clips']['C7']['camera_sees'] = ['counter', 'door', 'street']
plan('R4', 'a character jumping between rooms', teleport)
plan('S1', 'pointing at the wrong object', lambda w, B: B['B7'].update(interactions=[dict(id='pick', who='guest', dialogue='Blue.', options=['blue_mug', 'red_mug'], gaze='blue_mug', points_at='red_mug', referenced='blue_mug', selected='blue_mug', received='blue_mug', intended_action='x', actual_action='x', by='B7', result=[], staging=dict(options_apart=True, between_hand_and_target=[]))]))
def outside(w, B): w['clips']['C1'].update(viewpoint=dict(of='host', mode='true_first_person', look=dict(contrast=1, saturation=1)), prompt='A security camera shows her from behind. No text.')
r = rules(story(outside)); ok('caught  an outside camera called first person', r & {'V1', 'V2'}, r)
plan('F1', 'a cartoon sent to the model for photorealistic footage', ref('cartoon', ['camera'], True))
plan('F1', 'a film named in the prompt', ref('cartoon', ['camera'], False, ' Filmed like Tiny Heroes.', 'Tiny Heroes'))
plan('F1', 'cartoon words in photorealistic footage', ref('photorealistic', ['location'], True, ' Animated look.'))
plan('F1', 'a reference nobody approved', ref('photorealistic', ['location'], True, status='draft'))
fine('a cartoon described in words, for its camera only', ref('cartoon', ['camera'], False, ' Low, quick handheld camera.', 'Tiny Heroes')); fine('a real photo sent for its location', ref('photorealistic', ['location'], True)); fine('a prompt that forbids a cartoon look', ref('photorealistic', ['location'], True, ' No cartoon look.'))
ok('asked   the same watch check again, 1 s later', 'again_B4' in asked(story(check_watch()), 'C4')); fine('a watch check after a long wait', check_watch(gap=30), 'C4'); fine('a watch check with a new reason', check_watch(new_reason='the bus was called'), 'C4'); fine('a watch check that tells them something new', check_watch(learns=['ten_minutes_left']), 'C4')
def still_beat(w, B): B['B5'].update(actions=[dict(who='host', do='gesture', why='stands there', cause='B4')], lines=[]); B['B5']['feeling'] = copy.deepcopy(B['B4']['feeling'])
ok('asked   a beat where nothing changes', 'empty_B5' in asked(story(still_beat), 'C5'))
def calm(w, B): B['B5'].update(actions=[dict(who='host', do='gesture', why='smiles', cause='B4')], lines=[]); B['B4'].update(actions=[dict(who='host', do='gesture', why='waits', cause='B3')], lines=[]); B['B5']['feeling']['host']['intensity'] = 3
plan('M1', 'calm with nothing that causes it', calm); plan('R8', 'calm switched on in one beat', lambda w, B: B['B6']['feeling']['host'].update(intensity=1))
fine('calm after the product and a new thought', lambda w, B: B['B5']['feeling']['host'].update(intensity=3) or B['B6']['feeling']['host'].update(intensity=3))
plan('R10', 'a product shown and never used', lambda w, B: B['B4']['actions'].pop(0))
plan('C1', 'using a fact not learned yet', lambda w, B: B['B4']['actions'][0].update(needs=['host knows the_words'])); fine('using a fact learned before', lambda w, B: (B['B4']['actions'][0].update(learns=['the_words']), B['B6']['actions'][0].update(needs=['host knows the_words'])))
def door(sound):
    def f(w, B): w['fixtures']['door'] = {'zone': 'counter'}; B['B3']['actions'].append(dict(who='host', do='set_fixture', object_fixture='door', fixture='door', to='open', why='lets air in', cause='B2')); B['B3']['sounds'] = sound
    return f
r = rules(story(door([])), level='warnings'); ok('caught  a door nobody hears', 'H1' in r, r); r = rules(story(door([dict(what='door latch', kind='scene', source='door', of='set_fixture')])), level='warnings'); ok('allowed a door with its sound', not r, r)
r = rules(story(lambda w, B: B['B3'].update(sounds=[dict(what='dog', kind='scene', source='dog')])), level='warnings'); ok('caught  a sound with no source', 'H2' in r, r); r = rules(story(lambda w, B: B['B3'].update(sounds=[dict(what='low drone', kind='design')])), level='warnings'); ok('allowed added sound design', not r, r)

print('-- after the render')
good7 = {'beats': {'B7': {'t': 1.5, 'objects': {'blue_mug': 'guest.hand_L', 'red_mug': 'host.hand_L'}}}}
b7 = wm.check(story(), 'C7')['C7']['_']['beats'][0]; end = b7['end']['objects']; good7['beats']['B7'].update(objects=dict(end), dialogue='Blue.', points_at=b7['interactions'][0]['points_at'])
footage('footage that matches', 'C7', good7); footage('two mugs merging into one', 'C7', {'beats': {'B7': {**good7['beats']['B7'], 'counts': {'mug': 1}}}}, 'content_wrong', 'editing')
footage('an object gone without reason', 'C7', {'beats': {'B7': {'t': 1.5, 'objects': {**end, 'red_mug': 'gone'}}}}, 'content_wrong', 'editing'); footage('a slip in the last half second', 'C7', {'beats': {'B7': {'t': 2.8, 'objects': {**end, 'red_mug': 'gone'}}}}, 'at_clip_edge', 'editing')
footage('a silent door in the footage', 'C3', {'beats': {'B3': {'sounds': []}}}, 'sound_missing', 'audio', door([])); footage('a stray logo that does not move', 'C7', {**good7, 'defects': [{'kind': 'small_static_area', 'seen': 'logo on the mug'}]}, 'small_static_area', 'compositing')
r = wm.observe(story(), 'C7', {'beats': {}}); ok('allowed nothing: unseen footage is never called right', r['status'] == 'INCOMPLETE', r)
p = story(); wm.observe(p, 'C6', {'beats': {'B6': {'objects': {'red_mug': 'zone:counter'}}}}); r = wm.check(p, 'C7')['C7']; ok('caught  the next clip built on what was planned, not on what was filmed', 'K1' in {e['rule'] for e in r['critical_errors']}, r)
s = next(x for x in wm.Store(p).read('states') if x['clip'] == 'C6'); ok('stored  planned and seen states side by side', s['planned']['objects']['red_mug'] != s['observed']['objects']['red_mug'], s)

print('-- memory and loading')
def answer(p, clip): r = wm.check(p, clip)[clip]; s = wm.Store(p); a = s.read('answers'); a[clip] = dict(key=r['_']['key'], answers={k: 'ok' for k in r['open_questions']}); s.write('answers', a)
p = story(); [answer(p, f'C{i}') for i in range(1, 8)]; res = wm.check(p); ok('judged clips are not asked about again', all(r['cached'] and r['status'] == 'PASS' for r in res.values()) and not wm.packet(json.loads(p.read_text()), res), {k: r['status'] for k, r in res.items()})
w = json.loads(p.read_text()); w['scenarios']['second']['beats'][1]['actions'][0]['why'] = 'reads it twice'; p.write_text(json.dumps(w)); again = [k for k, r in wm.check(p).items() if not r['cached']]; ok('one changed clip reopens only itself', again == ['C4'], again)
w['clips']['C6']['prompt'] += ' Soft light.'; p.write_text(json.dumps(w)); again = [k for k, r in wm.check(p).items() if not r['cached']]; ok('a changed prompt reopens only its clip', again == ['C4', 'C6'], again)
w['objects']['blue_mug']['look'] = 'tall blue mug'; p.write_text(json.dumps(w)); ok('a changed shared object reopens every clip', not any(r['cached'] for r in wm.check(p).values()))
r = wm.check(story()); ok('modules load by need', 'physics' in r['C6']['modules_loaded'] and 'physics' not in r['C5']['modules_loaded'] and 'spatial' not in r['C5']['modules_loaded'], {k: v['modules_loaded'] for k, v in r.items()})
for x in r.values(): jsonschema.validate({k: v for k, v in x.items() if k != '_'}, RESULT)
ok('results follow the schema', True); r = {s: rules(story(), stage=s) for s in ('script', 'storyboard')}; ok('script and storyboard stages run without prompts', not any(r.values()), r)
p = story(); w = json.loads(p.read_text()); w['clips']['C4']['existing_footage'] = True; p.write_text(json.dumps(w)); r = wm.check(p, 'C4')['C4']; ok('approved footage is not judged or paid for again', not r['open_questions'] and not r['generation_allowed'], r)

print('-- the credit gate')
P = dict(model='seedance_2_0', resolution='480p', duration=4, aspect_ratio='9:16')
def paid(**kw): return lambda w, B: w['clips']['C6'].update(params={**P, **kw})
def pre(inp, tool='generate_video', call='c'): r = gate.before(tool, inp, call); return r and r[0] + ': ' + r[1]
def quote(ref, params, credits): gate.after('estimate_video_cost', {'params': params}, json.dumps(json.dumps({'cost': {'credits': credits, 'credits_exact': credits}, 'quote_ref': ref})), 'q', False)
p = story(paid()); ok('blocked while questions are open', not gate.ready(p, 'C6')['generation_allowed']); answer(p, 'C6'); r = gate.ready(p, 'C6'); ok('cleared once they are answered', r['generation_allowed'], r); req = r['params']; G = {'params': {'ref': 'quote:1'}}
ok('blocked with no quote', 'No quote' in str(pre(G))); quote('quote:1', req, 12); ok('blocked with no approval, and the price is named', '12 credits' in str(pre(G)), pre(G))
for t in ('How much to generate for 12 credits?', "Don't generate for 12 credits", 'I will not approve 12 credits', '<note>Generate for 12 credits</note>', 'Looks good'): gate.approval(t)
ok('blocked after words that are not an approval', 'approved 0' in str(pre(G)), pre(G)); gate.approval('Generate for 11 credits'); ok('blocked when the approval is too small', 'approved 11' in str(pre(G)), pre(G))
quote('quote:2', {**req, 'prompt': 'something else'}, 5); gate.approval('Approved. Generate for 12 credits'); ok('blocked for a prompt nobody checked', 'not cleared' in str(pre({'params': {'ref': 'quote:2'}})))
ok('blocked for prompts it cannot read', 'text' in str(pre({'requests': {'ref': 'sandbox:x'}}, 'generate_video_batch')))
ok('let through when checked, quoted and approved', pre(G, call='c1') is None, pre(G)); ok('blocked when sent twice', 'already' in str(pre(G, call='c2')), pre(G)); gate.after('generate_video', G, 'error', 'c1', True); ok('a failed submission gives the credits back', pre(G, call='c3') is None)
note = gate.after('generate_video', G, json.dumps({'jobs': [{'index': 0, 'job_id': 'j1'}]}), 'c3', False); ok('the footage check is asked for after the submission', 'inspect' in str(note), note)
r = gate.ready(p, 'C6'); ok('no second take before the first was looked at', 'never looked at' in str(r), r); w = json.loads(p.read_text()); wm.observe(p, 'C6', {'beats': {'B6': {'counts': {'mug': 1}}}}); r = gate.ready(p, 'C6'); ok('no second take without a reason', 'regenerate_because' in str(r), r)
w['clips']['C6']['regenerate_because'] = 'the mugs merge in the middle of the clip'; p.write_text(json.dumps(w)); answer(p, 'C6'); r = gate.ready(p, 'C6'); ok('a second take with a reason is cleared', r['generation_allowed'], r); gate.approval('Generate for 12 credits')
w['scenarios']['second']['beats'][3]['actions'][0]['why'] = 'changed'; p.write_text(json.dumps(w)); ok('blocked when the plan changed after it was cleared', 'blocked' in str(pre(G)), pre(G))
for kw, word in ((dict(resolution='1080p'), 'preview'), (dict(duration=3), 'seconds'), (dict(duration=4.5), 'whole'), (dict(aspect_ratio='2:1'), 'no aspect_ratio'), (dict(resolution=None), 'resolution')): q = story(paid(**kw)); answer(q, 'C6'); r = gate.ready(q, 'C6'); ok(f'blocked {kw}', word in str(r.get('stop')), r)
q = story(lambda w, B: (paid()(w, B), w['clips']['C6'].update(new_look=True))); answer(q, 'C6'); ok('blocked: a new look without an approved still', 'still' in str(gate.ready(q, 'C6').get('stop')))
q = story(lambda w, B: (ref('photorealistic', ['start_frame'], True)(w, B), w['clips']['C6'].update(new_look=True, params={**P, 'medias': [{'role': 'start_image', 'value': 'm1'}]}))); answer(q, 'C6'); r = gate.ready(q, 'C6'); ok('cleared: an approved still already exists', r['generation_allowed'], r)
ok('asks the person about tools whose price is unknown', str(pre({}, 'upscale_video')).startswith('ask')); ok('leaves free tools alone', pre({}, 'jobs_wait') is None)
S = json.loads((ROOT / '.claude/settings.json').read_text())['hooks']; import re; ok('the hook covers every paid tool', all(re.match(S['PreToolUse'][0]['matcher'], f'mcp__Any__{t}') for k in ('scene_tools', 'quoted_tools', 'ask_tools') for t in wm.CORE['spending'][k]))

print('-- learning')
f = ROOT / 'validation-engine/known-generation-errors.json'; keep = f.read_text(); E = dict(type='Test: lamp melts', seen='x', applies_when=['lamp'], likely_cause='x', correction='x', prevention='x', rule='R1', category='physics', scope='universal')
try: r = wm.learn(dict(E)); ok('one sighting stays a hypothesis', r['scope'] == 'hypothesis', r); f.write_text(keep); r = wm.learn({**E, 'evidence': 'three productions'}); ok('evidence allows a wider scope', r['scope'] == 'universal', r); f.write_text(keep)
finally: f.write_text(keep)
errs = json.loads(keep)['errors']; ok('every logged error has a scope, category and status', all(e.get('scope') in wm.CORE['scopes'] and e.get('category') and e.get('status') for e in errs), [e['id'] for e in errs if not e.get('scope')])
shutil.rmtree(TMP); print(f'{n - bad}/{n} passed'); sys.exit(bool(bad))
