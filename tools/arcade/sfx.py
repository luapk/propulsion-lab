import json,glob,subprocess,sys,os
import numpy as np
from scipy.io import wavfile
order=['jab1','jab2','jab3','jab4','punch1','punch2','kick1','kick2','sweep1','sweep2','fly1','fly2','ko1','ko2'],['whiff1','whiff2','block','fall','crash','pain_punk','pain_big','pain_boss','rio_attack','rio_hurt','jump','pickup','coin','start','over']
D='/tmp/claude-tool-results/26495ac2-5657-5c70-b15f-560bdffac261/'; F=['toolu_015GavT7PsPg7JkgYn5joE31-a0fee0a1.txt','toolu_01PuJAq81V84T9pX6jt4DQ9S-686d0404.txt']
for f,names in zip(F,order):
    j=json.load(open(D+f)); ms=j['media']; assert len(ms)==len(names),(len(ms),len(names)); print(j['status_counts'])
    for n,m in zip(names,ms):
        r=f'/tmp/arc/raw/{n}'; 
        if not os.path.exists(r): subprocess.run(['curl','-sL','-m','60','-o',r,m['url']])
        subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-i',r,'-ac','1','-ar','44100',r+'.wav'])
        sr,x=wavfile.read(r+'.wav'); x=x.astype(float)/32768; pk=abs(x).max(); on=np.argmax(abs(x)>pk*.06); lead=on/sr; x=x[max(0,on-int(.003*sr)):]
        e=np.sqrt(np.convolve(x**2,np.ones(441)/441,'same')); last=len(x)-np.argmax(e[::-1]>pk*.006); x=x[:min(len(x),last+int(.03*sr))]; k=min(len(x),int(.03*sr)); x[-k:]*=np.linspace(1,0,k); x*=.9/abs(x).max()
        wavfile.write(f'/tmp/arc/{n}.wav',sr,(x*32767).astype(np.int16)); subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-i',f'/tmp/arc/{n}.wav','-b:a','112k',f'/tmp/arc/{n}.mp3'])
        S=abs(np.fft.rfft(x))**2; fr=np.fft.rfftfreq(len(x),1/sr); t=S.sum(); att=np.argmax(abs(x)>.5)/sr
        print(f"{n:11s} {m['prompt'][:34]:34s} lead {lead*1000:4.0f}ms len {len(x)/sr:.2f} peak at {att*1000:4.0f}ms  low {S[fr<150].sum()/t:4.0%} mid {S[(fr>=150)&(fr<2500)].sum()/t:4.0%} high {S[fr>=2500].sum()/t:4.0%}")
