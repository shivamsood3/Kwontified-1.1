"""python3 test_pipeline.py : flat areas come from the original (no invented texture), detailed areas from the upscaler."""
import numpy as np
from PIL import Image, ImageDraw
import pipeline

def make():
    o = Image.new("RGB", (400, 200), (120, 100, 140))
    d = ImageDraw.Draw(o)
    for i in range(12):                       # a detailed object on the right
        d.line((260 + i * 10, 40, 260 + i * 10, 160), fill=(20, 20, 30), width=3)
    up = o.resize((800, 400), Image.LANCZOS)
    a = np.asarray(up).astype(float)
    rng = np.random.default_rng(1)
    a[:, :400] += rng.normal(0, 14, (400, 400, 1))   # the upscaler invents texture on the flat wall
    a[150:250, 600:700] = (250, 250, 250)            # and this is what it drew inside the detailed object
    return o, Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def test_flat_areas_follow_the_original():
    o, up = make()
    out = np.asarray(pipeline.merge_detail(o, up)).astype(float)
    assert out[50:350, 50:300].std(axis=(0, 1)).max() < 4, out[50:350, 50:300].std(axis=(0, 1))   # texture gone (only fine grain left)
    assert np.abs(out[50:350, 50:300].mean(axis=(0, 1)) - np.array([120, 100, 140])).max() < 2

def test_detailed_areas_follow_the_upscaler():
    o, up = make()
    out = np.asarray(pipeline.merge_detail(o, up)).astype(float)
    assert np.abs(out[180:220, 630:670] - 250).max() < 8

def test_flat_fill_removes_a_blotch_and_keeps_the_gradient():
    yy, xx = np.mgrid[0:300, 0:400]
    a = np.stack([100 + xx * 0.1, 90 + yy * 0.05, 130 + xx * 0.02], -1)
    b = a.copy(); b[120:180, 150:250] += 25                       # steam
    out = np.asarray(pipeline.flat_fill(Image.fromarray(b.astype(np.uint8)), [130, 100, 270, 200])).astype(float)
    assert np.abs(out[110:190, 140:260] - a[110:190, 140:260]).mean() < 2.5
    assert np.abs(out[:40] - b[:40].astype(np.uint8)).max() == 0   # far from the box nothing moves

if __name__ == "__main__":
    n = 0
    for k, f in list(globals().items()):
        if k.startswith("test_"):
            f(); n += 1
    print(n, "passed")
