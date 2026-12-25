#!/usr/bin/env python3
# Keekeeoke's nod for the crew roll call (Paul, 25 Dec: no line, he just nods). Built from his own CRT feed, no render:
# the closed-mouth, slow-blink stretch at the end is played back and forth while a smooth warp tips his head down and up.
#   python3 tools/keekee_nod.py audio/keekee_feed.mp4 audio/keekee_nod.mp4
import cv2, numpy as np, subprocess, sys
cap = cv2.VideoCapture(sys.argv[1]); F = []
while True:
    ok, f = cap.read()
    if not ok: break
    F.append(f)
H, W = F[0].shape[:2]; X, Y = np.meshgrid(np.arange(W, dtype='f4'), np.arange(H, dtype='f4'))
order = list(range(119, 111, -1)) + list(range(111, 97, -1)) + list(range(98, 120)) + list(range(119, 112, -1)) + list(range(112, 120))
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def tip(t):   # one clear dip, then a small follow-through
    return 21 * float(ss(.30, .72, t) - ss(.86, 1.45, t)) + 3.5 * float(ss(1.45, 1.65, t) - ss(1.70, 2.05, t))
mx = np.exp(-(np.abs(X - 158) / 88) ** 4)                       # his head, not the wall behind
my = np.interp(Y[:, 0], [0, 22, 80, 130, 175, 212, 239], [0, .55, 1.1, 1.12, .85, .3, 0]).astype('f4')[:, None]
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[2]], stdin=subprocess.PIPE)
for i, k in enumerate(order):
    d = tip(i / 24) * mx * my
    p.stdin.write(cv2.remap(F[min(k, len(F) - 1)], X, Y - d, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).tobytes())
p.stdin.close(); p.wait(); print(len(order) / 24, 's')
