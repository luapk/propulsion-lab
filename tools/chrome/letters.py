"""The chrome piece over the paint wall: letters drawn here, written out as outlines for chrome.js.  python3 tools/chrome/letters.py [preview.png]"""
import json, sys, math
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union as U
from shapely import affinity as A
P = Polygon
def S(pts, w, join=2): return LineString(pts).buffer(w/2, cap_style=2, join_style=join, mitre_limit=3.2)
def arrow(tip, ang, L=.34, W=.46, stem=.16, back=.2):
    p = P([(0,0),(-L,W/2),(-L*.8,stem/2),(-L-back,stem/2),(-L-back,-stem/2),(-L*.8,-stem/2),(-L,-W/2)])
    return A.translate(A.rotate(p, ang, origin=(0,0)), *tip)
def soft(g, r): return g.buffer(-r).buffer(2*r).buffer(-r)
def round_(g, r): return g.buffer(-r, join_style=1).buffer(r, join_style=1)
# x is how far it stands off the wall (0 is the marble), y is up. W over M: both read the same from either side.
# W: a saw blade. A bracket back to the wall, the outer arm running up into an arrow
W = U([S([(.2,1.3),(.5,.12),(.86,.92),(1.22,.12),(1.56,1.3)], .36),
       P([(-.02,1.52),(.5,1.34),(.42,1.0),(-.02,1.12)]), P([(.02,1.44),(.3,1.86),(.52,1.24),(.2,1.1)]),
       arrow((2.02,1.94), 48, .5,.7,.3,.34),
       P([(.26,.3),(.5,-.3),(.74,.3)]), P([(.98,.3),(1.2,-.16),(1.46,.3)])])
# M: the soft one, blown up like a balloon, with a star and an eye knocked through it
M = U([S([(.24,-.02),(.36,1.06),(.86,.36),(1.36,1.06),(1.5,-.02)], .36, 1), Point(.38,1.0).buffer(.25), Point(1.36,1.0).buffer(.31), Point(.24,.02).buffer(.23), Point(1.52,.02).buffer(.27), Point(.86,.42).buffer(.21), P([(-.02,.2),(.3,.24),(.3,-.12),(-.02,-.2)])])
M = soft(M,.03)
star = P([(math.cos(i*math.pi/4)*(.17 if i%2==0 else .055)+1.38, math.sin(i*math.pi/4)*(.17 if i%2==0 else .055)+1.02) for i in range(8)])
M = M.difference(star)
L = [('W',W,0,1.42,1,0),('M',M,0,0,1,0)]
out=[]; pol=[]
for n,g,x,y,s,r in L:
    g = A.rotate(A.scale(g, s, s, origin=(0,0)), r, origin=(.5,.5)); g = A.translate(g, x, y).simplify(.004)
    if isinstance(g, MultiPolygon): g = max(g.geoms, key=lambda q:q.area)
    pol.append(g)
b = U(pol).bounds; cx,cy=0,(b[1]+b[3])/2; f=3.2/(b[3]-b[1])
for (n,*_),g in zip(L,pol):
    q=lambda r:[[round((x-cx)*f,3),round((y-cy)*f,3)] for x,y in list(r.coords)[:-1]]
    out.append([n,q(g.exterior),[q(h) for h in g.interiors]])
print('size', round((b[2]-b[0])*f,2), round((b[3]-b[1])*f,2), 'pts', sum(len(o[1])+sum(map(len,o[2])) for o in out))
open(__file__.replace('letters.py','letters.json'),'w').write(json.dumps(out,separators=(',',':')))
if len(sys.argv)>1:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig,ax=plt.subplots(figsize=(7,9)); 
    for o,c in zip(out,['#999','#bbb','#777','#aaa','#888']):
        from matplotlib.path import Path; from matplotlib.patches import PathPatch
        v=[];k=[]
        for ring in [o[1]]+o[2]: v+=ring+[ring[0]]; k+=[1]+[2]*(len(ring)-1)+[79]
        ax.add_patch(PathPatch(Path(v,k),fc=c,ec='k',lw=1))
    ax.set_xlim(-.3,2.2); ax.set_ylim(-1.8,1.8); ax.set_aspect('equal'); fig.savefig(sys.argv[1],dpi=70)
