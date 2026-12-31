#!/usr/bin/env python3
"""Regression tests for tools/validate_world.py. A good story must pass, and each planted mistake must fail its own rule.
Usage: python3 validation-engine/tests/run_tests.py"""
import copy, json, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
T = Path(__file__).resolve().parent; TOOL = T.parent.parent / 'tools/validate_world.py'
GOOD = json.loads((T / 'good-choice.json').read_text())
one, two = (lambda w: w['scenarios']['first']['beats']), (lambda w: w['scenarios']['second']['beats'])
pick = lambda w: two(w)[4]['interactions'][0]
CASES = {   # name: (rule that must fail, how to break the good story)
    'points at the other option': ('S1', lambda w: pick(w).update(points_at='red_mug')),
    'footage shows the hand on the other option': ('S1', lambda w: pick(w).update(observed={'points_at': 'red_mug'})),
    'says one thing, takes another': ('S1', lambda w: pick(w).update(dialogue='Red.')),
    'receives the wrong object': ('S1', lambda w: pick(w).update(received='red_mug')),
    'does something other than intended': ('S1', lambda w: pick(w).update(actual_action='drop it')),
    'promised result never happens': ('S1', lambda w: pick(w).update(result=['red_mug @ guest.hand_R'])),
    'hand-over nobody chose': ('S1', lambda w: two(w)[4].update(interactions=[])),
    'another option lies in the way': ('G1', lambda w: pick(w)['staging'].update(between_hand_and_target=['red_mug'])),
    'options too close together': ('G1', lambda w: pick(w)['staging'].update(options_apart=False)),
    'frustration fades before the peak': ('E1', lambda w: one(w)[1]['feeling']['host'].update(intensity=5)),
    'line with no delivery note': ('E1', lambda w: one(w)[0]['lines'][0].update(delivery='')),
    'calm too early': ('E1', lambda w: (two(w)[2]['feeling']['host'].update(intensity=3), two(w)[3]['feeling']['host'].update(intensity=2))),
    'panels play at the same time': ('Q1', lambda w: w['playback']['segments'][0].update(t=[0, 9])),
    'line heard while its panel is frozen': ('Q1', lambda w: one(w)[1]['lines'][0].update(t=[6.1, 6.4])),
    'product shown before it is used': ('R10', lambda w: w['product']['sequence'].update(offer='B1')),
    'words missing from the brand kit': ('R11', lambda w: w['product'].update(brand_kit='brand-kits/parents-are-pals')),
    'versions start differently': ('R9', lambda w: w['scenarios']['second']['initial']['objects'].update(red_mug='host.hand_R')),
    'fork from the wrong state': ('R9', lambda w: (w['parallel'].update(fork_after='B1'), w['scenarios']['second']['initial']['characters']['guest'].update(posture='sitting'))),
    'putting something on too fast': ('R3', lambda w: (w['objects']['blue_mug'].update(slot='hat'), two(w)[4].update(t=[15, 17]), two(w)[4]['actions'].append(dict(who='guest', do='put_on', object='blue_mug', why='tries it on', cause='B7')))),
}


def run(w):
    with tempfile.TemporaryDirectory() as d:
        f, out = Path(d) / 'w.json', Path(d) / 'r.json'; f.write_text(json.dumps(w))
        p = subprocess.run([sys.executable, str(TOOL), str(f), '--json', str(out)], capture_output=True, text=True)
        return p, (json.loads(out.read_text())['items'] if out.exists() else [])


def check(item):
    name, (rule, brk) = item
    w = copy.deepcopy(GOOD); brk(w); p, items = run(w)
    return name, any(i['rule'] == rule and i['level'] == 'FAIL' for i in items), f'{rule} did not fail. {p.stderr[-300:]}'


def main():
    res = []
    p, items = run(GOOD); res.append(('good story passes', p.returncode == 0, f'{items} {p.stderr[-300:]}'))
    p, _ = run(json.loads((T / 'known-bad.json').read_text())); res.append(('rejected video still fails', p.returncode == 1, p.stderr[-300:]))
    with ThreadPoolExecutor(4) as ex: res += ex.map(check, CASES.items())
    for n, ok, msg in res: print('pass' if ok else 'FAIL', n, '' if ok else '-> ' + msg)
    print(f'{sum(r[1] for r in res)}/{len(res)} passed'); sys.exit(not all(r[1] for r in res))


if __name__ == '__main__': main()
