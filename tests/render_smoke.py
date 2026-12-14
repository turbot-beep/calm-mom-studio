#!/usr/bin/env python3
"""Real-pipeline smoke test: every example plan -> compile -> Chromium contact sheet (one still per shot).
Probes 8 extra frames per shot. Fails on a render error, a missing still, or any runtime warning (unreachable contact, unsafe text, ...).
  python3 tests/render_smoke.py [example ...]   (~30 s per plan; needs Chromium + ffmpeg, no audio work)"""
import json, os, shutil, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = sys.argv[1:] or ["broken-cracker", "bedtime-one-more", "park-goodbye", "bath-time", "mealtime", "getting-dressed", "legacy-v1-fixture"]
os.environ.setdefault("CHROME_PATH", "/opt/pw-browsers/chromium")
bad = 0
for ex in EXAMPLES:
    plan = ROOT / "examples" / ex / "plan.json"; name = f"smoke-{ex}"; proj = ROOT / "projects" / name
    r = subprocess.run([sys.executable, str(ROOT / "tools/produce.py"), "--plan", str(plan), "--name", name, "--mode", "sheet", "--probe", "8"], capture_output=True, text=True)
    shots = len(json.loads(plan.read_text())["shots"])
    stills = len([p for p in (proj / "build/sheets").glob("*.png") if not p.name.startswith("sheet_")]) if r.returncode == 0 else 0
    warn = json.loads((proj / "build/warnings.json").read_text()) if (proj / "build/warnings.json").exists() else []
    ok = r.returncode == 0 and stills == shots and not warn
    print(f"{'PASS' if ok else 'FAIL'} {ex}: {stills}/{shots} stills, {len(warn)} warnings" + ("" if r.returncode == 0 else "\n" + r.stdout[-800:] + r.stderr[-800:]))
    for w in warn[:5]: print("   ", w)
    bad += not ok
    if ok: shutil.rmtree(proj, ignore_errors=True)
sys.exit(1 if bad else 0)
