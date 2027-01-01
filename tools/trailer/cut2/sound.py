import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt,sosfiltfilt
SR=48000; B=.6671; A='/home/claude/propulsion-lab/audio/'; END=44*B; n=int((END+.05)*SR)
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

bed('surf/calm_1.mp3',0,6.1,-33); bed('surf/under_1.mp3',0,6,-30,0,.15); bed('surf/bubbles_1.mp3',1.2,4.5,-34)
bed('naz/gale_1.mp3',6,8,-25); bed('surf/dawn_1.mp3',8,10,-24); bed('surf/near_1.mp3',10,12,-22); bed('naz/roar_1.mp3',12,18,-20,1); bed('naz/cheer_1.mp3',12,14,-25); bed('naz/skim_1.mp3',14,18,-23)
bed('surf/rush_1.mp3',18,21.5,-21); bed('surf/rush_2.mp3',21.5,23.6,-22); bed('surf/calm_2.mp3',23.6,26.5,-25); bed('surf/tube_1.mp3',26.5,30.5,-19,1); bed('naz/roar_1.mp3',30.5,32,-19,4); bed('surf/tube_2.mp3',32,35.6,-17); bed('surf/wind_1.mp3',35.6,38,-27); bed('surf/near_2.mp3',38,44,-25,0,.5)
hit('surf/bottom_1.mp3',18.3,-9); hit('surf/bottom_2.mp3',20.3,-7); hit('surf/slash_1.mp3',21.9,-5); hit('surf/podtalk_1.mp3',23.9,-12,d=1.5,fo=.4); hit('surf/spit_1.mp3',34.3,-5,d=1.3,fo=.5); hit('surf/rail_1.mp3',35.8,-13); hit('surf/surface_1.mp3',5.75,-10)
# the hits: bright and punchy, no brass or long subs (Paul, 23:44: "high impact", "shouldn't sound too ominous"). Each starts exactly on its cut, and the music steps back for a moment under it
K={}; hx=np.zeros((n,2)); duck=np.ones(n)
def HX(f): 
    if f not in K:
        x=rd('/tmp/h2/'+f+'.mp3' if f[:5]!='logo2' and f[:4]!='suck' and f[:5]!='riser' else '/tmp/reel/hit/'+f+'.mp3').astype(float)
        if f[:4] in('slam','wave','drop','tom1'):
            x=sosfilt(butter(2,42,'high',fs=SR,output='sos'),x,axis=0); m_=sosfilt(butter(2,220,'high',fs=SR,output='sos'),x,axis=0); m_=np.tanh(m_/np.abs(m_).max()*4)/np.tanh(4); x=x/np.abs(x).max()*.75+m_*.55 # the crack brought up, so a phone can play it
        K[f]=x/np.abs(x).max()
    return K[f]
def H(f,b,pk,d=None,fo=.12,peak=False):
    x=HX(f); e=np.abs(x).max(1); at=(e.argmax() if peak else np.argmax(e>.3))/SR; o=b*B-at; x=x[int(max(0,-o)*SR):]; x=x[:int(d*SR)] if d else x; put(hx,x,0,10**(pk/20),.001,fo,None,max(0,o))
def dip(b,g,tau): i=int(b*B*SR); t=np.arange(n-i)/SR; duck[i:]*=1-g*np.exp(-t/tau)
def BIG(b,w='wave1',s_='slam2',p=0): H(s_,b,-1+p); H(w,b,-3+p); H('drop2',b,-7+p,.55,.3); dip(b,.5,.16)
def MID(b,s_='slam1',p=0): H(s_,b,-4+p); H('wave2',b,-8+p); dip(b,.35,.11)
def SW(b,pk=-7): H('swish2',b,pk,peak=True)
def FILL(b):
    for k,(o,g) in enumerate(((.75,-9),(.5,-7),(.25,-5))): H('tom1',b-o,g)
H('riser2',6,-11,peak=True); H('suck2',6,-9,peak=True)
BIG(6); SW(8); MID(8,'slam3'); SW(10); MID(10); FILL(12); BIG(12,'wave2','slam3'); SW(14); MID(14,'slam1',-1); BIG(16,'wave1','slam2',-1); SW(18); MID(18,'slam3'); BIG(20,'wave2','slam3',-1); SW(21.5); MID(21.5)
SW(23.6,-9); BIG(26.5,'wave1','slam2',-1); SW(28.5); MID(28.5,'slam3'); SW(30.5); MID(30.5); FILL(32); BIG(32); SW(33.6); MID(33.6,'slam3',-1); SW(35.6,-9)
H('riser2',38,-10,peak=True); H('suck2',38,-8,peak=True); BIG(38,'wave1','slam2',1); H('logo2',38,-7,peak=True)
D=54.72; M='/mnt/user-data/uploads/ce429847-gh0stcvnt_m.mp3'; m=rd(M,D-6*B,END); put(mu,m,0,1,.3,1.4,END)
lp=sosfilt(butter(4,360,'low',fs=SR,output='sos'),mu,axis=0); t=np.arange(n)/SR/B; k=np.interp(t,[0,4.6,5.95,6],[1,1,.25,0])[:,None]; mu=mu*(1-k)+lp*k*.55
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
# the man on the ski: shouted over the engine, so thinner and further off than the booth, with a slap off the headland
v=rd('naz/d_vai.mp3'); P=[v[int(p*SR):int(r*SR)].copy() for p,r in ((.06,.62),(.86,1.42),(1.72,2.9))] # 'Vai, vai, vai Rio': the gaps closed up so it lands on the rope
for p in P: p[:480]*=np.linspace(0,1,480)[:,None]; p[-1900:]*=np.linspace(1,0,1900)[:,None]
v=np.concatenate(P); v=sosfilt(butter(2,[260,4200],'band',fs=SR,output='sos'),v,axis=0); v*=10**(-14/20)/rms(v[np.abs(v).max(1)>.02]); v=np.tanh(v*1.5)/1.4; e_=np.zeros((len(v)+SR,2)); e_[:len(v)]+=v
for d_,g_ in ((.19,.20),(.37,.10)): k=int(d_*SR); e_[k:k+len(v)]+=sosfilt(butter(2,1800,'low',fs=SR,output='sos'),v,axis=0)*g_
put(vo,e_,0,1,.002,.1,None,9.0)
env=np.abs(vo).max(1); env=np.convolve(env,np.ones(4800)/4800,'same'); env=np.clip(env/.05,0,1); env=sosfiltfilt(butter(1,4,'low',fs=SR,output='sos'),env)[:,None]
mu*=duck[:,None]; x=(fx*.75+hx*.62)*(1-.3*env)+mu*(1-.55*env)+(vo+rv)*1.35; x=np.tanh(x); e=int(.7*SR); x[-e:]*=np.linspace(1,0,e)[:,None]; x.astype(np.float32).tofile('/tmp/r2/x.raw')
def lufs(f): return float([l for l in subprocess.run(f'ffmpeg -hide_banner {f} -af ebur128 -f null - 2>&1',shell=True,capture_output=True,text=True).stdout.splitlines() if 'I:' in l][-1].split()[1])
g=-13.5-lufs(f'-f f32le -ac 2 -ar {SR} -i /tmp/r2/x.raw'); subprocess.run(f'ffmpeg -v error -y -f f32le -ac 2 -ar {SR} -i /tmp/r2/x.raw -af volume={g}dB,alimiter=limit=0.86:attack=3:release=60:level=false -ar 48000 /tmp/r2/mix_'+sys.argv[1]+'.wav',shell=True); print('gain',round(g,1),'final',lufs('-i /tmp/r2/mix_'+sys.argv[1]+'.wav'))
