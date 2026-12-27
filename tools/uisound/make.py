"""Loading done / Play button sounds (27 Dec). Three matched pairs, all built from additive tones: 'ready' leaves its chord hanging, 'play' resolves it. python3 make.py <outdir>"""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; OUT=sys.argv[1]; rng=np.random.default_rng(7)
hz=lambda m:440*2**((m-69)/12)
def flt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=-1)
class Mix:
    def __init__(s,d): s.n=int(d*SR); s.dry=np.zeros((2,s.n)); s.wet=np.zeros((2,s.n))
    def add(s,x,at,v=1,pan=0,send=.3):
        i=int(at*SR); x=x[:max(0,s.n-i)]; a=(pan+1)*np.pi/4; st=np.stack([x*np.cos(a),x*np.sin(a)])*v
        s.dry[:,i:i+len(x)]+=st; s.wet[:,i:i+len(x)]+=st*send
    def out(s,rt=1.2,lo=350,hi=7000,pre=.012):
        n=int(rt*1.3*SR); t=np.arange(n)/SR; ir=rng.standard_normal((2,n))*np.exp(-6.9*t/rt)*np.minimum(1,t/.02); ir=flt(flt(ir,'highpass',lo),'lowpass',hi); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
        w=np.stack([fftconvolve(s.wet[c],ir[c])[:s.n] for c in (0,1)]); p=int(pre*SR); w=np.pad(w,((0,0),(p,0)))[:,:s.n]
        x=s.dry+w; k=int(.12*SR); x[:,-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2; return x
def tone(m,dur,parts,att=.004,det=.0):
    """parts: (ratio, level, seconds to fall by 60 dB)"""
    t=np.arange(int(dur*SR))/SR; x=0
    for r,l,d in parts:
        f=hz(m)*r
        if f<16000: x=x+l*np.exp(-6.9*t/d)*(np.sin(2*np.pi*f*t)+(np.sin(2*np.pi*f*(1+det)*t) if det else 0))/(2 if det else 1)
    return x*(1-np.exp(-t/att*3))
def click(dur,f,v=1): n=int(dur*SR); return flt(rng.standard_normal(n)*np.linspace(1,0,n)**4,'bandpass',[f*.7,f*1.4],1)*v
def thump(f0,f1,dur): t=np.arange(int(dur*SR))/SR; f=f1+(f0-f1)*np.exp(-t*60); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-6.9*t/dur)*(1-np.exp(-t/.0015))
GLASS=[(1,1,1.5),(2,.22,.8),(3.01,.10,.42),(5.4,.045,.16)]; MALLET=[(1,1,.62),(2,.10,.3),(3.98,.20,.13),(9.2,.05,.04)]; SOFT=[(1,1,2.2),(2,.16,1.5),(3,.05,.8)]
S={}
# A Glass. D major with the 9th on top, then home to D
m=Mix(2.3)
for n,at,v,p in [(69,0,.55,-.25),(76,.085,.6,.25),(74,.17,.34,-.4),(78,.17,.42,.05),(81,.17,.5,.4)]: m.add(tone(n,2.2,GLASS,.005,.0012),at,v,p,.35)
S['a_ready']=m.out(1.3)
m=Mix(1.9); m.add(thump(260,120,.09),0,.55,0,.05); m.add(click(.012,3600),0,.35,0,.1)
for n,at,v,p in [(74,.0,.5,0),(62,.045,.4,0),(69,.045,.42,-.35),(78,.045,.42,.35),(86,.075,.26,.1)]: m.add(tone(n,1.8,GLASS,.003,.0012),at,v,p,.3)
S['a_play']=m.out(1.1)
# B Mallet. Rounded wood, quick and dry, F with a 6th
m=Mix(1.5)
for n,at,v,p in [(72,0,.75,-.2),(69,0,.4,-.2),(77,.105,.8,.2),(74,.105,.42,.2),(81,.21,.72,0),(77,.21,.35,-.3),(84,.21,.38,.3)]: m.add(tone(n,1.2,MALLET,.0022),at,v,p,.16)
S['b_ready']=m.out(.7,400,5200)
m=Mix(1.2); m.add(thump(320,150,.07),0,.5,0,.04)
for n,at,v,p in [(65,0,.7,0),(72,0,.5,-.3),(81,0,.38,.3),(77,.075,.62,0),(84,.075,.42,.3),(89,.075,.24,-.2)]: m.add(tone(n,1.1,MALLET,.0018),at,v,p,.15)
S['b_play']=m.out(.7,400,5200)
# C Bloom. A soft chord that opens rather than strikes, one bell on top; Play is a small breath in, then the chord
def bloom(n,dur,att,rel): t=np.arange(int(dur*SR))/SR; e=np.sin(np.minimum(1,t/att)*np.pi/2)**2*np.exp(-np.maximum(0,t-att)*6.9/rel); return e*sum(l*np.sin(2*np.pi*hz(n)*r*(1+d)*t+q) for r,l in((1,1),(2,.18),(3,.05)) for d,q in((-.0016,0),(.0016,1.3)))/2
m=Mix(2.7)
for n,at,v,p in [(64,0,.42,-.5),(71,.05,.42,.5),(74,.1,.36,-.2),(78,.15,.4,.25)]: m.add(bloom(n,2.6,.16,1.7),at,v,p,.4)
m.add(tone(83,2,GLASS,.006,.0014),.27,.34,.1,.6); S['c_ready']=m.out(1.7,320,6000)
m=Mix(2.4); n=int(.17*SR); r=np.linspace(0,1,n); air=flt(rng.standard_normal(n),'bandpass',[1400,5200],1)*r**2.6; air[-240:]*=np.linspace(1,0,240); m.add(air,0,.16,0,.35); m.add(click(.008,2800),0,.45,0,.05); m.add(thump(240,130,.07),0,.38,0,.05)
for n,at,v,p in [(57,.13,.4,0),(69,.13,.42,-.45),(73,.145,.38,.45),(76,.16,.38,-.15),(81,.175,.34,.2)]: m.add(bloom(n,2.2,.035,1.5),at,v,p,.38)
m.add(tone(88,1.6,GLASS,.005,.0014),.19,.2,.1,.6); S['c_play']=m.out(1.5,320,6500)
# what plays today, copied from uiSfx() in index.html
def blip(f0,f1,dur,sq=0,tri=0): t=np.arange(int(dur*SR))/SR; f=f0*(f1/f0)**(t/dur); s=np.sin(2*np.pi*np.cumsum(f)/SR); s=np.sign(s) if sq else 2/np.pi*np.arcsin(s) if tri else s; return s*np.minimum(1,t/.004)*np.exp(np.log(.0008)*np.clip((t-.004)/(dur-.004),0,1))
def tick(dur,f): n=int(dur*SR); return flt((rng.random(n)*2-1)*(1-np.arange(n)/n)**3,'bandpass',[f*.7,f*1.42],1)
m=Mix(.8); m.add(tick(.02,4200),0,.5,0,0)
for a in [(880,900,0,.07,1,.22),(1320,1340,.085,.07,1,.22),(1760,1720,.17,.55,0,.55),(2640,2600,.17,.3,0,.12)]: m.add(blip(a[0],a[1],a[3],a[4]),a[2],a[5],0,0)
S['now_ready']=m.dry
m=Mix(.3); m.add(tick(.012,3200),0,1,0,0); m.add(blip(150,55,.09),0,.9,0,0); m.add(blip(2400,2300,.035,0,1),.004,.3,0,0); m.add(tick(.02,1800),.06,.35,0,0); S['now_play']=m.dry
import json; W={}
for k,x in S.items():
    x=flt(x,'highpass',60); w=int(.12*SR); loud=np.sqrt(np.convolve((flt(x,'highpass',250)**2).mean(0),np.ones(w)/w,'same').max()); x*=.115/loud; pk=abs(x).max()
    if pk>.8: x*=.8/pk
    print(k,'peak %.2f'%abs(x).max(),'len %.2f'%(x.shape[1]/SR),'end %.5f'%abs(x[:,-50:]).max(),'nan',np.isnan(x).any())
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','192k',f'{OUT}/{k}.mp3'],input=x.T.astype('<f4').tobytes(),check=True)
    e=np.array([np.sqrt((c**2).mean()) for c in np.array_split(x.mean(0),44)]); W[k]=[int(max(5,v)) for v in 100*(e/e.max())**.6]
json.dump(W,open(f'{OUT}/w.json','w'))
