"""python3 test_pipeline.py : flat areas come from the original (no invented texture), detailed areas from the upscaler."""
import numpy as np
from PIL import Image, ImageDraw
import pipeline

def make():
    o = Image.new("RGB", (400, 200), (120, 100, 140))
    ImageDraw.Draw(o).rectangle((280, 40, 360, 160), fill=(20, 20, 30))      # a clean-edged object on the right
    o = o.filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(0.8))
    up = Image.new("RGB", (800, 400), (120, 100, 140))
    ImageDraw.Draw(up).rectangle((560, 80, 721, 321), fill=(20, 20, 30))     # the upscaler draws it crisp, in the same place
    a = np.asarray(up).astype(float)
    a[:, :400] += np.random.default_rng(1).normal(0, 14, (400, 400, 1))      # and invents texture on the flat wall
    return o, Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), up

def test_flat_areas_follow_the_original():
    o, up, _ = make()
    out = np.asarray(pipeline.merge_detail(o, up)).astype(float)
    assert out[50:350, 50:300].std(axis=(0, 1)).max() < 4, out[50:350, 50:300].std(axis=(0, 1))   # texture gone (only fine grain left)
    assert np.abs(out[50:350, 50:300].mean(axis=(0, 1)) - np.array([120, 100, 140])).max() < 2

def test_faithful_edges_follow_the_upscaler():
    o, up, clean = make()
    out = np.asarray(pipeline.merge_detail(o, up)).astype(float)
    assert np.abs(out[120:280, 552:570] - np.asarray(clean).astype(float)[120:280, 552:570]).mean() < 6

def test_changed_fine_detail_falls_back_to_the_original():
    o = Image.new("RGB", (400, 200), (240, 240, 240))
    d = ImageDraw.Draw(o)
    for i in range(20):                                   # "text": fine marks
        d.rectangle((60 + i * 8, 60, 63 + i * 8, 70 + (i % 3) * 4), fill=(20, 20, 20))
    d.rectangle((300, 40, 380, 160), fill=(30, 30, 60))   # a clean-edged object
    o = o.filter(__import__("PIL.ImageFilter", fromlist=["x"]).GaussianBlur(0.8))   # a photograph's edges are never pixel-hard
    up = o.resize((800, 400), Image.LANCZOS)
    a = np.asarray(up).copy()
    rng = np.random.default_rng(3)
    blk = a[110:160, 110:450]                             # the upscaler redraws the marks as different marks
    a[110:160, 110:450] = blk[:, ::-1]
    out = np.asarray(pipeline.merge_detail(o, Image.fromarray(a))).astype(float)
    want = np.asarray(o.resize((800, 400), Image.BICUBIC)).astype(float)
    assert np.abs(out[115:155, 120:440] - want[115:155, 120:440]).mean() < 20, np.abs(out[115:155, 120:440] - want[115:155, 120:440]).mean()
    assert np.abs(out[100:300, 596:604] - np.asarray(up).astype(float)[100:300, 596:604]).mean() < 3   # the faithful edge stays the upscaler's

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
