"""The skull kick (Paul's film, 28 Dec): darker grade, a flash as the mask bursts, a jolt of the camera. python3 finish.py in.mp4 out.mp4 [tight]
tight: the boot no longer rests on the mask for a second and a half; the cut hides inside the flash."""
import subprocess, sys, numpy as np, cv2
src, out, tight = sys.argv[1], sys.argv[2], 'tight' in sys.argv
HEAD = next((int(a[5:]) for a in sys.argv if a.startswith('from=')), 0)  # first frame used: from=48 drops the odd step at the start
W, H, FPS, BURST, TOUCH, CUT = 1280, 720, 24, 149, 117, (110, 147)
G = "curves=master='0/0 0.07/0.018 0.2/0.125 0.45/0.375 0.75/0.735 1/1',eq=saturation=1.1,colorbalance=bs=0.03:bm=0.01,vignette=angle=PI/5.2:x0=w*0.55,unsharp=5:5:0.6:5:5:0"
raw = subprocess.Popen(['ffmpeg','-v','error','-i',src,'-vf',G,'-f','rawvideo','-pix_fmt','rgb24','-'], stdout=subprocess.PIPE).stdout.read()
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
idx = [i for i in range(len(F)) if i >= HEAD and not (tight and CUT[0] <= i < CUT[1])]
at = idx.index(CUT[1] if tight else BURST)
af = [] if not tight else ['-filter_complex', f"[1:a]atrim={HEAD/FPS}:{CUT[0]/FPS+.02},asetpts=N/SR/TB,afade=t=in:d=0.15[a];[1:a]atrim={CUT[1]/FPS-.02},asetpts=N/SR/TB[b];[a][b]acrossfade=d=0.04[x]"]
snd = "[x]" if tight else "1:a"
boom = f"[2:a]adelay={int(at/FPS*1000)}:all=1,volume=.8[c];[3:a]adelay={int(at/FPS*1000)}:all=1,volume=.7[d];"
base = (af[1] + ";" if tight else "") + boom + f"[{snd.strip('[]')}][c][d]amix=inputs=3:normalize=0:duration=first,alimiter=limit=.93,volume=-3dB[m]"
enc = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',src,'-i','audio/sfx_blast1.mp3','-i','audio/sfx_mask_clang.mp3','-filter_complex',base,'-map','0:v','-map','[m]','-c:v','libx264','-preset','slow','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',out], stdin=subprocess.PIPE)
y, x = np.mgrid[0:H, 0:W].astype(np.float32); R = np.hypot((x - W*.655), (y - H*.44)); wide = 1/(1+(R/330)**2)
A = np.arctan2(y-H*.44, x-W*.655); ray = sum(np.sin(A*n+p)*a for n,p,a in ((5,.4,.5),(9,2.1,.45),(14,4,.4),(23,1,.3),(37,5,.2))); ray = np.clip(.55+ray*.42, .12, 1.5)**1.6  # light thrown out between the pieces, never a clean ball
near = (np.exp(-(R/95)**2)*1.1 + np.exp(-R/190)*ray*.75)
rng = np.random.default_rng(4)
def ring(im, r, k):  # the shock going out through the rain
    b = np.exp(-((R-r)/34)**2)*k; d = np.maximum(R, 1); return cv2.remap(im, (x-(x-W*.655)/d*b).astype(np.float32), (y-(y-H*.44)/d*b).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
for n, i in enumerate(idx):
    im = F[i]; u = n - at; v = n - TOUCH
    if 0 <= u < 22:
        f = im.astype(np.float32)/255; f = f*f
        lum = [6.5, 3.4, 1.7, .95][u] if u < 4 else .62*np.exp(-(u-4)/4.2); warm = min(1, u/4)
        tint = np.array([1, 1-.42*warm, 1-.74*warm], np.float32)
        f = f*(1+lum*1.6*wide[...,None]*tint) + (near*lum*.9 + wide*lum*.22)[...,None]*tint
        e = min(1, lum*1.5); f = np.sqrt(np.clip(f*(1-e) + (1-np.exp(-f*1.25))*e, 0, 1))  # a soft shoulder, so it blooms and doesn't clip
        k = float(np.exp(-u/4.5)); dx, dy = rng.normal(0, 13, 2)*k; M = cv2.getRotationMatrix2D((W/2, H/2), rng.normal(0,.7)*k, 1+.05*k); M[:,2] += (dx, dy)
        f = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        if u > 0: f = ring(f, 60+u*78, 26*np.exp(-u/5))
        im = (f*255+.5).astype(np.uint8)
    elif not tight and 0 <= v < 6:  # the boot lands: a small kick of light, nothing more
        f = (im.astype(np.float32)/255)**2; k = [.9,.6,.35,.2,.1,.05][v]; b = np.exp(-(np.hypot(x-W*.6, y-H*.42)/150)**2)*k
        f = np.sqrt(np.clip(f*(1+b[...,None]*1.5)+b[...,None]*np.array([.5,.42,.32],np.float32),0,1)); s = 5*k; M = np.float32([[1,0,rng.normal(0,s)],[0,1,rng.normal(0,s)]]); im = (cv2.warpAffine(f, M, (W,H), borderMode=cv2.BORDER_REFLECT)*255).astype(np.uint8)
    enc.stdin.write(im.tobytes())
enc.stdin.close(); enc.wait(); print(out, len(idx)/FPS, 'burst at', at/FPS)
