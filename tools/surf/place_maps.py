"""The backgrounds and sand round the commentary tent, from pictures of the real beaches (/tmp/pano, taken with the game's own renderer): python3 tools/surf/place_maps.py"""
import sys; sys.argv = ['x', '/nowhere']; import numpy as np; from PIL import Image
src = open('/home/claude/propulsion-lab/tools/surf/boat_maps.py').read().split('# canvas: over')[0]; exec(src)
for w, a, b in (('pipeline', 'pl_0', 'pe'), ('jbay', 'jb_0', 'je'), ('teahupoo', 'te_0', 'ue'), ('nazare', 'na_0', 'ne')):
    for f, o in (('px', 'land'), ('nx', 'sea')):
        if w == 'nazare' and f == 'px': f = 'dr'  # turned to have the lighthouse in it
        try: im = Image.open(f'/tmp/pano/{a}_{f}.png').convert('RGB')
        except FileNotFoundError: continue
        if o == 'sea' and w not in ('pipeline', 'jbay'): continue
        if w == 'jbay': im = im.transpose(Image.FLIP_LEFT_RIGHT)  # that whole beach is seen in a mirror in the game
        im.crop((0, 0, 1400, 742)).save(R + f'tex/pl_{w}_{o}.webp', quality=86, method=6)
    # all round, small, for the light: looking out of the tent the sea is ahead (+z), the land behind
    H, W_ = 128, 256; F = {k: np.asarray(Image.open(f'/tmp/pano/{b}_0_{k}.png').convert('RGB')).astype(float) for k in ('px', 'nx', 'py', 'ny', 'pz', 'nz')}; out = np.zeros((H, W_, 3)); fl = -1 if w == 'jbay' else 1
    for j in range(H):
        for i in range(W_):
            th = np.pi * (j + .5) / H; ph = (i + .5) / W_ * 2 * np.pi - np.pi; d = np.array([np.cos(ph) * np.sin(th), np.cos(th), np.sin(ph) * np.sin(th)])  # three's own way of reading an equirect: u = atan2(z, x)
            x, y, z = -d[2], d[1], d[0] * fl; ax, ay, az = abs(x), abs(y), abs(z)  # booth to world: its front (+z) is out to sea (-x)
            if ax >= ay and ax >= az: k, u, v, m = ('px', z, -y, ax) if x > 0 else ('nx', -z, -y, ax)
            elif ay >= az: k, u, v, m = ('py', x, z, ay) if y > 0 else ('ny', x, -z, ay)
            else: k, u, v, m = ('pz', -x, -y, az) if z > 0 else ('nz', x, -y, az)
            n_ = F[k].shape[0]; out[j, i] = F[k][min(n_ - 1, int((v / m * .5 + .5) * n_)), min(n_ - 1, int((u / m * .5 + .5) * n_))]
    sand = {'pipeline': (214, 184, 132), 'jbay': (224, 168, 104), 'teahupoo': (196, 188, 168), 'nazare': (128, 116, 96)}[w]; out[H // 2 + 3:] = np.array(sand) * .8  # it stands on sand, not in the sea
    Image.fromarray(out.astype(np.uint8)).save(R + f'tex/pl_{w}_env.webp', quality=92)
# sand that has been walked on: wind ripple, grain, and a few hundred feet
n = 1024; Y, X = np.mgrid[0:n, 0:n] / n; h = fbm(n, 4, 5, 21) * 1.4 + .16 * np.sin(2 * np.pi * (Y * 22 + 1.6 * fbm(n, 4, 3, 22))) * np.clip((fbm(n, 5, 3, 23) - .45) * 4, 0, 1) + fbm(n, 90, 3, 24) * .22
yy, xx = np.mgrid[-34:34, -34:34]
for _ in range(330):
    cx, cy, a, s = rng.integers(0, n), rng.integers(0, n), rng.normal(0, .9), rng.uniform(.8, 1.15); u = (xx * np.cos(a) + yy * np.sin(a)) / s; v = (-xx * np.sin(a) + yy * np.cos(a)) / s; e = np.sqrt((v / 25) ** 2 + (u / (9 + 2 * np.sign(v) * (v > 0))) ** 2); foot = -np.exp(-np.clip(e, 0, 9) ** 4) * .55 + .28 * np.exp(-((e - 1.18) / .16) ** 2); ix, iy = (cx + xx) % n, (cy + yy) % n; h[iy, ix] = h[iy, ix] * (1 - .6 * np.exp(-e ** 4)) + foot * .9
save(normal(h, 3.4), 'pl_sand_n.webp', 86); g = (.62 + .30 * (h - h.min()) / (h.max() - h.min()) + .10 * (fbm(n, 120, 2, 27) - .5)); sp = (rng.random((n, n)) > .9975) * .35; save((np.stack([g - sp] * 3, -1).clip(0, 1) * 255).astype(np.uint8), 'pl_sand_c.webp', 84)
