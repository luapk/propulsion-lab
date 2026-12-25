import cv2,numpy as np,subprocess
exec(open('/tmp/ship/swap2.py').read().split("def run(")[0].replace("W,H=1920,1080","W,H=1280,720"))
V='/home/claude/propulsion-lab/video/storm_strike_v2.mp4'; F=[]; c=cv2.VideoCapture(V)
while True:
    k,i=c.read()
    if not k: break
    F.append(i)
print(len(F)); d=[np.abs(F[i].astype(int)-F[i-1]).mean() for i in range(1,len(F))]; print('cuts',[i+1 for i,v in enumerate(d) if v>22 and 205<i<280])
A=range(215,252); B=range(252,273)
z=lambda p:(850+p[0]/2,p[1]/2)
Q={'L':[(133,-20),(280,5),(266,233),(114.5,205.5)],'C':[(605.5,111),(689.5,137.5),(689.5,311),(602,299)],'R':[(957,60),(1069.5,-5),(1076.5,233),(959,270)]}
Q={k:np.float32(v) for k,v in Q.items()}; SRC216=F[216].copy()
hide=np.zeros((H,W),np.uint8); cv2.fillPoly(hide,[np.int32([[v*16 for v in z(p)] for p in [(0,200),(225,215),(243,250),(250,300),(243,360),(225,408),(262,403),(268,440),(262,500),(235,512),(215,560),(245,600),(0,600)]])],255,cv2.LINE_AA,4)
cv2.polylines(hide,[np.int32([[v*16 for v in z(p)] for p in [(215,329),(262,362),(300,397),(335,430),(360,458),(378,488),(386,520)]])],False,255,3,cv2.LINE_AA,4); x,y=z((236,236)); cv2.circle(hide,(int(x),int(y)),8,255,-1,cv2.LINE_AA)
hide=cv2.GaussianBlur(hide,(0,0),.7).astype(np.float32)/255
f0=F[216].astype(np.float32); medB=np.percentile(np.stack([F[i] for i in B]),30,axis=0).astype(np.float32)
P={('A','L'):f0,('A','C'):f0,('A','R'):np.minimum(f0,medB),('B','R'):medB}
arts={k:cv2.GaussianBlur(cv2.warpPerspective(cv2.resize(LIT[k],(300,450),interpolation=cv2.INTER_AREA),cv2.getPerspectiveTransform(np.float32([(0,0),(300,0),(300,450),(0,450)]),Q[k]),(W,H),flags=cv2.INTER_LINEAR),(0,0),.5) for k in Q}
mask={}
for k in Q: m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(Q[k]*16).astype(np.int32)],255,cv2.LINE_AA,4); mask[k]=cv2.GaussianBlur(m,(0,0),.7).astype(np.float32)/255
lan={}
for k in 'LR':
    q=Q[k]; box=(max(0,int(q[:,0].min())-20),0,min(W,int(q[:,0].max())+20),int(q[:,1].max())+25); src=F[216] if k=='L' else F[262]; lan[k]=cv2.GaussianBlur(lantern(src,box),(0,0),.8).astype(np.float32)/255
e_=np.zeros((H,W),np.uint8); cv2.ellipse(e_,(1031,210),(20,31),4,0,360,255,-1,cv2.LINE_AA); lan['R']=cv2.GaussianBlur(e_,(0,0),.7).astype(np.float32)/255
def sh(a,b):
    y0,y1,x0,x1=20,300,1060,1250; g=lambda f:np.float32(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY)[y0:y1,x0:x1]); M=np.eye(2,3,dtype=np.float32); _,M=cv2.findTransformECC(g(a),g(b),M,cv2.MOTION_TRANSLATION,(3,200,1e-6),None,5); return M
def shot_hot(f):
    b,g,r=[f[...,i].astype(np.float32) for i in range(3)]; m=((np.minimum(r,g)>140)&(r-b>8))|((np.minimum(np.minimum(r,g),b)>185)); return cv2.GaussianBlur(cv2.dilate(m.astype(np.uint8)*255,np.ones((5,5),np.uint8)),(0,0),1).astype(np.float32)/255
base=dict(R=(arts['R'],mask['R'],lan['R'],hide)); stat={k:shot_hot(F[216]) for k in Q}
for shot,rng,ks in (('A',A,'LCR'),('B',B,'R')):
    if shot=='B':
        mv=sh(F[216] if 0 else SRC216,F[262]); print('shift',mv[:,2]); w_=lambda im:cv2.warpAffine(im,mv,(W,H),flags=cv2.INTER_LINEAR|0)
        arts['R'],mask['R'],lan['R'],hide=[w_(np.float32(v)) for v in base['R']]; stat['R']=np.maximum(w_(stat['R']),shot_hot(F[262]))
    for i in rng:
        o=F[i].astype(np.float32)/255
        for k in ks:
            al=mask[k].copy()
            if k in lan: al*=1-lan[k]
            if k=='R': al*=1-hide
            f=F[i].astype(np.float32); df=f-P[(shot,k)]
            m0=(mask[k]>.5)&(lan[k]<.1 if k in lan else True)&((hide<.1) if k=='R' else True); w=m0.astype(np.float32)[...,None]
            haze=cv2.GaussianBlur(np.clip(df,0,255)*w,(0,0),11)/(cv2.GaussianBlur(w,(0,0),11)[...,None]+1e-3); haze=np.clip(haze-14,0,255)/255
            b,g,r=f[...,0],f[...,1],f[...,2]
            hot=np.clip((np.minimum(r,g)-165)/45,0,1)*np.clip((r-b-18)/25,0,1)*np.clip((df[...,1]-28)/25,0,1)   # sparks and fire: warm and bright
            wht=np.clip((np.minimum(np.minimum(r,g),b)-222)/18,0,1)*np.clip((df.min(2)-25)/25,0,1)
            hot*=1-stat[k]; wht=wht*(1-stat[k])
            blt=np.clip((np.minimum(g,b)-215)/25,0,1)*np.clip((df[...,1]-55)/35,0,1) if k!='R' else 0
            keep=np.clip(np.maximum(np.maximum(hot,wht),blt),0,1); dense=np.clip((haze.min(2)-.22)/.22,0,1); keep=np.maximum(cv2.GaussianBlur(np.float32(keep),(0,0),.5),dense)[...,None]
            a=np.clip(arts[k],0,1); c_=1-(1-a)*(1-np.clip(haze,0,1)); c_=c_*(1-keep)+f/255*keep; o=o*(1-al[...,None])+c_*al[...,None]
        F[i]=np.clip(o*255+.5,0,255).astype(np.uint8)
for n,i in (('a',216),('b',225),('c',233),('d',245),('e',262)): cv2.imwrite(f'/tmp/ship/sf/out_{n}.png',F[i])
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1280x720','-r','24','-i','-','-i',V,'-map','0:v','-map','1:a','-c:v','libx264','-preset','slow','-crf','20','-maxrate','5200k','-bufsize','7800k','-profile:v','main','-level','3.1','-g','48','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart','/tmp/ship/storm_v3.mp4'],stdin=subprocess.PIPE)
for f in F: p.stdin.write(f.tobytes())
p.stdin.close(); p.wait()
