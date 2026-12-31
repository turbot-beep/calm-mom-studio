#!/usr/bin/env python3
"""Credit gate. Nothing paid is submitted unless the clip passed its checks, a quote exists and the person approved the amount.
  ready WORLD CLIP            last checks before paying; prints the exact params to quote and submit ('still:<id>' for a still)
  status                      approved credits left, and finished clips nobody has looked at
  hook                        called by .claude/settings.json before and after paid tools, and when the person writes a message
An approval is read from the person's own message, for example "Generate for 15 credits". This tool has no command to grant one."""
import contextlib, fcntl, json, re, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import world_model as wm

LEDGER, SPEND, LIMITS = wm.ROOT / '.world-model/ledger.json', wm.CORE['spending'], json.loads((wm.WM / 'knowledge/model-limitations.json').read_text())
GO = re.compile(r"(?:(?:yes|ok|okay|approved|go ahead)[,.!: ]+)?(?:and )?(?:please )?(?:generate|render|submit|spend|approve|approved)(?: (?:it|them|this|that|the preview|the clip|the clips|the still))?(?: for| at| up to)? (\d+(?:\.\d+)?) credits?(?: please)?[.! ]*", re.I)


@contextlib.contextmanager
def ledger():
    LEDGER.parent.mkdir(exist_ok=True)
    with open(LEDGER.parent / 'lock', 'w') as k:
        fcntl.flock(k, fcntl.LOCK_EX); d = json.loads(LEDGER.read_text()) if LEDGER.exists() else {}
        for x in ('quotes', 'tickets', 'jobs', 'holds'): d.setdefault(x, {})
        yield d
        tmp = LEDGER.with_suffix('.tmp'); tmp.write_text(json.dumps(d, indent=1)); tmp.replace(LEDGER)


def target(w, name):
    """The clip or still as {prompt, params, references, ...}."""
    if not name.startswith('still:'): return w.get('clips', {}).get(name)
    s = w.get('stills', {}).get(name[6:]); return {'prompt': s} if isinstance(s, str) else s


def request(c): return {**c.get('params', {}), 'prompt': c['prompt']}


def problems(world, name):
    """Everything that stands between this clip and a paid job, except the quote and the approval."""
    w = json.loads(Path(world).read_text()); c = target(w, name); still = name.startswith('still:'); jobs = []
    if not c or not c.get('prompt'): return [f'{name} has no prompt in {Path(world).name}'], None, []
    if still: out = [m for _, _, m in wm.isolation(w, name, c)]
    else:
        r = wm.check(world, name); out = [f"{e['where']}: {e['what']}. {e['fix']}" for x in r.values() for e in x['critical_errors']]
        out += [f"{e['where']}: {e['what']}" for e in r[name]['warnings'] if e['rule'] == 'R11'] if r[name]['status'] == 'BLOCKED' else []
        if r[name]['open_questions'] and not out: out.append('open questions: ' + ', '.join(r[name]['open_questions']) + ' (world_model.py ask)')
        if r[name]['approved_footage']: out.append('approved footage already exists: use it')
    p = c.get('params', {}); lim = LIMITS['models'].get(p.get('model')); refs = [w.get('references', {}).get(k, {}) for k in c.get('references', [])]
    if not p.get('model'): out.append('params.model is missing')
    if lim and not still:
        ok = lim['accepts']; lo, hi = ok['duration']
        out += [f'{k} is not stated: {lim["why_state"]}' if k == 'resolution' else f'{k} is not stated' for k in lim['must_state'] if k not in p]
        if 'duration' in p and not (lo <= p['duration'] <= hi and p['duration'] == int(p['duration'])): out.append(f"{p['model']} makes {lo} to {hi} whole seconds, not {p['duration']}")
        out += [f"{p['model']} has no {k} {p[k]}" for k in ('resolution', 'aspect_ratio') if k in p and p[k] not in ok[k]]
        out += [f"{p['model']} takes no '{m['role']}' file" for m in p.get('medias', []) if m['role'] not in ok['roles']]
        if p.get('resolution') not in (None, lim['preview_resolution']) and not c.get('preview_approved'): out.append(f"{p['resolution']} before the {lim['preview_resolution']} preview is approved")
    if c.get('new_look') and not any(r.get('status') == 'approved' and 'start_frame' in r.get('gives', []) for r in refs): out.append('a new look, angle or place needs an approved still first')
    if LEDGER.exists(): jobs = [j for j in json.loads(LEDGER.read_text())['jobs'].values() if j['world'] == str(Path(world).resolve()) and j['clip'] == name]
    if jobs and not still:
        if wm.Store(world).read('observed').get(name, {}).get('at', 0) < max(j['at'] for j in jobs): out.append('the last take was never looked at: world_model.py inspect, then observe')
        elif not c.get('regenerate_because'): out.append('say in `regenerate_because` why no trim, sound fix or composite can solve it')
    beats = [b for s in w['scenarios'].values() for b in s['beats'] if b['clip'] == name]
    feats = set() if still else wm.features(w, name, c, beats, wm.follow(_simulated(w)))
    return out, c, [h['text'] for h in LIMITS['habits'] if h['model'] == p.get('model') and h['status'] == 'confirmed' and set(h['when']) & feats]


def _simulated(w): wm.vw.validate(w); return w


def ready(world, name):
    bad, c, habits = problems(world, name)
    if bad: return dict(scene_id=name, generation_allowed=False, stop=bad)
    req = request(c)
    with ledger() as d: d['tickets'][wm.sha(req)] = dict(world=str(Path(world).resolve()), clip=name, at=time.time())
    return dict(scene_id=name, generation_allowed=True, authorization_required=True, watch_for=habits, params=req, next='quote exactly these params, tell the person the cost, wait for "Generate for N credits", then submit the quote_ref')


def left(d):
    a = d.get('approval')
    return 0 if not a or time.time() - a['at'] > SPEND['approval_hours'] * 3600 else a['credits'] - sum(h['credits'] for h in d['holds'].values() if h['at'] >= a['at'])


def before(tool, inp, call):
    """Returns None to let the call through to the normal permission flow, or (decision, reason)."""
    if tool in SPEND['ask_tools']: return 'ask', f'{tool} can spend credits, and its price cannot be read here. Allow it only if you know the cost.'
    if tool not in SPEND['scene_tools'] + SPEND['quoted_tools']: return
    reqs = inp.get('requests', [inp]); need, use = 0, []
    if not isinstance(reqs, list): return 'deny', 'Send the requests as text, not as a file reference: they cannot be checked otherwise.'
    with ledger() as d:
        for r in reqs:
            p = r.get('params') or {}; q = d['quotes'].get(p.get('ref')) if set(p) == {'ref'} else next((q for q in d['quotes'].values() if q['params'] == p), None)
            if not q: return 'deny', 'No quote was seen for these exact params in this repository. Get a cost estimate first (free), then submit its quote_ref.'
            if not isinstance(q['params'].get('prompt', ''), str): return 'deny', 'The prompt is a file reference, so it cannot be checked. Send it as text.'
            key = wm.sha(q['params'])
            if tool in SPEND['scene_tools']:
                t = d['tickets'].get(key)
                if not t: return 'deny', 'This prompt was not cleared. Run: python3 tools/gate.py ready WORLD CLIP, and quote exactly the params it prints.'
                if t.get('used') or key in [u[0] for u in use]: return 'deny', f"{t['clip']} was already submitted. Look at that take first (world_model.py inspect, then observe)."
                bad, c, _ = problems(t['world'], t['clip'])
                if not bad and wm.sha(request(c)) != key: bad = ['the plan changed after it was cleared']
                if bad: return 'deny', f"{t['clip']} is blocked: " + '; '.join(bad)
            need += q['credits']; use.append((key, q['credits']))
        if need > left(d) + 1e-9: return 'deny', f'This costs {need:g} credits and the person approved {left(d):g}. Tell them the cost and wait for their reply, for example "Generate for {need:g} credits".'
        d['holds'][call] = dict(credits=need, at=time.time(), keys=[k for k, _ in use])
        for k, _ in use:
            if k in d['tickets']: d['tickets'][k]['used'] = True


def after(tool, inp, out, call, failed):
    text = out if isinstance(out, str) else json.dumps(out); text = text.replace('\\"', '"')
    if tool.startswith('estimate_'):
        ref, cost = re.search(r'"quote_ref"\s*:\s*"([^"]+)"', text), re.search(r'"credits_exact"\s*:\s*([\d.]+)', text) or re.search(r'"credits"\s*:\s*([\d.]+)', text)
        if ref and cost:
            with ledger() as d: d['quotes'][ref[1]] = dict(params=inp.get('params', {}), credits=float(cost[1]), at=time.time())
        return
    with ledger() as d:
        h = d['holds'].get(call); ids = re.findall(r'"job_id"\s*:\s*"([^"]+)"', text)
        if not h: return
        if failed:                                                   # nothing was submitted: give the credits and the ticket back
            del d['holds'][call]
            for k in h['keys']: d['tickets'].get(k, {}).pop('used', None)
            return
        mine = [(k, d['tickets'][k]) for k in h['keys'] if k in d['tickets']]
        for i, j in enumerate(ids if mine else []): k, t = mine[min(i, len(mine) - 1)]; d['jobs'][j] = dict(world=t['world'], clip=t['clip'], at=time.time())
        clips = [t for _, t in mine if not t['clip'].startswith('still:')]
        if clips: return 'Before calling this clip finished, look at the real footage: ' + '; '.join(f"python3 tools/world_model.py inspect {t['world']} {t['clip']}" for t in clips) + '. Then record it with observe.'


def approval(text):
    if len(text) > 200 or '?' in text or '<' in text: return
    hits = [m for line in re.split(r'\n|(?<=[.!]) ', text) if (m := GO.fullmatch(line.strip()))]
    if len(hits) == 1:
        with ledger() as d: d['approval'] = dict(credits=float(hits[0][1]), at=time.time(), words=text.strip())


def hook():
    e = json.load(sys.stdin); ev = e['hook_event_name']; tool = e.get('tool_name', '').split('__')[-1]; say = lambda **k: print(json.dumps({'hookSpecificOutput': {'hookEventName': ev, **k}}))
    if ev == 'UserPromptSubmit': return approval(e.get('prompt', ''))
    if ev == 'PreToolUse':
        if r := before(tool, e.get('tool_input', {}), e.get('tool_use_id', '')): say(permissionDecision=r[0], permissionDecisionReason=r[1])
    elif note := after(tool, e.get('tool_input', {}), e.get('tool_response', e.get('error', '')), e.get('tool_use_id', ''), ev == 'PostToolUseFailure'): say(additionalContext=note)


def main():
    a = sys.argv[1:]
    if a[:1] == ['hook']: return hook()
    if a[:1] == ['ready'] and len(a) == 3: r = ready(a[1], a[2]); print(json.dumps(r, ensure_ascii=False)); sys.exit(0 if r['generation_allowed'] else 1)
    if a[:1] == ['status']:
        with ledger() as d: print(json.dumps(dict(credits_approved_and_left=left(d), not_looked_at=[dict(clip=j['clip'], job=k) for k, j in d['jobs'].items() if not j['clip'].startswith('still:') and wm.Store(j['world']).read('observed').get(j['clip'], {}).get('at', 0) < j['at']])))
        return
    raise SystemExit(__doc__)


if __name__ == '__main__': main()
