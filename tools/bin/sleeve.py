"""Sleeve card (normal, with the disc's ring pressed through), the poly bag's creases, wear, and the shop out of focus behind the bin. python3 tools/bin/sleeve.py [shop still]"""
import numpy as np, cv2, sys
def G(n,s): return cv2.GaussianBlur(n,(0,0),s)
def nz(N,s,seed): n=G(np.random.default_rng(seed).standard_normal((N,N)).astype(np.float32),s); return n/n.std()
def nrm(h,k): gx=np.gradient(h,axis=1)*k; gy=np.gradient(h,axis=0)*k; l=1/np.sqrt(gx*gx+gy*gy+1); return (np.dstack([-gx*l,gy*l,l])*127.5+127.5).astype(np.uint8)
N=1024; y,x=np.mgrid[0:N,0:N].astype(np.float32); r=np.hypot(x-N/2,y-N/2)/N
ring=1/(1+np.exp((r-.468)/.0045)); lab=1/(1+np.exp((r-.165)/.006))
h=ring*2.6-lab*.5+nz(N,1.1,1)*.05+nz(N,60,2)*2.2+nz(N,18,3)*.28
cv2.imwrite('tex/sleeve_n.jpg',nrm(h,.55)[...,::-1],[1,84])
# poly: long soft tension creases fanning from the corners, plus crinkle
P=512; y,x=np.mgrid[0:P,0:P].astype(np.float32); h=nz(P,26,4)*2.6+nz(P,9,5)*.5; rng=np.random.default_rng(6)
for _ in range(34):
    cx,cy=rng.choice([0,P]),rng.choice([0,P]); a=rng.uniform(0,2*np.pi); d=(x-cx)*np.cos(a)+(y-cy)*np.sin(a)-rng.normal(0,40); t=-(x-cx)*np.sin(a)+(y-cy)*np.cos(a); w=rng.uniform(1.6,5); h+=np.exp(-(d/w)**2)*np.exp(-np.abs(t)/rng.uniform(60,190))*rng.uniform(.5,1.7)
cv2.imwrite('tex/poly_n.jpg',nrm(h,.35)[...,::-1],[1,84])
# wear: white where the ink has gone. Edges and corners first, then the ring
y,x=np.mgrid[0:N,0:N].astype(np.float32); e=np.minimum(np.minimum(x,N-1-x),np.minimum(y,N-1-y)); n=nz(N,2,7)*.5+nz(N,7,8)*.5+nz(N,1,9)*.35
edge=np.clip(1.25-e/(3.2+2.6*nz(N,22,10).clip(-1,2))+n*.45,0,1)*(e<16); cor=np.zeros((N,N),np.float32)
for cx,cy in((0,0),(N,0),(0,N),(N,N)): cor=np.maximum(cor,np.clip(1.1-np.hypot(x-cx,y-cy)/26+n*.35,0,1))
rg=np.exp(-((r-.466)/.006)**2)*np.clip(nz(N,14,11)*.5+n*.8,0,1)*.55+np.exp(-((r-.45)/.03)**2)*np.clip(nz(N,3,12)-1.5,0,1)*.4
scuff=np.clip(nz(N,1.2,13)+nz(N,60,14)*1.2-3.4,0,1)*.7
w=np.clip(edge*.8+cor*.9+rg+scuff,0,1); 
for _ in range(26):
    a=rng.uniform(0,np.pi); q=rng.uniform(0,N,2); L=rng.uniform(20,160); m=np.zeros((N,N),np.float32); cv2.line(m,tuple(int(v) for v in q),(int(q[0]+L*np.cos(a)),int(q[1]+L*np.sin(a))),float(rng.uniform(.08,.3)),1,cv2.LINE_AA); w=np.maximum(w,m)
cv2.imwrite('tex/sleeve_wear.jpg',(G(w,.6)*255).astype(np.uint8),[1,82])
if len(sys.argv)>1:
    im=cv2.imread(sys.argv[1]).astype(np.float32)/255; im=im[:int(im.shape[0]*.80)]; lin=im**2.2; s=lin.min(2)>.35; lin[s]*=.13 # the backs of the window posters
    lin=lin*(1+7*np.clip(lin.max(2,keepdims=True)-.25,0,1)) # lamps bloom into discs
    R=13; yy,xx=np.mgrid[-R:R+1,-R:R+1]; k=(xx**2+yy**2<=R*R+2).astype(np.float32); k/=k.sum(); o=cv2.filter2D(cv2.copyMakeBorder(lin,R,R,R,R,cv2.BORDER_REFLECT),-1,k)[R:-R,R:-R]; o=G(o,1.2)
    cv2.imwrite('tex/bin_shop.jpg',(np.clip(o*1.25,0,1)**(1/2.2)*255).astype(np.uint8),[1,80])
