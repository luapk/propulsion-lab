# SICK RIDE's sounds: Paul's picks (26 Dec 2026) and the music loop, packed as base64 mp3 into sickride/snd.js.  python3 tools/arcade/pack.py <folder with the wavs and coin_op_breaker.mp3>
import numpy as np, subprocess, sys, base64, json, os
S=sys.argv[1]; T='/tmp/sn'; os.makedirs(T,exist_ok=True); SR=44100
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
def lufs(x):
    r=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-af','ebur128','-f','null','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stderr.decode(); return float(r.rsplit('I:',1)[1].split('LUFS')[0])
def enc(x,n,br):
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-b:a',br,f'{T}/{n}.mp3'],input=x.astype(np.float32).tobytes(),check=True); return 'data:audio/mpeg;base64,'+base64.b64encode(open(f'{T}/{n}.mp3','rb').read()).decode()
P=int(.2*SR); out={}; loops={}
# the loop points sit 50 ms in, with 200 ms of the start repeated after the end, so an mp3 decoder's own delay can't put a gap in the join
# Coin Op Breaker (Paul's), the whole game's theme: it isn't sample-exact, so its join was found by ear-like comparison: 24 bars (149.8 bpm) from 17.25 s sound the most alike; the hits are lined up here to the millisecond
x=rd(f'{S}/coin_op_breaker.mp3'); m=x.mean(1); H=44; nf=len(m)//H; e=np.sqrt((m[:nf*H].reshape(-1,H)**2).mean(1)); e=np.convolve(e,np.hanning(7)/3,'same'); o=np.maximum(0,np.diff(np.log(e+.01),n=1)); f=SR/H; i0=int(15.6*f); w=o[i0:i0+int(3.4*f)]; g=[]
for q in range(int(38.38*f),int(38.48*f)): z=o[i0+q:i0+q+len(w)]; g.append((float(np.corrcoef(w,z)[0,1]),q))
q=round(38.4346*f); L=q*H; # the peak of a spectral comparison over nine seconds (l2: .61)
c=0; i1=int(16.9*f); z=(o[i1:i1+int(.8*f)]+o[i1+q:i1+q+int(.8*f)]); j=i1+int(np.argmax(np.convolve(z,np.ones(8),'same'))); s=j*H-int(.006*SR); print('loop',round(L/SR,4),'s, hits match',round(c,3),'join at',round(s/SR,3))
F=int(.012*SR); a=x[:s+L].copy(); r=np.linspace(0,1,F)[:,None]; a[-F:]=a[-F:]*np.cos(r*np.pi/2)+x[s-F:s]*np.sin(r*np.pi/2); a=np.concatenate([a,x[s:s+P]]); a*=10**((-14.7-lufs(a))/20); out['music']=enc(a,'music','144k'); loops['music']=[s/SR+.05,(s+L)/SR+.05]
for n in 'jab3 punch2 kick2 sweep1 fly1 ko2 whiff1 whiff2 block fall crash jump rio_attack rio_hurt pain_punk pain_big pain_boss'.split(): out[n]=enc(rd(f'{S}/{n}.wav'),n,'96k')
open('sickride/snd.js','w').write('window.SR_LOOPS='+json.dumps(loops)+';window.SR_SND='+json.dumps(out)+';\n'); print({k:len(v)//1000 for k,v in out.items()},loops)
