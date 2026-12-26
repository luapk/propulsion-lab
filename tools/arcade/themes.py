# Three theme options for the SICK RIDE cabinet (Paul, 26 Dec): late 90s / early 2000s console sound. All written and played here; no samples.
import numpy as np, sys, subprocess
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=44100; rg=np.random.default_rng(5); PI2=2*np.pi
hz=lambda n:440*2**((n-69)/12)
T=lambda d:np.arange(int(d*SR))/SR
def bq(x,kind,f,o=2): return sosfilt(butter(o,np.clip(np.array(f)/(SR/2),1e-4,.99),kind,output='sos'),x)
def env(n,a,d,s=0,r=.02):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*(s+(1-s)*np.exp(-t/d)); k=min(n,int(r*SR)); e[-k:]*=np.linspace(1,0,k); return e
def saw(f,n,ph=0):
    f=np.broadcast_to(f,n); p=(ph+np.cumsum(f)/SR)%1; dt=f/SR; y=2*p-1
    a=p<dt; y=y-np.where(a,2*(p/dt)-(p/dt)**2-1,0); b=p>1-dt; q=(p-1)/dt; return y-np.where(b,q*q+2*q+1,0)
def pulse(f,n,w=.5): return saw(f,n)-saw(f,n,w)
def sweep_lp(x,fc,q=.7): # resonant low-pass with a moving corner, in blocks
    y=np.zeros_like(x); z=np.zeros(2); B=64
    for i in range(0,len(x),B):
        w=PI2*min(fc[min(i,len(fc)-1)],SR*.45)/SR; al=np.sin(w)/(2*q); c=np.cos(w); a0=1+al
        y[i:i+B],z=lfilter(np.array([(1-c)/2,1-c,(1-c)/2])/a0,[1,-2*c/a0,(1-al)/a0],x[i:i+B],zi=z)
    return y
# --- drums
def kick(hard=1):
    t=T(.32); f=46+170*np.exp(-t/.018)+60*np.exp(-t/.006); b=np.sin(PI2*np.cumsum(f)/SR)*np.exp(-t/.13); c=bq(rg.normal(0,1,len(t)),'high',1800)*np.exp(-t/.004)*.35*hard; return np.tanh((b*1.5+c)*1.4)
def snare(v=1):
    t=T(.26); b=(np.sin(PI2*186*t)+.6*np.sin(PI2*331*t))*np.exp(-t/.05); n=bq(rg.normal(0,1,len(t)),'band',[900,9500])*(np.exp(-t/.085)*.75+np.exp(-t/.012)*.8); return np.tanh((b*.75+n*.95)*1.5)*v
def hat(o=False):
    t=T(.28 if o else .06); m=sum(np.sign(np.sin(PI2*f*t)) for f in(3170,4210,5380,6540,8110,9230))/6; return bq(m*.6+rg.normal(0,.6,len(t)),'high',7200)*np.exp(-t/(.09 if o else .018))*.5
def crash():
    t=T(1.8); m=sum(np.sin(PI2*f*t*(1+.002*np.sin(3*t))) for f in rg.uniform(2500,11000,40))/9; return bq(m+rg.normal(0,.8,len(t)),'high',3500)*np.exp(-t/.5)*.4
def tom(n): t=T(.35); f=hz(n)*(1+.7*np.exp(-t/.03)); return np.tanh(np.sin(PI2*np.cumsum(f)/SR)*np.exp(-t/.12)*1.6)
# --- pitched
def pluck(n,d,mute=False,br=.5): # string model
    N=int(d*SR); P=SR/hz(n); L=int(P); fr=P-L; x=np.zeros(N); b=rg.uniform(-1,1,L); b=np.convolve(b,[.25,.5,.25],'same') if br<.4 else b; x[:L]=b[:N]; g=(.90 if mute else .996)
    a=np.zeros(L+3); a[0]=1; a[L]-=g*.5*(1-fr); a[L+1]-=g*.5; a[L+2]-=g*.5*fr; y=lfilter([1],a,x); return y*env(N,.001,.09 if mute else 9,0 if mute else 0,.012)
def amp(x,g=26): # high-gain head into a 4x12
    x=bq(x,'high',110); x=np.tanh(x*g); x=bq(x,'high',90); x=np.tanh((x+.12)*2.2); x=bq(bq(x,'low',4700,4),'high',95); return x+.55*bq(x,'band',[1900,3600],1)-.25*bq(x,'band',[380,620],1)
def power(n,d,mute=False): return pluck(n,d,mute)+.9*pluck(n+7,d,mute)+.7*pluck(n+12,d,mute)
def lead(n,d,bend=0): # singing guitar line, through the amp later
    N=int(d*SR); t=np.arange(N)/SR; f=hz(n)*(2**(-bend/12*np.exp(-t/.05)))*(1+.007*np.sin(PI2*5.6*t)*np.clip((t-.16)*5,0,1)); return (.6*saw(f,N)+.5*pulse(f,N,.5))*env(N,.006,2.5,.6,.03)
def reese(n,d):
    N=int(d*SR); f=hz(n); x=saw(f*1.006,N)+saw(f*.994,N,.3)+.8*saw(f*1.012,N,.6)+.9*np.sin(PI2*f*np.arange(N)/SR); return np.tanh(sweep_lp(x,320+260*np.sin(PI2*.55*np.arange(N)/SR+n),1.1)*.8)*env(N,.008,9,.9,.03)
def acid(n,d,acc,slide=None):
    N=int(d*SR); f=np.full(N,hz(n),float); 
    if slide is not None: k=int(.05*SR); f[:k]=np.geomspace(hz(slide),hz(n),k)
    t=np.arange(N)/SR; return np.tanh(sweep_lp(saw(f,N),180+(2600 if acc else 1100)*np.exp(-t/(.09 if acc else .06)),6.5)*1.5)*env(N,.002,.3,.35,.012)
def fmep(n,d): # glassy electric piano
    N=int(d*SR); t=np.arange(N)/SR; f=hz(n); m=np.sin(PI2*f*14*t)*np.exp(-t/.05)*.5+np.sin(PI2*f*t)*1.1*np.exp(-t/.5); return np.sin(PI2*f*t+m)*env(N,.002,1.1,0,.06)
def pad(ns,d):
    N=int(d*SR); x=sum(saw(hz(n)*k,N,rg.random()) for n in ns for k in(.994,1,1.007))/(len(ns)*1.6); return bq(x,'low',2100)*np.minimum(1,np.arange(N)/SR/.25)*np.minimum(1,(N-np.arange(N))/SR/.25)
def stab(ns,d):
    N=int(d*SR); x=sum(saw(hz(n)*k,N,rg.random()) for n in ns for k in(.992,1,1.009))/len(ns); return np.tanh(sweep_lp(x,500+5200*np.exp(-np.arange(N)/SR/.13),1.4)*1.1)*env(N,.002,.17,0,.03)
class Mix:
    def __init__(s,bpm,bars): s.b=60/bpm; s.n=int(bars*4*s.b*SR); s.L={}; s.bpm=bpm
    def tr(s,k): return s.L.setdefault(k,np.zeros(s.n+SR*4))
    def add(s,k,beat,x,g=1,sw=0): i=int((beat+sw)*s.b*SR); t=s.tr(k); e=min(len(t),i+len(x)); t[i:e]+=x[:e-i]*g
def rev(x,d,bright=6000,pre=.018):
    n=int(d*SR); out=[]
    for c in range(2): h=bq(rg.normal(0,1,n),'low',bright)*np.exp(-np.arange(n)/SR/(d/5)); h=np.concatenate([np.zeros(int(pre*SR)),h]); h/=np.sqrt((h**2).sum()); out.append(fftconvolve(x,h)[:len(x)])
    return np.array(out)
def echo(x,t,fb=.38,n=5):
    y=np.zeros((2,len(x)))
    for i in range(1,n): k=int(t*i*SR); y[i%2,k:]+=bq(x,'low',4200)[:len(x)-k]*fb**i
    return y
def wide(x,ms=11): k=int(ms*SR/1000); y=np.concatenate([np.zeros(k),x[:-k]]); return np.array([x,y])
def duck(m,beats,depth=.55): # everything else leans back off the kick
    g=np.ones(m.n+SR*4); k=int(.16*SR); sh=1-depth*np.linspace(1,0,k)**1.5
    for b in beats: i=int(b*m.b*SR); g[i:i+k]=np.minimum(g[i:i+k],sh[:max(0,len(g[i:i+k]))])
    return g
def master(x,n,name):
    # the tail wraps to the front, so the track loops without a gap
    y=x[:,:n].copy(); tail=x[:,n:]; y[:,:tail.shape[1]]+=tail; y=np.array([bq(c,'high',32) for c in y]); y/=np.sqrt((y**2).mean())
    lk=np.sqrt(bq((y**2).mean(0),'low',7,1).clip(1e-6)); y=y*np.minimum(1,(1.05/lk)**.45); y=np.tanh(y*.36*1.5)/1.02; y*=.93/abs(y).max()
    wavfile.write(f'/tmp/arc/{name}.wav',SR,(y.T*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/tmp/arc/{name}.wav','-af','loudnorm=I=-14:TP=-1.2:LRA=9','-ar','44100','-b:a','160k',f'/tmp/arc/{name}.mp3']); print(name,round(n/SR,1),'s')
P2=lambda x,p:np.array([x*np.cos((p+1)*np.pi/4),x*np.sin((p+1)*np.pi/4)])*1.2
# ------------------------------------------------ 1. BIG BEAT, 134
def one():
    m=Mix(134,24); K=[];R=[40,40,43,38]
    brk=[(0,'k'),(.5,'h'),(1,'s'),(1.5,'h'),(1.75,'g'),(2,'h'),(2.25,'k'),(2.5,'k'),(3,'s'),(3.5,'o')]; b2=[(0,'k'),(.5,'h'),(.75,'k'),(1,'s'),(1.5,'h'),(1.75,'g'),(2.25,'g'),(2.5,'k'),(3,'s'),(3.25,'g'),(3.5,'k'),(3.75,'g')]
    riff=[(0,0,1),(.5,0,0),(.75,12,1),(1,0,0),(1.5,3,1),(1.75,0,0),(2,0,0),(2.25,10,1),(2.5,12,0),(3,7,1),(3.25,5,0),(3.5,3,1),(3.75,0,0)]
    for b in range(24):
        q=b*4; sec=b//4; r=R[(b//2)%4] if sec in(3,5) else 40
        if sec!=4 or b%4==3:
            for t,d in (b2 if b%2 else brk):
                if sec==0 and b<2 and d in 'k': continue
                x={'k':kick(),'s':snare(),'g':snare(.26),'h':hat(),'o':hat(True)}[d]; m.add('dr',q+t,x,{'k':1.05,'s':.9,'g':.8,'h':.5,'o':.5}[d],.03 if t%1 in(.25,.75) else 0)
                if d=='k': K.append(q+t)
            for i in range(8): m.add('hh',q+i*.5+.25,hat(),.16)
        if b%8==0: m.add('cr',q,crash(),.7)
        if b%8==7:
            for i,n in enumerate((52,52,48,48,45,43)): m.add('dr',q+2.5+i*.25,tom(n),.7)
        if sec>=1 and sec!=4:
            pr=None
            for t,o,a in riff: m.add('ac',q+t,acid(r+o,m.b*.27,a,pr if o==12 else None),.62); pr=r+o
            for t in(0,1.5,2.5): m.add('sub',q+t,np.sin(PI2*hz(r-12)*T(m.b*.45))*env(int(m.b*.45*SR),.004,.4,.5),.7)
        if sec in(2,3,5):
            for t in((0,.75,1.5,2.75) if b%2==0 else (0,.75,1.5,2.5,3,3.5)): m.add('st',q+t,stab([r+24,r+31,r+34,r+39],m.b*.7),.5)
        if sec in(3,5):
            for t,mt in((0,0),(.5,1),(.75,1),(1.5,0),(2.5,1),(2.75,1),(3,0)): m.add('gt',q+t,power(r,m.b*(.2 if mt else .7),mt),.8)
            for t,n,d in(((0,76,1.4),(1.5,79,.45),(2,78,.9),(3,74,.9)) if b%2==0 else ((0,71,1.9),(2,74,.45),(2.5,76,1.4))): m.add('ld',q+t,lead(n+(r-40 if r!=38 else -2)*0,d*m.b,1),.5)
        if sec==4: m.add('pd',q,pad([64,67,71,74] if b%2==0 else [60,64,67,71],4*m.b),.7); [m.add('ep',q+t,fmep(n,m.b*1.2),.4) for t,n in((0,76),(.75,79),(1.5,83),(2.25,81),(3,78))]; [m.add('hh',q+i*.25,hat(),.1+.012*i) for i in range(16)]
    g=duck(m,K,.42); z=lambda k:m.tr(k); X=P2(z('dr'),0)*1.0+wide(z('hh'),7)*.8+wide(z('cr'),9)*.7+P2(np.tanh(z('ac')*1.3)*g,0)*.72+P2(z('sub')*g,0)*.75+wide(z('st')*g,13)*.6+rev(z('st'),1.2)*.16+wide(amp(z('gt'))*g,15)*.34
    l=amp(z('ld')*.6,9)*g; X+=P2(l,.1)*.34+echo(l,m.b*.75)*.3+rev(l,1.6)*.12+wide(z('pd'),17)*.8+rev(z('pd'),2.2)*.3+P2(z('ep'),-.3)*.6+echo(z('ep'),m.b*.75)*.6+rev(z('dr'),.5,7000,.004)*.10
    master(X,m.n,'theme_1_bigbeat')
# ------------------------------------------------ 2. PUNK METAL, 178
def two():
    m=Mix(178,32); K=[]; V=[40,40,43,45,40,40,48,47]; C=[45,41,48,43]
    mel=[(0,76,1),(1,74,.5),(1.5,72,.5),(2,74,1.5),(3.5,72,.5),(4,69,1.5),(5.5,72,.5),(6,74,1),(7,71,1),(8,76,1),(9,79,1),(10,81,1.5),(11.5,79,.5),(12,79,1),(13,76,1),(14,74,1),(15,71,1)]
    for b in range(32):
        q=b*4; sec=b//8; ch=sec in(1,3); r=C[(b%8)//2] if ch else V[b%8]
        half=sec==2 and b%8<4
        for i in range(8):
            t=i*.5
            if half: d=['k','h','h','h','s','h','k','h'][i]
            else: d='k' if i in((0,3,4) if b%2==0 else (0,2,5)) else 's' if i in(2,6) and not(b%2 and i==2 and False) else ''
            if not half and i in(2,6): d='s'
            if d=='k': m.add('dr',q+t,kick(1.3),1.05); K.append(q+t)
            if d=='s': m.add('dr',q+t,snare(),1)
            if ch or half: 
                if i%2==0: m.add('cy',q+t,crash()[:int(.5*SR)]*np.linspace(1,0,int(.5*SR)),.36)
            else: m.add('hh',q+t,hat(i==7),.55 if i%2==0 else .34)
        if b%8==0: m.add('cy',q,crash(),.85)
        if b%8==7:
            for i in range(8): m.add('dr',q+2+i*.25,(snare(.85) if i<4 else tom(52-i)),.75)
        for ch_,sd in(('gl',0),('gr',1)):
            if ch: [m.add(ch_,q+t,power(r,m.b*d),.9) for t,d in((0,1.45),(1.5,.45),(2,.95),(3,.95))]
            elif half: m.add(ch_,q,power(r,m.b*3.9),1)
            else:
                for i in range(16):
                    t=i*.25; ac=i in((0,6,12) if b%2==0 else (0,6,10,12,14)); 
                    if i%2==0 or i%8 in(3,): m.add(ch_,q+t,power(r+(3 if ac and i==12 else 0),m.b*(.46 if ac else .2),not ac),.95 if ac else .8)
        for i in range(8): m.add('bs',q+i*.5,pluck(r-12 if r>43 else r-12+0,m.b*.48,False,.3),.9)
        if ch:
            for t,n,d in mel:
                if int(t//4)==b%4 and True: m.add('ld',q+t%4,lead(n+(12 if sec==3 and b%8>=4 else 0),d*m.b*.97,2 if d>=1 else 0),.6); m.add('ld2',q+t%4,lead(n-(3 if n%12 in(4,9,0,2) else 4),d*m.b*.97,0),.45 if sec==3 else 0)
        if half: [m.add('ar',q+i*.5,fmep([64,67,71,76,79,76,71,67][i]+(r-40 if r in(43,45) else 0),m.b),.5) for i in range(8)]
        if sec==2 and not half: [m.add('ld',q+i*.25,lead([64,67,71,74,76,74,71,67][i%8]+[0,3,5,7][b%4]+(12 if i>7 else 0),m.b*.24),.5) for i in range(16)]
    g=duck(m,K,.16); z=m.tr; X=P2(z('dr'),0)*1.15+rev(z('dr'),.7,8000,.003)*.17+P2(z('hh'),.35)*.6+wide(z('cy'),9)*.62+P2(amp(z('gl'))*g,-.85)*.42+P2(amp(z('gr'),23)*g,.85)*.42
    bs=np.tanh(bq(z('bs'),'low',1500)*2.4)+.35*amp(z('bs'),8); X+=P2(bs*g,0)*.52
    l=amp(z('ld')*.6,10); X+=P2(l,.05)*.5+echo(l,m.b*1.0)*.28+rev(l,1.5)*.13; l=amp(z('ld2')*.6,10); X+=P2(l,-.35)*.34+wide(z('ar'),11)*.75+echo(z('ar'),m.b*.75)*.5+rev(z('ar'),2)*.2
    master(X,m.n,'theme_2_punkmetal')
# ------------------------------------------------ 3. JUNGLE / D&B, 172
def three():
    m=Mix(172,32); K=[]; CH=[([57,60,64,67,71],33),([53,57,60,64,67],29),([50,57,60,65,69],38),([52,56,59,62,67],28)]
    A=[(0,'k'),(.5,'k'),(1,'s'),(1.75,'g'),(2.25,'g'),(2.5,'k'),(3,'s'),(3.75,'g')]; B=[(0,'k'),(.5,'k'),(1,'s'),(1.75,'g'),(2.25,'g'),(2.5,'k'),(3.5,'s')]; D=[(0,'k'),(.75,'g'),(1,'s'),(1.5,'k'),(1.75,'g'),(2.25,'k'),(2.5,'k'),(3,'s'),(3.25,'g'),(3.5,'s'),(3.75,'g')]
    for b in range(32):
        q=b*4; sec=b//8; ns,r=CH[(b//2)%4]
        full=sec in(1,3) or (sec==0 and b>=4) or (sec==2 and b%8>=4)
        if full:
            for t,d in(D if b%4==3 else B if b%4==1 else A):
                x={'k':kick(.8),'s':snare(),'g':snare(.24)}[d]; m.add('dr',q+t,x,{'k':1,'s':.92,'g':.8}[d]); 
                if d=='k': K.append(q+t)
        for i in range(8): m.add('hh',q+i*.5,hat(i%8==5),(.34 if i%2 else .2)*(1 if full else .7),.0)
        if full: [m.add('hh',q+t,hat(),.12) for t in(.25,1.25,2.75,3.25)]
        if b%8==0 or b==4: m.add('cy',q,crash(),.7)
        if b%8==7: [m.add('dr',q+3+i*.125*2,snare(.4+.15*i),.7) for i in range(4)]
        if full and sec>=1:
            for t,o,d in(((0,0,1.4),(1.5,0,.45),(2,12,.45),(2.5,0,1.4)) if b%2==0 else ((0,0,.9),(1,7,.45),(1.5,0,.9),(2.75,10,.45),(3.25,12,.7))): m.add('bs',q+t,reese(r+o if r>31 else r+o,d*m.b),.9)
        if b%2==0: m.add('pd',q,pad([n+(12 if n<55 else 0) for n in ns],8*m.b),.8)
        for t in((0,1.5,3) if b%2==0 else (.5,2,2.75)): [m.add('ep',q+t,fmep(n+12,m.b*1.6),.17,.012*k) for k,n in enumerate(ns)]
        if sec in(1,3):
            for t,n,d in {0:((0,76,1.5),(1.5,79,.5),(2,81,1),(3,79,1)),1:((0,76,2.5),(3,74,.5),(3.5,76,.5)),2:((0,72,1.5),(1.5,76,.5),(2,79,1),(3,76,1)),3:((0,74,2),(2,71,1),(3,72,1)),4:((0,81,1.5),(1.5,84,.5),(2,83,1),(3,79,1)),5:((0,81,2.5),(3,79,.5),(3.5,76,.5)),6:((0,77,1),(1,76,1),(2,74,1),(3,72,1)),7:((0,71,1.5),(1.5,74,.5),(2,76,2))}[b%8]:
                N=int(d*m.b*.96*SR); tt=np.arange(N)/SR; f=hz(n)*(1+.005*np.sin(PI2*5.2*tt)*np.clip((tt-.12)*6,0,1)); m.add('ld',q+t,(pulse(f,N,.3+.1*np.sin(2*.7))*.5+saw(f*1.004,N)*.35)*env(N,.005,1.6,.55,.04),.6)
        if sec==3 or sec==2: [m.add('st',q+t,stab([n+12 for n in ns[1:4]],m.b*.5),.4) for t in(.75,2.25,3.5)]
        if sec==2: [m.add('ar',q+i*.25,fmep(ns[[0,2,4,3,1,4,2,3][i%8]]+(24 if i>7 else 12),m.b*.4),.3) for i in range(16)]
    g=duck(m,K,.3); z=m.tr; X=P2(z('dr'),0)*1.12+rev(z('dr'),.45,9000,.003)*.12+wide(z('hh'),6)*.8+wide(z('cy'),10)*.6+P2(z('bs')*g,0)*.82+wide(z('pd')*g,19)*.62+rev(z('pd'),2.6)*.26+wide(z('ep')*g,9)*.8+rev(z('ep'),1.8)*.35+echo(z('ep'),m.b*.75)*.25
    l=bq(z('ld'),'low',5200); X+=P2(l,.05)*.62+echo(l,m.b*.75)*.55+rev(l,2)*.2+wide(z('st')*g,12)*.5+echo(z('st'),m.b*.75)*.35+P2(z('ar'),.4)*.7+echo(z('ar'),m.b*.75)*.6
    master(X,m.n,'theme_3_jungle')
if __name__=='__main__': [f() for f in(one,two,three)]
