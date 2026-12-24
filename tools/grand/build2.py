import numpy as np, trimesh, json
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from shapely import affinity
T3=trimesh.Trimesh; parts={}
def put(mat,m,ang=.6):
    m=trimesh.graph.smooth_shade(m,angle=ang) if ang else m
    parts.setdefault(mat,[]).append(m)
P=np.fromfile('b_pos.bin','f4').reshape(-1,3).astype(float);N=np.fromfile('b_nor.bin','f4').reshape(-1,3).astype(float);B=np.fromfile('b_br.bin','f4');I=np.fromfile('s_idx.bin','u4').reshape(-1,3)
nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
_c=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); AR=np.linalg.norm(_c,axis=1)/2; I=I[AR>1e-10]; _c=_c[AR>1e-10]; AR=AR[AR>1e-10]; FN=nz(_c); isb=B[I].sum(1)>=2
def corners():
    # each corner keeps the scan's smoothed normal where it agrees with its face; else the area-weighted normal of the faces round it that face the same way
    v=I.ravel(); f=np.repeat(np.arange(len(I)),3); o=np.argsort(v,kind='stable'); vs=v[o]; fs=f[o]; st=np.r_[0,np.nonzero(np.diff(vs))[0]+1,len(vs)]; out=N[v].reshape(-1,3).copy()
    bad=((out*FN[f]).sum(1)<np.cos(np.radians(6)))&(AR[f]>1e9)
    pos={vs[a]:(a,b) for a,b in zip(st[:-1],st[1:])}
    for c in np.nonzero(bad)[0]:
        a,b=pos[v[c]]; g=fs[a:b]; k=FN[g]@FN[f[c]]>np.cos(np.radians(24)); out[c]=(FN[g[k]]*AR[g[k],None]).sum(0)
    return nz(out).reshape(-1,3,3)
CN=corners()
def sub(sel):
    v=I[sel].ravel(); n=CN[sel].reshape(-1,3); r=np.c_[v,np.round(n*400)].astype(np.int64); _,ui,inv=np.unique(r,axis=0,return_index=True,return_inverse=True)
    return T3(P[v[ui]],inv.reshape(-1,3),vertex_normals=n[ui],process=False)
parts['lacquer']=[sub(~isb)]; parts['brass']=[sub(isb)]
# ---- interior (x, z) polygons, extruded up y
Pi=Polygon(json.load(open('outline.json'))).buffer(0).simplify(.0008).buffer(-.012).buffer(.012).buffer(-.0015)
Pi=max(getattr(Pi,'geoms',[Pi]),key=lambda g:g.area).intersection(box(-1,-2,1,.75))
def ext(poly,y0,y1):
    out=[]
    poly=poly.simplify(.0007)
    for g in getattr(poly,'geoms',[poly]):
        if g.area<1e-6: continue
        m=trimesh.creation.extrude_polygon(g,y1-y0); v=m.vertices.copy(); m.vertices=np.c_[v[:,0],v[:,2]+y0,v[:,1]]; m.invert(); m.fix_normals(); out.append(m)
    return trimesh.util.concatenate(out)
def bev(mat,poly,y0,y1,b=.0025): put(mat,ext(poly,y0,y1-b)); put(mat,ext(poly.buffer(-b*.6),y1-b,y1))
put('board',ext(Pi,1.046,1.056))
put('walnut',ext(Pi.difference(Pi.buffer(-.006)).intersection(box(-1,-2,1,.60)),1.05,1.182))
ring=Pi.buffer(-.0075).difference(Pi.buffer(-.055)).intersection(box(-1,-2,1,.5))
web=Pi.buffer(-.0075).intersection(box(-1,.34,1,.745))
inner=Pi.buffer(-.035); Z0=.37
def endpt(x,sl):
    l=LineString([(x,Z0),(x+sl*3,Z0-3)]).intersection(inner)
    l=min(getattr(l,'geoms',[l]),key=lambda g:-max(q[1] for q in g.coords)); c=np.array(l.coords); return c[c[:,1].argmin()]
slope=lambda x:-.17*np.clip((.74-x)/1.06,0,1)**1.3-.01      # treble straight, tenor fanning to the bass side
struts=[(-.335,.024),(-.06,.02),(.21,.02),(.47,.018)]
bars=[]
for x,w in struts: e=endpt(x,slope(x)); bars.append(LineString([(x,Z0+.02),e]).buffer(w/2))
eb=endpt(-.70,.02); bars.append(LineString([(-.735,Z0+.02),endpt(-.725,.0)]).buffer(.01))
plate=unary_union([ring,web]+bars).buffer(.018).buffer(-.018).intersection(Pi.buffer(-.0075))
holes=[Point(x,.36-.0).buffer(.0) for x in ()]
bev('gold',plate,1.066,1.088); bev('gold',unary_union(bars).intersection(Pi.buffer(-.01)),1.086,1.109)
def rod(a,b,r,s=6):
    a=np.array(a,float);b=np.array(b,float);d=b-a;L=np.linalg.norm(d); m=trimesh.creation.cylinder(r,segment=[a,b],sections=s); return m
rng=np.random.default_rng(3); pins=[]; ends=[]
def string(x,sl,y,r,mat,row,k):
    e=endpt(x,sl)
    if Z0-e[1]<.06: return
    put(mat,rod([x,y,Z0],[e[0],y-.004,e[1]],r,5),None)
    zp=.455+.034*(k%row)+(.0); xp=x-(sl*(zp-Z0)); put('steel' if mat=='steel' else 'copper',rod([x,y,Z0],[xp,1.104,zp],r*(1 if mat=='steel' else .7),5),None)
    pins.append((xp,zp)); ends.append((x,sl,e))
k=0
for i,x in enumerate(np.linspace(-.318,.735,150)):
    if any(abs(x-s)<w*.5+.006 for s,w in struts): continue
    if x>.735 : continue
    string(x,slope(x),1.103,.00075,'steel',5,k); k+=1
nT=len(ends)
for i,x in enumerate(np.linspace(-.70,-.36,38)): string(x,.27-.10*(i/37),1.120,.0021 if i<14 else .0016,'copper',4,i)
for x,z in pins:
    put('steel',rod([x,1.086,z],[x,1.112,z],.0042,8),.5)
# capo / agraffe rail, felt, dampers
bev('gold',Pi.buffer(-.009).intersection(box(-1,Z0-.008,1,Z0+.010)),1.086,1.0985)
put('red',ext(Pi.buffer(-.02).intersection(box(-1,Z0+.022,1,Z0+.05)),1.088,1.0945),None)
def bx(c,s): m=trimesh.creation.box(s); m.apply_translation(c); return m
for j,(x,sl,e) in enumerate(ends):
    bass=j>=nT
    if not bass and (j%2 or x>.50): continue
    zc=Z0-.075; y=(1.122 if bass else 1.104); xx=x+sl*.075
    put('black',bx([xx,y+.018,zc],[.0072,.022,.040]),None); put('feltw',bx([xx,y+.0045,zc],[.0066,.006,.040]),None)
# long bridge under the plain strings
br=[]
for x,sl,e in ends[:nT:6]: a=np.array([x,Z0]); br.append(a+(e-a)*.80)
put('board',ext(LineString(br).simplify(.004).buffer(.013).intersection(Pi.buffer(-.02)).difference(unary_union(bars).buffer(.002)),1.055,1.098))
fb=trimesh.creation.box([1.386,.205,.022]); fb=trimesh.creation.extrude_polygon(box(-.673,.900,.713,1.101).buffer(-.004).buffer(.004,quad_segs=4),.017)
fb.apply_translation([0,0,.9325]); put('lacquer',fb,.5)
z_=np.load('strip.npz'); sz=z_['hi']-z_['lo']; sz=np.array([sz[0],min(sz[1],.034),sz[2]+.003]); g_=trimesh.creation.box(sz); M4=np.eye(4); vt=z_['vt'].copy(); vt[2]*=np.sign(np.linalg.det(vt)); M4[:3,:3]=vt.T; M4[:3,3]=z_['c']+((z_['lo']+z_['hi'])/2)@z_['vt']; g_.apply_transform(M4); put('brass',g_,.3)
# key bed under the separate keys, red felt behind them
put('black',bx([.02,.851,1.036],[1.393,.032,.198]),None); put('black',bx([.02,.876,.921],[1.393,.050,.046]),None); put('red',bx([.02,.8915,.9455],[1.388,.013,.003]),None)
sc=trimesh.Scene(); off=np.array([-.02,0,-.034])
for mat,ms in parts.items():
    vs=[];ns=[];fs=[];o=0
    for m in ms: vs.append(m.vertices);ns.append(m.vertex_normals);fs.append(m.faces+o);o+=len(m.vertices)
    v=np.vstack(vs)*[1,1.019,1]+off
    g=T3(v,np.vstack(fs),vertex_normals=np.vstack(ns),process=False,visual=trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=mat,baseColorFactor=[255,255,255,255])))
    sc.add_geometry(g,node_name=mat,geom_name=mat); print(mat,len(g.faces),len(v))
open('grand_s.glb','wb').write(sc.export(file_type='glb',include_normals=True))
