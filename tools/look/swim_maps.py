"""python3 tools/look/swim_maps.py : swimsuit Rio. She came with her own normal map, so this only matches her skin to the clothed Rio's, puts blood and crease shadow in it, and writes the packed crease/roughness/skin picture.
Needs /tmp/swim from dump.mjs, i1.webp (her colour) and i2.webp (her roughness), and ao run at 1536"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R=1536; A=np.fromfile('/tmp/swim/atlas.f32',np.float32).reshape(R,R,8); cov=A[...,7]>0; P=A[...,:3]; ao=A[...,6]; op=lambda n:np.asarray(Image.open(n).convert('RGB'),np.float32)/255
C=op('/tmp/swim/i1.webp'); ro0=op('/tmp/swim/i2.webp')[...,1]; r,g,b=C[...,0],C[...,1],C[...,2]; lum=C@np.array([.3,.59,.11],np.float32); sm=lambda a,c,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(c-a),0,1))
H=np.random.RandomState(5).rand(64,64,64).astype(np.float32)
def noise(p):
    i=np.floor(p).astype(np.int32); f=p-i; f=f*f*(3-2*f); o=0
    for a in (0,1):
        for c in (0,1):
            for d in (0,1): o=o+H[(i[...,0]+a)&63,(i[...,1]+c)&63,(i[...,2]+d)&63]*(f[...,0] if a else 1-f[...,0])*(f[...,1] if c else 1-f[...,1])*(f[...,2] if d else 1-f[...,2])
    return o*2-1
y=P[...,1]; skin=sm(.05,.12,r-b)*sm(.10,.2,lum); near=np.clip(nd.gaussian_filter(skin,10)*2.2,0,1); ink=near*(1-skin)*sm(.05,.1,lum)*(1-sm(.62,.75,lum)); skin=np.clip(skin+ink,0,1); hair=(1-skin)*(y>1.28)*(lum<.25); white=(1-skin)*sm(.6,.8,lum)
warm=noise(P*14)+.5*noise(P*29); face=skin*(y>1.45); X=np.abs(P[...,0]); knee=np.exp(-((y-.48)/.05)**2)*.5+np.exp(-((X-.40)/.04)**2)*.5+np.exp(-((X-.72)/.06)**2)*.7
lin=C**2.2; T=(np.array([.907,.680,.605])/np.array([.933,.7146,.6565]))**2.2*np.array([.93,.84,.78])   # to the clothed Rio's skin, then a shade deeper because the pool lights her from below
S=lin*T*np.dstack([1+.02*warm,1-.07*warm-.10*knee-.22*(1-ao),1-.08*warm-.11*knee-.28*(1-ao)]); D=np.clip(lin*(1-skin[...,None])+S*skin[...,None],0,1)**(1/2.2)
idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); F=lambda a:a[tuple(idx)]
D=np.where(cov[...,None],D,F(D)); ro=np.clip(np.where(hair>.5,.42,np.where(white>.5,.8,skin*(.52+.05*warm-.06*face)+(1-skin)*ro0)),.05,1)
Image.fromarray(np.uint8(np.clip(D,0,1)*255+.5)).save('tex/swim_c.webp',quality=90,method=6)
Image.fromarray(np.uint8(np.clip(np.dstack([F(np.clip(ao,0,1)**.85),F(ro),F(skin)]),0,1)*255+.5)).resize((1024,1024),Image.LANCZOS).save('tex/swim_o.webp',quality=90,method=6)
a=np.asarray(Image.open('tex/swim_c.webp').convert('RGB')).astype(float)/255; k=(skin>.95)&(ink<.05)&cov; print('skin now',a[k].mean(0))
W=Image.new('RGB',(2000,1000)); [W.paste(Image.open('tex/swim_'+n+'.webp').convert('RGB').resize((1000,1000)),(i*1000,0)) for i,n in enumerate('co')]; W.save('/tmp/lg/smaps.jpg')
