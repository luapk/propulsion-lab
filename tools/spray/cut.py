import cv2,numpy as np
S=1024
def smooth(m,k): return (cv2.GaussianBlur(m.astype(np.float32),(0,0),k)>.5).astype(np.float32)
def clean(m,amin,hmin):
    m=(m>.5).astype(np.uint8)
    for inv,a in((0,amin),(1,hmin)):
        q=1-m if inv else m; n,l,s,_=cv2.connectedComponentsWithStats(q,connectivity=4)
        for i in range(1,n):
            if s[i,4]<a: q[l==i]=0
        m=1-q if inv else q
    return m.astype(np.float32)
up=lambda f: cv2.resize(cv2.imread(f,0),(S*2,S*2),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
def fit(m,w,h,W=S,H=S):
    ys,xs=np.where(m>.5); c=m[ys.min():ys.max()+1,xs.min():xs.max()+1]; k=min(w/c.shape[1],h/c.shape[0]); c=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); o=np.zeros((H,W),np.float32); y=(H-c.shape[0])//2; x=(W-c.shape[1])//2; o[y:y+c.shape[0],x:x+c.shape[1]]=c; return o
# Keekeeoke
g=up('khc.png'); mk=1-(up('khm.png')>.5); body=np.ones_like(mk); yy,xx=np.mgrid[0:S*2,0:S*2]
k=((cv2.GaussianBlur(g,(0,0),3)>.60)&(mk>.5)).astype(np.float32); k=clean(smooth(k,4),900,500)
# collar: keep only what lies above a slanting cut
cut=yy>S*2*.93; k[cut]=0
K=fit(clean(k,900,500),900,960)
# ship: whole silhouette in paint, the clay's shadows left as gaps
g=up('sh.png'); mk=1-(up('shm.png')>.5); e=((cv2.GaussianBlur(g,(0,0),2.2)<.52)&(mk>.5)).astype(np.float32); e=clean(smooth(e,2),260,100); e*=cv2.erode(mk.astype(np.uint8),np.ones((9,9),np.uint8)); s=clean(smooth(mk*(1-e),1.6),200,120)
Sx=fit(s,1960,1000,2048,1024)
# S.C., from the barrel's own letters, cleaned up
b=cv2.resize(cv2.imread('bb.png',0),(S*2,S*2),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; m=np.zeros_like(b); r=(slice(int(.24*2*S),int(.76*2*S)),slice(int(.08*2*S),int(.95*2*S))); m[r]=(cv2.GaussianBlur(b,(0,0),5)[r]>.52); m=clean(smooth(m,9),9000,6000); n_,l,st,_=cv2.connectedComponentsWithStats((cv2.dilate(m,np.ones((41,41))) >.5).astype(np.uint8))
xs=np.where(m.sum(0)>0)[0]; x0,x1=xs.min(),xs.max(); W=x1-x0
def part(a,b):
    q=m[:,x0+int(a*W):x0+int(b*W)]; ys,xx_=np.where(q>.5); return q[ys.min():ys.max()+1,xx_.min():xx_.max()+1]
Sg=part(0,.355); Cg=part(.51,.875); Cg=cv2.resize(Cg,None,fx=1,fy=Sg.shape[0]/Cg.shape[0]); h=Cg.shape[0]; Cg[h-h//2:]=Cg[:h//2][::-1]
Sg=np.maximum(Sg,Sg[::-1,::-1]); Sg=smooth(Sg,7); Cg=smooth(Cg,7); H_=Sg.shape[0]; d=np.ones((int(H_*.2),int(H_*.18)),np.float32); d=cv2.GaussianBlur(cv2.copyMakeBorder(d,14,14,14,14,cv2.BORDER_CONSTANT),(0,0),9); d=(d>.5).astype(np.float32)
gap=int(H_*.03); w=Sg.shape[1]+Cg.shape[1]+2*d.shape[1]+3*gap; o=np.zeros((H_+4,w+4),np.float32); x=0
for q in (Sg,d,Cg,d): hh,ww=q.shape; o[H_-hh:H_,x:x+ww]=np.maximum(o[H_-hh:H_,x:x+ww],q); x+=ww+gap
C=fit(o,1400,900,1536,1024)
for n,a in(('K',K),('SHIP',Sx),('SC',C)): cv2.imwrite(f'st_{n}.png',(a*255).astype(np.uint8))
