"""Measure a rendered Short with numbers, not opinions (the Video-1 rule).

Usage:
  python tools/measure/measure.py <video.mp4> <outdir> [--targets style/style_metrics.json] [--every 15]

Writes <outdir>/measure.json (all numbers), <outdir>/report.md (pass/fail per target) and
<outdir>/sheet_XXXX.jpg contact sheets (one per 2 s, 60 frames, frame numbers burned in) for Claude to read.
Exit code 0 = every target within tolerance, 1 = at least one target failed, 2 = error.

Methods follow .claude/skills/cartoon-3d-short/references/reports/{grade,motion,outlines}.md, simplified:
  colour  every Nth frame decoded full-range at 540x960; Rec.709 luma percentiles; ink mask = black top-hat
          (7x7 closing - Y' > .12) & Y' < .30; lit chroma C*ab over L* 40-85 non-ink pixels; black point = mean RGB of
          darkest 0.5 %; vignette = corner (r>=.9) / centre (r<.3) luma.
  camera  every frame at 360x640: sparse LK optical flow -> RANSAC similarity (tx, ty, zoom, roll); speed in px/f at
          the 720x1280 reference scale (translation + zoom * corner radius). hold < .3, drift < 2, move >= 2 px/f.
          Cuts from HSV-histogram distance. Glide length = contiguous run of move frames.
  ink     share of strong (Canny) edges that have ink-mask pixels within 2 px.
"""
import argparse, json, os, subprocess, sys
import numpy as np
import cv2


def frames(path, w, h, every=1):
    """Yield (index, RGB uint8 HxWx3) decoding full-range BT.709 like the reference measurements."""
    vf = f"scale={w}:{h}:in_color_matrix=bt709:in_range=tv:out_range=pc:flags=area+accurate_rnd+full_chroma_int"
    if every > 1:
        vf = f"select='not(mod(n\\,{every}))'," + vf
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vf", vf, "-vsync", "0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n, size = 0, w * h * 3
    while True:
        buf = p.stdout.read(size)
        if len(buf) < size:
            break
        yield n * every, np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        n += 1
    p.wait()


def luma(rgb01):
    return 0.2126 * rgb01[..., 0] + 0.7152 * rgb01[..., 1] + 0.0722 * rgb01[..., 2]


def ink_mask(y):
    closed = cv2.morphologyEx(y.astype(np.float32), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    return ((closed - y) > 0.12) & (y < 0.30)


def colour_stats(path, every):
    Y, NI, CH, BP, VIG, PB, INKF, INKCOV = [], [], [], [], [], [], [], []
    h, w = 960, 540
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) / np.sqrt(2)
    corner, centre = r >= 0.9, r < 0.3
    for _, im in frames(path, w, h, every):
        f = im.astype(np.float32) / 255
        y = luma(f)
        ink = ink_mask(y)
        non_ink = ~cv2.dilate(ink.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        lab = cv2.cvtColor(im, cv2.COLOR_RGB2LAB).astype(np.float32)
        L = lab[..., 0] * 100 / 255
        C = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
        lit = non_ink & (L > 40) & (L < 85)
        Y.append(np.percentile(y, [1, 5, 50, 95, 99]))
        NI.append(np.percentile(y[non_ink], 5) if non_ink.any() else 0)
        CH.append(np.percentile(C[lit], [50, 90]) if lit.sum() > 100 else [0, 0])
        flat = y.ravel(); k = max(1, int(flat.size * 0.005)); idx = np.argpartition(flat, k)[:k]
        BP.append(im.reshape(-1, 3)[idx].mean(0))
        VIG.append(y[corner].mean() / max(y[centre].mean(), 1e-3))
        PB.append(float((im.max(axis=2) <= 8).mean() * 100))
        INKF.append(float(ink.mean() * 100))
        g = cv2.GaussianBlur((y * 255).astype(np.uint8), (3, 3), 0)
        edges = cv2.Canny(g, 60, 140).astype(bool) & non_ink
        near = cv2.dilate(ink.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
        ink_edges = cv2.Canny(g, 60, 140).astype(bool) & near
        tot = edges.sum() + ink_edges.sum()
        INKCOV.append(float(ink_edges.sum() / tot * 100) if tot else 0.0)
    Y = np.array(Y)
    return {
        "frames_sampled": len(Y),
        "luma_p1": float(np.median(Y[:, 0])), "luma_p5": float(np.median(Y[:, 1])),
        "luma_median": float(np.median(Y[:, 2])), "luma_p95": float(np.median(Y[:, 3])), "luma_p99": float(np.median(Y[:, 4])),
        "non_ink_p5": float(np.median(NI)),
        "lit_chroma_p50": float(np.median([c[0] for c in CH])), "lit_chroma_p90": float(np.median([c[1] for c in CH])),
        "black_point_rgb": [round(float(v), 1) for v in np.median(BP, 0)],
        "vignette_corner_over_centre": float(np.median(VIG)),
        "pure_black_pct": float(np.median(PB)),
        "ink_pixels_pct": float(np.median(INKF)),
        "ink_edge_coverage_pct": float(np.median(INKCOV)),
    }


def camera_stats(path):
    w, h = 360, 640
    R = np.hypot(360, 640)  # corner radius at 720x1280 reference scale
    prev_g, prev_hist, speeds, cuts = None, None, [], []
    for n, im in frames(path, w, h):
        g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY)
        hsv = cv2.cvtColor(im, cv2.COLOR_RGB2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [32, 16], [0, 180, 0, 256]); cv2.normalize(hist, hist)
        if prev_g is None:
            prev_g, prev_hist = g, hist
            continue
        if cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA) > 0.35:
            cuts.append(n); speeds.append(np.nan); prev_g, prev_hist = g, hist
            continue
        pts = cv2.goodFeaturesToTrack(prev_g, 400, 0.01, 8)
        sp = np.nan
        if pts is not None and len(pts) >= 12:
            nxt, st, _ = cv2.calcOpticalFlowPyrLK(prev_g, g, pts, None, winSize=(21, 21), maxLevel=3)
            ok = st.ravel() == 1
            if ok.sum() >= 12:
                M, _ = cv2.estimateAffinePartial2D(pts[ok], nxt[ok], method=cv2.RANSAC, ransacReprojThreshold=1.5)
                if M is not None:
                    s = np.hypot(M[0, 0], M[1, 0])
                    tx, ty = M[0, 2] + (s - 1) * w / 2, M[1, 2] + (s - 1) * h / 2  # translation about the centre
                    sp = 2 * np.hypot(tx, ty) + abs(s - 1) * R  # x2: 360 -> 720 reference px
        speeds.append(sp); prev_g, prev_hist = g, hist
    sp = np.array(speeds, float)
    valid = sp[~np.isnan(sp)]
    move = valid >= 2
    runs, cur = [], 0
    for m in (sp >= 2):
        if m: cur += 1
        elif cur: runs.append(cur); cur = 0
    if cur: runs.append(cur)
    glides = [r for r in runs if r >= 4]
    dur_s = (len(sp) + 1) / 30
    return {
        "frames": len(sp) + 1, "duration_s": round(dur_s, 2),
        "cuts": len(cuts), "cut_frames": cuts, "cuts_per_min": round(len(cuts) / dur_s * 60, 2),
        "moving_frames_pct": float(move.mean() * 100) if len(valid) else 0,
        "hold_frames_pct": float((valid < 0.3).mean() * 100) if len(valid) else 0,
        "speed_median_px_f": float(np.median(valid)) if len(valid) else 0,
        "speed_p95_px_f": float(np.percentile(valid, 95)) if len(valid) else 0,
        "glide_len_median_f": float(np.median(glides)) if glides else 0,
        "longest_static_hold_f": int(max((len(s) for s in "".join("h" if v < 0.3 else "." for v in valid).split(".")), default=0)),
    }


def contact_sheets(path, outdir, w=135, h=240):
    """One sheet per 60 frames (2 s at 30 fps), 10 x 6 grid, frame numbers burned in (for the reviewer only)."""
    buf, start, made = [], 0, 0
    def flush():
        nonlocal made
        if not buf: return
        sheet = np.zeros((h * 6, w * 10, 3), np.uint8)
        for i, (n, im) in enumerate(buf):
            t = im.copy(); cv2.putText(t, str(n), (4, 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 0), 1, cv2.LINE_AA)
            sheet[(i // 10) * h:(i // 10 + 1) * h, (i % 10) * w:(i % 10 + 1) * w] = t
        cv2.imwrite(os.path.join(outdir, f"sheet_{start:04d}.jpg"), cv2.cvtColor(sheet, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 80])
        made += 1
    for n, im in frames(path, w, h):
        if n and n % 60 == 0:
            flush(); buf.clear(); start = n
        buf.append((n, im))
    flush()
    return made


def check(m, targets):
    rows, ok = [], True
    for key, t in targets.items():
        if key.startswith("_"): continue
        v = m.get(key)
        if v is None: continue
        lo, hi = t.get("min", -np.inf), t.get("max", np.inf)
        p = lo <= v <= hi
        ok &= p
        rows.append((key, v, lo, hi, p, t.get("why", "")))
    return ok, rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("outdir")
    ap.add_argument("--targets", default=os.path.join(os.path.dirname(__file__), "..", "..", "style", "style_metrics.json"))
    ap.add_argument("--every", type=int, default=15)
    ap.add_argument("--no-sheets", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    m = {**colour_stats(a.video, a.every), **camera_stats(a.video)}
    if not a.no_sheets:
        m["contact_sheets"] = contact_sheets(a.video, a.outdir)
    json.dump(m, open(os.path.join(a.outdir, "measure.json"), "w"), indent=1)
    ok, rows = True, []
    if os.path.exists(a.targets):
        ok, rows = check(m, json.load(open(a.targets)))
    lines = [f"# Measure report: {os.path.basename(a.video)}", "", f"Overall: {'PASS' if ok else 'FAIL'}", "",
             "| metric | value | target | ok | why |", "|---|---|---|---|---|"]
    for k, v, lo, hi, p, why in rows:
        lines.append(f"| {k} | {v:.3g} | {lo:g} – {hi:g} | {'✓' if p else '✗'} | {why} |")
    lines += ["", "```json", json.dumps({k: v for k, v in m.items() if k != 'cut_frames'}, indent=1), "```"]
    open(os.path.join(a.outdir, "report.md"), "w").write("\n".join(lines) + "\n")
    print("\n".join(lines[:len(rows) + 6]))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
