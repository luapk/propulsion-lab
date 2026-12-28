"""Birch ply for the record crate: colour + normal, tiling left to right. python3 tools/bin/ply.py"""
import numpy as np, cv2
rng=np.random.default_rng(5); W,H=2048,1024
def noise(sx,sy,seed):
    r=np.random.default_rng(seed); n=r.standard_normal((H,W)).astype(np.float32); n=np.fft.irfft2(np.fft.rfft2(n)*np.exp(-2*np.pi**2*((np.fft.fftfreq(H)[:,None]*sy)**2+(np.fft.rfftfreq(W)[None]*sx)**2)),s=(H,W)); return (n/n.std()).astype(np.float32)
y=np.linspace(0,1,H,dtype=np.float32)[:,None]
# plain-sawn figure: slow warped height field cut into growth rings
f=noise(330,70,1)*1.15+noise(120,26,2)*.28+y*7.5
ring=f*4.2; fr=ring-np.floor(ring); late=np.clip((fr-.55)/.4,0,1)**2*(fr<.97)
late=cv2.GaussianBlur(late.astype(np.float32),(0,0),1.6)
fib=noise(46,.8,3); fib2=noise(16,.55,4); pore=np.clip(noise(12,.62,6)-1.9,0,1); flame=noise(9,60,7)*noise(260,120,8)
col=np.array([198,166,122],np.float32)*(1+.0*y[...,None])
v=1-.17*late+.026*fib+.018*fib2-.16*pore+.022*flame+.035*noise(420,160,9)
im=col*v[...,None]; im[...,2]*=1-.10*late; im[...,1]*=1-.035*late
# handling: grey, greasy, scuffed
dirt=np.clip(noise(150,110,10)*.5+noise(30,22,11)*.25-.25,0,1.4); im*=(1-.13*dirt[...,None]); 
for _ in range(150):
    x0,y0=rng.integers(0,W),rng.integers(0,H); L=rng.integers(12,170); a=rng.normal(0,.35); c=(236,214,180) if rng.random()<.55 else (118,92,62); o=im.copy() if 0 else None
    cv2.line(im,(int(x0),int(y0)),(int(x0+L*np.cos(a)),int(y0+L*np.sin(a))),tuple(float(q) for q in c),1,cv2.LINE_AA) if rng.random()<.4 else None
im=np.clip(im,0,255).astype(np.uint8); cv2.imwrite('tex/ply_c.jpg',im[...,::-1],[1,86])
h=-.9*late+.35*fib+.25*fib2-1.3*pore; gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.22; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.22; l=1/np.sqrt(gx*gx+gy*gy+1)
n=np.dstack([-gx*l,gy*l,l])*.5+.5; cv2.imwrite('tex/ply_n.jpg',cv2.resize((n*255).astype(np.uint8)[...,::-1],(1024,512),interpolation=cv2.INTER_AREA),[1,84])
