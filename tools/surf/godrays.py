"""Soft shafts of light from a low sun, laid over frames already shot. Finds the sun, keeps only what is brighter than the sky, smears it away from the sun, adds it back.
   python3 tools/surf/godrays.py IN_DIR OUT_DIR [strength]"""
import sys, glob, os, cv2, numpy as np
a, b, k = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else .5; os.makedirs(b, exist_ok=True); S = None
H = None
for f in sorted(glob.glob(a + '/f*.jpg')):
    im = cv2.imread(f).astype(np.float32) / 255; h, w = im.shape[:2]; lum = cv2.GaussianBlur(im.min(2), (0, 0), w / 160)
    if S is None: y, x = np.unravel_index(np.argmax(cv2.GaussianBlur(im.sum(2)[:int(h * .62)], (0, 0), w / 60)), (int(h * .62), w)); S = (float(x), float(y)); print('sun at', S)
    yy, xx = np.mgrid[0:h, 0:w]; d = np.hypot(xx - S[0], yy - S[1]) / w
    src = im * np.clip((lum - .52) / .4, 0, 1)[..., None] * np.exp(-(d / .30) ** 2)[..., None]
    r, z = src, 1.0
    for i in range(8):  # each pass doubles the reach of the one before
        s = 1 + .012 * 2 ** i; M = np.float32([[s, 0, S[0] * (1 - s)], [0, s, S[1] * (1 - s)]]); r = (r + .93 * cv2.warpAffine(r, M, (w, h), flags=cv2.INTER_LINEAR)) / 1.93
    # gaps in the cloud: a fan of soft beams of different widths that drift very slowly and close up on themselves over the loop
    th = np.arctan2(yy - S[1], xx - S[0]); u = 2 * np.pi * (int(os.path.basename(f)[1:5]) % 144) / 144
    fan = sum(w_ * np.sin(n_ * th + p_ + q_ * np.sin(u + p_)) for n_, w_, p_, q_ in ((5, .8, .4, .5), (8, .7, 2.1, -.6), (13, .6, 4.0, .6), (21, .25, 1.2, -.7)))
    r = r * (.25 + 1.5 * np.clip(.35 + .5 * fan, 0, 1) ** 1.6)[..., None] * np.exp(-(d / .42) ** 2)[..., None]
    r = cv2.GaussianBlur(r, (0, 0), w / 400) * np.array([.62, .86, 1.12], np.float32) * k * (1 - np.exp(-d / .05))[..., None]
    cv2.imwrite(os.path.join(b, os.path.basename(f)), (np.clip(1 - (1 - im) * (1 - np.clip(r, 0, .8)), 0, 1) * 255).astype(np.uint8), [1, 95])
