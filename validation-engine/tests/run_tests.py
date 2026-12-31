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


def pov():
    """The good story with a first-person opening: the host puts the menu away, reaches for the blue mug, then the first scene begins."""
    w = copy.deepcopy(GOOD); first = w['scenarios']['first']
    w['objects']['bag'] = dict(look='tan bag', color='tan', size='large', owner='host', color_word='tan', **{'class': 'bag'})
    for sc in w['scenarios'].values():
        for objs in [sc['initial']['objects']] + [b['after']['objects'] for b in sc['beats']]: objs['bag'] = 'host.shoulder_L'
    for c in w['clips'].values(): c['prompt'] += ' A tan bag.'
    start = copy.deepcopy(first['initial']); start['characters']['host']['intensity'] = 5
    w['objects']['card'] = dict(look='white card', color='white', size='palm', owner='host', color_word='card', **{'class': 'card'})
    for sc in w['scenarios'].values():
        for objs in [sc['initial']['objects']] + [b['after']['objects'] for b in sc['beats']]: objs['card'] = 'in:bag'
    start['objects']['card'] = 'host.hand_R'
    beat = lambda id, t, act, card, hand, focus: dict(id=id, clip='P', t=t, purpose='test', offscreen=['guest'], actions=[act], cues={'host': ['quick breath', 'fast look']}, feeling={'host': dict(emotion='x', intensity=6)},
        after=dict(characters={'host': {'zone': 'counter'}}, objects={**start['objects'], 'card': card}, fixtures={}), hands=dict(hand_L=None, hand_R=hand), focus=focus)
    w['scenarios']['opening'] = dict(initial=start, beats=[
        beat('P1', [-3, -1.5], dict(who='host', do='put_down', object='card', to='in:bag', why='needs a free hand', cause='initial'), 'in:bag', None, ['bag']),
        beat('P2', [-1.5, 0], dict(who='host', do='gesture', hand='hand_R', object='blue_mug', why='reaches for the mug', cause='P1'), 'in:bag', None, ['blue_mug'])])
    w['clips']['P'] = dict(seconds=3, camera_sees=['counter'], viewpoint=dict(of='host', wardrobe_words=['grey sleeve']), prompt='First-person view at eye level. Their face is never visible. Grey sleeve, tan bag, a card, a blue mug and a red mug. No text.')
    first['beats'][0]['actions'][0].update(hand='hand_R', object='blue_mug')
    w['handoff'] = {'from': 'opening', 'to': 'first', 'match': dict(who='host', hand='hand_R', object='blue_mug')}
    return w


opening = lambda w: w['scenarios']['opening']['beats']
POV_CASES = {   # every one must fail V1
    'prompt forgets the viewpoint': lambda w: w['clips']['P'].update(prompt=w['clips']['P']['prompt'].replace('First-person', 'Wide')),
    'sleeve missing from the prompt': lambda w: w['clips']['P'].update(prompt=w['clips']['P']['prompt'].replace('Grey sleeve', 'Arm')),
    'hand said to be full is empty': lambda w: opening(w)[0]['hands'].update(hand_R='card'),
    'looks at something inside a bag': lambda w: opening(w)[1].update(focus=['card']),
    'shots get longer': lambda w: (opening(w)[0].update(t=[-3, -2]), opening(w)[1].update(t=[-2, 0])),
    'object jumps at the cut': lambda w: w['scenarios']['first']['initial']['objects'].update(card='host.hand_L'),
    'next scene uses the other hand': lambda w: w['scenarios']['first']['beats'][0]['actions'][0].update(hand='hand_L'),
}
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
    w = pov() if rule == 'V1' else copy.deepcopy(GOOD); brk(w); p, items = run(w)
    return name, any(i['rule'] == rule and i['level'] == 'FAIL' for i in items), f'{rule} did not fail. {p.stderr[-300:]}'


def main():
    res = []
    p, items = run(GOOD); res.append(('good story passes', p.returncode == 0, f'{items} {p.stderr[-300:]}'))
    p, items = run(pov()); res.append(('good first-person opening passes', p.returncode == 0, f'{items} {p.stderr[-300:]}'))
    p, _ = run(json.loads((T / 'known-bad.json').read_text())); res.append(('rejected video still fails', p.returncode == 1, p.stderr[-300:]))
    with ThreadPoolExecutor(4) as ex: res += ex.map(check, [*CASES.items(), *((n, ('V1', f)) for n, f in POV_CASES.items())])
    for n, ok, msg in res: print('pass' if ok else 'FAIL', n, '' if ok else '-> ' + msg)
    print(f'{sum(r[1] for r in res)}/{len(res)} passed'); sys.exit(not all(r[1] for r in res))


if __name__ == '__main__': main()
