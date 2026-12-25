#!/usr/bin/env python3
# The Captain's two lines over the vending machine film (picture copied): the DNA line as his glove
# takes the box, "smart one" as he looks at her, "ready to go" on the walk.
#   python3 tools/v67/voice.py <base film without voices> out.mp4
import subprocess, sys, os, tempfile, numpy as np
D='tools/v67/'; SR=48000; T=16.6; N=int(T*SR)
def rd(f, af='anull'):
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-vn','-af',af,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    return np.frombuffer(p.stdout,dtype='f4').reshape(-1,2).copy()
V='highpass=f=60,acompressor=threshold=-22dB:ratio=2.5:attack=6:release=140,loudnorm=I=-15:TP=-2.5:LRA=11,aecho=0.9:0.6:110|230:0.08|0.04'
def fade(x,a,b):
    n=int(a*SR); x[:n]*=np.linspace(0,1,n)[:,None]; m=int(b*SR); x[-m:]*=np.linspace(1,0,m)[:,None]; return x
v=np.zeros((N,2),'f4')
def put(x,at):
    i=int(at*SR); x=x[:N-i]; v[i:i+len(x)]+=x
dna=rd(D+'dna.mp3',V)
put(fade(dna[int(.08*SR):int(2.75*SR)],.02,.12),6.05)     # "Her DNA's encoded in the keyring."
put(fade(dna[int(2.95*SR):],.02,.1),8.55)                  # "Nothing out there can scramble it."
one=rd(D+'smart_one.mp3',V)
put(fade(one[int(.7*SR):int(3.05*SR)].copy(),.05,.12),10.35)   # "She's a smart one, that Rio."
put(fade(one[int(3.2*SR):].copy(),.03,.1),13.75)               # "Now we're ready to go." on the walk, her on his belt
b=np.zeros((N,2),'f4'); r=rd(sys.argv[1]); b[:len(r)]=r[:N]; b*=10**(2.5/20)
h=SR//100; e=np.array([np.sqrt((v[i:i+h]**2).mean()) for i in range(0,N,h)]); g=np.where(e>.012,.45,1.); s=1.; o=[]
for k in range(len(g)):                                     # duck the machine and the rain under him
    t=min(g[k:k+8]); s+=(t-s)*(.25 if t<s else .035); o.append(s)
b*=np.interp(np.arange(N),np.arange(len(o))*h,o)[:,None]
m=(b+v*1.15)*10**(2.8/20); m[-int(.6*SR):]*=np.linspace(1,0,int(.6*SR))[:,None]
w=tempfile.mktemp('.wav')
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','alimiter=limit=.82:attack=3:release=80:level=0','-c:a','pcm_s16le',w],input=m.astype('f4').tobytes(),check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',sys.argv[1],'-i',w,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',sys.argv[2]],check=True); os.remove(w)
