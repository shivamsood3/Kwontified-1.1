"""python3 test_screens.py : the warp lands a known pattern on a known quad, and refine() finds a screen's corners."""
import numpy as np
from PIL import Image, ImageDraw
import screens, qa

def test_homography_roundtrip():
    q = [(100.0, 80.0), (700.0, 95.0), (690.0, 430.0), (110.0, 420.0)]
    H = screens.homography([(0, 0), (1600, 0), (1600, 900), (0, 900)], q)
    assert np.abs(screens.apply_h(H, [(0, 0), (1600, 0), (1600, 900), (0, 900)]) - np.array(q)).max() < 1e-6

def test_warp_lands_on_quad():
    cap = Image.new("RGB", (1600, 900), (255, 255, 255))
    ImageDraw.Draw(cap).rectangle((0, 0, 799, 899), fill=(20, 40, 80))
    q = [(100.0, 80.0), (700.0, 95.0), (690.0, 430.0), (110.0, 420.0)]
    art, cov = screens.warp(cap, q, (800, 500))
    c = np.asarray(cov) > 127
    want = qa.poly_mask((500, 800), q)
    assert (c ^ want).sum() < 0.01 * want.sum(), (c ^ want).sum()
    a = np.asarray(art)
    assert a[250, 250, 2] < 120 and a[250, 550, 2] > 200   # navy half on the left, white on the right

def test_refine_finds_corners():
    im = Image.new("RGB", (800, 500), (30, 30, 34))
    q = [(100.0, 80.0), (700.0, 95.0), (690.0, 430.0), (110.0, 420.0)]
    ImageDraw.Draw(im).polygon(q, fill=(235, 238, 240))
    rough = [(105, 86), (694, 90), (695, 424), (104, 426)]
    got = screens.refine(im, rough)
    err = qa.corner_error(q, got)
    assert err <= 1.5, err

def test_refine_dark_screen():
    im = Image.new("RGB", (800, 500), (200, 200, 205))
    q = [(100.0, 80.0), (700.0, 95.0), (690.0, 430.0), (110.0, 420.0)]
    ImageDraw.Draw(im).polygon(q, fill=(20, 30, 50))
    got = screens.refine(im, [(96, 85), (704, 91), (686, 426), (114, 424)], inside="dark")
    assert qa.corner_error(q, got) <= 1.5

if __name__ == "__main__":
    n = 0
    for k, f in list(globals().items()):
        if k.startswith("test_"):
            f(); n += 1
    print(n, "passed")
