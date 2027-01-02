import subprocess,re,json,numpy as np
A='/home/claude/propulsion-lab/audio/com/'; FPS=24
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',A+f+'.mp3'],capture_output=True,text=True).stdout)
def env(f):
    x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',A+f+'.mp3','-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout,'f4'); n=882; x=x[:len(x)//n*n].reshape(-1,n); r=np.sqrt((x**2).mean(1)); r=r/np.percentile(r,96)*.85; return [round(float(min(1,max(0,v-.05))),3) for v in r]
def gaps(f):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',A+f+'.mp3','-af','silencedetect=-38dB:d=0.16','-f','null','-'],capture_output=True,text=True).stderr
    return list(zip(map(float,re.findall(r'silence_start: ([\d.-]+)',e)),map(float,re.findall(r'silence_end: ([\d.-]+)',e))))
P={}
for k in 'abcde': print(k,dur('b_h%s_1'%k),dur('t_h%s_1'%k),[(round(a,2),round(b,2)) for a,b in gaps('t_h%s_1'%k)],dur('s_h%s_1'%k))
# who says what when, and which camera
def ex(k,spot,lead,shots_fn,tail=.75,gapS=.42):
    b,t,s=dur(f'b_h{k}_1'),dur(f't_h{k}_1'),dur(f's_h{k}_1'); tb=lead; tt=tb+b+.28; ts=tt+t+gapS; end=ts+s+tail
    return dict(k=k,spot=spot,end=round(end*FPS)/FPS,lines=[dict(i=0,f=f'b_h{k}_1',t=tb,d=b,e=env(f'b_h{k}_1')),dict(i=1,f=f't_h{k}_1',t=tt,d=t,e=env(f't_h{k}_1')),dict(i=2,f=f's_h{k}_1',t=ts,d=s,e=env(f's_h{k}_1'))],shots=shots_fn(tb,b,tt,t,ts,s,end))
# shots: [from, camera]
P=[ex('b','pipeline',1.25,lambda tb,b,tt,t,ts,s,e:[[0,'w'],[tb-.15,'0'],[tt-.08,'1'],[tt+2.12,'0'],[tt+3.25,'1'],[ts-.16,'s']]),
 ex('c','jbay',1.15,lambda tb,b,tt,t,ts,s,e:[[0,'w'],[tb-.15,'2'],[tt-.08,'1'],[tt+4.1,'0'],[tt+4.72,'1'],[ts-.16,'s']]),
 ex('a','pipeline',.35,lambda tb,b,tt,t,ts,s,e:[[0,'2'],[tb+2.45,'0'],[tt-.08,'1'],[tt+3.0,'0'],[tt+4.0,'1'],[ts-.16,'s']]),
 ex('d','jbay',.35,lambda tb,b,tt,t,ts,s,e:[[0,'0'],[tt-.08,'1'],[tt+3.6,'2'],[tt+5.3,'1'],[ts-.16,'s']]),
 ex('e','pipeline',.35,lambda tb,b,tt,t,ts,s,e:[[0,'2'],[tt-.08,'1'],[tt+2.35,'0'],[tt+3.65,'1'],[ts-.16,'s'],[ts+s+.35,'2']],tail=2.3)]
json.dump(P,open('film.json','w')); print([x['end'] for x in P],sum(x['end'] for x in P))
