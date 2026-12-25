# The nightingale's first line. python3 tools/bird/bird.py raw.mp4 out.mp4   (raw: Seedance job 7178e19a, 4 s)
# Slowed to 20 pictures a second with the camera moving at 40; a push in to the bird, then the world rolls over so she is upright and the bird isn't, which is how the game shot after it sees her.
import sys, cv2, numpy as np, subprocess, os
raw, out = sys.argv[1:]; c = cv2.VideoCapture(raw); F = []
while True:
    ok, f = c.read()
    if not ok: break
    F.append(f)
W, H, FPS = 1280, 720, 40; N = len(F) * 2; T = N / FPS
e = lambda u: (lambda u: u*u*u*(u*(u*6-15)+10))(min(1, max(0, u)))
BX, BY = .497, .50
def cam(t):
    p = e((t - .1) / 3.0); r = e((t - 3.0) / 1.45); th = 180 * r; z = 1 + .38 * p; z = z + .42 * np.sin(np.pi * r) ** 2
    # where the bird sits on the screen: middle at first, then up a little, clear of the card
    sx, sy = .5, BY - .09 * p; px, py = BX * W, (BY + .035 * p) * H
    a = np.deg2rad(th); C, S = np.cos(a) * z, np.sin(a) * z
    return np.float32([[C, -S, sx * W - C * px + S * py], [S, C, sy * H - S * px - C * py]])
os.makedirs('/tmp/bird', exist_ok=True)
G = open(os.path.join(os.path.dirname(__file__), '../film_grade.txt')).read().strip()
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', 'audio/bird_lost.mp3', '-stream_loop', '-1', '-i', 'audio/sfx_rain.mp3', '-filter_complex',
    f"[0:v]{G},format=yuv420p[v];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=4.5dB,aecho=0.9:0.7:90|210|380:0.16|0.10|0.06,adelay=450:all=1,apad=whole_dur={T}[b];[2:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{T},volume=-9dB,afade=t=in:d=0.3[r];[b][r]amix=inputs=2:normalize=0,atrim=0:{T},alimiter=limit=.87:level=0,afade=t=out:st={T-.35}:d=0.35[a]",
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
for i in range(N):
    t = i / FPS; src = F[i // 2]; sub = 6 if 3.0 < t < 4.5 else 1; acc = np.zeros((H, W, 3), np.uint16)
    for k in range(sub): acc += cv2.warpAffine(src, cam(t + k / sub * .5 / FPS), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    ff.stdin.write((acc // sub).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait(); print(len(F), 'frames', T, 's')
