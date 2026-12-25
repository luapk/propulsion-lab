#!/usr/bin/env python3
# The boxed toy must not blink. Takes her eyes from one frame (REF) and lays them over every later frame,
# following the toy's own movement.   python3 tools/v67/stilleyes.py 3.mp4 3still.mp4
import cv2, numpy as np, subprocess, sys
REF=24
c=cv2.VideoCapture(sys.argv[1]); F=[]
while True:
    ok,f=c.read()
    if not ok: break
    F.append(f)
H,W=F[0].shape[:2]; ref=F[REF]; EX,EY,RX,RY=1002,497,54,21
x0,y0,x1,y1=915,410,1075,585
g=lambda f:cv2.cvtColor(f,cv2.COLOR_BGR2GRAY)
m=np.zeros((H,W),'u1'); m[y0:y1,x0:x1]=255; cv2.ellipse(m,(EX,EY),(RX+12,RY+12),12,0,360,0,-1)
patch=np.zeros((H,W),'u1'); cv2.ellipse(patch,(EX,EY),(RX,RY),12,0,360,255,-1); patch=cv2.GaussianBlur(patch,(0,0),4)
skin=np.zeros((H,W),'u1'); cv2.ellipse(skin,(EX-4,EY+26),(26,8),8,0,360,255,-1); gains=[]
if len(sys.argv)>3: cv2.imwrite(sys.argv[3],cv2.addWeighted(ref,.6,cv2.merge([patch,skin*0,skin]),.4,0)[380:780,820:1220])
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','24','-i','-','-i',sys.argv[1],'-map','0:v','-map','1:a?','-c:v','libx264','-crf','12','-preset','fast','-pix_fmt','yuv420p','-c:a','copy',sys.argv[2]],stdin=subprocess.PIPE)
pts0=cv2.goodFeaturesToTrack(g(ref),500,.003,3,mask=m); pts=pts0.copy(); prev=g(ref); worst=0
for i,f in enumerate(F):
    if i>REF:
        cur=g(f); n,st,_=cv2.calcOpticalFlowPyrLK(prev,cur,pts,None,winSize=(25,25),maxLevel=4)
        k=st.ravel()==1; pts0,pts=pts0[k],n[k]; prev=cur
        A,inl=cv2.estimateAffinePartial2D(pts0,pts,ransacReprojThreshold=1.5)
        q=cv2.transform(pts0,A); err=np.median(np.linalg.norm((q-pts).reshape(-1,2),axis=1)); worst=max(worst,err)
        wr=cv2.warpAffine(ref,A,(W,H),flags=cv2.INTER_CUBIC); wp=cv2.warpAffine(patch,A,(W,H))
        cheek=cv2.warpAffine(skin,A,(W,H))>200                              # match the light on her cheeks
        gains.append(np.median(f[cheek],0)/np.maximum(np.median(wr[cheek],0),1))
        gain=np.clip(np.mean(gains[-5:],0),.75,1.3)
        a=(wp/255.)[...,None]; f=np.clip(f*(1-a)+wr*gain*a,0,255).astype('u1')
    p.stdin.write(f.tobytes())
p.stdin.close(); p.wait(); print('gain',np.round(gains[::12],2).tolist()); print('frames',len(F),'tracked points left',len(pts),'worst median error px',round(float(worst),2))
