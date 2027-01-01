"""Surface maps for the boats and their crews: python3 tools/surf/boat_maps.py SRC_DIR   (SRC_DIR holds Meshy's own p1..p4.glb)"""
import numpy as np, json, struct, io, sys
from PIL import Image
R = '/home/claude/propulsion-lab/'; rng = np.random.default_rng(4)
def noise(n, f, seed=0):  # joins up with itself
    g = np.random.default_rng(seed).random((f, f)); x = np.arange(n) * f / n; i = x.astype(int); t = x - i; t = t * t * (3 - 2 * t); a = g[np.ix_(i, i)]; b = g[np.ix_(i, (i + 1) % f)]; c = g[np.ix_((i + 1) % f, i)]; d = g[np.ix_((i + 1) % f, (i + 1) % f)]; T, U = t[None, :], t[:, None]; return (a * (1 - T) + b * T) * (1 - U) + (c * (1 - T) + d * T) * U
def fbm(n, f, o=5, seed=0): return sum(noise(n, f * 2 ** k, seed + k) * .5 ** (k + 1) for k in range(o)) / (1 - .5 ** o)
def normal(h, k): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; v = np.stack([-dx, dy, np.ones_like(h)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); return ((v * .5 + .5) * 255 + .5).astype(np.uint8)
def save(a, f, q=88): Image.fromarray(a).save(R + 'tex/' + f, quality=q, method=6)
n = 512; Y, X = np.mgrid[0:n, 0:n] / n
# canvas: over and under, 32 threads to the tile, and a slow pucker through it
t = 32; wx, wy = np.abs(np.sin(np.pi * X * t)), np.abs(np.sin(np.pi * Y * t)); ck = ((X * t).astype(int) + (Y * t).astype(int)) % 2; h = np.where(ck, wx ** .6 * (.6 + .4 * wy), wy ** .6 * (.6 + .4 * wx)) * .5 + fbm(n, 6, 3, 1) * 1.6; save(normal(h, 2.2), 'bt_cloth_n.webp')
# non-slip: a field of little lozenges moulded into the deck, worn
u, v = (X * 12) % 1 - .5, (Y * 12 + .5 * ((X * 12).astype(int) % 2)) % 1 - .5; loz = np.clip((.40 - np.abs(u) * .9 - np.abs(v)) * 12, 0, 1); h = loz * .8 * (.55 + .6 * fbm(n, 8, 3, 2)) + fbm(n, 48, 2, 3) * .5; save(normal(h, 2.0), 'bt_deck_n.webp')
# vinyl and gelcoat: a fine skin, creases
c = 1 - np.abs(fbm(n, 24, 4, 5) * 2 - 1); h = c ** 3 * .9 + fbm(n, 60, 2, 6) * .5; save(normal(h, 1.6), 'bt_vinyl_n.webp')
# what the sea leaves on everything: r dirt, g roughness, b scratches
n = 1024; Y, X = np.mgrid[0:n, 0:n] / n; d = np.clip((fbm(n, 5, 6, 11) - .42) * 3, 0, 1) * np.clip((fbm(n, 30, 3, 12) - .3) * 2, 0, 1); salt = np.clip((fbm(n, 9, 6, 13) - .5) * 4, 0, 1); sc = np.zeros((n, n))
for _ in range(260):
    x, y, a, l = rng.random() * n, rng.random() * n, rng.normal(0, .35), rng.integers(20, 220); i = np.arange(l); xx = (x + i * np.cos(a)).astype(int) % n; yy = (y + i * np.sin(a)).astype(int) % n; sc[yy, xx] = np.maximum(sc[yy, xx], rng.random() * np.sin(np.pi * i / l))
save((np.stack([d, .35 + .5 * salt + .15 * d, sc], -1).clip(0, 1) * 255).astype(np.uint8), 'bt_wear.webp')
# the people: their colour at full size, and from it the weave and folds as a surface, and how shiny each bit is
for k in (1, 2, 3, 4):
    b = open(f'{sys.argv[1]}/p{k}.glb', 'rb').read(); m = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + m]); v = j['bufferViews'][j['images'][0]['bufferView']]; o = 28 + m + v.get('byteOffset', 0); im = Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB'); print(k, im.size); im = im.resize((2048, 2048), Image.LANCZOS); im.save(R + f'tex/tecrowd{k}_c.webp', quality=80, method=6)
    a = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype(float) / 255; L = a @ [.3, .6, .1]; from scipy.ndimage import gaussian_filter as G; f1 = L - G(L, 2.2); f2 = G(L, 1.5) - G(L, 9); h = np.tanh(f1 * 7) * .5 + np.tanh(f2 * 3) * .9; save(normal(h, 1.5), f'tecrowd{k}_n.webp', 84)
    r, g, bl = a[..., 0], a[..., 1], a[..., 2]; mx, mn = a.max(-1), a.min(-1); sat = (mx - mn) / (mx + 1e-3); skin = (r > g) & (g > bl) & (sat > .25) & (sat < .68) & (r > .28) & ((r - g) > .06); skin = G(skin.astype(float), 2); dark = np.clip((.16 - L) * 9, 0, 1); ro = np.clip(.92 - .40 * skin - .30 * dark * (1 - skin) - np.tanh(f1 * 6) * .12, .3, 1); Image.fromarray((np.stack([np.ones_like(ro), ro, np.zeros_like(ro)], -1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(R + f'tex/tecrowd{k}_r.webp', quality=82, method=6)
