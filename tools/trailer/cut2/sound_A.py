import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt,sosfiltfilt
SR=48000; B=.6671; A='/home/claude/propulsion-lab/audio/'; END=47.75*B; n=int((END+.05)*SR)
def rd(f,ss=0,d=None):
    r=subprocess.run(['ffmpeg','-v','error','-ss',str(ss)]+(['-t',str(d)] if d else [])+['-i',f if f[0]=='/' else A+f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).reshape(-1,2).copy()
def rms(x): return np.sqrt((x**2).mean())+1e-9
fx=np.zeros((n,2)); vo=np.zeros((n,2)); mu=np.zeros((n,2))
def put(T,x,b,g=1,fi=.005,fo=.03,d=None,off=0):
    x=x[:int(d*SR)] if d else x; x=x.copy(); a=min(len(x),int(fi*SR)); x[:a]*=np.linspace(0,1,a)[:,None]; a=min(len(x),int(fo*SR)); x[-a:]*=np.linspace(1,0,a)[:,None]; i=int((b*B+off)*SR); m=min(len(x),n-i); T[i:i+m]+=x[:m]*g
def bed(f,b0,b1,lev,ss=0,fo=.12):
    d=(b1-b0)*B+fo; x=rd(f,ss); 
    while len(x)<d*SR: x=np.concatenate([x,x])
    x=x[:int(d*SR)]; put(fx,x,b0,10**(lev/20)/rms(x),.03,fo)
def hit(f,b,pk,off=0,d=None,fo=.1): x=rd(f); put(fx,x,b,10**(pk/20)/np.abs(x).max(),.002,fo,d,off)

# the opening bobs in and out of the water, and the sound with it, as it now does in the game: shut and deep below, laps and drips above
fb=[.88,.72,.50,.38,.24,.20,.36,.60,.84,.88]; tt=np.arange(n)/SR; dn=np.interp(tt,np.arange(10)*10/24,fb); dn=np.clip((.66-dn)/.24,0,1); dn=(dn*dn*(3-2*dn))[:,None]; gate=(tt<6*B)[:,None]*np.clip(tt/.15,0,1)[:,None]*np.clip((6*B-tt)/.06,0,1)[:,None]
def loop(f,lev,ss=0): x=rd(f,ss); x=np.concatenate([x]*(int(6*B*SR/len(x))+2))[:int(6*B*SR)]; z=np.zeros((n,2)); z[:len(x)]=x*10**(lev/20)/rms(x); return z
la=loop('surf/lap_1.mp3',-21,1.2); ll=sosfilt(butter(2,650,'low',fs=SR,output='sos'),la,axis=0); fx+=gate*(la*(1-dn)+ll*dn*.7+loop('surf/calm_1.mp3',-32)*(1-dn)); fx+=gate*dn*(loop('surf/under_1.mp3',-21)+loop('surf/bubbles_1.mp3',-24,1))
hit('surf/glug_2.mp3',0,-7,.80,fo=.2); hit('surf/drip_2.mp3',0,-7,2.75,fo=.3); hit('surf/drip_1.mp3',0,-9,3.3,d=.6,fo=.2)
bed('naz/gale_1.mp3',6,8,-25); bed('surf/dawn_1.mp3',8,10,-24); bed('surf/near_1.mp3',10,12,-22); bed('naz/roar_1.mp3',12,18,-20,1); bed('naz/cheer_1.mp3',12,14,-25); bed('naz/skim_1.mp3',14,18,-23)
bed('surf/under_1.mp3',18,20,-22,0,.06); bed('surf/bubbles_1.mp3',18,20,-27); bed('surf/rush_1.mp3',20,21.5,-21); bed('surf/rush_2.mp3',21.5,23.6,-22); bed('surf/calm_2.mp3',23.6,26.5,-25); bed('surf/tube_1.mp3',26.5,30.5,-19,1); bed('naz/roar_1.mp3',30.5,32,-19,4); bed('surf/tube_2.mp3',32,35.6,-17); bed('surf/wind_1.mp3',35.6,38,-27); bed('surf/near_2.mp3',38,47.75,-25,0,.5)
hit('surf/pass_1.mp3',18.5,-9,d=1.1,fo=.3); hit('surf/surface_1.mp3',20,-12); hit('surf/bottom_2.mp3',20.05,-4); hit('surf/slash_1.mp3',21.9,-5); hit('surf/podtalk_1.mp3',23.9,-12,d=1.5,fo=.4); hit('surf/spit_1.mp3',34.3,-5,d=1.3,fo=.5); hit('surf/rail_1.mp3',35.8,-13)
# Paul, 23:53: whooshes only, no booms, no dinosaur. Mid number 3, and the first two of the deep ones, turn and turn about, a shade higher or lower each time so no two are the same
K={}; hx=np.zeros((n,2)); duck=np.ones(n); X3='/tmp/h3/'
def sp_(x,r): i=np.arange(0,len(x)-1,r); return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in (0,1)],1) # r<1 lower and longer
def lo(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def nm(x): return x/np.abs(x).max()
def snd(f,r=1,lp=None):
    if (f,r,lp) not in K:
        x=rd(X3+f+'.mp3' if f[:4] in('low1','low2','mid1','mid2','mid3','mid4') else '/tmp/reel/hit/'+f+'.mp3').astype(float); x=sp_(x,r) if r!=1 else x; K[f,r,lp]=nm(lo(x,lp) if lp else x)
    return K[f,r,lp]
def at_(x,b,pk,peak,fi=.012,fo=.25,d=None):
    e=np.sqrt(np.convolve((x**2).mean(1),np.ones(960)/960,'same')); p=(e.argmax() if peak else np.argmax(e>.35*e.max()))/SR; o=b*B-p; x=x[int(max(0,-o)*SR):]; x=x[:int(d*SR)] if d else x; put(hx,x,0,10**(pk/20),fi,fo,None,max(0,o))
def dip(b,g,tau): i=int(b*B*SR); t=np.arange(n-i)/SR; duck[i:]*=1-g*np.exp(-t/tau)
def WH(b,f,pk,r=1,lp=None): at_(snd(f,r,lp),b,pk,True,.03,.15)
def BIGW(b,f,pk,r=1,mp=-9,mr=1): WH(b,f,pk,r); WH(b,'mid3',mp,mr); dip(b,.25,.18) # the larger moments: a deep one with the mid one riding on it
BIGW(6,'low1',-1,.9); WH(8,'mid3',-10,1.06); WH(10,'low2',-4); BIGW(12,'low1',-3,1,-12,.94); WH(14,'mid3',-13,1.1)
BIGW(16,'low2',-2,.92,-11,.95); WH(18,'low1',-4,1.1); WH(20,'mid3',-10); WH(21.5,'low2',-4,1.12); WH(23.6,'mid3',-16,.88); BIGW(26.5,'low1',-3,.95,-12,1.05)
WH(28.5,'mid3',-11,.93); WH(30.5,'low2',-4,1.05); BIGW(32,'low1',-1,.85,-10,.98); WH(33.6,'mid3',-12,1.08); WH(35.6,'low2',-4,.8)
WH(37.7,'low2',-3,.75); BIGW(38,'low1',0,.75,-7,.9) # the logo: both deep ones, one on the heels of the other, and the mid on top
for k in range(4): WH(40+k,'mid3',-15,(1.0,1.12,1.06,1.2)[k])
hit('sfx_ui_unlock.mp3',46,-3.5) # the button lights: the sound of something joining your inventory in Wrong Midnight (Paul, 2 Jan)
D=54.72; M='/mnt/user-data/uploads/ce429847-gh0stcvnt_m.mp3'; m=rd(M,D-6*B,END); put(mu,m,0,1,.3,1.4,END)
lp=sosfilt(butter(4,360,'low',fs=SR,output='sos'),mu,axis=0); t=np.arange(n)/SR/B; k=np.interp(t,[0,4.6,5.95,6],[1,1,.25,0])[:,None]; mu=mu*(1-k)+lp*k*.55
t2=np.interp(t,[17.97,18.03,19.9,20],[0,1,1,0])[:,None]; lp2=sosfilt(butter(2,900,'low',fs=SR,output='sos'),mu,axis=0); mu=mu*(1-t2*.8)+lp2*t2*.85
mu*=10**(-14.5/20)/rms(mu[int(7*B*SR):int(33*B*SR)])
OPT={'final':[('/tmp/h2/us_line',.1,0,4)]} # file, when, from, to: 'Well, it is REALLY overhead out there this morning!' Buck, take 2
# the headland loudspeaker from the game (tannoy in nazsound.js): same filters, drive, slap and bay; WETK is how much of the game's echo is kept
from scipy.signal import fftconvolve,lfilter
WETK=.7; rv=np.zeros((n,2))
def tannoy(v):
    v=sosfilt(butter(2,330,'high',fs=SR,output='sos'),v,axis=0); v=v/np.abs(v).max()*.8; v=np.tanh(v*2.2)/np.tanh(2.2)
    A_=10**(5/40); w0=2*np.pi*1500/SR; al=np.sin(w0)/1.8; c_=np.cos(w0); v=lfilter(np.array([1+al*A_,-2*c_,1-al*A_])/(1+al/A_),np.array([1+al/A_,-2*c_,1-al/A_])/(1+al/A_),v,axis=0)
    return sosfilt(butter(2,3500,'low',fs=SR,output='sos'),v,axis=0)
def bay():
    R=np.random.default_rng(4); m=int(3.4*SR); t=np.arange(m)/SR; b=np.zeros((m,2)); sm=np.clip((t-.03)/.19,0,1); sm=sm*sm*(3-2*sm); k=.34*np.exp(-t*.9)+.03
    for c in (0,1):
        y=0; r=R.uniform(-1,1,m); o=np.empty(m)
        for i in range(m): y+=(r[i]-y)*k[i]; o[i]=y
        o*=np.exp(-t*1.75)*sm
        for a,g in ((.17,.8),(.31,.6),(.52,.45),(.83,.3)): j=int((a+c*.013)*SR); o[j:j+900]+=R.uniform(-1,1,900)*g*np.exp(-np.arange(900)/240)
        b[:,c]=o
    return b*.00125*(44100/SR)/np.sqrt((b**2).mean())
hp=butter(2,130,'high',fs=SR,output='sos'); end=0
for f,at,s0,s1 in OPT[sys.argv[1]]:
    v=rd(f+'.wav',s0,s1-s0); a_=v[np.abs(v).max(1)>.02]; g_=10**(-14.5/20)/rms(a_); on=np.argmax(np.abs(v).max(1)>.03)/SR
    L=(len(v)-np.argmax(np.abs(v[::-1]).max(1)>.03))/SR-on; print(f,round(at,2),'to',round(at+L,2),'OVERLAP' if at<end else ''); end=at+L
    w=tannoy(v); w*=10**(-14.5/20)/rms(w[np.abs(w).max(1)>.02]); i0=max(0,at-on); put(vo,w,0,1,.002,.02,None,i0)
    put(rv,w,0,.20*WETK,.002,.02,None,i0+.19); I=bay(); z=np.stack([fftconvolve(w[:,c],I[:,c]) for c in (0,1)],1)*.42*.5*WETK; print('echo against voice, dB',round(20*np.log10(rms(z[:len(w)])/rms(w)),1)); put(rv,z,0,1,.002,.8,4.6,i0)
# the man on the ski: in the scene, not in the booth. Out of frame to the left at the far end of the rope, turned half away, over his own engine: dull and thin, more bay than voice, and nothing makes room for him
v=rd('naz/d_vai.mp3'); P=[v[int(p*SR):int(r*SR)].copy() for p,r in ((.06,.62),(.86,1.42),(1.72,2.9))]
for p in P: p[:480]*=np.linspace(0,1,480)[:,None]; p[-1900:]*=np.linspace(1,0,1900)[:,None]
v=np.concatenate(P).mean(1); v=sosfilt(butter(2,[330,2300],'band',fs=SR,output='sos'),v); v/=rms(v[np.abs(v)>.02]); e_=np.zeros((len(v)+int(2.2*SR),2)); e_[:len(v),0]+=v*.72; e_[int(.0006*SR):int(.0006*SR)+len(v),1]+=v*.40
for d_,l,r_ in ((.11,.10,.26),(.23,.20,.12),(.41,.07,.15)): # off the face of the wave, then the headland
    k=int(d_*SR); w=sosfilt(butter(2,1500,'low',fs=SR,output='sos'),v); e_[k:k+len(v),0]+=w*l; e_[k:k+len(v),1]+=w*r_
I=bay(); z=np.stack([fftconvolve(v,I[:,c])[:len(e_)] for c in (0,1)],1); e_+=z*.42/rms(z[:len(v)])*.9
sc=np.zeros((n,2)); put(sc,e_*10**(-16/20),0,1,.002,.3,None,9.0)
k_=rd('naz/ski_1.mp3',0,2.6); put(sc,k_*np.array([1.2,.6]),14,10**(-25/20)/rms(k_),.12,.25,1.334) # his engine, with him
env=np.abs(vo).max(1); env=np.convolve(env,np.ones(4800)/4800,'same'); env=np.clip(env/.05,0,1); env=sosfiltfilt(butter(1,4,'low',fs=SR,output='sos'),env)[:,None]
mu*=duck[:,None]; x=(fx*.75+hx*.8)*(1-.3*env)+mu*(1-.55*env)+(vo+rv)*1.35+sc*1.35; x=np.tanh(x); e=int(.7*SR); x[-e:]*=np.linspace(1,0,e)[:,None]; x.astype(np.float32).tofile('/tmp/r2/x.raw')
def lufs(f): return float([l for l in subprocess.run(f'ffmpeg -hide_banner {f} -af ebur128 -f null - 2>&1',shell=True,capture_output=True,text=True).stdout.splitlines() if 'I:' in l][-1].split()[1])
g=-13.5-lufs(f'-f f32le -ac 2 -ar {SR} -i /tmp/r2/x.raw'); subprocess.run(f'ffmpeg -v error -y -f f32le -ac 2 -ar {SR} -i /tmp/r2/x.raw -af volume={g}dB,alimiter=limit=0.86:attack=3:release=60:level=false -ar 48000 /tmp/r2/mix_'+sys.argv[1]+'.wav',shell=True); print('gain',round(g,1),'final',lufs('-i /tmp/r2/mix_'+sys.argv[1]+'.wav'))
