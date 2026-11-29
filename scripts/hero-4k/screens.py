"""Put a real portal screen capture onto a screen in a hero photograph.

    screens.py refine <name> <i>     snap the screen's approximate quad (manifest "approx") to the lit panel's edges
    screens.py place <name> <i>      warp the capture onto the quad -> work/<name>/final.png, and record the checks

A manifest screen: {"approx": [[x,y] x4 TL,TR,BR,BL], "quad": ..., "capture_file": "advertising.png",
"occluders": [[[x,y],...]], "inside": "light"|"dark"}. Coordinates are in the 3840 px picture.
The capture is drawn only inside the quad and never over an occluder (a laptop lid in front of a monitor).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
import qa, pipeline

SS = 2  # supersampling of the warp


def homography(src, dst):
    """3x3 matrix taking src points to dst points (4 pairs)."""
    A, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    h = np.linalg.solve(np.array(A, float), np.array(b, float))
    return np.append(h, 1).reshape(3, 3)


def apply_h(H, pts):
    p = np.c_[np.array(pts, float), np.ones(len(pts))] @ H.T
    return p[:, :2] / p[:, 2:3]


def rectified_size(quad):
    """Width and height of the screen seen square-on: the mean of opposite sides. Good to a fraction of a
    percent for the near square-on screens in these photographs."""
    return qa.quad_sides(quad)


def warp(capture, quad, size):
    """Draw `capture` (PIL) into `quad` on a transparent canvas of `size`. Returns (RGB image, L coverage)."""
    W, H = size
    q = [(x * SS, y * SS) for x, y in quad]
    cw, ch = capture.size
    # PIL wants the matrix from output to input
    M = homography(q, [(0, 0), (cw, 0), (cw, ch), (0, ch)])
    coef = (M / M[2, 2]).reshape(9)[:8]
    xs = [p[0] for p in q]; ys = [p[1] for p in q]
    x0, y0, x1, y1 = int(min(xs)) - 4, int(min(ys)) - 4, int(max(xs)) + 5, int(max(ys)) + 5
    # shift so only the bounding box is rendered
    T = np.array([[1, 0, x0], [0, 1, y0], [0, 0, 1]], float)
    M2 = M @ T
    coef = (M2 / M2[2, 2]).reshape(9)[:8]
    bw, bh = x1 - x0, y1 - y0
    rgba = capture.convert("RGBA")
    out = rgba.transform((bw, bh), Image.PERSPECTIVE, tuple(coef), Image.BICUBIC)
    out = out.resize((bw // SS, bh // SS), Image.LANCZOS)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.paste(out, (x0 // SS, y0 // SS))
    return canvas.convert("RGB"), canvas.getchannel("A")


def refine(img, approx, inside="light", reach=14, skip=()):
    """Snap each side of an approximate quad to the strongest luminance step across it (the panel/bezel
    edge), fit a line per side, and return the four intersections."""
    g = qa.gray(np.asarray(img)).astype(float)
    g = np.asarray(Image.fromarray(g.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)), float)
    c = np.mean(approx, 0)
    lines = []
    for i in range(4):
        a, b = np.array(approx[i], float), np.array(approx[(i + 1) % 4], float)
        d = (b - a) / np.linalg.norm(b - a)
        n = np.array([-d[1], d[0]])
        if np.dot(c - (a + b) / 2, n) < 0:
            n = -n  # n points into the screen
        pts = []
        ss = np.arange(-reach, reach + 0.01, 0.5)
        for t in np.linspace(0.04, 0.96, 90):
            p = a + (b - a) * t
            if any(x0 <= p[0] <= x1 and y0 <= p[1] <= y1 for x0, y0, x1, y1 in skip):
                continue  # this stretch of the edge is hidden behind something
            xy = p[None, :] + n[None, :] * ss[:, None]
            x, y = xy[:, 0], xy[:, 1]
            x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
            fx, fy = x - x0, y - y0
            prof = g[y0, x0] * (1 - fx) * (1 - fy) + g[y0, x0 + 1] * fx * (1 - fy) + g[y0 + 1, x0] * (1 - fx) * fy + g[y0 + 1, x0 + 1] * fx * fy
            step = np.gradient(prof)  # rising = lighter inside
            if inside == "dark":
                step = -step
            k = int(np.argmax(step))
            if step[k] * 4 > 12:
                w = np.clip(step[max(0, k - 4):k + 5], 0, None)
                pts.append(p + n * float((ss[max(0, k - 4):k + 5] * w).sum() / w.sum()))
        pts = np.array(pts)
        if len(pts) < 8:
            lines.append((a, d)); continue
        # robust line fit: fit, drop the points furthest from the line, fit again
        for _ in range(3):
            m = pts.mean(0)
            _, _, vt = np.linalg.svd(pts - m)
            res = np.abs((pts - m) @ np.array([-vt[0][1], vt[0][0]]))
            keep = res <= max(0.6, 2 * np.median(res))
            if keep.all() or keep.sum() < 8:
                break
            pts = pts[keep]
        m = pts.mean(0)
        _, _, vt = np.linalg.svd(pts - m)
        lines.append((m, vt[0]))
    quad = []
    for i in range(4):
        (p1, d1), (p2, d2) = lines[i - 1], lines[i]
        t = np.linalg.solve(np.c_[d1, -d2], p2 - p1)
        quad.append((p1 + d1 * t[0]).round(2).tolist())
    return quad


def occluder_mask(a, s):
    """What stands in front of the screen. A list of points is a polygon; {"box": [x0,y0,x1,y1], "darker": n}
    is every pixel in the box darker than n (a dark laptop lid in front of a lit panel)."""
    H, W = a.shape[:2]
    occ = np.zeros((H, W), bool)
    for o in s.get("occluders", []):
        if isinstance(o, dict):
            x0, y0, x1, y1 = o["box"]
            box = np.zeros((H, W), bool); box[y0:y1, x0:x1] = True
            dark = (qa.gray(a) < o["darker"]) & box
            # everything below the first dark row in each column is the object too
            dark[y0:y1, x0:x1] = np.maximum.accumulate(dark[y0:y1, x0:x1], axis=0)
            occ |= dark
        else:
            occ |= qa.poly_mask((H, W), o)
    return occ


NAVY = np.array([16.0, 42.0, 76.0])  # the portal's darkest ink, #102A4C


def levels(a, mask):
    """White and black point of the masked pixels: per channel 97th and 0.5th percentile."""
    px = a[mask]
    return np.percentile(px, 97, 0), np.percentile(px, 0.5, 0)


def place(name, i):
    m = pipeline.man(); e = m["images"][name]; s = e["screens"][i]; d = pipeline.wd(name)
    src = next(os.path.join(d, f) for f in ("final.png", "nocup.png", "base.png") if os.path.exists(os.path.join(d, f)) and (f != "final.png" or i > 0))
    if not os.path.exists(os.path.join(d, "nocup.png")):
        Image.open(os.path.join(d, "base.png")).save(os.path.join(d, "nocup.png"))
    base = Image.open(src).convert("RGB")
    W, H = base.size
    quad = s["quad"]
    cap = Image.open(os.path.join(qa.HERE, "captures", s["capture_file"])).convert("RGB")
    rw, rh = rectified_size(quad)
    s["rectified"] = [round(rw, 1), round(rh, 1)]; s["capture"] = list(cap.size)
    # bring the capture near the placed size first, so the warp does not alias
    k = max(1.0, cap.size[0] / (rw * SS))
    if k > 1.2:
        cap_s = cap.resize((round(cap.size[0] / k), round(cap.size[1] / k)), Image.LANCZOS)
    else:
        cap_s = cap
    art, cov = warp(cap_s, quad, (W, H))
    a0 = np.asarray(base).astype(float)
    panel = qa.poly_mask((H, W), quad)
    occ = occluder_mask(np.asarray(base), s)
    inner = panel & ~qa.grow(~panel, 6) & ~qa.grow(occ, 4)
    # match the capture to the photographed screen: its white becomes the screen's white, and the display's
    # black is worked out from the screen's darkest ink, which was navy there as it is in the capture
    wb, bb = levels(a0, inner)
    k = NAVY / 255
    blk = np.clip((bb - k * wb) / (1 - k), 0, 60)
    art_a = blk + np.asarray(art).astype(float) / 255 * (wb - blk)
    # keep the photograph's own light falloff across the panel (very low frequency only)
    lum = qa.gray(a0)
    fill = np.where(inner, lum, np.nan)
    med = np.nanmedian(fill)
    low = np.asarray(Image.fromarray(np.where(inner, lum, med).astype(np.uint8)).filter(ImageFilter.GaussianBlur(160)), float)
    shade = np.clip(low / max(low[inner].mean(), 1), 0.94, 1.06)
    art_a = np.clip(art_a * shade[..., None], 0, 255)
    art2 = Image.fromarray(art_a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    # grain to sit with the photograph
    rng = np.random.default_rng(7)
    g = rng.normal(0, 1.6, (H, W, 1))
    art_a = np.clip(np.asarray(art2).astype(float) + g, 0, 255)
    # coverage: inside the quad, not over an occluder, with a 1.5 px feather that never leaves the quad
    alpha = np.asarray(cov, float) / 255 * panel * ~occ
    alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), float) / 255
    alpha = np.minimum(alpha, panel * 1.0) * (~occ)
    if s.get("occluders"):
        soft = np.asarray(Image.fromarray(((~occ) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), float) / 255
        alpha = np.minimum(alpha, soft)
    out = a0 * (1 - alpha[..., None]) + art_a * alpha[..., None]
    out = np.clip(out, 0, 255).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(d, "final.png"))
    # checks recorded for qa.py: where the capture's corners really landed, and the levels after
    cwid, chei = cap_s.size
    Hm = homography([(0, 0), (cwid, 0), (cwid, chei), (0, chei)], quad)
    s["placed"] = apply_h(Hm, [(0, 0), (cwid, 0), (cwid, chei), (0, chei)]).round(2).tolist()
    # levels check. White: the screen's white before and after. Dark end: the new screen may hold far less dark
    # ink than the old one, so percentiles do not compare; instead the portal's navy is measured where the
    # capture has it and compared with what the photographed display should show for navy.
    wa2, _ = levels(out.astype(float), inner)
    s["white_before"], s["white_after"] = round(float(wb.mean()), 1), round(float(wa2.mean()), 1)
    raw = np.asarray(art).astype(float)
    navy = (np.abs(raw - NAVY).max(-1) < 10) & inner
    navy = navy & ~qa.grow(~navy, 2)
    want = (blk + NAVY / 255 * (wb - blk)).mean()
    got = float(out[navy].mean()) if navy.sum() > 50 else float(want)
    s["black_before"], s["black_after"] = round(float(want), 1), round(got, 1)
    s["navy_px"] = int(navy.sum())
    pipeline.save_man(m)
    asp = (rw / rh) / (cap.size[0] / cap.size[1])
    print(name, "screen", i, "placed from", os.path.basename(src), "| rectified", s["rectified"], "| capture", cap.size, "| aspect ratio of the two", round(asp, 4),
          "| white", s["white_before"], "->", s["white_after"], "| black", s["black_before"], "->", s["black_after"])


def do_refine(name, i):
    m = pipeline.man(); s = m["images"][name]["screens"][i]; d = pipeline.wd(name)
    src = next(os.path.join(d, f) for f in ("nocup.png", "base.png") if os.path.exists(os.path.join(d, f)))
    skip = [o["box"] for o in s.get("occluders", []) if isinstance(o, dict)]
    skip = [(x0 - 8, y0 - 30, x1 + 8, y1 + 30) for x0, y0, x1, y1 in skip]
    s["quad"] = refine(Image.open(src).convert("RGB"), s["approx"], s.get("inside", "light"), skip=skip)
    pipeline.save_man(m)
    rw, rh = rectified_size(s["quad"])
    print(name, "screen", i, "quad", s["quad"], "| rectified", round(rw, 1), "x", round(rh, 1), "| aspect", round(rw / rh, 4))


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) < 3:
        print(__doc__); sys.exit(2)
    {"refine": do_refine, "place": place}[a[0]](a[1], int(a[2]))
