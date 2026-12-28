"""python3 tools/look/rio_maps.py : Rio's surface pictures. Everything is worked out at each texel's place on her body (rest pose, metres), so detail runs across seams.
rio_c.webp colour, rio_n.webp normals (derived from a height field), rio_o.webp: red = sky seen (ambient occlusion), green = roughness, blue = skin"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R=2048; A=np.fromfile('/tmp/rio/atlas.f32',np.float32).reshape(R,R,8); cov=A[...,7]>0; P=A[...,:3]*1.784; N=A[...,3:6]; ao=A[...,6]
C=np.asarray(Image.open('/tmp/rio/col.webp').convert('RGB').resize((R,R)),np.float32)/255; r,g,b=C[...,0],C[...,1],C[...,2]; lum=C@np.array([.3,.59,.11],np.float32)
rng=np.random.RandomState(5); H=rng.rand(64,64,64).astype(np.float32)
def noise(p):
    i=np.floor(p).astype(np.int32); f=p-i; f=f*f*(3-2*f); o=0
    for a in (0,1):
        for b_ in (0,1):
            for c in (0,1): o=o+H[(i[...,0]+a)&63,(i[...,1]+b_)&63,(i[...,2]+c)&63]*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b_ else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return o*2-1
def fbm(p,n=3): return sum(noise(p*2**k+k*7.3)*.5**k for k in range(n))
sm=lambda a,b_,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1))
y=P[...,1]; skin=sm(.05,.12,r-b)*sm(.10,.2,lum); tat=np.clip(nd.gaussian_filter(skin,3)*1.6,0,1)*sm(.02,.05,r-b+.02)*sm(.05,.12,lum); skin=np.maximum(skin,tat*sm(.0,.06,r-b))
denim=sm(.03,.09,b-r)*(y>.72)*(y<1.12); dark=(1-np.clip(skin+denim,0,1))
hair=dark*(y>1.44)*(lum<.3); boot=dark*(y<.46); belt=dark*(y>.98)*(y<1.075)*(lum<.5); buckle=dark*(y>.98)*(y<1.09)*(lum>.3); tee=np.clip(dark-hair-boot-belt-buckle,0,1); stripe=tee*sm(.4,.7,lum)
th=np.arctan2(P[...,0],P[...,2]); rad=np.hypot(P[...,0],P[...,2])
h=np.zeros((R,R),np.float32)
# skin: pores and the faintest unevenness
h+=skin*(noise(P*700)*.00004+fbm(P*160,2)*.00012)
# hair: strands down from the crown, clumped
q=np.dstack([np.cos(th)*rad*0+th*90,P[...,1]*5,rad*14]); st=noise(np.dstack([th*95,y*7,rad*20]))*.5+noise(np.dstack([th*210+3,y*9,rad*30]))*.35+noise(np.dstack([th*28,y*5,rad*9+4]))*.9
h+=hair*st*.0011
# denim: diagonal twill, plus the creases already painted in it
tw=np.sin((th*.17+y*.62)*2*np.pi/.0062); h+=denim*(tw*.00018+noise(P*260)*.00022+fbm(P*np.array([22,60,22],np.float32),2)*.0010+nd.gaussian_filter(lum,1.2)*.010)
# cotton: knit, and soft folds pulled round the body
f=fbm(np.dstack([P[...,0]*9+P[...,1]*5,P[...,1]*21-np.abs(P[...,0])*9,P[...,2]*9]),3); fold=np.exp(-(f*3.2)**2); h+=tee*(noise(P*430)*.00009+fold*.0050+nd.gaussian_filter(lum,1.5)*.004*(1-stripe))
# boots: grain, and creases round the ankle
cr=np.exp(-np.abs(fbm(np.dstack([P[...,0]*14,y*48,P[...,2]*14]),2))*6)*np.exp(-((y-.17)/.09)**2); h+=(boot+belt)*(fbm(P*210,2)*.00016)+boot*(cr*.0032+nd.gaussian_filter(lum,1.0)*.006)
def fill(a,it=14):
    idx=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True); return a[tuple(idx)]
hf=fill(h); Pf=fill(P)
def d(a,ax): return np.roll(a,-1,ax)-np.roll(a,1,ax)
su=np.sqrt((d(Pf,1)**2).sum(-1)); sv=np.sqrt((d(Pf,0)**2).sum(-1)); ok=lambda s:(s>1e-5)&(s<.012)
nx=np.where(ok(su),-d(hf,1)/np.maximum(su,3e-4),0); ny=np.where(ok(sv),-d(hf,0)/np.maximum(sv,3e-4),0); m=np.hypot(nx,ny); k=np.minimum(1,.9/np.maximum(m,1e-6)); nx*=k; ny*=k
l=1/np.sqrt(nx*nx+ny*ny+1); nrm=np.dstack([nx*l,ny*l,l]); nrm=np.dstack([nd.gaussian_filter(nrm[...,i],.6) for i in range(3)])
Image.fromarray(np.uint8(np.clip(nrm*.5+.5,0,1)*255+.5)).save('../../tex/rio_n.webp',quality=92,method=6)
n1=fbm(P*38,3); face=skin*(y>1.45); lips=face*sm(.10,.2,(r-g)-.18)
ro=skin*(.50+n1*.05-.07*face-.16*lips)+hair*(.40+.10*st)+denim*(.86+n1*.05)+tee*(.93-.12*stripe)+boot*(.34+n1*.10+.12*cr)+belt*.36+buckle*.24; 
eye=(np.arange(R)[None,:]/R); vv=(np.arange(R)[:,None]/R); eyes=((eye>.872)&(eye<.938)&(vv>.447)&(vv<.470))&(lum<.55); ro=np.where(eyes,.10,ro)
ao2=fill(np.where(cov,ao,1)); ao2=np.clip(ao2,0,1)**.85; orm=np.dstack([ao2,fill(np.clip(ro,.05,1)),fill(skin)])
Image.fromarray(np.uint8(np.clip(orm,0,1)*255+.5)).resize((1024,1024),Image.LANCZOS).save('../../tex/rio_o.webp',quality=90,method=6)
# colour: skin gets blood under it (warmer in creases, knees, fingers, nose), hair gets strands, denim gets wear, black cotton stops being a hole
D=C.copy(); warm=fbm(P*14,3); knee=np.exp(-((y-.52)/.05)**2)*.6+np.exp(-((np.abs(P[...,0])-.69)/.05)**2)*.8
sc=np.dstack([1+.015*warm,1-.045*warm-.05*knee-.10*(1-ao)*.8,1-.05*warm-.05*knee-.13*(1-ao)*.8]); sp=sm(.62,.75,noise(P*300+9))*.035*sm(-.1,.5,n1)
S=D*sc*np.array([.985,.99,1.0])-sp[...,None]*np.array([.4,.8,.9]); D=D*(1-skin[...,None])+S*skin[...,None]
hc=np.array([.052,.042,.046])*(1+.55*st[...,None])+np.clip(st-.35,0,1)[...,None]*np.array([.05,.034,.03]); D=D*(1-hair[...,None])+np.maximum(hc,0)*hair[...,None]
wear=np.clip(nd.gaussian_filter(lum,1)-nd.gaussian_filter(lum,14),-.1,.1)*2.2+fbm(P*30,3)*.07+tw*.018; D+=denim[...,None]*(wear[...,None]*np.array([.75,.85,.95]))
tc=np.array([.060,.060,.066])*(1+.25*noise(P*300)[...,None]+.35*(fold[...,None]-.4)); dk=(tee*(1-sm(.12,.3,lum)))[...,None]; D=D*(1-dk)+tc*dk
bc=np.array([.040,.036,.036])*(1+.5*n1[...,None])+cr[...,None]*.035; bk=((boot+belt)*(1-sm(.12,.3,lum)))[...,None]; D=D*(1-bk)+bc*bk
D=np.where(cov[...,None],D,C); Image.fromarray(np.uint8(np.clip(fill(D),0,1)*255+.5)).save('../../tex/rio_c.webp',quality=90,method=6)
print({k:round(float(v[cov].mean()),3) for k,v in dict(skin=skin,hair=hair,denim=denim,tee=tee,boot=boot,belt=belt,buckle=buckle).items()})
W=Image.new('RGB',(2700,900)); [W.paste(Image.open('../../tex/rio_'+n+'.webp').resize((900,900)),(i*900,0)) for i,n in enumerate('cno')]; W.save('/tmp/lg/maps.jpg')
