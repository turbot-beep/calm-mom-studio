#!/usr/bin/env python3
"""Pre-render continuity check: simulate every action in a world-state file and report rule violations.
Usage: python3 tools/validate_world.py path/to/world-state.json [--json report.json]
Exit code: 0 pass, 1 rule failures, 2 only blocked on missing approved assets."""
import copy, json, sys
from pathlib import Path
import yaml

VE = Path(__file__).resolve().parent.parent / 'validation-engine'
PHY, BEH, PRO = (yaml.safe_load((VE / f).read_text()) for f in ('physical-continuity.yaml', 'behavioral-realism.yaml', 'product-causality.yaml'))
HOP = PHY['rules']['R4_spatial']['min_seconds_per_zone_hop']
HANDS = ('hand_L', 'hand_R')
NAMES = {**{k.split('_')[0]: k for y in (PHY, BEH, PRO) for k in y['rules']}, 'L1': 'L1_layout_and_audio', 'P1': 'P1_prompt_load'}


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
        r.ok('R2', loc.startswith(('zone:', 'on:')), at, f"{who} picks up {o}, but it is at {loc}")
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
    r.ok('R9', a['initial'] == b['initial'], 'initial', 'the two versions do not start from the same state')
    for x, y in zip(a['beats'], b['beats']):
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
        r.ok('P1', mine and abs(mine[-1]['t'][1] - mine[0]['t'][0] - c['seconds'] + c.get('trim_start', 0)) < 1e-6, cid, 'clip length differs from its beats')
        r.ok('P1', c['seconds'] <= PHY['prompt_limits']['max_seconds_per_clip'], cid, 'clip is longer than the model allows')
        for b in mine:
            for o, loc in b['after']['objects'].items():
                if 'color_word' not in w['objects'][o]: continue
                st = {'characters': {k: {**b['before']['characters'][k], **v} for k, v in b['after']['characters'].items()}}
                if zone_of(loc, st, w.get('fixtures', {})) in c['camera_sees']: r.ok('P1', w['objects'][o]['color_word'] in txt, cid, f"prompt never mentions the {w['objects'][o]['color']} {o}")
        for ph in ('no text', 'camera never moves'): r.ok('P1', ph in txt, cid, f"prompt is missing '{ph}'")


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
    for a in PRO['rules']['R11_verified_assets']['required_assets']:
        x = p['assets'].get(a) or {}
        if x.get('status') == 'approved' and x.get('source'): r.ok('R11', True, a, '')
        else: r.block('R11', a, x.get('need', f'approved {a} is missing'))
    txt = ' '.join([l['text'] for b in beats.values() for l in b.get('lines', [])] + [i.get('text', '') for i in w.get('timeline', [])]).lower()
    for ph in PRO['rules']['R12_honest_claims']['banned_phrases']: r.ok('R12', ph not in txt, 'copy', f"banned claim: '{ph}'")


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
    parallel(w, r); prompts(w, r); product(w, r); layout(w, r)
    bad = {x: [i for i in r.items if i['rule'] == x] for x in NAMES}
    for x, full in NAMES.items():
        lv = {i['level'] for i in bad[x]}; print(f"{'FAIL' if 'FAIL' in lv else 'BLOCKED' if lv else 'pass' if r.checked[x] else 'n/a':8}{full:30}{r.checked[x]:4} checks")
    for i in r.items: print(f"  {i['level']} {i['rule']} [{i['where']}] {i['message']}")
    if '--json' in sys.argv: Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps({'production': w['production'], 'checks': r.checked, 'names': NAMES, 'items': r.items}, indent=1))
    lv = {i['level'] for i in r.items}; sys.exit(1 if 'FAIL' in lv else 2 if lv else 0)


if __name__ == '__main__': main()
