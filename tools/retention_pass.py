#!/usr/bin/env python3
"""Retention edit pass (owner standard, Dec 2026): something changes on screen every 1-2 seconds.

  python3 tools/retention_pass.py --plan examples/<slug>/plan.json [--max-gap 1.8] [--out P]

Modelled on the owner's reference shorts: one-word kinetic captions with big gradient keyword pops, snap
punch-ins / punch-outs and slow pushes between cuts, whip transitions on location changes. The pass is
deterministic and only adds edit metadata; it never changes the story, cast, lines or product art:
  * plan.caption_style = "kinetic"; 1-2 keywords per captioned line get `pop: true` on their caption word
  * shots get `reframes` (snap in / snap out / push) wherever the gap between on-screen events exceeds --max-gap
  * cuts that change location (no transition set) become a short whip with a soft swish
  * product shots keep their own animation; their captions move below the product (caption_y)
It prints and stores plan.retention = {max_gap, events, pops, reframes, whips}. Fails if a gap remains > 2.0 s.
Run it after tools/speed_plan.py (gaps are measured at the final speed) and before produce.py.
"""
import argparse, json, re, sys
from pathlib import Path
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--plan", required=True, type=Path); ap.add_argument("--out", type=Path); ap.add_argument("--max-gap", type=float, default=1.6)
ap.add_argument("--style", choices=["hard", "soft"], default="hard", help="hard (default, Dec 2026 reference): jump cuts between framings and faces every ~1.3 s; soft: eased punch-ins and pushes")
ap.add_argument("--cut-every", type=float, default=1.3, help="hard style: target seconds between jump cuts")
ap.add_argument("--visual-gap", type=float, default=2.4, help="max time without a picture change (cut, reframe, stamp, effect), captions not counted")
a = ap.parse_args(); plan = json.loads(a.plan.read_text()); G = a.max_gap; VG = a.visual_gap
STOP = set("""a an the and or but so if of to in on at for with from by as is are was were be been being it its it's this that
these those i i'm me my we our you you're your he his him she her they them their what when where why how who which not no
just than then too very can could would should will do does did don't didn't have has had there here into out up down
over about after before again more most some any all every one two same simply only even let's that's what's she'd he'd getting like instead wasn't isn't""".split())
POWER = {"meltdown": 3, "patience": 3, "overwhelmed": 3, "understood": 3, "lowered": 2, "disappointing": 2, "connection": 3,
         "battle": 3, "ready": 2, "feeling": 2, "snuggle": 2, "ending": 2, "tired": 2, "goodbye": 3, "choice": 3, "defying": 3,
         "fun": 2, "slide": 2, "cheat": 1, "calm": 3, "swaps": 3, "boundary": 3, "transitions": 3, "inside": 2, "bio": 1,
         "laundry": 2, "coffee": 2, "cracker": 2, "explanation": 2, "bedtime": 2, "exhausted": 2, "words": 2, "gears": 2}
norm = lambda s: re.sub(r"[^a-z0-9']", "", s.lower().replace("’", "'"))
words = plan.get("words", []); shots = plan["shots"]
for w in words: w.pop("pop", None)
for s0 in shots:   # idempotent: drop the transitions / swishes an earlier run of this pass added
    t0 = s0.get("transition") or {}
    if (t0.get("type"), t0.get("dur")) in (("whip", .22), ("whip", .16), ("zoom", .16)):
        s0.pop("transition"); s0["sfx"] = [x for x in s0.get("sfx", []) if not (x.get("name") == "swish" and x.get("gain") == -20 and x["at"] == 0)]
        if not s0["sfx"]: s0.pop("sfx")
pops = reframes = whips = cuts = 0; events = []
def jump_cuts(s, i, d):
    """Hard-cut coverage inside one shot: alternate framings (and faces) like a multi-camera edit."""
    ids = [x["id"] for x in s.get("actors", [])]; foc = s.get("focus") or (ids[0] if ids else None)
    talk = [x["id"] for x in s.get("actors", []) if x.get("speaking")] or ([foc] if foc else [])
    other = [x for x in ids if x not in talk[:1]]
    tight = s.get("camera") in ("close_up", "reaction", "insert", "over_shoulder", "still")
    if tight or not ids: looks = [{"z": 1.28, "dx": .06}, {"z": 1.0, "dx": -.05}, {"z": 1.42}, {"z": 1.0, "dx": .05}]
    else:
        a = talk[0] if talk else foc
        looks = [{"z": 1.5, "on": a}, {"z": 1.0, "dx": -.06}] + ([{"z": 1.55, "on": other[0]}] if other else []) + [{"z": 1.3, "on": a, "dx": .05}, {"z": 1.0, "dx": .06}]
    n = max(0, -(-d // a_cut) - 1); out = []
    if n < 1 or d / (n + 1) < .6: return out
    step = d / (n + 1); cur = 1.0
    for k in range(int(n)):
        at = round(step * (k + 1), 3)
        if at > d - .35: break
        j = (k + i) % len(looks)
        while abs(looks[j]["z"] - cur) < .2: j = (j + 1) % len(looks)   # every cut must visibly change the framing
        L = dict(looks[j]); cur = L["z"]; r = {"at": at, "kind": "cut", "z": L["z"]}
        if L.get("on"): r["on"] = L["on"]
        if L.get("dx"): r["dx"] = L["dx"]
        out.append(r); seg = min(step, d - at)
        out.append({"at": round(at + .01, 3), "kind": "push", "z": round(L["z"] + .05, 3), "duration": round(max(.2, seg - .02), 3)})
    return out
a_cut = a.cut_every
def product_events(p, d):
    k = p["kind"]
    if k == "brand": return [0, .9]
    if k == "sample_page": h = min(1.4, d * .25); return [0, h, h + 1.0]
    if k == "end_card": return [0, .35, .9, 1.2] + [1.2 + 1.5 * n for n in range(1, 20) if 1.2 + 1.5 * n < d]
    return [0]
for i, s in enumerate(shots):
    d = s["end"] - s["start"]; ev = [0.0]; vis = [0.0]
    # whip on location change
    prev = shots[i - 1] if i else None
    if prev and not s.get("transition") and prev.get("set") != s.get("set") and not s.get("product") and not prev.get("product"):
        s["transition"] = {"type": ("whip" if whips % 2 == 0 else "zoom") if a.style == "hard" else "whip", "dur": .16 if a.style == "hard" else .22}; whips += 1
        sfx = s.setdefault("sfx", [])
        if len(sfx) < 8 and not any(x["at"] < .2 for x in sfx): sfx.append({"at": 0.0, "name": "swish", "gain": -20})
    # keyword pops on this shot's caption words
    sw = [w for w in words if s["start"] <= w["start"] < s["end"]]
    if s.get("captions", True) is not False and s["line"].strip() and len(sw) >= 2:
        stamp = " ".join(x["text"] for x in s.get("texts", [])).lower()
        cand = [(POWER.get(norm(w["word"]), 0) * 3 + min(len(norm(w["word"])), 10) / 3 + (2 if norm(w["word"]) in stamp else 0), j, w)
                for j, w in enumerate(sw) if norm(w["word"]) not in STOP and len(norm(w["word"])) > 2]
        want = max(1, min(3, round(len(sw) / 5)))
        for q in range(want):   # best keyword in each part of the line, so pops are spread out
            part = [c for c in cand if q * len(sw) / want <= c[1] < (q + 1) * len(sw) / want]
            if part: _, j, w = max(part, key=lambda c: c[0]); w["pop"] = True; pops += 1; ev.append(w["start"] - s["start"])
    for x in s.get("texts", []) + s.get("effects", []): ev.append(x.get("at", 0)); vis.append(x.get("at", 0))
    if s.get("product"):
        ev += product_events(s["product"], d); s["caption_y"] = .84
    elif s.get("split"):   # split screen: fixed framing; the speaker switch, bubbles and panel effects are the changes
        for k in ("top", "bottom"):
            for x in s["split"][k].get("texts", []) + s["split"][k].get("effects", []): ev.append(x.get("at", 0)); vis.append(x.get("at", 0))
            for it in s["split"][k].get("interactions", []): ev.append(it.get("at", 0) + .6)
    elif a.style == "hard":
        rf = jump_cuts(s, i, d); s.pop("reframes", None)
        if rf: s["reframes"] = rf; c = [r["at"] for r in rf if r["kind"] == "cut"]; cuts += len(c); ev += c
    else:
        # fill gaps with reframes: punch in, punch out, slow push (alternating), never in the first .3 s (transition)
        s.pop("reframes", None); rf = []; tight = s.get("camera") in ("close_up", "reaction", "insert", "over_shoulder")
        z_in = 1.08 if tight else 1.16; pattern = ["snap_in", "push", "snap_out"] if i % 2 else ["push", "snap_in", "snap_out"]
        st = {"cur": 1.0, "n": 0}
        def fill(points, gap):
            evs = sorted(set(round(e, 3) for e in points + [r["at"] for r in rf] + [d] if 0 <= e <= d)); last = 0.0
            for e in evs:
                while e - last > gap and len(rf) < 8:
                    at = round(max(.3, last + min(gap * .75, (e - last) / 2)), 3)
                    if at >= d - .25: break
                    kind = pattern[st["n"] % 3]; st["n"] += 1; cur = st["cur"]
                    if kind == "snap_in": z = z_in if cur < 1.04 else 1.0
                    elif kind == "snap_out": z = 1.0 if cur > 1.04 else z_in
                    else: z = round(cur + .06, 3) if cur < 1.2 else 1.0
                    r = {"at": at, "z": round(z, 3), "kind": "push" if kind == "push" else "snap"}
                    if kind == "push": r["duration"] = round(min(1.6, d - at), 3)
                    rf.append(r); st["cur"] = r["z"]; last = at
                last = max(last, e)
            rf.sort(key=lambda r: r["at"])
        fill(vis, VG)      # the picture itself changes at least every VG seconds
        fill(ev, G)        # and something (picture or keyword) changes every G seconds
        if rf: s["reframes"] = rf; reframes += len(rf); ev += [r["at"] for r in rf]
    events += [s["start"] + e for e in ev]
events = sorted(set(round(e, 2) for e in events + [plan["duration"]]))
gaps = [(round(b - a2, 2), a2) for a2, b in zip(events, events[1:])]; worst = max(gaps)
plan["caption_style"] = "kinetic"
plan["retention"] = {"max_gap_target": G, "max_gap": worst[0], "worst_at": worst[1], "events": len(events), "pops": pops, "reframes": reframes, "whips": whips, "style": a.style, "cuts": cuts}
(a.out or a.plan).write_text(json.dumps(plan, indent=1)); print(json.dumps(plan["retention"]))
if worst[0] > 2.0: sys.exit(f"retention: {worst[0]}s without an on-screen change at {worst[1]}s - add a beat there")
