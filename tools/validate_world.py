#!/usr/bin/env python3
"""Pre-render continuity check: simulate every action in a world-state file and report rule violations.
Usage: python3 tools/validate_world.py path/to/world-state.json [--json report.json]
Exit code: 0 pass, 1 rule failures, 2 only blocked on missing approved assets."""
import copy, json, re, sys
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
VE = ROOT / 'validation-engine'
PHY, BEH, PRO = (yaml.safe_load((VE / f).read_text()) for f in ('physical-continuity.yaml', 'behavioral-realism.yaml', 'product-causality.yaml'))
SEM, GES, EMO = (yaml.safe_load((VE / f).read_text()) for f in ('semantic-continuity.yaml', 'gesture-object-alignment.yaml', 'emotional-progression.yaml'))
VIEW = yaml.safe_load((VE / 'camera-viewpoint.yaml').read_text())
SEQ = yaml.safe_load((ROOT / 'editing-presets/sequential-split-screen.yaml').read_text())
HOP = PHY['rules']['R4_spatial']['min_seconds_per_zone_hop']
HANDS = ('hand_L', 'hand_R')
NAMES = {**{k.split('_')[0]: k for y in (PHY, BEH, PRO, SEM, GES, EMO, SEQ, VIEW) for k in y['rules']}, 'L1': 'L1_layout_and_audio', 'P1': 'P1_prompt_load'}


class Report:
    def __init__(s): s.items, s.checked = [], {k: 0 for k in NAMES}
    def ok(s, rule, cond, where, msg):
        s.checked[rule] += 1
        if not cond: s.items.append({'rule': rule, 'level': 'FAIL', 'where': where, 'message': msg})
        return cond
    def block(s, rule, where, msg): s.checked[rule] += 1; s.items.append({'rule': rule, 'level': 'BLOCKED', 'where': where, 'message': msg})


def zone_of(loc, st, fixtures):
    """Zone an object location belongs to."""
    if loc.startswith('zone:'): return loc[5:]
    if loc.startswith('in:'): return zone_of(st['objects'][loc[3:]], st, fixtures)   # inside a bag: wherever the bag is
    if loc.startswith('on:'): return fixtures[loc[3:]]['zone']
    return st['characters'][loc.split('.')[0]]['zone']


def held(st, who): return {l.split('.')[1]: o for o, l in st['objects'].items() if l.startswith(who + '.hand')}


def act(w, st, a, b, r):
    who, do, o, at = a['who'], a['do'], a.get('object'), b['id']
    c, fx = st['characters'][who], w.get('fixtures', {})
    if o and not r.ok('R1', o in w['objects'], at, f"'{o}' is not a declared object"): return
    if do == 'move':
        cur = c['zone']
        for z in a['path']:
            r.ok('R4', z in w['zones'].get(cur, []), at, f'{who} jumps from {cur} to {z} (not adjacent)'); cur = z
        c['zone'] = cur
    elif do == 'pick_up':
        loc = st['objects'][o]
        r.ok('R2', loc.startswith(('zone:', 'on:', 'in:')), at, f"{who} picks up {o}, but it is at {loc}")
        r.ok('R2', loc.endswith('.worn') or zone_of(loc, st, fx) == c['zone'], at, f'{who} is in {c["zone"]}, out of reach of {o} at {loc}')
        pair, inh = w['objects'][o].get('pair'), [k for k, l in st['objects'].items() if l == f"{who}.{a['hand']}"]
        r.ok('R2', not inh or (pair and all(w['objects'][k].get('pair') == pair for k in inh)), at, f"{who}'s {a['hand']} already holds {held(st, who).get(a['hand'])}")
        st['objects'][o] = f"{who}.{a['hand']}"
    elif do in ('put_down', 'transfer'):
        r.ok('R1', st['objects'][o].startswith(who + '.') and not st['objects'][o].endswith('worn'), at, f'{who} {do}s {o} without holding it ({st["objects"][o]})')
        to = a['to']
        if do == 'put_down': r.ok('R2', zone_of(to, st, fx) == c['zone'], at, f'{who} puts {o} at {to} from {c["zone"]}')
        else:
            other, slot = to.split('.')
            pair, inh = w['objects'][o].get('pair'), [k for k, l in st['objects'].items() if l == to]
            r.ok('R2', not inh or (pair and all(w['objects'][k].get('pair') == pair for k in inh)), at, f"{other}'s {slot} is not free for {o}")
            r.ok('R2', st['characters'][other]['zone'] == c['zone'], at, f'{who} hands {o} to {other} across zones')
        st['objects'][o] = to
    elif do == 'put_on':
        slot = w['objects'][o]['slot']
        r.ok('R3', slot not in c['worn'], at, f'{who} puts on {o}, but {slot} already has {c["worn"].get(slot)}')
        r.ok('R3', st['objects'][o].startswith(who + '.hand'), at, f'{who} puts on {o} without having it in hand ({st["objects"][o]})')
        rest = [k for k, l in st['objects'].items() if l.startswith(who + '.hand') and k != o]
        r.ok('R2', not rest, at, f'{who} needs both hands to put on {o} but is still holding {rest}')
        c['worn'][slot] = o; st['objects'][o] = who + '.worn'
    elif do == 'take_off':
        slot = w['objects'][o]['slot']; r.ok('R3', c['worn'].pop(slot, None) == o, at, f'{who} takes off {o}, which is not worn')
        st['objects'][o] = f"{who}.{a['hand']}"
    elif do == 'set_fixture':
        f = a['object_fixture']; r.ok('R2', len(held(st, who)) < PHY['hands_per_character'], at, f'{who} has no free hand to operate {f}'); r.ok('R4', fx[f]['zone'] == c['zone'], at, f'{who} operates {f} from {c["zone"]}'); st['fixtures'][f] = a['to']
    elif do == 'posture': c['posture'] = a['to']


def truth(cond, st):
    """'child.worn.feet_L == none' or 'boots @ zone:mat'."""
    if ' @ ' in cond: o, l = cond.split(' @ '); return st['objects'].get(o) == l
    left, right = cond.split(' == '); who, *path = left.split('.'); v = st['characters'][who]
    for p in path: v = v.get(p) if isinstance(v, dict) else None
    return str(v).lower() == right


def scenario(w, name, sc, r):
    st = copy.deepcopy(sc['initial']); st.setdefault('fixtures', {}); seen, prev = ['initial'], {}
    for who, c in st['characters'].items():
        for slot, o in c['worn'].items(): r.ok('R3', st['objects'].get(o) == who + '.worn', name + ' initial', f'{who} wears {o} but it is also at {st["objects"].get(o)}')
    r.ok('R1', set(st['objects']) == set(w['objects']), name + ' initial', f'objects declared and placed differ: {set(st["objects"]) ^ set(w["objects"])}')
    t_prev, load = None, {}
    for b in sc['beats']:
        at, dur = b['id'], b['t'][1] - b['t'][0]; seen.append(at); b['before'] = copy.deepcopy(st)
        if t_prev is not None: r.ok('R4', abs(b['t'][0] - t_prev) < 1e-6 or b.get('gap'), at, f'time gap: previous beat ended at {t_prev}, this one starts at {b["t"][0]}')
        t_prev = b['t'][1]
        need = PHY['rules']['R3_wardrobe']['min_seconds_per_put_on'] * sum(a['do'] == 'put_on' for a in b['actions'])
        if need: r.ok('R3', dur >= need, at, f'{dur:.2f}s is too short to put something on ({need}s needed), so the model will skip it')
        r.ok('R6', dur <= BEH['rules']['R6_motivated_movement']['max_beat_seconds'], at, f'{dur}s in one beat invites idle standing')
        hops, ev = {}, set()
        for a in b['actions']:
            r.ok('R5', a.get('cause') in seen, at, f"{a['who']} {a['do']}: cause '{a.get('cause')}' has not happened yet")
            r.ok('R6', len(a.get('why', '')) > 5, at, f"{a['who']} {a['do']} has no purpose")
            act(w, st, a, b, r)
            if a['do'] == 'move': hops[a['who']] = hops.get(a['who'], 0) + len(a['path'])
            if a['do'] in ('pick_up', 'put_down', 'transfer', 'put_on', 'take_off'): ev.add((a['who'], a['do'], w['objects'].get(a['object'], {}).get('pair', a['object'])))
        load[b['clip']] = load.get(b['clip'], 0) + len(ev)   # a matched pair handled together is one event
        for who, n in hops.items(): r.ok('R4', n * HOP <= dur + 1e-6, at, f'{who} crosses {n} zones in {dur}s')
        on = [c for c in w['characters'] if c not in b.get('offscreen', [])]
        for who in on:
            r.ok('R6', any(a['who'] == who for a in b['actions']), at, f'{who} is on screen with nothing to do')
            r.ok('R8', len(b['cues'].get(who, [])) >= BEH['rules']['R8_emotional_authenticity']['min_physical_cues'], at, f'{who}: emotion lacks physical cues')
        R8 = BEH['rules']['R8_emotional_authenticity']
        for who, f in b.get('feeling', {}).items():
            d = f['intensity'] - prev.get(who, st['characters'][who]['intensity'])
            r.ok('R8', -R8['max_intensity_drop_per_beat'] <= d <= R8['max_intensity_rise_per_beat'], at, f"{who}'s intensity jumps by {d}")
            prev[who] = f['intensity']; st['characters'][who].update(emotion=f['emotion'], intensity=f['intensity'])
        for l in b.get('lines', []):
            for cond in l.get('requires', []): r.ok('R7', truth(cond, b['before'] if l.get('when') == 'before' else st), at, f"line \"{l['text']}\" needs {cond}")
        for k in ('characters', 'objects', 'fixtures'):
            for key, want in b['after'].get(k, {}).items():
                got = st[k].get(key)
                same = all(got.get(p) == v for p, v in want.items()) if isinstance(want, dict) else got == want
                r.ok('R1' if k == 'objects' else 'R4', same, at, f'declared {key} = {want}, simulation gives {got}')
        r.ok('R1', set(b['after'].get('objects', {})) == set(w['objects']), at, 'state after the beat must list every object')
        b['end'] = copy.deepcopy(st)
    lim = PHY['prompt_limits']
    for clip, n in load.items(): r.ok('P1', n <= lim['max_hand_object_events_per_clip'], clip, f'{n} hand-object events in one clip (limit {lim["max_hand_object_events_per_clip"]}); split or simplify')
    return st


def looks(w, r):
    by = {}
    for k, o in w['objects'].items(): by.setdefault(o['class'], []).append((k, o))
    for cls, v in by.items():
        for i, (ka, a) in enumerate(v):
            for kb, b in v[i + 1:]:
                if a.get('pair') and a.get('pair') == b.get('pair'): continue
                r.ok('R1', a['color'] != b['color'] and (a['size'] != b['size'] or a['look'] != b['look']), f'{ka}/{kb}', f'two {cls}s look too similar')


def parallel(w, r):
    p = w.get('parallel')
    if not p: return
    a, b = (w['scenarios'][s] for s in p['scenarios'])
    fork, ab = p.get('fork_after'), a['beats']
    if fork:   # the second version starts where the stories part
        i = next((n for n, x in enumerate(ab) if x['id'] == fork), None)
        if not r.ok('R9', i is not None, 'fork_after', f'no beat {fork} to fork from'): return
        same = lambda s: ({k: (c['zone'], c['posture'], c['worn']) for k, c in s['characters'].items()}, s['objects'], s.get('fixtures', {}))
        r.ok('R9', same(ab[i]['end']) == same(b['initial']), 'fork_after', f'the second version does not start in the state {fork} ends in'); ab = ab[i + 1:]
    else: r.ok('R9', a['initial'] == b['initial'], 'initial', 'the two versions do not start from the same state')
    for x, y in zip(ab, b['beats']):
        k = lambda z: [{q: v for q, v in i.items() if q != 'cause'} for i in z['actions']]
        said = lambda z: [(l['t'], l['text']) for l in z.get('lines', [])]   # muting one side in the mix is not a story difference
        if k(x) != k(y) or said(x) != said(y):
            diff = [i for i in k(x) + k(y) if (i in k(x)) != (i in k(y))]
            r.ok('R9', any(i['who'] == p['variable'] for i in diff), y['id'], f"first difference is not made by {p['variable']}"); w['_diverge'] = y['id']; return
    r.ok('R9', False, 'all', 'the two versions never differ')


def prompts(w, r):
    """Every tracked object the camera can see must be named in that clip's prompt, by its color."""
    beats = [b for sc in w['scenarios'].values() for b in sc['beats']]
    for cid, c in w.get('clips', {}).items():
        mine = [b for b in beats if b['clip'] == cid]; txt = c['prompt'].lower()
        r.ok('P1', bool(mine), cid, 'clip has a prompt but no beats')
        used = sum(y - x for x, y in c['uses']) if 'uses' in c else c['seconds'] - c.get('trim_start', 0)   # uses: [[in, out], ...] seconds kept in the edit
        for x, y in c.get('uses', []): r.ok('P1', 0 <= x < y <= c['seconds'] + .05, cid, f'cut {x}-{y} is outside the clip')
        r.ok('P1', mine and abs(sum(b['t'][1] - b['t'][0] for b in mine) - used) < .03, cid, 'clip length differs from its beats')
        r.ok('P1', c['seconds'] <= PHY['prompt_limits']['max_seconds_per_clip'], cid, 'clip is longer than the model allows')
        for b in mine:
            for o, loc in b['after']['objects'].items():
                if 'color_word' not in w['objects'][o] or loc.startswith('in:'): continue
                st = {'characters': {k: {**b['before']['characters'][k], **v} for k, v in b['after']['characters'].items()}}
                if zone_of(loc, st, w.get('fixtures', {})) in c['camera_sees']: r.ok('P1', w['objects'][o]['color_word'] in txt, cid, f"prompt never mentions the {w['objects'][o]['color']} {o}")
        for ph in () if c.get('existing_footage') else ('no text',) if c.get('viewpoint') else ('no text', 'camera never moves'): r.ok('P1', ph in txt, cid, f"prompt is missing '{ph}'")


def product(w, r):
    p, want = w['product'], PRO['rules']['R10_product_causality']['required_order']
    beats = {b['id']: b for s in w['scenarios'].values() for b in s['beats']}
    t = {k: (beats[v]['t'][0] if v in beats else next((i['t'][0] for i in w.get('timeline', []) if i['id'] == v), None)) for k, v in p['sequence'].items()}
    r.ok('R10', list(t) == want and None not in t.values(), 'product.sequence', f'needs these steps in order: {want}')
    v = [x for x in t.values() if x is not None]; r.ok('R10', v == sorted(v), 'product.sequence', f'steps are out of order: {t}')
    ref = [a for b in beats.values() for a in b['actions'] if a['do'] == 'reference_product']
    r.ok('R10', bool(ref), 'product', 'no character ever uses the product')
    app = beats.get(p['sequence'].get('application'), {}); said = ' '.join(l['text'] for l in app.get('lines', []))
    r.ok('R10', bool(ref) and all(a.get('words') and a['words'] in said for a in ref), app.get('id', '?'), 'spoken words do not match the words referenced in the product')
    for i in w.get('timeline', []):
        if i.get('full_screen_product') and app: r.ok('R10', i['t'][0] >= app['t'][1], i['id'], 'full-screen product appears before it is applied')
    if p.get('brand_kit'):
        swaps = json.loads((ROOT / p['brand_kit'] / 'word-swaps.json').read_text())['swaps']
        for a in ref: r.ok('R11', any(x['status'] == 'approved' and x['try'] == a.get('words') for x in swaps), app.get('id', '?'), f"\"{a.get('words')}\" is not an approved line in {p['brand_kit']}/word-swaps.json")
    for a in PRO['rules']['R11_verified_assets']['required_assets']:
        x = p['assets'].get(a) or {}
        if x.get('status') == 'approved' and x.get('source'): r.ok('R11', True, a, '')
        else: r.block('R11', a, x.get('need', f'approved {a} is missing'))
    txt = ' '.join([l['text'] for b in beats.values() for l in b.get('lines', [])] + [i.get('text', '') for i in w.get('timeline', [])]).lower()
    for ph in PRO['rules']['R12_honest_claims']['banned_phrases']: r.ok('R12', ph not in txt, 'copy', f"banned claim: '{ph}'")


def interactions(w, r):
    """S1 and G1: words, eyes, hands, objects and results name the same thing."""
    O, order = w['objects'], [b for sc in w['scenarios'].values() for b in sc['beats']]
    beats, grp = {b['id']: b for b in order}, lambda o: O.get(o, {}).get('pair', o)
    zone = lambda loc, st: zone_of(loc, st, w.get('fixtures', {}))
    recs = [(b, i) for b in order for i in b.get('interactions', [])]
    for b in order:
        for a in b['actions']:
            if a['do'] == 'transfer':
                to = a['to'].split('.')[0]
                r.ok('S1', any(i['who'] == to and grp(i.get('received')) == grp(a['object']) for _, i in recs), b['id'], f"{to} is handed {a['object']}, but no interaction says they chose it")
    for b, i in recs:
        at, who, missing = f"{b['id']} {i['id']}", i['who'], [k for k in SEM['rules']['S1_semantic_continuity']['track'] if k not in i]
        r.ok('S1', not missing, at, f'not recorded: {missing}')
        seen = {k: i[k] for k in ('gaze', 'points_at', 'referenced', 'selected', 'received') if i.get(k)}
        for k, o in seen.items(): r.ok('S1', o in O, at, f"{k}: '{o}' is not a declared object")
        want = grp(i.get('selected'))
        for k, o in seen.items(): r.ok('S1', grp(o) == want, at, f"{k} is {o}, but the choice is {i.get('selected')}")
        words, names = set(re.findall(r"[a-z']+", (i.get('dialogue') or '').lower())), lambda o: {n.lower() for n in O[o].get('names', [])}
        others = [o for o in i.get('options', []) if o in O and grp(o) != want]
        if words and i.get('selected') in O: r.ok('S1', words & names(i['selected']), at, f"\"{i['dialogue']}\" does not name {i['selected']} (known as {sorted(names(i['selected']))})")
        for o in others:
            r.ok('S1', not words & names(o), at, f"\"{i.get('dialogue')}\" names {o}, which was not chosen")
        for o in i.get('options', []): r.ok('S1', o in O and zone(b['before']['objects'][o], b['before']) == b['before']['characters'][who]['zone'], at, f'{who} is offered {o}, which is out of reach')
        r.ok('S1', i.get('intended_action') == i.get('actual_action'), at, f"meant to {i.get('intended_action')}, but does {i.get('actual_action')}")
        end = beats.get(i.get('by'))
        if r.ok('S1', end is not None, at, f"'by' names no beat: {i.get('by')}"):
            if i.get('received'): r.ok('S1', end['end']['objects'][i['received']].startswith(who + '.'), at, f"{who} never really has {i['received']} ({end['end']['objects'][i['received']]})")
            for c in i.get('result', []): r.ok('S1', truth(c, end['end']), at, f'result is not true at the end of {end["id"]}: {c}')
            for o in others: r.ok('S1', not end['end']['objects'][o].startswith(who + '.'), at, f'{who} ends up with {o}, which was not chosen')
        if i.get('points_at'):
            g = i.get('staging') or {}
            r.ok('G1', 'between_hand_and_target' in g, at, 'the gesture has no staging note')
            r.ok('G1', not g.get('between_hand_and_target'), at, f"{g.get('between_hand_and_target')} lies between the hand and {i['points_at']}, so the gesture reads as choosing that")
            r.ok('G1', len(i.get('options', [])) < 2 or g.get('options_apart'), at, 'the options are not clearly apart')
        for k, v in i.get('observed', {}).items():
            same = grp(v) == grp(i.get(k)) if isinstance(v, str) else v == i.get(k)
            r.ok('S1', same, at, f'the footage shows {k} = {v}, the plan says {i.get(k)}')


def arcs(w, r):
    R = EMO['rules']['E1_emotional_arc']
    for name, a in w.get('emotional_arcs', {}).items():
        bs = w['scenarios'][name]['beats']; run = [(b['id'], b['feeling'][a['who']]['intensity']) for b in bs if a['who'] in b.get('feeling', {})]; v = [x for _, x in run]
        for b in bs:
            for l in b.get('lines', []): r.ok('E1', len(l.get('delivery', '')) > 5, b['id'], f"\"{l['text']}\" does not say how it is spoken")
        if a['type'] == 'escalate':
            for (_, x), (i, y) in zip(run, run[1:]): r.ok('E1', y >= x, i, f'the tension drops from {x} to {y} before the scene ends')
            r.ok('E1', max(v) >= R['escalate']['min_peak'], name, f'the peak is only {max(v)}')
        else:
            r.ok('E1', v[0] >= R['recover']['min_start'], name, f'starts too calm ({v[0]})')
            left = dict(run).get(w['product']['sequence'].get('application')); r.ok('E1', left is not None and left >= R['recover']['min_left_at_application'], name, f'too calm when the new words are spoken ({left})')


def sequential(w, r):
    p = w.get('playback')
    if not p: return
    seg = sorted(p['segments'], key=lambda s: s['t'][0]); names = [s['scenario'] for s in seg]
    r.ok('Q1', len(names) == len(set(names)), 'playback', 'a panel plays more than once')
    for a, b in zip(seg, seg[1:]): r.ok('Q1', b['t'][0] >= a['t'][1] - 1e-6, b['scenario'], f"starts at {b['t'][0]} while {a['scenario']} is still playing")
    for s in seg:
        t0, t1 = s['t']; bs = w['scenarios'][s['scenario']]['beats']
        r.ok('Q1', abs(bs[0]['t'][0] - t0) < .03 and abs(bs[-1]['t'][1] - t1) < .03, s['scenario'], f"its beats run {bs[0]['t'][0]}-{bs[-1]['t'][1]}, not {t0}-{t1}")
        for b in bs:
            for l in b.get('lines', []): r.ok('Q1', not l.get('audio', True) or t0 <= l['t'][0] and l['t'][1] <= t1 + .03, b['id'], f"\"{l['text']}\" is heard while its panel is frozen")
    for s in names: r.ok('Q1', s in w['layout'].get('panels', {}), s, 'panel is not on screen')


def viewpoint(w, r):
    """V1: first-person clips, and the cut from one scene into the next."""
    beats = [b for sc in w['scenarios'].values() for b in sc['beats']]
    for cid, c in w.get('clips', {}).items():
        v = c.get('viewpoint')
        if not v: continue
        who, txt, mine = v['of'], c['prompt'].lower(), [b for b in beats if b['clip'] == cid]
        for ph in VIEW['rules']['V1_viewpoint']['prompt_must_say'] + v.get('wardrobe_words', []): r.ok('V1', ph.lower() in txt, cid, f"prompt is missing '{ph}'")
        r.ok('V1', bool(v.get('wardrobe_words')), cid, 'no wardrobe_words: sleeves and bags in view are not described')
        for a, b in zip(mine, mine[1:]): r.ok('V1', b['t'][1] - b['t'][0] <= a['t'][1] - a['t'][0] + .03, b['id'], 'this shot is longer than the one before, so the pressure sags')
        for b in mine:
            real = held(b['end'], who)
            r.ok('V1', set(b.get('hands', {})) == set(HANDS), b['id'], 'say what each hand holds')
            for h, o in b.get('hands', {}).items(): r.ok('V1', real.get(h) == o, b['id'], f'{h} is said to hold {o}, simulation gives {real.get(h)}')
            r.ok('V1', bool(b.get('focus')), b['id'], 'nothing says what the eyes are on')
            for f in b.get('focus', []):
                if f.startswith('own:'): r.ok('V1', f[4:] in txt, b['id'], f'prompt never mentions the {f[4:]}'); continue
                loc = b['end']['objects'].get(f); z = b['end']['characters'][f]['zone'] if f in w['characters'] else zone_of(loc, b['end'], w.get('fixtures', {})) if loc else None
                r.ok('V1', f != who and z in c['camera_sees'] and not (loc or '').startswith('in:'), b['id'], f'{who} cannot see {f} ({loc or z}) from here')
    h = w.get('handoff')
    if h:
        a, b, m = w['scenarios'][h['from']]['beats'][-1], w['scenarios'][h['to']], h['match']
        for k in ('objects', 'fixtures'):
            x, y = a['end'].get(k, {}), b['initial'].get(k, {})
            for o in sorted(set(x) | set(y)): r.ok('V1', x.get(o) == y.get(o), 'handoff', f'{o} is {x.get(o)} before the cut and {y.get(o)} after it')
        for n, c in b['initial']['characters'].items():
            for k in ('zone', 'posture', 'worn', 'intensity'): r.ok('V1', a['end']['characters'][n].get(k) == c.get(k), 'handoff', f"{n}'s {k} is {a['end']['characters'][n].get(k)} before the cut and {c.get(k)} after it")
        same = lambda x: all(x.get(k) == v for k, v in m.items())
        r.ok('V1', any(same(x) for x in a['actions']), 'handoff', f'the last shot does not end on {m}')
        r.ok('V1', same(b['beats'][0]['actions'][0]), 'handoff', f'the next scene does not open on {m}')
        r.ok('V1', abs(a['t'][1] - b['beats'][0]['t'][0]) < 1e-6, 'handoff', 'there is a time gap at the cut')


def layout(w, r):
    L = w['layout']; W, H = L['canvas']; s = L['safe_zone_pct']; top, bot, l, rt = H * s['top'], H * (1 - s['bottom']), W * s['side'], W * (1 - s['side'])
    for k in L.get('must_be_visible', []):
        x0, y0, x1, y1 = k['box']; r.ok('L1', y0 >= top - 1 and y1 <= bot + 1 and x0 >= l - 1 and x1 <= rt + 1, k['id'], f"box {k['box']} leaves the safe area x {l:.0f}-{rt:.0f}, y {top:.0f}-{bot:.0f}")
    say = sorted((*ln['t'], sn, ln['text']) for sn, sc in w['scenarios'].items() for b in sc['beats'] for ln in b.get('lines', []) if ln.get('audio', True))
    for a, b in zip(say, say[1:]): r.ok('L1', b[0] >= a[1] - 1e-6 or a[2] == b[2], f'{a[1]}s', f'voices overlap: "{a[3]}" ({a[2]}) and "{b[3]}" ({b[2]})')


def main():
    w = json.loads(Path(sys.argv[1]).read_text()); r = Report()
    looks(w, r)
    for n, sc in w['scenarios'].items(): scenario(w, n, sc, r)
    parallel(w, r); interactions(w, r); arcs(w, r); sequential(w, r); viewpoint(w, r); prompts(w, r); product(w, r); layout(w, r)
    bad = {x: [i for i in r.items if i['rule'] == x] for x in NAMES}
    for x, full in NAMES.items():
        lv = {i['level'] for i in bad[x]}; print(f"{'FAIL' if 'FAIL' in lv else 'BLOCKED' if lv else 'pass' if r.checked[x] else 'n/a':8}{full:30}{r.checked[x]:4} checks")
    for i in r.items: print(f"  {i['level']} {i['rule']} [{i['where']}] {i['message']}")
    if '--json' in sys.argv: Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps({'production': w['production'], 'checks': r.checked, 'names': NAMES, 'items': r.items}, indent=1))
    lv = {i['level'] for i in r.items}; sys.exit(1 if 'FAIL' in lv else 2 if lv else 0)


if __name__ == '__main__': main()
