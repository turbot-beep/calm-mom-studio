#!/usr/bin/env python3
"""World model: decide what a clip needs checked, check it, remember it, and compare finished footage with the plan.
  check WORLD [--clip ID] [--stage script|storyboard|prompt] [--full]   results; exit 0 pass, 1 fail, 2 blocked or open questions
  ask WORLD [--clip ID]                 the open questions, as one small JSON packet for a judge (a small model is enough)
  answer WORLD CLIP '{"id": "ok"}'      store the judge's answers
  inspect WORLD CLIP                    which moments of the finished clip to look at, and what to look for
  observe WORLD CLIP SEEN.json          compare what the frames show with the plan, and name the cheapest fix
  learn ERROR.json                      add a production error to the shared log
The rules live in validation-engine/ and world-model/. Hard rules are code and cost no tokens."""
import argparse, copy, hashlib, json, re, sys, time
from pathlib import Path
import yaml
sys.path.insert(0, str(Path(__file__).resolve().parent))
import validate_world as vw

ROOT = Path(__file__).resolve().parent.parent; WM = ROOT / 'world-model'
CORE, REFS = (yaml.safe_load((WM / f).read_text()) for f in ('core-rules.yaml', 'references.yaml'))
MODULE = {}                                    # reasoning modules, read only when a clip needs them
HANDLE = ('pick_up', 'put_down', 'transfer', 'put_on', 'take_off')
sha = lambda x: hashlib.sha256((x if isinstance(x, str) else json.dumps(x, sort_keys=True, default=str)).encode()).hexdigest()[:20]


def module(n):
    if n not in MODULE: MODULE[n] = yaml.safe_load((WM / 'reasoning' / f'{n}.yaml').read_text())
    return MODULE[n]


def rules_version(mods):
    """Changes when a loaded module, the rule file it points to, or the code changes."""
    fs = {WM / 'core-rules.yaml', WM / 'references.yaml', Path(__file__), Path(vw.__file__)}
    for m in mods:
        f = WM / 'reasoning' / f'{m}.yaml'; fs.add(f)
        if module(m).get('defined_in'): fs.add((f.parent / module(m)['defined_in']).resolve())
    return sha(''.join(f.read_text() for f in sorted(fs)))


class Store:
    """What is remembered about a production, next to its file: states per beat, answers, and what the footage showed."""
    def __init__(s, world): p = Path(world).resolve(); s.dir = p.parent / '.world-model' / p.stem
    def read(s, n): f = s.dir / f'{n}.json'; return json.loads(f.read_text()) if f.exists() else {}
    def write(s, n, d): s.dir.mkdir(parents=True, exist_ok=True); (s.dir / f'{n}.json').write_text(json.dumps(d, indent=1))


def finding(rule, where, what):
    names = {**vw.NAMES}; why = ''
    for y in (vw.PHY, vw.BEH, vw.PRO, vw.SEM, vw.GES, vw.EMO, vw.SEQ, vw.VIEW, REFS): why = why or y['rules'].get(names.get(rule, ''), {}).get('text', '')
    for m in CORE['routes']:
        for k, v in module(m).get('rules', {}).items() if m in MODULE else (): why = why or (v if k.startswith(rule + '_') else '')
    if rule == 'F1': why = REFS['rules']['F1_reference_isolation']['text']
    return dict(rule=rule, where=where, what=what, why=why.split('. ')[0] or 'It would waste a paid render.', fix=CORE['advice'].get(rule, ''))


def follow(w):
    """Walk every story once more to track knowledge, repeats and triggers. Returns facts per beat: known, log, findings, questions."""
    out, ends, h, p = {}, {}, w.get('handoff') or {}, w.get('parallel') or {}
    order = sorted(w['scenarios'], key=lambda n: n != h.get('from'))
    for n in order:
        sc = w['scenarios'][n]; ini = sc['initial']['characters']; knows, log, prev, seen = {c: set(v.get('knows', [])) for c, v in ini.items()}, [], {c: v['intensity'] for c, v in ini.items()}, ['initial']
        src = ends.get('end:' + h['from']) if h.get('to') == n else ends.get(p['fork_after']) if p.get('fork_after') and p['scenarios'][1] == n else None
        for c, k in (src or {}).items(): knows[c] |= k                # what people learned survives the cut
        for i, b in enumerate(sc['beats']):
            seen.append(b['id']); hits, asks, before, st = [], [], {c: set(k) for c, k in knows.items()}, copy.deepcopy(b['before']); recent = [x[:2] + (round(b['t'][0] - x[2], 2),) for x in log]
            learned = set()
            for a in b['actions']:
                for need in a.get('needs', []):
                    m = re.fullmatch(r'(\w+) knows (\w+)', need)
                    try: ok = m[2] in knows.get(m[1], ()) if m else vw.truth(need, st)
                    except (KeyError, ValueError, AttributeError): ok = False
                    if not ok: hits.append(('C1', b['id'], f"{a['who']} {a.get('verb', a['do'])}: '{need}' is not true yet"))
                key = (a['who'], f"{a.get('verb') or a['do']} {a.get('object', '')}".strip()); new = set(a.get('learns', [])) - knows[a['who']]
                if a.get('verb') or a['do'] == 'reference_product':
                    last = next((x for x in reversed(log) if x[:2] == key), None)
                    if last and not a.get('new_reason') and not new and b['t'][0] - last[2] < module('temporal')['fresh_after_seconds']:
                        q = module('temporal')['again']; asks.append((f"{q['id']}_{b['id']}", q['text'].format(who=key[0], what=key[1], gap=round(b['t'][0] - last[2], 1))))
                    log.append((*key, b['t'][1]))
                knows[a['who']] |= new; learned |= new; vw.act(w, st, a, b, vw.Report())
            near = [b] + ([sc['beats'][i - 1]] if i else [])
            for c, f in b.get('feeling', {}).items():
                d = f['intensity'] - prev.get(c, f['intensity']); prev[c] = f['intensity']; because = f.get('because')
                if because: hits += [] if because in seen else [('M1', b['id'], f"{c}'s change is blamed on '{because}', which has not happened")]
                elif abs(d) >= module('emotional')['min_change']:
                    acts = [a for x in near for a in x['actions']]
                    strong = any(x.get('lines') for x in near) or learned or any(a['do'] in ('reference_product', *HANDLE, 'set_fixture') for a in acts)
                    if not strong and not any(a['who'] != c for a in acts): hits.append(('M1', b['id'], f"{c} goes {d:+d} in intensity, and nothing happened to cause it"))
                    elif not strong: asks.append((f"trigger_{b['id']}_{c}", f"{c} goes {d:+d} in {b['id']}. What in the picture causes it?"))
            real = lambda s: (s['objects'], s.get('fixtures'), {c: (v['zone'], v['posture'], v['worn'], v['intensity']) for c, v in s['characters'].items()})
            if not (b.get('lines') or learned or b.get('interactions') or any(a['do'] == 'reference_product' for a in b['actions']) or real(b['before']) != real(b['end'])):
                q = module('narrative')['empty']; asks.append((f"{q['id']}_{b['id']}", q['text'].format(beat=b['id'])))
            hits += sounds(w, b); ends[b['id']] = {c: set(k) for c, k in knows.items()}
            out[b['id']] = dict(scenario=n, start=before, known=ends[b['id']], recent=recent, hits=hits, asks=asks)
        ends['end:' + n] = {c: set(k) for c, k in knows.items()}
    return out


def expected_sounds(w, b):
    A = module('sensory')['audible']; acts = b['actions']
    return sorted({a['do'] for a in acts if a['do'] in A} | {c for a in acts if a.get('object') and (c := w['objects'].get(a['object'], {}).get('class')) in A})


def sounds(w, b):
    c = w.get('clips', {}).get(b['clip'], {}); have = {s.get('of') for s in b.get('sounds', [])}; out = []; A = module('sensory')['audible']
    if not (c.get('existing_footage') or c.get('params', {}).get('generate_audio')):
        out += [('H1', b['id'], f'nobody will hear {A[k]} ({k})') for k in expected_sounds(w, b) if k not in have]
    for s in b.get('sounds', []):
        src = s.get('source')
        if s['kind'] == 'design' or s.get('offscreen'): continue
        here = src in b['end']['characters'] and src not in b.get('offscreen', []) or src in w.get('fixtures', {}) or src in b['end']['objects']
        if not here: out.append(('H2', b['id'], f"\"{s['what']}\" has no source in the scene ({src})"))
    return out


def plain(prompt): return ' '.join(s for s in re.split(r'(?<=[.!?;])\s+', prompt.lower()) if not re.match(r'(no|not|never|nothing)\b', s))   # a ban is not a request


def isolation(w, cid, c):
    """F1: every file sent to the model is registered, in the right medium, and gives only what it is meant to give."""
    R, med, out = w.get('references', {}), w.get('medium'), []; bad = lambda m: out.append(('F1', cid, m)); listed = c.get('references', [])
    for k in listed:
        if k not in R: bad(f"reference '{k}' is not registered")
    for m in c.get('params', {}).get('medias', []):
        k = next((k for k in listed if R.get(k, {}).get('media_id') == m['value']), None)
        if not k: bad(f"a file sent to the model ({m.get('role')}) is not one of this clip's registered references"); continue
        r = R[k]
        if med and r['medium'] != med: bad(f"'{k}' is {r['medium']}, and sending it would change the look of {med} footage")
        if not set(r['gives']) & set(REFS['sendable']): bad(f"'{k}' only gives {', '.join(r['gives'])}: describe that in words and do not send the file")
        if r['status'] != 'approved': bad(f"'{k}' is not approved")
    txt = plain(c.get('prompt', ''))
    for k in listed:
        if (t := R.get(k, {}).get('title')) and t.lower() in txt: bad(f"the prompt names '{t}', which invites its whole look")
    for m, words in REFS['medium_words'].items() if med else ():
        hit = [x for x in words if re.search(r'\b' + re.escape(x) + r'\b', txt)]
        if m != med and hit: bad(f"the prompt asks for {hit[0]} in {med} footage")
    return out


def features(w, cid, c, beats, facts):
    acts = [a for b in beats for a in b['actions']]; people = {a['who'] for a in acts}; f = {'action'} if acts else set()
    has = lambda name, cond: f.add(name) if cond else None
    has('people', people); has('handles_object', any(a['do'] in HANDLE for a in acts)); has('movement', any(a['do'] == 'move' for a in acts)); has('door', any(a['do'] == 'set_fixture' for a in acts))
    has('footwear', any(w['objects'].get(a.get('object'), {}).get('class') == 'footwear' for a in acts)); has('dialogue', any(b.get('lines') for b in beats)); has('choice', any(b.get('interactions') for b in beats))
    has('dialogue_between_people', 'dialogue' in f and len(people) > 1); has('product', any(a['do'] == 'reference_product' for a in acts) or c.get('shows_product')); has('first_person', c.get('viewpoint')); has('sound', any(b.get('sounds') for b in beats))
    has('repeats', any(k.startswith('again') for b in beats for k, _ in facts[b['id']]['asks'])); has('knowledge', any(a.get('needs') or a.get('learns') for a in acts)); has('references', c.get('references') or c.get('params', {}).get('medias'))
    has('emotion_change', any(v['intensity'] != b['before']['characters'][k]['intensity'] for b in beats for k, v in b.get('feeling', {}).items()))
    return f


def differs(w, plan, seen):
    """Differences between the planned end of a beat and what the frames show. Pairs are named object by object."""
    out = [('content_wrong', f'{o} is at {plan["objects"].get(o)}', f'{o} is at {l}') for o, l in seen.get('objects', {}).items() if plan['objects'].get(o) != l]
    out += [('content_wrong', f"{c}'s {k} is {plan['characters'][c].get(k)}", f'{v}') for c, d in seen.get('characters', {}).items() for k, v in d.items() if plan['characters'][c].get(k) != v]
    return out


def check(path, only=None, stage='prompt', w=None):
    """Validate a production. Returns {clip: result}, plus 'production' for faults that belong to no single clip."""
    raw = w or json.loads(Path(path).read_text()); w = copy.deepcopy(raw)
    if stage != 'prompt': w.pop('clips', None); w = {k: v for k, v in w.items() if stage == 'storyboard' or k not in ('handoff', 'playback')}
    keep = CORE['stages'][stage]; store = Store(path); told, watched = store.read('answers'), store.read('observed'); rep = vw.validate(w); facts = follow(w)
    beats = [b for sc in w['scenarios'].values() for b in sc['beats']]; clips, clip_of = list(dict.fromkeys(b['clip'] for b in beats)), {b['id']: b['clip'] for b in beats}; res, states, per = {}, [], {c: [] for c in [*clips, 'production']}
    for i in rep.items:
        first = str(i['where']).split()[0].split('/')[0]; own = {first} & set(clips); by_beat = {clip_of[first]} if first in clip_of else set()
        if keep != 'all' and i['rule'] not in keep: continue
        for c in (own if i['rule'] == 'P1' else own | by_beat) or {'production'}: per[c].append((i['level'], i['rule'], i['where'], i['message']))
    shown = {'cover': 'shows_cover', 'referenced_page': 'shows_page', 'destination_url': 'shows_link'}
    for n, sc in w['scenarios'].items():
        for cid in dict.fromkeys(b['clip'] for b in sc['beats']):
            mine = [b for b in sc['beats'] if b['clip'] == cid]; c = w.get('clips', {}).get(cid, {}); found = [('FAIL', *h) if h[0] not in ('H1', 'H2') else ('WARN', *h) for b in mine for h in facts[b['id']]['hits']]
            feats = features(w, cid, c, mine, facts); i0 = sc['beats'].index(mine[0]); last = sc['beats'][i0 - 1] if i0 else None; seen = watched.get(last['clip'], {}).get('beats', {}).get(last['id'], {}) if last else {}
            if seen: feats.add('previous_clip_observed'); found += [('FAIL', 'K1', mine[0]['id'], f'the footage of {last["clip"]} ends differently: planned {a}, seen {b}') for _, a, b in differs(w, last['end'], seen)]
            if stage == 'prompt': found += [('FAIL', *h) for h in isolation(w, cid, c)]
            uses_product = 'product' in feats
            found += [x for x in per[cid]] + [('BLOCKED', 'R11', cid, x[3]) for x in per['production'] if x[0] == 'BLOCKED' and (c.get(shown.get(x[2], '')) or uses_product and x[2] == 'referenced_page')]
            found = [f for f in found if keep == 'all' or f[1] in keep]; mods = [m for m, r in CORE['routes'].items() if set(r['when']) & feats]; done = bool(c.get('existing_footage'))
            asks = [] if done else [(k, t) for b in mine for k, t in facts[b['id']]['asks']] + [(q['id'], q['text']) for m in mods for q in module(m).get('ask', []) if q.get('only_if') is None or q['only_if'] in feats]
            t0 = mine[0]['t'][0]; bare = lambda b: {k: v for k, v in b.items() if k not in ('before', 'end')} | {'t': [round(x - t0, 2) for x in b['t']], 'lines': [{**l, 't': [round(x - t0, 2) for x in l['t']]} for l in b.get('lines', [])]}
            key = sha([[bare(b) for b in mine], mine[0]['before'], {k: sorted(v) for k, v in facts[mine[0]['id']]['start'].items()}, facts[mine[0]['id']]['recent'], c, w['objects'], w['characters'], w.get('fixtures'), w['zones'], w.get('medium'),
                       [w.get('references', {}).get(r) for r in c.get('references', [])], w['product'] if uses_product else None, seen, stage, rules_version(mods)])
            mem = told.get(cid, {}); ans = mem.get('answers', {}) if mem.get('key') == key else {}
            found += [('FAIL', 'J1', cid, f"{k}: {v[4:].strip()}") for k, v in ans.items() if v.startswith('fix:')]; left = [k for k, _ in asks if not re.match(r'ok|fix:', ans.get(k, ''))]
            crit = [finding(r, a, m) for l, r, a, m in found if l == 'FAIL']; blocked = [finding(r, a, m) for l, r, a, m in found if l == 'BLOCKED']
            status = 'FAIL' if crit else 'BLOCKED' if blocked else 'REVIEW' if left else 'PASS'
            res[cid] = dict(scene_id=cid, status=status, critical_errors=crit, warnings=blocked + [finding(r, a, m) for l, r, a, m in found if l == 'WARN'], open_questions=left, modules_loaded=mods,
                            generation_allowed=status == 'PASS' and not done, authorization_required=not done, cached=bool(ans) and not left, approved_footage=done)
            res[cid]['_'] = dict(key=key, asks=asks, beats=mine, feats=feats, facts=facts, answers=ans, clip=c)
            for b in mine:
                view = lambda s: dict(characters={k: {**{q: v.get(q) for q in ('zone', 'posture', 'emotion', 'intensity', 'worn')}, 'goal': w['characters'][k].get('goal'), 'knows': sorted(facts[b['id']]['known'][k])} for k, v in s['characters'].items()}, objects=s['objects'], fixtures=s.get('fixtures', {}))
                states.append(dict(scene_id=n, clip=cid, beat=b['id'], time=b['t'], planned=view(b['end']), completed=[f"{a['who']} {a.get('verb', a['do'])} {a.get('object', '')}".strip() for a in b['actions']], **({'observed': o} if (o := watched.get(cid, {}).get('beats', {}).get(b['id'])) else {})))
    glob = [finding(r, a, m) for l, r, a, m in per['production'] if l == 'FAIL' and (keep == 'all' or r in keep)]
    if glob:
        res['production'] = dict(scene_id='production', status='FAIL', critical_errors=glob, warnings=[], open_questions=[], modules_loaded=[], generation_allowed=False, authorization_required=False, cached=False, approved_footage=False, _=None)
        for r in res.values(): r['generation_allowed'] = False
    if path and stage == 'prompt': store.write('states', states)
    return {k: v for k, v in res.items() if not only or k in (only, 'production')}


public = lambda r: {k: v for k, v in r.items() if k != '_' and v not in ([], False) or k in ('critical_errors', 'warnings', 'generation_allowed', 'authorization_required')}


def packet(w, res):
    """Everything a judge needs about the open questions, and nothing else. Characters, objects and places go by id."""
    out = {}
    for cid, r in res.items():
        d = r['_']
        if not r['open_questions'] or r['critical_errors']: continue    # fix hard errors first: judging a broken scene wastes tokens
        k0 = d['facts'][d['beats'][0]['id']]['start']; pre = d['beats'][0]['before']['characters']
        u = {k: v for k, v in d['answers'].items() if v.startswith('unsure')}
        out[cid] = dict(cast={c: {x: y for x, y in dict(wants=w['characters'][c].get('goal'), knows=sorted(k0[c]) or None, feels=f"{v['emotion']} {v['intensity']}", at=v['zone']).items() if y} for c, v in pre.items() if any(a['who'] == c for b in d['beats'] for a in b['actions'])},
            beats=[dict(id=b['id'], s=round(b['t'][1] - b['t'][0], 1), does=[' '.join(str(x) for x in (a['who'], a.get('verb', a['do']), a.get('object') or a.get('fixture'), a.get('to')) if x) + ': ' + a['why'] for a in b['actions']], **({'shows': b['cues']} if b.get('cues') else {}), **({'says': [l['text'] + (f" ({l['delivery']})" if l.get('delivery') else '') for l in b['lines']]} if b.get('lines') else {}), feels={c: f"{f['emotion']} {f['intensity']}" for c, f in b.get('feeling', {}).items()}) for b in d['beats']],
            ask={k: t for k, t in d['asks'] if k in r['open_questions'] and (not u or k in u)}, **({'unsure': u} if u else {}))
    return out


def clip_times(c, mine):
    """Story time -> second in the clip file, through trims and cuts."""
    uses, t0 = c.get('uses') or [[c.get('trim_start', 0), 1e9]], mine[0]['t'][0]
    def at(t):
        left = t - t0
        for a, b in uses:
            if left <= b - a + 1e-6: return round(a + left, 2)
            left -= b - a
        return round(uses[-1][1], 2)
    return at


def inspect(w, r):
    d = r['_']; mine, at = d['beats'], clip_times(d['clip'], d['beats']); end = mine[-1]['t'][1]; look = {at(mine[0]['t'][0]): ['start state'], at(end - .05): ['end state']}
    for b in mine:
        if any(a['do'] in (*HANDLE, 'set_fixture') for a in b['actions']):
            for f in (.35, .65, .95): look.setdefault(at(b['t'][0] + f * (b['t'][1] - b['t'][0])), []).append(f"{b['id']}: " + ', '.join(f"{a['do']} {a.get('object', a.get('object_fixture', ''))}" for a in b['actions'] if a['do'] in (*HANDLE, 'set_fixture')))
        for l in b.get('lines', []): look.setdefault(at((l['t'][0] + l['t'][1]) / 2), []).append(f"{b['id']}: eyes, hands and mouth on \"{l['text']}\"")
        if not any(b['id'] in x for v in look.values() for x in v): look.setdefault(at(sum(b['t']) / 2), []).append(f"{b['id']}: {b['purpose']}")
    ts = sorted(look); listen = {b['id']: s for b in mine if (s := expected_sounds(w, b) + [l['text'] for l in b.get('lines', [])])}
    return dict(clip=r['scene_id'], every_frame=bool((d['clip'].get('viewpoint') or {}).get('mode') == 'true_first_person'), look_at={str(t): look[t] for t in ts}, listen_for=listen, expected_end={b['id']: dict(objects=b['end']['objects'], characters={c: dict(zone=v['zone'], posture=v['posture']) for c, v in b['end']['characters'].items()}) for b in mine},
                frames="ffmpeg -i CLIP -vf \"select='" + '+'.join(f'lt(abs(t-{t}),.021)' for t in ts) + "',scale=480:-2,tile=4x\" -fps_mode vfr -frames:v 1 look.png".replace('4x', f'4x{-(-len(ts) // 4)}'))


def observe(path, cid, seen):
    """Compare footage with the plan. Anything nobody looked at is reported as not checked, never assumed right."""
    w = json.loads(Path(path).read_text()); r = check(path, cid)[cid]; d = r['_']; mine, c, bad, skipped = d['beats'], d['clip'], [], []; at = clip_times(c, mine); length = at(mine[-1]['t'][1])
    def add(kind, where, want, got, t=None):
        if kind == 'content_wrong' and t is not None and min(abs(t - at(mine[0]['t'][0])), abs(length - t)) <= CORE['edge_seconds']: kind = 'at_clip_edge'
        way = CORE['corrections'][kind]; bad.append(dict(where=where, expected=want, seen=got, kind=kind, correction=way[0], if_that_fails=way[1:], costs_credits=way[0] == 'regenerate_scene'))
    for b in mine:
        s = seen.get('beats', {}).get(b['id'])
        if s is None: skipped.append(f"{b['id']}: nobody looked"); continue
        for k, want, got in differs(w, b['end'], s): add(k, b['id'], want, got, s.get('t'))
        skipped += [f"{b['id']}: where is {o}?" for o, l in b['end']['objects'].items() if o not in s.get('objects', {}) and any(a.get('object') == o for a in b['actions'])]
        vis = [o for o, l in b['end']['objects'].items() if not l.startswith('in:') and vw.zone_of(l, b['end'], w.get('fixtures', {})) in c.get('camera_sees', [vw.zone_of(l, b['end'], w.get('fixtures', {}))])]
        for cls, n in s.get('counts', {}).items():
            want = sum(w['objects'][o]['class'] == cls for o in vis)
            if n != want: add('content_wrong', b['id'], f'{want} of class {cls}', f'{n}', s.get('t'))
        if s.get('view') and (c.get('viewpoint') or {}).get('mode') and s['view'] != 'eyes': add('content_wrong', b['id'], "the character's own eyes", s['view'], s.get('t'))
        for i in b.get('interactions', []):
            for k in ('dialogue', 'gaze', 'points_at', 'selected', 'received'):
                grp = lambda o: w['objects'].get(o, {}).get('pair', o)
                if k in s and grp(s[k]) != grp(i.get(k)): add('content_wrong', b['id'], f'{k}: {i.get(k)}', s[k], s.get('t'))
                elif k in ('points_at', 'dialogue') and k not in s and i.get(k): skipped.append(f"{b['id']}: {k}?")
        need = expected_sounds(w, b)
        if need and 'sounds' not in s: skipped.append(f"{b['id']}: sound of {', '.join(need)}?")
        for k in need:
            if 'sounds' in s and k not in s['sounds']: add('sound_missing', b['id'], module('sensory')['audible'][k], 'silence')
        if abs(s.get('sync_error_s', 0)) > module('sensory')['max_sync_error_s']: add('sound_off_sync', b['id'], 'sound on the action', f"{s['sync_error_s']} s off")
    for x in seen.get('defects', []): add(x['kind'], x.get('where', cid), x.get('expected', 'as planned'), x['seen'], x.get('t'))
    store = Store(path); allseen = store.read('observed'); allseen[cid] = {**seen, 'at': time.time()}; store.write('observed', allseen); check(path)     # refreshes the saved states
    return dict(clip=cid, status='FAIL' if bad else 'INCOMPLETE' if skipped else 'PASS', defects=bad, not_checked=skipped, looked_at=seen.get('looked_at', 'not stated'))


def learn(e):
    """Add an error to the shared log. Without evidence it stays a hypothesis, whatever scope was asked for."""
    f = ROOT / 'validation-engine/known-generation-errors.json'; d = json.loads(f.read_text()); need = ['type', 'seen', 'applies_when', 'likely_cause', 'correction', 'prevention', 'rule', 'category', 'scope']
    if miss := [k for k in need if not e.get(k)]: raise SystemExit(f'missing: {miss}')
    if e['scope'] not in CORE['scopes']: raise SystemExit(f"scope must be one of {CORE['scopes']}")
    same = [x['id'] for x in d['errors'] if x['type'].lower() == e['type'].lower() or x['rule'] == e['rule'] and len(set(x['applies_when']) & set(e['applies_when'])) >= 2]
    if same and not e.pop('really_new', False): raise SystemExit(f'looks like {same}: widen that entry, or set "really_new": true')
    e.setdefault('correction_confirmed_on_footage', False); wanted = e['scope']
    if not e.get('evidence') and wanted in ('universal', 'behavioral', 'model'): e['scope'] = 'hypothesis'
    e = dict(id=f"E{max(int(x['id'][1:]) for x in d['errors']) + 1:03}", **{k: v for k, v in e.items() if k != 'id'}); d['errors'].append(e); f.write_text(json.dumps(d, indent=1, ensure_ascii=False) + '\n')
    return dict(id=e['id'], scope=e['scope'], note='' if e['scope'] == wanted else f'kept as a hypothesis until there is evidence that it is {wanted}')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('cmd', choices=['check', 'ask', 'answer', 'inspect', 'observe', 'learn']); p.add_argument('file'); p.add_argument('rest', nargs='*'); p.add_argument('--clip'); p.add_argument('--stage', default='prompt', choices=list(CORE['stages'])); p.add_argument('--full', action='store_true'); a = p.parse_args(); show = lambda x: print(json.dumps(x, ensure_ascii=False))
    if a.cmd == 'learn': return show(learn(json.loads(Path(a.file).read_text())))
    w = json.loads(Path(a.file).read_text())
    if a.cmd == 'observe': r = observe(a.file, a.rest[0], json.loads(Path(a.rest[1]).read_text())); show(r); sys.exit({'PASS': 0, 'FAIL': 1}.get(r['status'], 2))
    if a.cmd == 'inspect': return show(inspect(w, check(a.file, a.rest[0])[a.rest[0]]))
    res = check(a.file, a.clip, a.stage)
    if a.cmd == 'answer':
        cid, new = a.rest[0], json.loads(a.rest[1]); r = res[cid]; extra = set(new) - {k for k, _ in r['_']['asks']}
        if extra or any(not re.match(r'(ok$|fix: ?\S|unsure: ?\S)', v) for v in new.values()): raise SystemExit(f'each answer is "ok", "fix: ..." or "unsure: ..." to an open question; not asked: {sorted(extra)}')
        old = r['_']['answers']; new = {k: v if not v.startswith('fix:') or old.get(k, '').startswith('unsure') else 'unsure: first check says ' + v for k, v in new.items()}   # one opinion never blocks
        s = Store(a.file); all_ = s.read('answers'); all_[cid] = dict(key=r['_']['key'], answers={**r['_']['answers'], **new}); s.write('answers', all_); res = check(a.file, cid)
    if a.cmd == 'ask':
        pk = packet(w, res); deep = {c: v for c, v in pk.items() if 'unsure' in v}
        return show(dict(read='world-model/prompt-templates/' + ('judge-deep.md' if deep else 'judge.md'), clips=deep or pk) if pk else 'nothing to ask')
    good = [k for k, r in res.items() if r['status'] == 'PASS' and not r['warnings']]
    if good and not a.full: show({'pass': good, 'approved_footage': [k for k in good if res[k]['approved_footage']], 'cached': [k for k in good if res[k]['cached']]})
    for k, r in res.items():
        if a.full or k not in good: show(public(r))
    st = {r['status'] for r in res.values()}; sys.exit(1 if 'FAIL' in st else 2 if st - {'PASS'} else 0)


if __name__ == '__main__': main()
