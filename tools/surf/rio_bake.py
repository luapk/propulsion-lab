"""Rio's surf model, from the one she always had (karen-swim-model.glb). Nothing about her is redrawn: the same points, the same textures, the same bones.
What is added, to each point: how shut in it is (occlusion), how thin she is there (light comes through an ear or a finger), whether it is hair and how free it is to swing, and how much of the jaw's movement it has.
And the front of the face is cut finer, round the mouth most of all, so that it can open.
  node rs.mjs with DUMP=1 writes dump.json (tools/surf/rio.html, dump()); then  python3 rio_bake.py dump.json base.jpg normal.jpg mr.jpg out.glb hair.bin"""
import sys,json,base64,struct,io,numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import trimesh
D,BASE,NOR,MR,OUT,HAIR=sys.argv[1:7]; rng=np.random.default_rng(5)
d=json.load(open(D)); A={k:np.frombuffer(base64.b64decode(d[k][1]),np.float32).reshape(-1,d[k][0]).astype(np.float64) for k in ['position','normal','uv','skinIndex','skinWeight','index']}
P,N,UV,SI,SW,F=A['position'],A['normal'],A['uv'],A['skinIndex'],A['skinWeight'],A['index'].astype(int)
bi=d['bones'].index('mixamorigHead')
def split(region):
    global P,N,UV,SI,SW,F
    V=[P,N,UV,SI,SW]; new={}; add=[]; out=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k in new: return new[k]
        m=(P[a]+P[b])/2
        if not region(m): new[k]=-1; return -1
        # a little of the roundness back (Phong tessellation)
        pa=m-((m-P[a])@N[a])*N[a]; pb=m-((m-P[b])@N[b])*N[b]; n=N[a]+N[b]; n/=np.linalg.norm(n)+1e-9
        seam=.55*((pa+pb)/2-m); q=m+seam
        new[k]=len(P)+len(add); add.append((q,n,(UV[a]+UV[b])/2,a,b)); return new[k]
    for a,b,c in F:
        x,y,z=mid(a,b),mid(b,c),mid(c,a); k=(x>=0)+(y>=0)+(z>=0)
        if k==0: out.append((a,b,c))
        elif k==3: out+=[(a,x,z),(x,b,y),(z,y,c),(x,y,z)]
        else:
            T=[a]+([x] if x>=0 else [])+[b]+([y] if y>=0 else [])+[c]+([z] if z>=0 else [])
            s=next(i for i,v in enumerate(T) if v in (x,y,z) and v>=0); T=T[s:]+T[:s]
            out+=[(T[0],T[i],T[i+1]) for i in range(1,len(T)-1)]
    if add:
        P=np.vstack([P]+[[x[0] for x in add]]); N=np.vstack([N,[x[1] for x in add]]); UV=np.vstack([UV,[x[2] for x in add]])
        # weights: blend by bone
        si,sw=[],[]
        for *_,a,b in add:
            w={}
            for v in (a,b):
                for i,k in zip(SI[v],SW[v]): w[i]=w.get(i,0)+k/2
            t=sorted(w.items(),key=lambda e:-e[1])[:4]; t+=[(0,0)]*(4-len(t)); s=sum(k for _,k in t); si.append([i for i,_ in t]); sw.append([k/s for _,k in t])
        SI=np.vstack([SI,si]); SW=np.vstack([SW,sw])
    F=np.array(out); print('points',len(P),'faces',len(F))
split(lambda m: abs(m[0])<.066 and 1.463<m[1]<1.585 and m[2]>.035)
split(lambda m: abs(m[0])<.030 and 1.466<m[1]<1.506 and m[2]>.045)
split(lambda m: abs(m[0])<.025 and 1.474<m[1]<1.497 and m[2]>.05)
split(lambda m: abs(m[0])<.023 and 1.4815<m[1]<1.4915 and m[2]>.05)
# ---- what is hair
im=np.asarray(Image.open(BASE).convert('RGB')).astype(float)/255; H_,W_=im.shape[:2]
def tex(uv): u=np.clip((uv[:,0]%1)*W_,0,W_-1).astype(int); v=np.clip((uv[:,1]%1)*H_,0,H_-1).astype(int); return im[v,u]
fc=(UV[F].mean(1)); C=tex(fc); ctr=P[F].mean(1); lum=C.max(1); sat=C.max(1)-C.min(1)
dark=(lum<.22)&(sat<.12)&(ctr[:,1]>1.385)
x,y,z=np.abs(ctr[:,0]),ctr[:,1],ctr[:,2]
# the fringe stands a few millimetres off her forehead: fit the forehead and eyes as one smooth surface, and what is in front of that is hair
bx=(x<.068)&(y>1.500)&(y<1.640)&(z>.02); fnz=N[F].mean(1)[:,2]; cX=np.stack([ctr[:,0]/.07,(ctr[:,1]-1.55)/.06],1); po=lambda q: np.stack([q[:,0]**i*q[:,1]**j for i in range(0,7,2) for j in range(5) if i+j<7],1)
core=bx&~dark&(fnz>.25)&(y<1.60)&(x>.012); w_=None; use=core.copy()
for r in range(8): co=np.linalg.lstsq(po(cX[use]),z[use],rcond=None)[0]; res=z-po(cX)@co; use=core&(res<.0022)&(res>-.006)
front=bx&(res>.0030+.0006*(y<1.55))&~((x<.021)&(y<1.5535))&~((x<.050)&(y<1.535)); print('fringe faces',front.sum(),'of',bx.sum(),'fit',use.sum(),np.round(np.percentile(res[bx],[5,25,50,75,95]),4))
# the painted lashes and brows are not hair
fn=N[F].mean(1); eye=(x<.0665)&(y>1.44)&(y<1.60)&(z>.035)&(fn[:,2]>0)&~front
hair=(dark&~eye)|front
# grow over neighbours by majority, then take in the ends of it that were painted as skin
tree=cKDTree(ctr)
for r in range(3):
    nb=tree.query(ctr,k=10)[1]; m=hair[nb].mean(1); head=y>1.385; hair=np.where(head,(m>.5)|(hair&(m>.3)),False)
    hair&=~eye; hair|=front&(m>.35)
neck=(np.hypot(ctr[:,0],ctr[:,2]+.030)<.050)&(y<1.475); face=((fn[:,2]>.10)&(x<.064)&(z>.035)|(np.hypot(ctr[:,0],ctr[:,2]+.030)<.080)&(y>1.478)&(y<1.53)&(z>-.045))&(y<1.60)&(y>1.44)&~front
cap=(y>1.40)&~neck&~face
dh,_=cKDTree(ctr[hair]).query(ctr); hair|=cap&(dh<.016)&(x>.045)
hair|=(y>1.40)&((x>.070)&(y>1.56)|(np.hypot(ctr[:,0],ctr[:,2]+.030)>.088)&~face&~eye&~neck)&(y<1.68)&(np.abs(N[F].mean(1)).sum(1)>0)&(z>-.16)&(dh<.03)
hv=np.zeros(len(P)); cnt=np.zeros(len(P)); np.add.at(hv,F.ravel(),np.repeat(hair.astype(float),3)); np.add.at(cnt,F.ravel(),1); hv/=np.maximum(cnt,1)
# same point, same answer, across the seams
K=np.round(P*1e5).astype(np.int64); _,inv=np.unique(K,axis=0,return_inverse=True); inv=inv.ravel(); s=np.bincount(inv,hv); c=np.bincount(inv); hv=(s/c)[inv]
# ---- occlusion and thinness
mesh=trimesh.Trimesh(P,F,process=False); from trimesh.ray.ray_pyembree import RayMeshIntersector as RI; ray=RI(mesh)
n=N/np.linalg.norm(N,axis=1,keepdims=True); U,iu=np.unique(K,axis=0,return_index=True); nS=160; up=np.zeros(len(iu)); th=np.zeros(len(iu)); pu,nu=P[iu],n[iu]
g=rng.normal(size=(nS,3)); g/=np.linalg.norm(g,axis=1,keepdims=True)
acc=np.zeros(len(iu))
for v in g:
    dr=nu+v*.999; dr/=np.linalg.norm(dr,axis=1,keepdims=True); o=pu+nu*.0016
    loc,ri,_=ray.intersects_location(o,dr,multiple_hits=False); t=np.full(len(iu),9.); t[ri]=np.linalg.norm(loc-o[ri],axis=1); acc+=np.clip(t/.16,0,1)**.7
ao=acc/nS
for v in g[:48]:
    dr=-nu+v*.55; dr/=np.linalg.norm(dr,axis=1,keepdims=True); o=pu-nu*.0015
    loc,ri,_=ray.intersects_location(o,dr,multiple_hits=False); t=np.full(len(iu),.2); t[ri]=np.linalg.norm(loc-o[ri],axis=1); th+=np.exp(-t/.016)
thin=th/48
_,inv2=np.unique(K,axis=0,return_inverse=True); inv2=inv2.ravel(); ao=ao[inv2]; thin=thin[inv2]
# ---- how free the hair is: nothing at the parting, everything at the ends
hy=P[:,1]; free=hv*np.clip((1.615-hy)/.20,0,1)**1.35; fr=(P[:,2]>.055)&(np.abs(P[:,0])<.06); free=np.where(fr,hv*np.clip((1.615-hy)/.075,0,1)**1.5*.62,free)
# ---- the jaw: below the line between her lips, less towards the corners and the ears
ML=1.4863; X=P[:,0]+.0004; lip=np.clip((ML-P[:,1])/.0011+.5,0,1)          # which side of the line
w=1-np.clip(np.abs(X)/.0200,0,1)**2.4; near=np.exp(-np.clip(ML-P[:,1],0,1)/.013) # the lip itself is a curve; the chin under it moves as one
side=1-np.clip((np.abs(X)-.012)/.050,0,1)**1.3; back=np.clip((P[:,2]-.005)/.055,0,1)
jaw=lip*(w*near+side*(1-near))*back*(1-hv)*np.clip((P[:,1]-1.436)/.018,0,1)
jaw=np.where((P[:,1]>1.40)&(P[:,2]>0),jaw,0)
upl=np.clip((P[:,1]-ML)/.0011+.5,0,1)*w*np.exp(-np.clip(P[:,1]-ML,0,1)/.007)*(P[:,2]>.05)*(P[:,1]<1.51)*(1-hv) # the upper lip lifts a little
for nme,v in [('hair',hv),('ao',ao),('thin',thin),('free',free),('jaw',jaw),('upl',upl)]: print(nme,np.round(np.percentile(v,[0,5,25,50,75,95,100]),2))
# ---- hair, strand by strand: laid over the shape she has, a few millimetres clear of it
hi=np.where((hv>.95)&(P[:,1]>1.45))[0]; kt=cKDTree(P[hv>.9]); HN=n[hv>.9]; HP=P[hv>.9]; top=P[:,1].max(); strands=[]; NP=9
ax=np.array([0,1.56,-.03])
def near(p):
    dd,i=kt.query(p,k=8); w=1/(dd+1e-4); w/=w.sum(); q=(HP[i]*w[:,None]).sum(0); nn=(HN[i]*w[:,None]).sum(0); nn/=np.linalg.norm(nn)+1e-9; out=(q-ax); out/=np.linalg.norm(out); nn=nn if nn@out>0 else out; return q,nn
pool=hi[(P[hi,1]>1.50)]; tries=0
while len(strands)<1700 and tries<14000:
    tries+=1; i=rng.choice(pool); q,nn=near(P[i])
    if (P[i]-ax)@n[i]<0: continue
    L=rng.uniform(.07,.17); lift0=rng.uniform(.0002,.0018); fly=rng.random()**5*.014; pts=[]; p=q.copy(); dr=None; off=0; prev=None; tw=rng.normal(0,.16)
    for k in range(NP):
        u=k/(NP-1); q,nn=near(p); dwn=np.array([0,-1,0.]); rad=q-ax; rad[1]=0; rad/=np.linalg.norm(rad)+1e-9
        t=dwn*1.0+rad*np.clip((q[1]-1.60)/.06,0,1)*1.3+np.cross(nn,dwn)*tw; t-=nn*(t@nn); t/=np.linalg.norm(t)+1e-9; dr=t if dr is None else (dr*.55+t*.45); dr/=np.linalg.norm(dr)
        on=np.linalg.norm(p-q)
        if on>.006 or off>0: off+=1; dr=prev*.92+np.array([0,-.10,0])-rad*.05; dr/=np.linalg.norm(dr)
        prev=dr; base=q if off==0 else p
        pts.append(base+nn*(lift0+.0008+fly*u*u)); p=base+dr*L/(NP-1)
    if off>3: continue
    pts=np.array(pts)
    for _ in range(3): pts[1:-1]=pts[1:-1]*.5+(pts[:-2]+pts[2:])*.25
    if pts[-1,1]<1.385 or pts[-1,1]>1.60 and pts[-1,2]<.05: continue
    # none of it across her eyes
    if np.any((np.abs(pts[:,0])<.0665)&(pts[:,2]>.035)&(pts[:,1]<1.556)): continue
    strands.append(pts)
S=np.array(strands); print('strands',S.shape); lo,hi_=S.min((0,1)),S.max((0,1)); q=np.round((S-lo)/(hi_-lo)*65535).astype(np.uint16)
open(HAIR,'wb').write(struct.pack('<2I6f',len(S),NP,*lo,*hi_)+q.tobytes())
# ---- write it
buf=bytearray(); views=[]; acc_=[]
def put(a,ct,ty,target=34962,norm=False,mm=False):
    while len(buf)%4: buf.append(0)
    o=len(buf); st=None; a=np.ascontiguousarray(a); raw=a.tobytes()
    if target==34962:
        w=a.itemsize*a.shape[1]; pad=(-w)%4
        if pad: raw=np.hstack([a.view(np.uint8).reshape(len(a),-1),np.zeros((len(a),pad),np.uint8)]).tobytes()
        st=w+pad
    buf.extend(raw); v=dict(buffer=0,byteOffset=o,byteLength=len(raw));
    if target: v['target']=target
    if st: v['byteStride']=st
    views.append(v); r=dict(bufferView=len(views)-1,componentType=ct,count=len(a),type=ty)
    if norm: r['normalized']=True
    if mm: r['min']=[float(x) for x in a.min(0)]; r['max']=[float(x) for x in a.max(0)]
    acc_.append(r); return len(acc_)-1
u8=lambda v: np.round(np.clip(v,0,1)*255).astype(np.uint8)
sw=np.round(SW*255).astype(int); sw[np.arange(len(sw)),sw.argmax(1)]+=255-sw.sum(1)
at=dict(POSITION=put(P.astype(np.float32),5126,'VEC3',mm=True),NORMAL=put(np.round(n*127).astype(np.int8),5120,'VEC3',norm=True),TEXCOORD_0=put(np.round(np.clip(UV,0,1)*65535).astype(np.uint16),5123,'VEC2',norm=True),JOINTS_0=put(SI.astype(np.uint8),5121,'VEC4'),WEIGHTS_0=put(sw.astype(np.uint8),5121,'VEC4',norm=True),_BAKE=put(np.stack([u8(ao),u8(thin),u8(hv),u8(free)],1),5121,'VEC4',norm=True),_FACE=put(np.stack([u8(jaw),u8(upl)],1),5121,'VEC2',norm=True))
idx=put(F.astype(np.uint16 if len(P)<65536 else np.uint32).reshape(-1,1),5123 if len(P)<65536 else 5125,'SCALAR',target=None); views[-1].pop('byteStride',None); views[-1]['target']=34963
ib=put(np.array(d['inv'],np.float32),5126,'MAT4',target=None)
imgs=[]
for f,q_ in [(BASE,90),(NOR,90),(MR,82)]:
    b=io.BytesIO(); Image.open(f).convert('RGB').save(b,'WEBP',quality=q_,method=6); b=b.getvalue()
    while len(buf)%4: buf.append(0)
    views.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b))); buf.extend(b); imgs.append(dict(mimeType='image/webp',bufferView=len(views)-1))
nodes=[]; ix={}
for m in d['nodes'][1:]: ix[m['name']]=len(nodes); nodes.append(dict(name=m['name'].replace('mixamorig','mixamorig:') if m['name'].startswith('mixamorig') else m['name'],translation=m['p'],rotation=m['q'],scale=m['s']))
roots=[]
for m in d['nodes'][1:]:
    if m['parent'] in ix: nodes[ix[m['parent']]].setdefault('children',[]).append(ix[m['name']])
    else: roots.append(ix[m['name']])
nodes[ix['Mesh_0']].update(mesh=0,skin=0)
J=dict(asset=dict(version='2.0',generator='rio_bake.py'),scene=0,scenes=[dict(nodes=roots)],nodes=nodes,skins=[dict(joints=[ix[b] for b in d['bones']],inverseBindMatrices=ib)],meshes=[dict(name='Rio',primitives=[dict(attributes=at,indices=idx,material=0)])],
 materials=[dict(name='Rio',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicRoughnessTexture=dict(index=2)),normalTexture=dict(index=1))],textures=[dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i))) for i in range(3)],samplers=[dict(magFilter=9729,minFilter=9987)],images=imgs,accessors=acc_,bufferViews=views,extensionsUsed=['EXT_texture_webp','KHR_mesh_quantization'],extensionsRequired=['EXT_texture_webp','KHR_mesh_quantization'])
while len(buf)%4: buf.append(0)
J['buffers']=[dict(byteLength=len(buf))]; js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*((-len(js))%4)
open(OUT,'wb').write(struct.pack('<4sIIII',b'glTF',2,12+8+len(js)+8+len(buf),len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf)); print('glb',(len(buf)+len(js))//1024,'KB')
