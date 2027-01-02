"""Buck and Tez hand over to Snakes, five times (2 Jan): the booth frames from film.mjs, surf between them, tags, and the sound. python3 edit_hl.py out.mp4  (STILL=n,n for stills)"""
import json,os,sys,glob,subprocess,random,numpy as np
from PIL import Image,ImageDraw,ImageFont
W,H,FPS=1080,1920,24; LEV=json.load(open('/tmp/sn/lev.json')); F='/tmp/sn/film/'; A='/home/claude/propulsion-lab/audio/com/'; HT='/home/claude/propulsion-lab/tools/trailer/cut2/hits/'
EX=json.load(open('/tmp/sn/film.json')); CUTS=['jturn','ptube','jtube','tfront']; NC=27
font=lambda s: ImageFont.truetype('/tmp/sn/orb900.ttf',s)
def pill(im,x,y,t,s,bg,fg,anchor='l'):
    d=ImageDraw.Draw(im,'RGBA'); f=font(s); w=d.textlength(t,font=f); px,py=s*.72,s*.50; x0=x if anchor=='l' else x-w-px*2; d.rounded_rectangle([x0,y,x0+w+px*2,y+s+py*2],radius=(s+py*2)/2 if bg[0]>200 and bg[1]>200 else 12,fill=bg); d.text((x0+px,y+py+s*.5),t,font=f,fill=fg,anchor='lm')
L=[]; starts=[]
for i,e in enumerate(EX):
    starts.append(len(L)/FPS); n=round(e['end']*FPS)
    for f in range(n):
        t=f/FPS; sh=[s for s in e['shots'] if t>=s[0]-1e-6][-1]; L.append(('b',e,f,sh[1],f-int(np.ceil(sh[0]*FPS-1e-6))))
    if i<4:
        fs=sorted(glob.glob(f'/tmp/hd/{CUTS[i]}_*.jpg'))[:NC]; L+=[('s',p,k) for k,p in enumerate(fs)]
TOT=len(L)
def frame(n):
    q=L[n]
    if q[0]=='s': im=Image.open(q[1]).convert('RGB').resize((W,H),Image.LANCZOS); return im
    _,e,f,cam,k=q; im=Image.open(f"{F}{e['k']}_{f:04d}.jpg").convert('RGB').resize((W,H),Image.LANCZOS)
    if cam=='s' and k<3: # the picture tears for a moment as they cut to him
        a=np.array(im); r=random.Random(n)
        y=0
        while y<H: h=r.randint(30,170); a[y:y+h]=np.roll(a[y:y+h],int(r.uniform(-1,1)*(95-30*k)),axis=1); y+=h
        im=Image.fromarray(a)
    d=ImageDraw.Draw(im,'RGBA'); pill(im,W-54,150,'LIVE',34,(226,30,22,255),(255,255,255,255),'r')
    lab={'s':'BEACH CAM','0':'CAM 2','1':'CAM 3','2':'CAM 1','w':'CAM 1'}[cam]; d.text((58,182),lab,font=font(32),fill=(0,0,0,110),anchor='lm'); d.text((56,180),lab,font=font(32),fill=(255,255,255,245),anchor='lm')
    Y=(255,225,15,255); K=(16,16,20,255); G=(16,16,20,150); GW=(255,255,255,190); t=f/FPS; who=next((l['i'] for l in e['lines'] if l['t']-.05<=t<=l['t']+l['d']+.1),None); y=1560
    if cam=='s': pill(im,56,y,'SNAKES',44,Y,K)
    elif cam=='w': pill(im,56,y,{'pipeline':'PIPELINE','jbay':'J-BAY'}[e['spot']],44,Y,K)
    else:
        x=56
        for i,nm in ((0,'BUCK'),(1,'TEZ')):
            if cam in '01' and int(cam)!=i: continue
            pill(im,x,y,nm,44,Y if cam in '01' or who==i else G,K if cam in '01' or who==i else GW); x+=font(44).getlength(nm)+44*1.44+18
    return im
if os.environ.get('STILL'):
    for n in map(int,os.environ['STILL'].split(',')): frame(n).save(f'/tmp/sn/cut/s{n:04d}.jpg',quality=90)
    print(TOT,TOT/FPS,starts); sys.exit()
# ---- sound
SR=48000; N=int(TOT/FPS*SR)+SR; mix=np.zeros((N,2),'f4'); xf=lambda *a: subprocess.run(['ffmpeg','-loglevel','error',*a,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
load=lambda p,af='anull': np.frombuffer(xf('-i',p,'-af',af),'f4').reshape(-1,2)
def put(x,t,g=1.):
    i=int(t*SR); x=x[:max(0,N-i)]; mix[i:i+len(x)]+=x*g
bed=load(A+'beach.mp3'); bed=np.tile(bed,(N//len(bed)+1,1))[:N]; env=np.full(N,.16,'f4')
for i,e in enumerate(EX):
    t0=starts[i]
    for l in e['lines']: put(load(A+l['f']+'.mp3','highpass=f=190,equalizer=f=2600:t=q:w=0.9:g=4.5' if l['i']==2 else 'highpass=f=70'),t0+l['t'],10**((-18.5-LEV[l['f']]+{0:-.5,1:.5,2:0}[l['i']])/20))
    for j,s in enumerate(e['shots']):
        if s[1]=='s': b=e['shots'][j+1][0] if j+1<len(e['shots']) else e['end']; env[int((t0+s[0])*SR):int((t0+b)*SR)]=.85
    if i<4: te=t0+round(e['end']*FPS)/FPS; env[int(te*SR):int((te+NC/FPS)*SR)]=.7; put(load(HT+['mid3','low1','mid3','low2'][i]+'.mp3'),te-.28,.55)
k=np.hanning(int(.09*SR)); k/=k.sum(); env=np.convolve(env,k,'same'); mix+=bed*env[:,None]; mix=mix[:int(TOT/FPS*SR)]; fo=int(.5*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]; mix.astype('f4').tofile('/tmp/sn/cut/mix.raw')
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','/tmp/sn/cut/mix.raw','-af','loudnorm=I=-14:TP=-1.2:LRA=9','-ar','48000','/tmp/sn/cut/mix.wav'],check=True)
p=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','/tmp/sn/cut/mix.wav','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',sys.argv[1]],stdin=subprocess.PIPE)
for n in range(TOT): p.stdin.write(frame(n).tobytes())
p.stdin.close(); p.wait(); print('ok',TOT/FPS)
