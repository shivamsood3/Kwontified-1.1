"""QA checks for the 4K hero images (design: docs/kwontified/specs/2026-11-29-hero-images-4k-design.md).

    python3 scripts/hero-4k/qa.py <name> [...]     e.g. 5de15c755882
    python3 scripts/hero-4k/qa.py --all

Reads scripts/hero-4k/manifest.json. For each picture it compares the finished 4K file in site-src/assets with
the 2000 px original kept in scripts/hero-4k/originals/, and with the stage files in the work folder
(HERO4K_WORK, default scripts/hero-4k/work) when they exist. Checks that need a stage file say SKIP without it.
NumPy and Pillow only.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
WORK = os.environ.get("HERO4K_WORK", os.path.join(HERE, "work"))
TARGET_W = 3840

# thresholds, fixed on the Retail Media spike (2026-11-29) and not moved after it
T = {"ssim_all": 0.92, "ssim_cell": 0.85, "delta_e": 2.0, "sharp_gain": 1.3, "ring": 6.0, "corner_px": 2.0, "aspect": 0.01, "level": 0.05}


def load(path):
    return np.asarray(Image.open(path).convert("RGB"))


def gray(a):
    a = a.astype(np.float32)
    return a if a.ndim == 2 else a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def box_blur(a, r):
    """Mean filter of radius r by cumulative sums (edges replicated)."""
    if r <= 0:
        return a
    k = 2 * r + 1
    pad = [(r, r), (r, r)] + [(0, 0)] * (a.ndim - 2)
    p = np.pad(a, pad, mode="edge").astype(np.float64)
    c = np.cumsum(p, axis=0); c = np.concatenate([np.zeros_like(c[:1]), c], axis=0); p = c[k:] - c[:-k]
    c = np.cumsum(p, axis=1); c = np.concatenate([np.zeros_like(c[:, :1]), c], axis=1); p = c[:, k:] - c[:, :-k]
    return (p / (k * k)).astype(np.float32)


def ssim_map(a, b, r=4):
    x, y = gray(a), gray(b)
    mx, my = box_blur(x, r), box_blur(y, r)
    vx, vy = box_blur(x * x, r) - mx * mx, box_blur(y * y, r) - my * my
    cxy = box_blur(x * y, r) - mx * my
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    return ((2 * mx * my + c1) * (2 * cxy + c2)) / ((mx * mx + my * my + c1) * (vx + vy + c2))


def ssim(a, b):
    return float(ssim_map(a, b).mean())


def ssim_cells(a, b, cols=8, rows=4, skip=None):
    """Lowest mean SSIM over a cols x rows grid; cells mostly inside `skip` (a bool mask) are ignored."""
    m = ssim_map(a, b)
    h, w = m.shape
    worst = 1.0
    for j in range(rows):
        for i in range(cols):
            ys, xs = slice(j * h // rows, (j + 1) * h // rows), slice(i * w // cols, (i + 1) * w // cols)
            if skip is not None:
                keep = ~skip[ys, xs]
                if keep.mean() < 0.5:
                    continue
                worst = min(worst, float(m[ys, xs][keep].mean()))
            else:
                worst = min(worst, float(m[ys, xs].mean()))
    return worst


def edge_energy(a):
    g = gray(a)
    lap = 4 * g[1:-1, 1:-1] - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]
    return float(lap.var())


def to_lab(a):
    rgb = a.astype(np.float32) / 255
    lin = np.where(rgb > 0.04045, ((rgb + 0.055) / 1.055) ** 2.4, rgb / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], np.float32)
    xyz = lin @ m.T / np.array([0.9505, 1.0, 1.089], np.float32)
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def delta_e(a, b, skip=None):
    """Mean colour difference of the two pictures' low-frequency content (so sharpening is not counted)."""
    la, lb = to_lab(box_blur(a.astype(np.float32), 6)), to_lab(box_blur(b.astype(np.float32), 6))
    d = np.sqrt(((la - lb) ** 2).sum(-1))
    return float(d[~skip].mean() if skip is not None else d.mean())


def outside_diff(a, b, mask):
    """Number of pixels that differ outside the mask."""
    return int(((a != b).any(-1) & ~mask).sum())


def grow(mask, r):
    return box_blur(mask.astype(np.float32), r) > 1e-6


def ring_diff(a, b, mask, width):
    """Mean absolute difference in the ring of `width` px just outside the mask."""
    ring = grow(mask, width) & ~mask
    if not ring.any():
        return 0.0
    return float(np.abs(a.astype(np.float32) - b.astype(np.float32)).mean(-1)[ring].mean())


def corner_error(quad, measured):
    return float(max(np.hypot(p[0] - q[0], p[1] - q[1]) for p, q in zip(quad, measured)))


def poly_mask(shape, pts):
    from PIL import ImageDraw
    im = Image.new("L", (shape[1], shape[0]), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255)
    return np.asarray(im) > 0


def rect_mask(shape, boxes):
    m = np.zeros(shape[:2], bool)
    for x0, y0, x1, y1 in boxes:
        m[y0:y1, x0:x1] = True
    return m


def quad_sides(q):
    d = lambda a, b: float(np.hypot(a[0] - b[0], a[1] - b[1]))
    return (d(q[0], q[1]) + d(q[3], q[2])) / 2, (d(q[0], q[3]) + d(q[1], q[2])) / 2


def check(name, man):
    """Returns a list of (id, status, detail)."""
    e = man["images"][name]
    out = []
    final_p = os.path.join(ROOT, "site-src/assets", name + ".jpg")
    orig_p = os.path.join(HERE, "originals", name + ".jpg")
    final_im = Image.open(final_p)
    W, H = final_im.size
    ow, oh = Image.open(orig_p).size
    q1 = W == TARGET_W and abs(H - round(TARGET_W * oh / ow)) <= 1 and final_im.mode == "RGB"
    out.append(("Q1", "PASS" if q1 else "FAIL", f"{W}x{H} {final_im.mode}"))
    if not q1:
        return out
    final, orig = np.asarray(final_im), load(orig_p)
    # regions that were changed on purpose (cups, screens), at 4K and at 2000
    changed = np.zeros((H, W), bool)
    for c in e.get("cups", []):
        changed |= poly_mask((H, W), c["mask"])
        if c.get("fill"):
            changed |= rect_mask((H, W), [c["fill"]])
    for s in e.get("screens", []):
        changed |= poly_mask((H, W), s["quad"])
    changed = grow(changed, 24)
    small = np.asarray(Image.fromarray(final).resize((ow, oh), Image.LANCZOS))
    ch_small = np.asarray(Image.fromarray(changed).resize((ow, oh), Image.NEAREST))
    # text regions restored from the original are sharp by construction; the rest must match the original
    m = ssim_map(orig, small)
    s_all = float(m[~ch_small].mean())
    s_cell = ssim_cells(orig, small, skip=ch_small)
    de = delta_e(orig, small, ch_small)
    q2 = s_all >= T["ssim_all"] and s_cell >= T["ssim_cell"] and de <= T["delta_e"]
    out.append(("Q2", "PASS" if q2 else "FAIL", f"ssim {s_all:.3f}, worst cell {s_cell:.3f}, colour shift {de:.2f}"))
    up_p = os.path.join(WORK, name, "upscaled.png")
    if os.path.exists(up_p):
        up = load(up_p)
        bic = np.asarray(Image.fromarray(orig).resize((W, H), Image.BICUBIC))
        gain = edge_energy(up) / max(edge_energy(bic), 1e-6)
        out.append(("Q3", "PASS" if gain >= T["sharp_gain"] else "FAIL", f"edge energy {gain:.2f}x a bicubic enlargement"))
    else:
        out.append(("Q3", "SKIP", "no upscaled.png in the work folder"))
    tx = e.get("text_regions", [])
    reviewed = e.get("text_reviewed")
    out.append(("Q4", "PASS" if (not tx or reviewed) else "FAIL", f"{len(tx)} text regions; " + (f"reviewed: {reviewed}" if reviewed else "not reviewed yet")))
    # Q5: each cup edit stayed inside its mask (stage files) and the ring around it is continuous
    cups = e.get("cups", [])
    if cups:
        base_p, after_p = os.path.join(WORK, name, "base.png"), os.path.join(WORK, name, "nocup.png")
        if os.path.exists(base_p) and os.path.exists(after_p):
            base, after = load(base_p), load(after_p)
            mk = np.zeros((H, W), bool)
            for c in cups:
                # the paste grows the mask and then feathers it; a Gaussian of that radius reaches about 3x as far
                mk |= grow(poly_mask((H, W), c["mask"]), c.get("grow", 24) + 3 * c.get("feather", 16))
                if c.get("fill"):   # steam above the cup, replaced with plain wall
                    mk |= grow(rect_mask((H, W), [c["fill"]]), 48)
            od = outside_diff(base, after, mk)
            rd = max(c.get("ring", 99.0) for c in cups)
            # the ring figure also counts grain: on strongly grained wood it can exceed the limit with no visible
            # seam. A written review of the join at 200% may accept a figure up to 10.
            ok_ring = rd <= T["ring"] or (rd <= 10 and all(c.get("ring_reviewed") for c in cups if c.get("ring", 99) > T["ring"]))
            rv = "; ".join(c["ring_reviewed"] for c in cups if c.get("ring_reviewed"))
            out.append(("Q5", "PASS" if od == 0 and ok_ring else "FAIL", f"{od} px changed outside the cup masks; ring difference {rd:.1f}" + (f" (accepted on review: {rv})" if rv else "")))
        else:
            out.append(("Q5", "SKIP", "no stage files"))
        rv = e.get("cups_reviewed")
        out.append(("Q6", "PASS" if rv else "FAIL", rv or "cup areas not reviewed yet"))
    else:
        out.append(("Q5", "PASS", "no cups")); out.append(("Q6", "PASS", "no cups"))
    scr = e.get("screens", [])
    if scr:
        errs, asp, lev = [], [], []
        for s in scr:
            errs.append(corner_error(s["quad"], s["placed"]))
            qw, qh = s.get("rectified") or quad_sides(s["quad"])
            asp.append(abs((qw / qh) / (s["capture"][0] / s["capture"][1]) - 1))
            lev.append(max(abs(s["white_after"] - s["white_before"]), abs(s["black_after"] - s["black_before"])) / 255)
        before_p, after_p = os.path.join(WORK, name, "nocup.png"), os.path.join(WORK, name, "final.png")
        od = -1
        if os.path.exists(before_p) and os.path.exists(after_p):
            mk = np.zeros((H, W), bool)
            for s in scr:
                mk |= grow(poly_mask((H, W), s["quad"]), 3)
            od = outside_diff(load(before_p), load(after_p), mk)
        q7 = max(errs) <= T["corner_px"] and max(asp) <= T["aspect"] and od <= 0
        out.append(("Q7", "PASS" if q7 else "FAIL", f"corner error {max(errs):.2f} px, aspect off {max(asp) * 100:.2f}%, {od if od >= 0 else 'n/a'} px changed outside the screens"))
        thin = sum(1 for x in scr if x.get("navy_px", 999) <= 50)
        note = f"; dark end not measurable on {thin} screen(s) (too little navy at this size), white only" if thin else ""
        out.append(("Q8", "PASS" if max(lev) <= T["level"] else "FAIL", f"white/black point off by up to {max(lev) * 100:.1f}%" + note))
        v = [s.get("content_verified") for s in scr]
        out.append(("Q9", "PASS" if all(v) else "FAIL", "; ".join(str(x) for x in v)))
    else:
        for q in ("Q7", "Q8", "Q9"):
            out.append((q, "PASS", "no screens"))
    return out


def main(argv):
    man = json.load(open(os.path.join(HERE, "manifest.json")))
    names = list(man["images"]) if argv == ["--all"] else argv
    bad = 0
    for n in names:
        if n not in man["images"]:
            print(f"{n}: not in the manifest"); bad += 1; continue
        try:
            res = check(n, man)
        except FileNotFoundError as ex:
            print(f"{n} ({man['images'][n]['page']}): FAIL Q1 {ex.filename} missing"); bad += 1; continue
        fails = [r for r in res if r[1] == "FAIL"]
        bad += bool(fails)
        print(f"{n} ({man['images'][n]['page']}): " + ("PASS" if not fails else "FAIL") + "  " + "  ".join(f"{i}={s}" for i, s, _ in res))
        for i, s, d in res:
            if s != "PASS" or "-v" in sys.argv:
                print(f"    {i} {s}: {d}")
    print(f"{len(names) - bad} of {len(names)} pictures pass")
    return 1 if bad else 0


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x != "-v"]
    if not a:
        print(__doc__); sys.exit(2)
    sys.exit(main(a))
