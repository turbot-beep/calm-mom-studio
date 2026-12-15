#!/usr/bin/env python3
"""Single production entry point: plan -> validate/compile -> render -> mix -> QC report.

  python tools/produce.py --plan P --name SLUG --mode compile|sheet|stills|preview|final|qc [--voice VO.wav]
  --mode preview   480p (scale 0.6667 of 720p) full-length preview WITH the full music/SFX/VO mix
                   (--from-sec/--to-sec renders a range; a range preview is VO-only and labelled so)
  --mode final     fresh 720p render (old outputs removed first), full mix, QC report; fails closed
                   on placeholder product art, unverified product facts or missing caption timestamps
  --mode qc        re-run the QC report on the latest output
Outputs: projects/SLUG/out/<title> - preview 480p.mp4 | <title> - final 720p.mp4, projects/SLUG/qc.json
"""
import argparse, json, os, re, shutil, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("CHROME_PATH", "/opt/pw-browsers/chromium") if Path("/opt/pw-browsers/chromium").exists() else None

def run(*args, log=None):
    cmd = [str(x) for x in args]
    r = subprocess.run(cmd, cwd=ROOT, text=True, capture_output=True)
    out = (r.stdout or "") + (r.stderr or "")
    if log: Path(log).parent.mkdir(parents=True, exist_ok=True); Path(log).open("a").write("$ " + " ".join(cmd) + "\n" + out + "\n")
    if r.returncode: sys.exit(f"FAILED: {' '.join(cmd[:4])} …\n" + "\n".join(out.strip().splitlines()[-12:]))
    return out

def probe(path):
    j = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)], text=True))
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None); a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    num, den = (v["r_frame_rate"].split("/") if v else ("0", "1"))
    return {"duration": round(float(j["format"]["duration"]), 3), "width": v and v["width"], "height": v and v["height"], "fps": round(int(num) / int(den), 3) if v else None,
            "video_codec": v and v["codec_name"], "audio": bool(a), "audio_codec": a and a["codec_name"]}

def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], text=True, capture_output=True).stderr
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", r); P = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)
    return {"integrated_lufs": float(I[-1]) if I else None, "true_peak_dbfs": float(P[-1]) if P else None}

def blackframes(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vf", "blackdetect=d=0.5:pix_th=0.06", "-an", "-f", "null", "-"], text=True, capture_output=True).stderr
    return re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", r)

def qc(project, video, data, expect_h, kind, t_render=None):
    p = probe(video); L = loudness(video) if p["audio"] else {}; bl = blackframes(video)
    warns = json.loads((project / "build/warnings.json").read_text()) if (project / "build/warnings.json").exists() else []
    checks = {
        "aspect_9x16": abs(p["width"] / p["height"] - (9 / 16 if data.get("aspect", "9:16") == "9:16" else 16 / 9)) < 0.01,
        "resolution": p["height"] in (expect_h, expect_h + 1, expect_h - 1) or p["width"] in (expect_h, expect_h + 1),
        "fps": abs(p["fps"] - data.get("fps", 24)) < 0.01,
        "duration": abs(p["duration"] - data["duration"]) < 0.25 if kind != "range" else True,
        "audio_stream": p["audio"],
        "loudness_-14": L.get("integrated_lufs") is not None and abs(L["integrated_lufs"] + 14) <= 1.5 if kind != "range" else True,
        "no_clipping": (L.get("true_peak_dbfs") is None) or L["true_peak_dbfs"] <= -0.5,
        "no_long_black": not [b for b in bl if float(b[0]) > 0.6 and float(b[1]) < data["duration"] - 0.6],
    }
    rep = {"video": str(video.relative_to(ROOT)), "kind": kind, "probe": p, "loudness": L, "black_segments": bl, "layout_warnings": warns,
           "render_seconds": t_render, "checks": checks, "pass": all(checks.values()), "time": time.strftime("%Y-%m-%d %H:%M:%S")}
    (project / "qc.json").write_text(json.dumps(rep, indent=1)); return rep

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--plan", required=True, type=Path); ap.add_argument("--name", required=True); ap.add_argument("--voice", type=Path)
    ap.add_argument("--mode", choices=["compile", "sheet", "stills", "preview", "final", "qc"], default="sheet")
    ap.add_argument("--workers", type=int, default=3); ap.add_argument("--scale", type=float); ap.add_argument("--from-sec", type=float, default=0); ap.add_argument("--to-sec", type=float)
    ap.add_argument("--at", help="stills mode: comma-separated seconds"); ap.add_argument("--probe", type=int, default=0, help="sheet mode: also draw N unsaved frames per shot to collect layout warnings (build/warnings.json)"); ap.add_argument("--persist-cast", action="store_true", help="write the resolved cast back into the plan file")
    ap.add_argument("--legacy-pace", action="store_true", help="preview an old plan without the 1.2x retention standard (never for deliverables)")
    a = ap.parse_args()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,79}", a.name): ap.error("invalid project name (lowercase, digits, dashes)")
    if not 1 <= a.workers <= 16: ap.error("workers must be 1..16")
    if a.scale is not None and not .15 <= a.scale <= 1: ap.error("scale must be .15..1")
    project = ROOT / "projects" / a.name; plan = a.plan.resolve(); data = json.loads(plan.read_text()); voice = a.voice.resolve() if a.voice else None
    log = project / "build/produce.log"
    if voice:
        if not voice.is_file(): ap.error("voice not found")
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(voice)], text=True))
        if abs(dur - data["duration"]) > .35: ap.error(f"voice is {dur:.3f}s but plan is {data['duration']:.3f}s; align with tools/align_plan.py first")
        if data.get("captions") and not data.get("words"): ap.error("captions require aligned word timestamps in plan.words (tools/align_plan.py)")
    if a.mode == "final" and not voice: ap.error("final requires --voice (aligned narration)")
    # owner standard (CLAUDE.md rule 7): every preview/final is 1.2x with the retention edit pass (gap <= 2.0 s)
    if a.mode in ("preview", "final"):
        ret = data.get("retention") or {}
        ok = data.get("speed", 1) >= 1.2 and data.get("caption_style") == "kinetic" and ret.get("max_gap", 99) <= 2.0
        if not ok and (a.mode == "final" or not a.legacy_pace):
            ap.error("plan is not at the retention standard (1.2x + retention pass): run tools/speed_plan.py --factor 1.2 "
                     "then tools/retention_pass.py (CLAUDE.md rule 7)" + ("" if a.mode == "final" else "; --legacy-pace previews an old plan"))
    safe_title = re.sub(r"[^\w .,'-]", "", data["title"]).strip() or a.name
    if a.mode != "qc":
        print(run("node", "tools/compile_parenting.mjs", "--plan", plan, "--project", project, *(["--final"] if a.mode == "final" else []), *(["--persist-cast"] if a.persist_cast else []), log=log).strip())
        cfgp = project / "config.json"; cfg = json.loads(cfgp.read_text())
        if voice:
            dest = project / "input" / ("voiceover" + voice.suffix.lower()); dest.parent.mkdir(exist_ok=True)
            if voice != dest.resolve(): shutil.copyfile(voice, dest)
            cfg["voiceover"] = str(dest.relative_to(project))
        if a.mode == "final": cfg["markPlaceholders"] = False
        cfgp.write_text(json.dumps(cfg, indent=2) + "\n")
    if a.mode == "compile": return
    base = ["node", "render.mjs", "--project", project, "--workers", a.workers]
    if a.mode == "sheet": run(*base, "--sheet", "--scale", a.scale or .5, *(["--probe", a.probe] if a.probe else []), log=log); print("sheet:", project / "build/sheets"); return
    if a.mode == "stills": run(*base, "--stills", a.at or "1", "--scale", a.scale or .5, log=log); print("stills:", project / "build/stills"); return
    out = project / "out"; out.mkdir(exist_ok=True)
    if a.mode == "preview":
        start, end = a.from_sec, a.to_sec if a.to_sec is not None else data["duration"]
        if not 0 <= start < end <= data["duration"] + 1e-6: ap.error("invalid preview range")
        full = start == 0 and abs(end - data["duration"]) < 1e-6
        silent = project / "build/preview_silent.mp4"; t0 = time.time()
        run(*base, *([] if full else ["--from", start, "--to", end]), "--scale", a.scale or .6667, "--out", silent, log=log); tr = round(time.time() - t0, 1)
        if full:
            dest = out / f"{safe_title} - preview 480p.mp4"
            if voice or (project / "config.json").exists(): run(sys.executable, "audio/mix.py", "--project", project, "--video", silent, "--out", dest, log=log)
            rep = qc(project, dest, data, 854 if data.get("aspect", "9:16") == "9:16" else 480, "preview", tr)
        else:
            dest = out / f"{safe_title} - preview {start:g}-{end:g}s VO-ONLY.mp4"
            if voice: run("ffmpeg", "-y", "-v", "error", "-i", silent, "-ss", start, "-i", voice, "-t", end - start, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-shortest", dest, log=log)
            else: shutil.copyfile(silent, dest)
            rep = qc(project, dest, data, 854 if data.get("aspect", "9:16") == "9:16" else 480, "range", tr)
        print(json.dumps({"output": str(dest), "pass": rep["pass"], "checks": rep["checks"], "loudness": rep["loudness"], "render_seconds": tr, "warnings": len(rep["layout_warnings"])}, indent=1)); return
    if a.mode == "final":
        for f in [project / "build/video_silent.mp4", project / "build/warnings.json", *out.glob("* - final *.mp4")]: f.unlink(missing_ok=True)   # fresh output only
        t0 = time.time(); run(*base, "--scale", a.scale or 1, log=log); tr = round(time.time() - t0, 1)
        dest = out / f"{safe_title} - final {data.get('resolution', '720p')}.mp4"
        run(sys.executable, "audio/mix.py", "--project", project, "--video", project / "build/video_silent.mp4", "--out", dest, log=log)
        h = int(data.get("resolution", "720p")[:-1]); rep = qc(project, dest, data, round(h * 16 / 9) if data.get("aspect", "9:16") == "9:16" else h, "final", tr)
        print(json.dumps({"output": str(dest), "pass": rep["pass"], "checks": rep["checks"]}, indent=1))
        if not rep["pass"]: sys.exit("QC FAILED — see " + str(project / "qc.json"))
        return
    if a.mode == "qc":
        vids = sorted(out.glob("*.mp4"), key=lambda p: p.stat().st_mtime)
        if not vids: sys.exit("no output to check")
        print(json.dumps(qc(project, vids[-1], data, 854, "final" if "final" in vids[-1].name else "preview"), indent=1))

if __name__ == "__main__": main()
