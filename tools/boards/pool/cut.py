# Pool sounds, cut from Paul's picks and his own files (27 Dec). python3 tools/boards/pool/cut.py from the repo root.
import subprocess,numpy as np,glob,os
from scipy.signal import butter,sosfiltfilt
SR=44100;H='tools/boards/pool/'
rd=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
def wr(n,a): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','128k',f'audio/{n}.mp3'],input=a.astype(np.float32).tobytes(),check=True); print(n,round(len(a)/SR,2))
def cut(a,t0,t1,pk,fi=.03,fo=.3):
    b=a[int(t0*SR):int(t1*SR)].copy();n=int(fi*SR);m=int(fo*SR);b[:n]*=np.linspace(0,1,n)[:,None]**.5;b[-m:]*=(np.cos(np.linspace(0,np.pi,m))[:,None]+1)/2;return b*10**(pk/20)/np.abs(b).max()
def loop(a,t0,t1,x,rms):  # the tail is folded over the head, equal power, so it joins up
    b=a[int(t0*SR):int(t1*SR)].copy();n=int(x*SR);u=np.linspace(0,np.pi/2,n)[:,None];b[:n]=b[:n]*np.sin(u)+b[-n:]*np.cos(u);b=b[:-n];b*=10**(rms/20)/np.sqrt((b**2).mean());return np.tanh(b*1.0)
u=rd(H+'under_2.mp3')
for i,(p,q) in enumerate([(4.85,6.3),(8.85,9.75),(9.72,10.72),(10.72,11.6)]): wr(f'pool_pull_{i+1}',cut(u,p,q,-4,.06,.35))
wr('pool_under_loop',loop(u,.9,4.6,.8,-40))
s=rd(H+'gentle_swim.mp3')
for i,(p,q) in enumerate([(.95,2.35),(2.45,4.25),(5.85,7.35),(14.8,16.3)]): wr(f'pool_stroke_{i+1}',cut(s,p,q,-6,.05,.4))
wr('pool_lap_loop',loop(rd(H+'gentle_lap.mp3'),5,26.5,2,-27))
wr('sfx_pool_emerge',cut(rd(H+'emerge.mp3'),0,2.2,-3,.005,.4))
