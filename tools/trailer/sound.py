import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt,sosfiltfilt
SR=48000; B=60/90.08; A='/home/claude/propulsion-lab/audio/'; END=40.0*B; n=int((END+.05)*SR)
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
# sea
bed('naz/gale_1.mp3',0,8,-27); bed('naz/ski_1.mp3',0,5,-22,1,.5); bed('surf/wind_1.mp3',0,8,-30); bed('naz/roar_1.mp3',2.5,8.2,-20,1); bed('naz/skim_1.mp3',4,8,-24)
bed('surf/rush_1.mp3',9.6,13.2,-22); bed('surf/rush_2.mp3',14.9,16.9,-22); bed('surf/near_1.mp3',18.5,20.4,-21); bed('surf/calm_1.mp3',20.4,21.9,-25); bed('com/beach.mp3',8,9.6,-30); bed('com/beach.mp3',13.2,14.9,-30,3); bed('com/beach.mp3',21.9,28.6,-27,5); bed('surf/under_1.mp3',24.8,26.5,-25); bed('surf/tube_1.mp3',28.6,32.4,-19,1); bed('surf/rush_2.mp3',32.4,34.5,-21,2); bed('surf/dawn_1.mp3',34.5,39.8,-22,0,.3); hit('surf/heft_1.mp3',32.5,-9)
hit('naz/boom_1.mp3',4,-9,d=2.2,fo=.8); hit('surf/bottom_1.mp3',9.9,-9); hit('surf/slash_1.mp3',15.3,-7); hit('surf/rail_1.mp3',11.6,-12); hit('surf/podtalk_1.mp3',20.5,-16,d=1.2); hit('surf/spit_1.mp3',31.3,-8,d=1.2,fo=.5)
K={}
def H(n,b,pk,at=None,fo=.05,d=None):
    """a trailer hit, its peak laid on the cut. pk in dB, at = where its peak is"""
    if n not in K: K[n]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'/tmp/reel/hit/{n}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
    x=K[n]; at=np.abs(x).max(1).argmax()/SR if at is None else at; off=b*B-at; x=x[int(max(0,-off)*SR):]; x=x[:int(d*SR)] if d else x; put(hx,x/np.abs(K[n]).max(),0,10**(pk/20),.002,fo,None,max(0,off))
hx=np.zeros((n,2))
H('braam2',0,-13,.1,.8); H('impact1',0,-12); H('whoosh4',2,-10); H('impact1',2,-9); H('taiko2',1,-11); H('taiko2',1.55,-9)
H('riser2',4,-7); H('suck2',4,-9,1.0); H('braam1',4,-4,.05,1.0); H('impact2',4,-2); H('sub2',4,-6,.02,1.2); H('impact1',4.5,-7); H('whoosh1',6,-7); H('taiko2',6,-5); H('suck1',8,-9,1.0)
H('whoosh4',9.6,-8); H('whoosh1',11.3,-9); H('impact1',11.3,-9); H('whoosh4',14.9,-8); H('impact2',14.9,-6,None,.8,1.6)
H('suck1',16.95,-9,1.0); H('impact1',17,-5); H('whoosh1',18.5,-7); H('impact1',18.5,-4); H('taiko2',20.4,-3); H('impact2',20.9,-4,None,.5,.75); H('suck1',21.9,-9,1.0)
H('whoosh4',24.8,-12); H('sub2',28.6,-6,.02,1.0); H('whoosh1',28.6,-9); H('taiko2',29,-10); H('taiko2',29.55,-9); H('taiko2',30.1,-7); H('whoosh4',30.9,-9)
H('riser2',32.4,-6); H('suck2',32.4,-8,1.0); H('braam1',32.4,-4,.05,.8,1.9); H('impact2',32.4,-2)
H('suck1',34.5,-10,1.0); H('logo2',35.35,-2,None,.8); H('braam2',35.35,-6,.3,1.2); H('sub2',35.35,-7,.02,1.4); H('sheet',34.5,-99) if 0 else None
hit('sfx_ui_open.mp3',16.9,-12); hit('sfx_ui_right.mp3',18.1,-12)
hit('surf/surface_1.mp3',34.5,-12,.1)
# voices
def say(f,b,lev=-15): x=rd('com/'+f+'.mp3'); a=x[np.abs(x).max(1)>.02]; put(vo,x,b,10**(lev/20)/rms(a),.002,.02)
say('b_xf_1',8.05); say('t_xf_1',13.35,-14); say('b_yf_1',15.05); say('s_sand_3',21.9,-14.5)
# music: two bars up to the drop, then under everything; shut in a pipe for the tube; lands again with the last shot
GH=len(sys.argv)>1; D,M=(75.115,'/mnt/user-data/uploads/18985712-gh0stcvnt.mp3') if GH else (87.96,'surf/mayhem2_1.mp3'); lin=lambda d:10**(d/20)
m1=rd(M,D-4*B,32.4*B+.1); put(mu,m1,0,1,.02,.03,32.4*B); m2=rd(M,D,8*B); put(mu,m2,32.4,1.0,.002,1.3,END-32.4*B)
lp=sosfilt(butter(4,420,'low',fs=SR,output='sos'),mu,axis=0); t=np.arange(n)/SR/B; k=np.interp(t,[28.5,28.8,31.9,32.38,32.4],[0,1,1,.6,0])[:,None]; mu=mu*(1-k)+lp*k*.9
env=np.abs(vo).max(1); env=np.convolve(env,np.ones(4800)/4800,'same'); env=np.clip(env/.05,0,1); env=sosfiltfilt(butter(1,5,'low',fs=SR,output='sos'),env)[:,None]
mu*=lin(-16.5)/rms(mu[int(5*B*SR):int(28*B*SR)]); 
def master(x,name):
    x=np.tanh(x*1.0); x*=min(1,10**(-1.2/20)/np.abs(x).max()); e=int(.3*SR); e=int(.6*SR); x[-e:]*=np.linspace(1,0,e)[:,None]; x.astype(np.float32).tofile('/tmp/reel/x.raw')
    subprocess.run(f'ffmpeg -v error -y -f f32le -ac 2 -ar {SR} -i /tmp/reel/x.raw -af loudnorm=I=-14:TP=-1.2:LRA=11 -ar 48000 /tmp/reel/{name}.wav',shell=True); print(name,subprocess.run(f'ffmpeg -hide_banner -i /tmp/reel/{name}.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2',shell=True,capture_output=True,text=True).stdout.split())
gate=(1-.5*env); master(fx*gate*.8+hx*gate*.62+vo*1.5+mu*(1-(.72 if GH else .58)*env),'ghost' if GH else 'music'); GH or master(fx*gate*1.25+hx*gate*.72+vo*1.5,'nomusic')
