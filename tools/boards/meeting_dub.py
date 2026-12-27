# The bar meeting film's last Captain speech, re-dubbed (Paul, 27 Dec: no more "bending towards this stool"). He is masked, so only the sound changes.
#   python3 tools/boards/meeting_dub.py old.mp4 out.mp4      old = git show 9f710aa:video/arashi_meeting_v2.mp4
import sys,subprocess,numpy as np
SR=48000; I,O=sys.argv[1:3]
rd=lambda f,*a:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,*a,'-vn','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
m=rd(I); T0,T1=14.93,28.05; r=np.random.default_rng(4)
src=[m[int(a*SR):int(b*SR)] for a,b in ((28.0,28.95),(24.2,24.8))]          # the room with nobody talking
n=int((T1-T0)*SR); bed=np.zeros((n+SR,2)); g=int(.3*SR); w=np.sin(np.linspace(0,np.pi,g))[:,None]
for p in range(0,n,g//2): s=src[int(r.random()<.35)]; k=int(r.integers(0,len(s)-g)); bed[p:p+g]+=s[k:k+g]*w
v=rd('tools/boards/storm_vo/cap_stool_1.mp3','-af','highpass=f=70'); old=m[int(15.1*SR):int(24*SR)]
act=lambda a:np.sqrt((a[np.abs(a).max(1)>.03]**2).mean()); v*=act(old)/act(v)
x=bed[:n]; s=int((15.2-T0)*SR); L=min(len(v),n-s); x[s:s+L]+=v[:L]; f=int(.08*SR); a=int(T0*SR)
u=np.linspace(0,1,f)[:,None]; seg=m[a:a+n].copy(); y=x.copy(); y[:f]=seg[:f]*(1-u)+x[:f]*u; y[-f:]=x[-f:]*(1-u)+seg[-f:]*u; m[a:a+n]=y; m=np.clip(m,-.95,.95)
print('voice ends',round(15.2+len(v)/SR,2),'peak',np.abs(m).max())
subprocess.run(['ffmpeg','-v','error','-y','-i',I,'-f','f32le','-ar',str(SR),'-ac','2','-i','-','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',O],input=m.astype(np.float32).tobytes(),check=True)
