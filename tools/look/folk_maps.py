"""python3 tools/look/folk_maps.py eva|andy : surface pictures for Eva and Andy from Meshy's full-size originals (scratch/characters), the way rio_maps.py does it for Rio.
X_c colour, X_n normals (the original's folds and seams plus fine cloth, skin and hair), X_o: red = sky seen, green = roughness, blue = skin"""
import numpy as np, sys, glob
from PIL import Image
from scipy import ndimage as nd
W=sys.argv[1]; R=2048; A=np.fromfile(f'/tmp/fk_{W}/atlas.f32',np.float32).reshape(R,R,8); cov=A[...,7]>0; P=A[...,:3].copy(); N=A[...,3:6]; ao=A[...,6]
lo,hi=P[cov].min(0),P[cov].max(0); S=dict(eva=1.83,andy=1.87)[W]/(hi[1]-lo[1]); P=(P-[0,lo[1],0])*S; P=P.astype(np.float32)
im=lambda k:np.asarray(Image.open(glob.glob(f'/tmp/ea/src_{W}_a_{k}.*')[0]).convert('RGB').resize((R,R)),np.float32)/255
C,Nm,Mr=im('c'),im('n'),im('r'); r,g,b=C[...,0],C[...,1],C[...,2]; lum=C@np.array([.3,.59,.11],np.float32); y=P[...,1]
rng=np.random.RandomState(5); H=rng.rand(64,64,64).astype(np.float32)
def noise(p):
    i=np.floor(p).astype(np.int32); f=p-i; f=f*f*(3-2*f); o=0
    for a in (0,1):
        for b_ in (0,1):
            for c in (0,1): o=o+H[(i[...,0]+a)&63,(i[...,1]+b_)&63,(i[...,2]+c)&63]*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b_ else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return o*2-1
def fbm(p,n=3): return sum(noise(p*2**k+k*7.3)*.5**k for k in range(n))
sm=lambda a,b_,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1))
headY=dict(eva=1.36,andy=1.50)[W]
skin=sm(.045,.11,r-b)*sm(.03,.08,r-g)*sm(.25,.4,lum)
hair=(sm(.03,.08,g-b)*sm(.5,.65,lum)*(y>headY-.2)*(1-skin) if W=='eva' else sm(.18,.3,lum)*(1-sm(.6,.75,lum))*(1-sm(.10,.16,r-b))*(y>headY)*(y<headY+.14))
hair=np.clip(nd.gaussian_filter(hair.astype(np.float32),1.2),0,1); skin=skin*(1-hair)
glass=(lum<.09)*(Mr[...,1]<.32)*(y>headY); glass=np.clip(nd.gaussian_filter(glass.astype(np.float32),1)*1.4-.2,0,1)
white=sm(.5,.68,lum)*(1-skin)*(1-hair); shoe=(y<.14); metal=((Mr[...,2]>.45)&(lum>.1)).astype(np.float32); dark=np.clip(1-skin-hair-glass-white,0,1)
print({k:round(float(v[cov].mean()),3) for k,v in dict(skin=skin,hair=hair,glass=glass,white=white,metal=metal,dark=dark).items()})
def fill(a):
    idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); return a[tuple(idx)]
h=np.zeros((R,R),np.float32); n1=fbm(P*38,3)
h+=skin*(noise(P*620)*.00006+fbm(P*150,2)*.00016)
st=noise(np.dstack([P[...,0]*230,y*16,P[...,2]*230]))*.6+noise(np.dstack([P[...,0]*70,y*8,P[...,2]*70+4]))*.7; h+=hair*st*.0010
# wool: a fine twill running diagonally, a little slubby; cotton: knit
u=P[...,0]+P[...,2]; tw=np.sin((u*.8+y)*2*np.pi/.0052); slub=noise(P*np.array([90,340,90],np.float32)); cloth=dark*(1-shoe)
h+=cloth*(tw*.00012+slub*.00016+fbm(P*np.array([20,34,20],np.float32),3)*.0008)+white*(1-shoe)*(noise(P*430)*.00010+fbm(P*np.array([14,30,14],np.float32),3)*.0012)
h+=shoe*(noise(P*300)*.00010)
hf,Pf=fill(h),fill(P); d=lambda a,ax:np.roll(a,-1,ax)-np.roll(a,1,ax)
su,sv=np.sqrt((d(Pf,1)**2).sum(-1)),np.sqrt((d(Pf,0)**2).sum(-1)); ok=lambda s:(s>1e-5)&(s<.012)
nx=np.where(ok(su),-d(hf,1)/np.maximum(su,3e-4),0); ny=np.where(ok(sv),-d(hf,0)/np.maximum(sv,3e-4),0); m=np.hypot(nx,ny); k=np.minimum(1,.7/np.maximum(m,1e-6)); nx*=k; ny*=k
sx,sy,sz=Nm[...,0]*2-1,-(Nm[...,1]*2-1),np.maximum(Nm[...,2]*2-1,.25); q=(1-glass); nx=nx*q+sx/sz*1.35; ny=ny*q+sy/sz*1.35
l=1/np.sqrt(nx*nx+ny*ny+1); nrm=np.dstack([nx*l,ny*l,l])
Image.fromarray(np.uint8(np.clip(nrm*.5+.5,0,1)*255+.5)).save(f'tex/{W}_n.webp',quality=88,method=6)
ro=skin*(.50+n1*.06)+hair*(.42+.10*st)+glass*.07+white*np.where(shoe,.62,.86)+dark*np.where(shoe,.42,.84+slub*.05); ro=np.where(metal>.5,.24,ro)
ao2=np.clip(fill(np.where(cov,ao,1)),0,1)**.95; orm=np.dstack([ao2,np.clip(fill(ro),.05,1),fill(skin)])
Image.fromarray(np.uint8(np.clip(orm,0,1)*255+.5)).resize((1024,1024),Image.LANCZOS).save(f'tex/{W}_o.webp',quality=90,method=6)
D=C.copy(); aoc=(1-ao)[...,None]
warm=fbm(P*15,3)[...,None]; sp=sm(.55,.75,noise(P*280+9))[...,None]*.03
Sk=C*(1+warm*np.array([.02,-.05,-.06])-aoc*np.array([0,.09,.12]))*np.array([.93,.90,.88])-sp*np.array([.4,.8,.9]); D=D*(1-skin[...,None])+Sk*skin[...,None]
D=D*(1-hair[...,None])+C*(.80+.26*st[...,None])*hair[...,None]
# black cloth stops being a hole in the picture: thread by thread it is a very dark grey, paler where it rubs
rub=np.clip(nd.gaussian_filter(lum,1)-nd.gaussian_filter(lum,12),-.05,.05)*1.3
base=np.maximum(C,.0)*.55+np.array([.050,.050,.056]); ck=base*(1+.28*tw[...,None]*.5+.22*slub[...,None]+.16*n1[...,None])+rub[...,None]; D=D*(1-dark[...,None])+ck*dark[...,None]
D=D*(1-glass[...,None])+np.array([.012,.012,.015])*glass[...,None]
wh=C*np.array([.80,.79,.78])*(1+.05*n1[...,None]+.05*slub[...,None])-aoc*.16; D=D*(1-white[...,None])+wh*white[...,None]
D=np.where(cov[...,None],D,C); Image.fromarray(np.uint8(np.clip(fill(D),0,1)*255+.5)).save(f'tex/{W}_c.webp',quality=90,method=6)
V=Image.new('RGB',(2100,700)); [V.paste(Image.open(f'tex/{W}_{n}.webp').resize((700,700)),(i*700,0)) for i,n in enumerate('cno')]; V.save(f'/tmp/lg/maps_{W}.jpg')
