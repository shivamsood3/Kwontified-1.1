"""Known-answer tests for the hero-4k QA checks. Run: python3 scripts/hero-4k/test_qa.py"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import qa

rng = np.random.default_rng(7)
base = (rng.random((240, 400, 3)) * 255).astype(np.uint8)
# smooth it a little so it has structure, not pure noise
base = qa.box_blur(base.astype(np.float32), 2).astype(np.uint8)
n = 0

def ok(name, cond):
    global n
    if not cond: print("FAILED", name); sys.exit(1)
    n += 1

# Q2: an identical pair is perfectly similar; a shifted-colour pair is not
ok("ssim identical", qa.ssim(base, base) > 0.999)
ok("ssim differs", qa.ssim(base, 255 - base) < 0.5)
# Q3: a blurred picture has less edge energy than the sharp one
ok("sharpness", qa.edge_energy(qa.box_blur(base.astype(np.float32), 3)) < qa.edge_energy(base) * 0.8)
# Q5: one changed pixel outside the mask is caught; changes inside the mask are allowed
mask = np.zeros((240, 400), bool); mask[100:140, 150:250] = True
edit = base.copy(); edit[110:130, 160:240] = 0
ok("outside clean", qa.outside_diff(base, edit, mask) == 0)
edit[5, 5, 0] ^= 255
ok("outside dirty", qa.outside_diff(base, edit, mask) == 1)
# ring continuity: untouched ring is zero, a shifted scene is not
ok("ring same", qa.ring_diff(base, base, mask, 20) == 0)
ok("ring shifted", qa.ring_diff(base, np.roll(base, 3, axis=1), mask, 20) > 2)
# Q7: corner error is the largest corner distance
q = [(10, 10), (110, 12), (112, 80), (9, 78)]
ok("corner zero", qa.corner_error(q, q) == 0)
ok("corner off", abs(qa.corner_error(q, [(13, 14)] + q[1:]) - 5.0) < 1e-6)
print(f"{n} passed")
