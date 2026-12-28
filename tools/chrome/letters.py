"""The chrome WM: one joined-up stroke written with a broad nib held at an angle, so it is cursive but every turn is a corner.
   Writes the outline for chrome.js.  python3 tools/chrome/letters.py [preview.png]"""
import json, sys, math
from shapely.geometry import Polygon, MultiPoint, MultiPolygon
from shapely.ops import unary_union as U
from shapely import affinity as A
WIDE = 3.62
NW, NH, NA = .27, .165, 24            # the nib: long side, short side, angle
nib = A.rotate(Polygon([(-NW/2,-NH/2),(NW/2,-NH/2),(NW/2,NH/2),(-NW/2,NH/2)]), NA, origin=(0,0))
def seg(a,b,sa=1,sb=1):
    pa=A.translate(A.scale(nib,sa,sa,origin=(0,0)),*a); pb=A.translate(A.scale(nib,sb,sb,origin=(0,0)),*b)
    return MultiPoint(list(pa.exterior.coords)+list(pb.exterior.coords)).convex_hull
def bow(a,b,k,n=22):                    # a stroke with a slight spring in it
    mx,my=(a[0]+b[0])/2-(b[1]-a[1])*k,(a[1]+b[1])/2+(b[0]-a[0])*k
    return [((1-t)**2*a[0]+2*t*(1-t)*mx+t*t*b[0],(1-t)**2*a[1]+2*t*(1-t)*my+t*t*b[1]) for t in [i/n for i in range(n+1)]]
# corners in writing order; the third number bows the stroke that leaves that corner
W = [(.12,.64,-.1),(.0,.26,-.1),(-.5,.7,.08),(.66,1.32,-.03),(.72,.0,.03),(1.3,.86,-.03),(1.42,.0,.05),   # the hook, then down, up, down
     (2.2,1.6,.0),(1.04,1.64,-.05),(1.66,2.3,-.03),(3.16,2.1,-.05),(2.08,1.42,.0)]                       # up, and a sharp flat loop thrown over the top
M = [(1.72,.5,-.06),(2.3,.62,.0)], [(2.24,.0,.03),(2.86,1.18,-.03),(2.98,.22,.03),(3.72,1.5,-.03),(3.8,.0,-.05),(5.1,.5,.1),(4.72,1.02,.08),(4.4,.66,0)] # the join, then up, down, up, down, and out with a kick
def write(K,a=True,z=True):
    pts=[]
    for i in range(len(K)-1): pts += bow(K[i][:2],K[i+1][:2],K[i][2])[:-1]
    pts.append(K[-1][:2]); n=len(pts)
    t=lambda i: min(.78+.22*min(1,i/17) if a else 1, .78+.22*min(1,(n-1-i)/19) if z else 1)
    return U([seg(pts[i],pts[i+1],t(i),t(i+1)) for i in range(n-1)])
g=U([write(W,True,False),write(M[0],False,False),write(M[1],False,True)])
g=A.skew(g,xs=9,origin=(0,0))
g=Polygon(g.exterior,[h for h in g.interiors if Polygon(h).area>.004])
b=g.bounds; f=WIDE/(b[2]-b[0]); g=A.scale(A.translate(g,-b[0],-(b[1]+b[3])/2),f,f,origin=(0,0))
# poured metal: no corner tighter than a pencil, outside or in
g=g.buffer(-.046,quad_segs=10).buffer(.046+.03,quad_segs=10).buffer(-.03,quad_segs=10)
if isinstance(g,MultiPolygon): g=max(g.geoms,key=lambda q:q.area)
def out(p):
    p=p.simplify(.0011); 
    if isinstance(p,MultiPolygon): p=max(p.geoms,key=lambda q:q.area)
    q=lambda r:[[round(x,3),round(y,3)] for x,y in list(r.coords)[:-1]]
    return [q(p.exterior),[q(h) for h in p.interiors if Polygon(h).area>.0015]]
rim=g.buffer(.045,join_style=2,mitre_limit=2)
R=[out(rim),out(g)]
b=rim.bounds; print('size',round(b[2]-b[0],2),round(b[3]-b[1],2),'pts',[len(r[0])+sum(map(len,r[1])) for r in R],'holes',[len(r[1]) for r in R])
open(__file__.replace('letters.py','letters.json'),'w').write(json.dumps(R,separators=(',',':')))
if len(sys.argv)>1:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    from matplotlib.path import Path; from matplotlib.patches import PathPatch
    fig,ax=plt.subplots(figsize=(13,6.5))
    for o,c in zip(R,['#556','#cde']):
        v=[];k=[]
        for ring in [o[0]]+o[1]: v+=ring+[ring[0]]; k+=[1]+[2]*(len(ring)-1)+[79]
        ax.add_patch(PathPatch(Path(v,k),fc=c,ec='k',lw=.6))
    ax.set_xlim(-.2,3.9); ax.set_ylim(-1.1,1.1); ax.set_aspect('equal'); fig.savefig(sys.argv[1],dpi=75)
