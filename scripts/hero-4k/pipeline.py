"""Upscale normaliser, small-text fallback, and cup removal by crop and paste-back.

    pipeline.py normalise <name> <upscaled file>    -> work/<name>/upscaled.png and base.png (3840 wide)
    pipeline.py text <name>                         restore manifest text_regions from a Lanczos enlargement of the original
    pipeline.py crop <name> <i>                     -> work/<name>/cup<i>-crop.png (square, for the image model)
    pipeline.py paste <name> <i> <edited file>      paste back only the masked cup area -> work/<name>/nocup.png
    pipeline.py finish <name>                       work/<name>/final.png (or nocup/base) -> site-src/assets/<name>.jpg

Coordinates in manifest.json are in the 3840 px picture. Work folder: HERO4K_WORK (default scripts/hero-4k/work).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
import qa

HERE, ROOT, WORK, W4 = qa.HERE, qa.ROOT, qa.WORK, qa.TARGET_W
MAN = os.path.join(HERE, "manifest.json")


def man():
    return json.load(open(MAN))


def save_man(m):
    json.dump(m, open(MAN, "w"), indent=1)


def wd(name):
    d = os.path.join(WORK, name); os.makedirs(d, exist_ok=True); return d


def orig(name):
    return Image.open(os.path.join(HERE, "originals", name + ".jpg")).convert("RGB")


def target_size(name):
    w, h = orig(name).size
    return W4, round(W4 * h / w)


def soft_mask(size, pts, grow, feather):
    """L mask of a polygon, grown by `grow` px and feathered by `feather` px."""
    m = Image.fromarray((qa.poly_mask((size[1], size[0]), pts) * 255).astype(np.uint8))
    if grow:
        m = m.filter(ImageFilter.MaxFilter(2 * grow + 1))
    return m.filter(ImageFilter.GaussianBlur(feather)) if feather else m


def merge_detail(orig, up, grain=1.4):
    """The upscaler's picture where the original has real detail, the original (enlarged) where it is flat.
    Upscalers invent texture on flat walls and leave tile seams there; nothing is lost by not using them there."""
    W, H = up.size
    g = qa.gray(np.asarray(orig.filter(ImageFilter.GaussianBlur(1.0))))
    gy, gx = np.gradient(g)
    e = Image.fromarray(np.clip(np.hypot(gx, gy) * 12, 0, 255).astype(np.uint8))
    e = e.filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(8))     # reach 10 px around any edge
    m = np.clip((np.asarray(e, float) - 40) / 50, 0, 1)                           # gradient of ~3.3 to ~7.5 per px
    # and only where the upscaler was faithful: seen at the original's size, its picture must match the original.
    # Where it redrew fine detail (small text above all), the original is kept.
    small = np.asarray(up.resize(orig.size, Image.LANCZOS))
    f = Image.fromarray((np.clip(qa.ssim_map(np.asarray(orig), small, r=3), 0, 1) * 255).astype(np.uint8))
    f = f.filter(ImageFilter.GaussianBlur(2)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(3))
    m = m * np.clip((np.asarray(f, float) / 255 - 0.87) / 0.08, 0, 1)
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), float)[..., None] / 255
    e4 = np.asarray(e.resize((W, H), Image.BICUBIC), float)[..., None]
    d = np.clip((e4 - 40) / 50, 0, 1)                                              # 1 where the original has detail
    sharp = np.asarray(orig.resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.0, percent=70, threshold=2))).astype(float)
    flat = np.asarray(orig.filter(ImageFilter.GaussianBlur(1.2)).resize((W, H), Image.BICUBIC)).astype(float)
    flat += np.random.default_rng(11).normal(0, grain, (H, W, 1))                   # fine grain, so flat areas are not plastic
    keep = sharp * d + flat * (1 - d)                                               # the original: crisp on detail, smooth on flat
    out = np.asarray(up).astype(float) * m + keep * (1 - m)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def normalise(name, src):
    im = Image.open(src).convert("RGB")
    tw, th = target_size(name)
    # the upscaler keeps the aspect; bring it to exactly 3840 wide
    if im.size != (tw, th):
        im = im.resize((tw, th), Image.LANCZOS)
    d = wd(name)
    im.save(os.path.join(d, "upscaled.png")); merge_detail(orig(name), im).save(os.path.join(d, "base.png"))
    for f in ("nocup.png", "final.png", "base-kept.png"):   # later stages are stale now
        if os.path.exists(os.path.join(d, f)):
            os.remove(os.path.join(d, f))
    print(name, "normalised to", im.size, "from", Image.open(src).size)


def text(name):
    m = man(); e = m["images"][name]
    d = wd(name)
    base = Image.open(os.path.join(d, "base.png")).convert("RGB")
    big = orig(name).resize(base.size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.4, percent=60, threshold=2))
    for r in e.get("text_fallback", []):
        x0, y0, x1, y1 = r
        mk = Image.new("L", base.size, 0)
        mk.paste(255, (x0, y0, x1, y1))
        mk = mk.filter(ImageFilter.GaussianBlur(12))
        base = Image.composite(big, base, mk)
    base.save(os.path.join(d, "base.png"))
    print(name, "restored", len(e.get("text_fallback", [])), "text regions from the original")


def flat_fill(im, box, feather=14, ring=70, avoid=()):
    """Replace a patch of plain wall (steam above a cup) with the wall's own smooth gradient: a quadratic
    surface fitted per channel to the wall just around the box, plus the same fine grain as the rest."""
    a = np.asarray(im).astype(float); H, W = a.shape[:2]
    x0, y0, x1, y1 = box
    yy, xx = np.mgrid[max(0, y0 - ring):min(H, y1 + ring), max(0, x0 - ring):min(W, x1 + ring)]
    inside = (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
    use_wall = np.ones(inside.shape, bool)
    for ax0, ay0, ax1, ay1 in avoid:      # not wall: leave out of the fit and out of the fill
        use_wall &= ~((xx >= ax0) & (xx < ax1) & (yy >= ay0) & (yy < ay1))
    use = ~inside & use_wall
    u, v = (xx - x0) / 100.0, (yy - y0) / 100.0
    A = np.stack([np.ones_like(u), u, v, u * u, u * v, v * v], -1)
    sub = a[yy, xx]
    fit = np.empty_like(sub)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A[use], sub[..., c][use], rcond=None)
        fit[..., c] = A @ coef
    fit += np.random.default_rng(5).normal(0, 1.4, fit.shape[:2] + (1,))
    mk = Image.new("L", (W, H), 0); mk.paste(255, (x0, y0, x1, y1))
    mk = np.asarray(mk.filter(ImageFilter.GaussianBlur(feather)), float)[yy, xx][..., None] / 255
    mk = mk * use_wall[..., None]      # never over something that is not wall (a desk edge under the box)
    a[yy, xx] = sub * (1 - mk) + fit * mk
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def crop(name, i):
    e = man()["images"][name]; c = e["cups"][i]; d = wd(name)
    src = os.path.join(d, "nocup.png") if os.path.exists(os.path.join(d, "nocup.png")) else os.path.join(d, "base.png")
    x, y, s = c["crop"]
    Image.open(src).convert("RGB").crop((x, y, x + s, y + s)).save(os.path.join(d, f"cup{i}-crop.png"))
    print(name, "cup", i, "crop", (x, y, s), "from", os.path.basename(src))


def paste(name, i, edited):
    m = man(); e = m["images"][name]; c = e["cups"][i]; d = wd(name)
    src = os.path.join(d, "nocup.png") if os.path.exists(os.path.join(d, "nocup.png")) else os.path.join(d, "base.png")
    base = Image.open(src).convert("RGB")
    x, y, s = c["crop"]
    ed = Image.open(edited).convert("RGB")
    if ed.size != (s, s):
        ed = ed.resize((s, s), Image.LANCZOS)
    # treat the edit as the picture was treated: its flat areas smoothed the same way, so the patch matches
    k = orig(name).size[0] / W4
    ed = merge_detail(ed.resize((round(s * k), round(s * k)), Image.LANCZOS), ed)
    before = np.asarray(base.crop((x, y, x + s, y + s)))
    local = [(px - x, py - y) for px, py in c["mask"]]
    hard = qa.grow(qa.poly_mask((s, s), local), c.get("grow", 24))
    # alignment guard: the ring just outside the mask must match the picture; try small shifts if it does not
    best = (qa.ring_diff(before, np.asarray(ed), hard, 40), 0, 0)
    if best[0] > qa.T["ring"]:
        a = np.asarray(ed)
        for dy in range(-6, 7):
            for dx in range(-6, 7):
                r = qa.ring_diff(before, np.roll(np.roll(a, dy, 0), dx, 1), hard, 40)
                if r < best[0]:
                    best = (r, dx, dy)
        if best[1] or best[2]:
            ed = Image.fromarray(np.roll(np.roll(np.asarray(ed), best[2], 0), best[1], 1))
    # light match: the model may relight its picture a little. Measure the smooth difference from the photograph
    # in a band just outside the mask, carry it across the mask, and add it to the edit, so the patch meets the
    # photograph at the same brightness and colour all the way round.
    band = qa.grow(hard, 60) & ~hard
    a_ed = np.asarray(ed).astype(float)
    diff = (before.astype(float) - a_ed) * band[..., None]
    # worked out at 1/8 size so the average reaches right across the mask, then enlarged smoothly
    q = 8; n8 = s // q
    small = lambda x: x[:n8 * q, :n8 * q].reshape(n8, q, n8, q).mean((1, 3)).astype(np.float32)
    sm = lambda x: qa.box_blur(qa.box_blur(qa.box_blur(x, 14), 14), 14)
    wgt = sm(small(band.astype(np.float32)))
    corr = np.stack([sm(small(diff[..., k])) for k in range(3)], -1) / np.maximum(wgt[..., None], 1e-5)
    corr = np.clip(corr, -40, 40)
    corr = np.stack([np.asarray(Image.fromarray(corr[..., k]).resize((s, s), Image.BICUBIC)) for k in range(3)], -1)
    ed = Image.fromarray(np.clip(a_ed + corr, 0, 255).astype(np.uint8))
    c["ring_raw"] = round(best[0], 2)
    c["ring"] = round(qa.ring_diff(before, np.asarray(ed), hard, 40), 2); c["shift"] = [best[1], best[2]]
    mk = soft_mask((s, s), local, c.get("grow", 24), c.get("feather", 16))
    out = base.copy()
    out.paste(Image.composite(ed, base.crop((x, y, x + s, y + s)), mk), (x, y))
    if c.get("fill"):
        out = flat_fill(out, c["fill"], avoid=c.get("fill_avoid", ()))
    out.save(os.path.join(d, "nocup.png"))
    if not os.path.exists(os.path.join(d, "base-kept.png")):
        base.save(os.path.join(d, "base-kept.png"))
    save_man(m)
    print(name, "cup", i, "pasted; ring difference", c["ring"], "(before light match", c["ring_raw"], ") shift", c["shift"], "PASS" if c["ring"] <= qa.T["ring"] else "FAIL (re-run the edit)")


def finish(name):
    d = wd(name)
    for f in ("final.png", "nocup.png", "base.png"):
        p = os.path.join(d, f)
        if os.path.exists(p):
            Image.open(p).convert("RGB").save(os.path.join(ROOT, "site-src/assets", name + ".jpg"), "JPEG", quality=86, optimize=True, progressive=True)
            print(name, "written from", f, os.path.getsize(os.path.join(ROOT, "site-src/assets", name + ".jpg")) // 1024, "KB"); return
    sys.exit("nothing to finish for " + name)


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        print(__doc__); sys.exit(2)
    {"normalise": lambda: normalise(a[1], a[2]), "text": lambda: text(a[1]), "crop": lambda: crop(a[1], int(a[2])),
     "paste": lambda: paste(a[1], int(a[2]), a[3]), "finish": lambda: finish(a[1])}[a[0]]()
