#!/usr/bin/env python3
"""The boats at Teahupo'o (Paul, 1 Jan: "push it more towards a AAA game"). Two hulls built here, no downloads: an open fibreglass tour boat with a canvas top, and a long low Tahitian speedboat.
   python3 tools/surf/boats.py OUT_DIR     Axes as in the game: x bow(-) to stern(+), y up, z across. Metres while building; written divided by L, which is what tepass.js scales by"""
import bpy, bmesh, math, sys, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OUT = sys.argv[-1]; R = random.Random(5)
def smooth(xs, ys, q):  # monotone cubic through the points
    xs, ys = np.array(xs, float), np.array(ys, float); h = np.diff(xs); d = np.diff(ys) / h; m = np.zeros(len(xs)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1): m[i] = 0 if d[i-1] * d[i] <= 0 else 2 * d[i-1] * d[i] / (d[i-1] + d[i])
    i = np.clip(np.searchsorted(xs, q) - 1, 0, len(h) - 1); t = (q - xs[i]) / h[i]; t2, t3 = t * t, t ** 3
    return (2*t3-3*t2+1)*ys[i] + (t3-2*t2+t)*h[i]*m[i] + (-2*t3+3*t2)*ys[i+1] + (t3-t2)*h[i]*m[i+1]
MATS = {}
def mat(n):
    if n not in MATS: MATS[n] = bpy.data.materials.new(n)
    return MATS[n]
P = lambda v: (v[0], -v[2], v[1])  # game to Blender
def obj(name, verts, faces, m, flat=False, angle=38):
    me = bpy.data.meshes.new(name); me.from_pydata([P(v) for v in verts], [], faces); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat(m))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); up = {'floor': 1, 'foredeck': 1, 'canvas': 1, 'towel': 1, 'liner': 2, 'hull': 3, 'rim': 1, 'rub': 3, 'lip': 4, 'bulk': 4, 'transom': 4}.get(name, 0)
    if up:  # open surfaces have to be told which side is out: 1 up, 2 towards the middle, 3 away from it, 4 fore and aft, away from the nearest end
        k = sum(f.calc_area() * (f.normal.z if up == 1 else -f.normal.y * math.copysign(1, f.calc_center_median().y) if up == 2 else f.normal.y * math.copysign(1, f.calc_center_median().y) if up == 3 else f.normal.x * (1 if name == 'transom' else -math.copysign(1, f.calc_center_median().x))) for f in bm.faces)
        if k < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); sm(o, 1 if flat else angle); return o
def sm(o, angle=38):
    me = o.data
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(angle))
def grid(rows, close=False):
    v = [p for r in rows for p in r]; n = len(rows[0]); f = []
    for i in range(len(rows) - 1):
        for j in range(n if close else n - 1): a, b = i * n + j, i * n + (j + 1) % n; f.append((a, b, b + n, a + n))
    return v, f
def tube(pts, r, m, seg=10, closed=False, res=5, name='tube'):  # a smooth pipe through the points
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = max(1, seg // 4); c.resolution_u = res; c.use_fill_caps = True; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = closed
    for b, p in zip(s.bezier_points, pts): b.co = P(p); b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); return tomesh(o, m)
def line(pts, r, m, seg=8):  # the same, with corners
    c = bpy.data.curves.new('line', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = max(1, seg // 4); c.use_fill_caps = True; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for b, p in zip(s.points, pts): b.co = (*P(p), 1)
    o = bpy.data.objects.new('line', c); bpy.context.scene.collection.objects.link(o); return tomesh(o, m)
def tomesh(o, m):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(mat(m)); sm(o, 50); return o
def box(w, h, d, m, x, y, z, r=.02, seg=3, rot=(0, 0, 0), cuts=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:] , offset=min(r, w/2.1, h/2.1, d/2.1), segments=seg, affect='EDGES', profile=.5)
    if cuts: bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .12], cuts=cuts, use_grid_fill=True)
    me = bpy.data.meshes.new('box'); bm.to_mesh(me); bm.free(); me.materials.append(mat(m)); o = bpy.data.objects.new('box', me); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation(P((x, y, z))) @ Matrix.Rotation(rot[1], 4, 'Z') @ Matrix.Rotation(-rot[2], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X'); sm(o, 40); return o
def cushion(w, h, d, m, x, y, z, rot=(0, 0, 0), crown=.02, pipe=None):  # stuffed: proud in the middle, pulled in at the edges
    o = box(w, h, d, m, x, y, z, r=min(h * .42, .05), seg=4, rot=rot, cuts=3)
    for v in o.data.vertices:
        u, t = v.co.x / (w / 2), v.co.y / (d / 2)
        if v.co.z > 0: v.co.z += crown * max(0, 1 - u * u) ** .6 * max(0, 1 - t * t) ** .6
    return o
def loft(secs, m, n=28, e=2.6, cap=True):  # rounded sections up a height: (y, cx, cz, rx, rz)
    rows = []
    for y, cx, cz, rx, rz in secs:
        r = []
        for k in range(n): a = 2 * math.pi * k / n; c, s = math.cos(a), math.sin(a); r.append((cx + rx * math.copysign(abs(c) ** (2 / e), c), y, cz + rz * math.copysign(abs(s) ** (2 / e), s)))
        rows.append(r)
    v, f = grid(rows, True)
    if cap: f += [tuple(range(n)), tuple(range(len(v) - n, len(v)))]
    return obj('loft', v, f, m, angle=40)
def torus(R_, r, m, x, y, z, rot=(0, 0, 0), seg=36):
    bpy.ops.mesh.primitive_torus_add(major_radius=R_, minor_radius=r, major_segments=seg, minor_segments=10); o = bpy.context.object; o.data.materials.append(mat(m)); o.matrix_world = Matrix.Translation(P((x, y, z))) @ Matrix.Rotation(rot[1], 4, 'Z') @ Matrix.Rotation(-rot[2], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X'); sm(o, 60); return o

def hull(S, L):
    """S: xs (units), b half breadth, sh rail height, k keel, all in the boat's units; the rest in metres"""
    N = 64; q = np.concatenate([np.linspace(S['x'][0], S['x'][0] + .16, 18)[:-1], np.linspace(S['x'][0] + .16, S['x'][-1], N - 17)]); b = smooth(S['x'], S['b'], q) * L; ys = smooth(S['x'], S['sh'], q) * L; yk = smooth(S['x'], S['k'], q) * L; X = q * L; rows = []
    for i in range(len(q)):
        D = ys[i] - yk[i]; bc = b[i] * (.30 + .52 * min(1, (q[i] - q[0]) / .55)); yc = yk[i] + D * mixv(.42, .30, min(1, (q[i] - q[0]) / .7)); half = [(0, yk[i])]
        for t in (.25, .5, .75, .97): half.append((bc * t, yk[i] + (yc - yk[i]) * t ** 1.12))
        half += [(bc + .012, yc - .004), (bc + .018, yc + .014)]  # the chine: a hard edge with a flat under it
        st = S.get('strakes', 0)
        for s in range(st + 1):
            a0, a1 = s / (st + 1), (s + 1) / (st + 1)
            for t in np.linspace(0, 1, 5)[1:]:
                a = a0 + (a1 - a0) * t; fl = a ** S.get('flare', .8); half.append((bc + .018 + (b[i] - bc - .018) * fl, yc + .014 + (ys[i] - yc - .014) * a))
            if s < st: z, y = half[-1]; half += [(z + .020, y + .002), (z + .020, y + .020)]
        # a strake steps out, so what is above is carried by the breadth there
        rows.append([(X[i], y, -z) for z, y in half[::-1]] + [(X[i], y, z) for z, y in half[1:]])
    v, f = grid(rows); n = len(rows[0]); last = (len(rows) - 1) * n; tr = tuple(range(last, last + n)); o = obj('hull', v, f, 'hull', angle=24); obj('transom', rows[-1], [tuple(range(n))], 'hull')
    return dict(q=q, X=X, b=b, ys=ys, yk=yk, rows=rows)
mixv = lambda a, b, k: a + (b - a) * k
def inside(H, L, x0, x1, fy, wall=.07, m='liner', deck='deck'):
    """what you stand in: a liner down from the rail to a floor"""
    rows, flo = [], []
    for x in np.linspace(x0, x1, 40):
        b = np.interp(x, H['X'], H['b']); y = np.interp(x, H['X'], H['ys']); bw = b - wall; bf = bw - .05 - .10 * max(0, (y - fy) / .9); r = .06
        prof = [(bw, y - .004), (bw - .006, y - .05)] + [(bf + (bw - .006 - bf) * (1 - t), y - .05 + (fy + r - y + .05) * t) for t in np.linspace(0, 1, 5)[1:]] + [(bf - r * (1 - math.cos(a)), fy + r - r * math.sin(a)) for a in np.linspace(0, math.pi / 2, 5)[1:]]
        rows.append([(x, yy, z) for z, yy in prof]); flo.append((x, prof[-1][0]))
    for s in (1, -1): v, f = grid([[(a, b, c * s) for a, b, c in r] for r in rows]); obj('liner', v, f, m, angle=50)
    v, f = grid([[(x, fy + .012 * math.cos(u * 1.2) - .006, w * u) for u in np.linspace(-1, 1, 15)] for x, w in flo]); obj('floor', v, f, deck)
    for x in (x0, x1):  # bulkheads
        r = rows[0 if x == x0 else -1]; ring = [(x, y, z) for _, y, z in r] + [(x, y, -z) for _, y, z in r[::-1]]; obj('bulk', ring, [tuple(range(len(ring)))], m)
    return lambda x: np.interp(x, [a for a, _ in flo], [b for _, b in flo])
def rim(H, L, x0, x1, w=.10, m='gel', rub='rubber'):
    """the rail you lean on, rounded, and the rubber below it that takes the knocks"""
    for s in (1, -1):
        rows, rb = [], []; idx = [i for i in range(len(H['X'])) if H['X'][i] >= H['X'][0]]
        for i in idx:
            x, b, y = H['X'][i], H['b'][i], H['ys'][i]; k = min(1, max(.25, b / .3)); prof = [(-w * k, -.012), (-w * k, .014), (-w * k + .012, .026), (-w * k * .5, .032), (.004, .028), (.020, .016), (.022, 0), (.020, -.020)]; rows.append([(x, y + dy, s * max(.001, b + dz)) for dz, dy in prof]); rb.append([(x, y - .052 + .030 * math.sin(a), s * (b + .006 + .030 * math.cos(a) * (1 if math.cos(a) > 0 else .2))) for a in np.linspace(-math.pi / 2, math.pi / 2, 9)])
        v, f = grid(rows); obj('rim', v, f, m, angle=60); v, f = grid(rb); obj('rub', v, f, rub, angle=60)
def foredeck(H, L, x0, x1, m='gel', crown=.05):
    rows = []
    for x in np.linspace(x0, x1, 26): b = np.interp(x, H['X'], H['b']) - .03; y = np.interp(x, H['X'], H['ys']); rows.append([(x, y + .004 + crown * (1 - u * u) * min(1, b / .6), max(.002, b) * u) for u in np.linspace(-1, 1, 17)])
    v, f = grid(rows); obj('foredeck', v, f, m, angle=50); lp = [[(x1 + d, yy + dy, z) for d, dy in ((-.02, .0), (.02, .004), (.03, -.01), (.03, -.13), (.0, -.14))] for _, yy, z in rows[-1]]; v, f = grid(lp); obj('lip', v, f, m, angle=50)
def outboard(x, y, z, k=1.0, tilt=0):
    n0 = len(bpy.data.objects); names = {o.name for o in bpy.data.objects}
    # the cowl: a shell with a shut line round it, flat sided, leaning back a little
    loft([(.02, .02, 0, .19, .145), (.045, .02, 0, .225, .172), (.12, .02, 0, .245, .185), (.20, .025, 0, .248, .187), (.205, .025, 0, .240, .180), (.216, .025, 0, .240, .180), (.221, .025, 0, .250, .189), (.33, .035, 0, .248, .186), (.42, .045, 0, .232, .172), (.475, .05, 0, .195, .142), (.50, .05, 0, .13, .092), (.508, .05, 0, .05, .035)], 'cowl', n=36, e=3.2)
    for s in (1, -1): box(.24, .018, .006, 'red', .03, .285, s * .186, r=.002)  # one red line down each side and no name
    for i in range(4): box(.006, .012, .16, 'black', .285 - i * .001, .36 + i * .022, 0, r=.002)  # the vents behind
    loft([(-.42, .03, 0, .075, .052), (-.30, .02, 0, .085, .060), (-.10, .01, 0, .105, .080), (.0, .01, 0, .15, .115), (.03, .01, 0, .17, .13)], 'cowl', e=2.4)
    loft([(-.86, .05, 0, .07, .018), (-.62, .04, 0, .085, .030), (-.42, .03, 0, .08, .050)], 'cowl', e=2); box(.34, .012, .20, 'cowl', .10, -.60, 0, r=.005)
    rows = [[(-.13 + .40 * t, -.78 + .055 * math.sin(a) * w, .055 * math.cos(a) * w) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)] for t, w in ((0, .1), (.08, .6), (.25, 1), (.7, .95), (1, .7))]; v, f = grid(rows, True); obj('gear', v, f, 'cowl')
    for i in range(3):
        a = i * 2.094; c, s = math.cos(a), math.sin(a); rw = []
        for t in np.linspace(0, 1, 6): r = .045 + .12 * t; w = .05 * math.sin(.5 + 2.3 * t); rw.append([(.30 + d * .5 * (1 - t * .4), -.78 + r * c - d * s, r * s + d * c) for d in (-w, 0, w)])
        v, f = grid(rw); obj('blade', v, f, 'steel')
    box(.10, .30, .26, 'cowl', -.13, -.10, 0, r=.02); box(.05, .22, .30, 'cowl', -.20, -.06, 0, r=.015)  # clamped to the transom
    line([(-.16, .02, .09), (-.30, .06, .13), (-.44, -.02, .16), (-.52, -.22, .18)], .018, 'black')
    M = Matrix.Translation(P((x, y, z))) @ Matrix.Rotation(-tilt, 4, 'Y') @ Matrix.Scale(k, 4)
    for o in bpy.data.objects:
        if o.name not in names: o.matrix_world = M @ o.matrix_world
def rope_coil(x, y, z, r=.16, turns=4):
    pts = []
    for i in range(turns * 14): a = i / 14 * 2 * math.pi; rr = r + .012 * math.sin(i * 1.7) - .006 * (i // 14); pts.append((x + rr * math.cos(a), y + .016 + .017 * (i / 14) + .004 * math.sin(i * 2.3), z + rr * math.sin(a)))
    tube(pts, .0105, 'rope', seg=6, res=2)
def cleat(x, y, z, a=0):
    for d in (-.035, .035): box(.018, .035, .018, 'steel', x + d * math.cos(a), y + .017, z + d * math.sin(a), r=.005)
    c, s = math.cos(a), math.sin(a); tube([(x - .10 * c, y + .046, z - .10 * s), (x - .05 * c, y + .040, z - .05 * s), (x + .05 * c, y + .040, z + .05 * s), (x + .10 * c, y + .046, z + .10 * s)], .011, 'steel', seg=8, res=3)
def fender(x, y, z):
    loft([(-.33, 0, 0, .012, .012), (-.325, 0, 0, .05, .05), (-.28, 0, 0, .085, .085), (-.20, 0, 0, .095, .095), (.0, 0, 0, .095, .095), (.08, 0, 0, .085, .085), (.125, 0, 0, .05, .05), (.14, 0, 0, .025, .025), (.18, 0, 0, .022, .022)], 'navy', n=20, e=2).matrix_world = Matrix.Translation(P((x, y - .21, z))) @ Matrix.Scale(.72, 4); line([(x, y - .09, z), (x, y + .03, z * .985), (x, y + .035, z * .95)], .007, 'rope')
def cooler(x, y, z, a=0, m='red'):
    c = (0, a, 0); box(.62, .30, .36, m, x, y + .15, z, r=.03, rot=c); box(.64, .07, .38, 'white', x, y + .335, z, r=.025, rot=c)
    for s in (1, -1): box(.05, .035, .12, 'white', x + s * .325 * math.cos(a), y + .22, z - s * .325 * math.sin(a), r=.01, rot=c)
def board(x, y, z, L_, a, m, lean=0):  # somebody's surfboard, laid on the cushions
    rows = []
    for t in np.linspace(0, 1, 26): w = .255 * (math.sin(math.pi * min(1, t ** .78 * .985 + .012)) ** .62); xx = (t - .5) * L_; rk = .11 * (1 - t) ** 3 + .035 * t ** 4; rows.append([(xx, rk + (.030 * math.sin(p)) * (w / .255) ** .5, w * math.cos(p)) for p in np.linspace(0, 2 * math.pi, 18, endpoint=False)])
    v, f = grid(rows, True); o = obj('board', v, f, m, angle=60); o.matrix_world = Matrix.Translation(P((x, y, z))) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(lean, 4, 'X'); return o
def towel(x, y, z, w, d, m):
    rows = [[(x + (u - .5) * w, y + .012 + .010 * math.sin(u * 9 + t * 4) * math.sin(t * 7), z + (t - .5) * d) for t in np.linspace(0, 1, 12)] for u in np.linspace(0, 1, 16)]; v, f = grid(rows); return obj('towel', v, f, m, angle=80)

def boatA():
    L = 5.0; S = dict(x=[-.975, -.93, -.84, -.66, -.42, 0, .36, .80], b=[.004, .050, .114, .194, .252, .300, .310, .306], sh=[.132, .128, .124, .118, .110, .094, .085, .070], k=[.10, -.02, -.085, -.125, -.14, -.145, -.14, -.13], strakes=2, flare=.72)
    H = hull(S, L); fy = -.30; X0, X1 = -.50 * L, .775 * L; w = inside(H, L, X0, X1, fy); rim(H, L, 0, 0); foredeck(H, L, -.965 * L, X0 + .03)
    yr = lambda x: float(np.interp(x, H['X'], H['ys'])); br = lambda x: float(np.interp(x, H['X'], H['b']))
    # benches down both sides and across the back, in white vinyl with a navy edge
    for s in (1, -1):
        for x in (-.55, .62):
            d = .44; z = s * (w(x) - d / 2 + .02); box(1.12, .33, d - .03, 'liner', x, fy + .165, z, r=.02); cushion(1.12, .11, d, 'vinyl', x, fy + .385, z, crown=.022); cushion(1.10, .30, .09, 'vinyl', x, fy + .62, s * (w(x) + .015), rot=(s * .10, 0, 0), crown=.01); box(1.125, .016, d + .006, 'navyv', x, fy + .335, z, r=.006)
    # the console, a screen, and the wheel
    cx = -1.62; box(.50, .78, .74, 'gel', cx, fy + .39, .30, r=.06, seg=4); box(.30, .05, .62, 'black', cx + .12, fy + .80, .30, r=.015, rot=(0, 0, .5)); o = box(.02, .40, .74, 'glass', cx - .16, fy + .98, .30, r=.006, rot=(0, 0, -.42)); tube([(cx - .05, fy + .78, -.08), (cx - .25, fy + 1.17, -.06), (cx - .25, fy + 1.18, .30), (cx - .25, fy + 1.17, .66), (cx - .05, fy + .78, .68)], .012, 'steel')
    torus(.165, .014, 'black', cx + .34, fy + .78, .30, rot=(0, 0, -1.05))
    for a in (0, 2.09, 4.19): line([(cx + .33, fy + .775, .30), (cx + .34 + .165 * math.cos(a) * .50, fy + .78 + .165 * math.cos(a) * .86, .30 + .165 * math.sin(a))], .009, 'steel')
    for i in range(3): torus(.045, .006, 'steel', cx + .135, fy + .842, .12 + i * .17, rot=(0, 0, .5), seg=20); box(.085, .006, .085, 'gauge', cx + .135, fy + .838, .12 + i * .17, r=.002, rot=(0, 0, .5))
    box(.05, .05, .12, 'black', cx + .22, fy + .86, .62, r=.012); line([(cx + .22, fy + .88, .64), (cx + .17, fy + 1.0, .64)], .011, 'steel'); box(.03, .05, .04, 'black', cx + .165, fy + 1.01, .64, r=.012)
    cushion(.52, .12, .56, 'vinyl', cx + .78, fy + .52, .30, crown=.02); box(.44, .44, .48, 'liner', cx + .78, fy + .23, .30, r=.03); cushion(.10, .36, .54, 'vinyl', cx + 1.05, fy + .78, .30, rot=(0, 0, .14), crown=.0)
    # the rail round the bow
    top = [(x, yr(x) + h, 0) for x, h in ((-2.2, .03), (-2.55, .24), (-3.2, .30), (-3.9, .33), (-4.45, .35), (-4.80, .36))]; e = lambda x: max(.05, br(x) - .07)
    tube([(x, y, e(x)) for x, y, _ in top] + [(-4.90, yr(-4.8) + .36, 0)] + [(x, y, -e(x)) for x, y, _ in top[::-1]], .0155, 'steel', res=8)
    for s in (1, -1):
        for x, h in ((-3.0, .285), (-3.75, .325), (-4.45, .35)): line([(x, yr(x) + .02, s * e(x)), (x - .03, yr(x) + h, s * e(x - .03))], .0125, 'steel'); torus(.022, .007, 'steel', x, yr(x) + .034, s * e(x), rot=(0, 0, 0), seg=16)
        cleat(-3.35, yr(-3.35) + .03, s * (br(-3.35) - .16)); cleat(3.35, yr(3.35) + .03, s * (br(3.35) - .05)); fender(1.9, yr(1.9), s * (br(1.9) + .095))
    fender(-1.1, yr(-1.1), br(-1.1) + .095); box(.5, .018, .5, 'gel', -3.35, yr(-3.3) + .060, 0, r=.008, seg=2); box(.03, .02, .12, 'steel', -3.15, yr(-3.15) + .078, 0, r=.006); cleat(-4.35, yr(-4.35) + .06, 0)
    line([(-4.35, yr(-4.35) + .10, .02), (-4.62, yr(-4.6) + .08, .05), (-4.84, yr(-4.8) + .035, .03), (-4.95, yr(-4.9) - .22, .0), (-4.90, yr(-4.9) - .60, .0)], .012, 'rope')
    # the canvas: four bows of tube and a cloth pulled over them, seams where the bows are, a hem that hangs
    bx = [-.95, -.05, .85, 1.72]; hz = lambda x: br(x) - .09; Y = 1.72
    for i, x in enumerate(bx):
        foot = (.55 if i < 2 else .75) + (i - 1.5) * .10; z = hz(.6); side = lambda q: [(foot, yr(foot) + .03, q * z)] + [(foot + (x - foot) * min(1, t), yr(foot) + .03 + (Y - .14 - yr(foot)) * t, q * z) for t in (.5, .97)] + [(x, Y - .06 + .15 * math.sin(a) , q * (z - .15 + .15 * math.cos(a))) for a in (.35, .8, 1.25)]; line(side(1) + [(x, Y + .088, z * .5), (x, Y + .096, 0), (x, Y + .088, -z * .5)] + side(-1)[::-1], .0145, 'steel', seg=10)
    for s in (1, -1):
        line([(-.95, Y - .08, s * hz(.6)), (-1.95, yr(-1.95) + .03, s * (br(-1.95) - .06))], .0045, 'webbing'); line([(1.72, Y - .08, s * hz(.6)), (2.75, yr(2.75) + .03, s * (br(2.75) - .06))], .0045, 'webbing'); box(.07, .05, .05, 'steel', .6, yr(.6) + .045, s * hz(.6), r=.01)
    z = hz(.6) + .012; cloth = []
    for x in np.linspace(bx[0] - .06, bx[3] + .06, 64):
        d = min(abs(x - b) for b in bx); k = min(1, d / .45); sag = .052 * k * k * (3 - 2 * k); en = min(1, min(x - bx[0] + .06, bx[3] + .06 - x) / .07); r = []
        for u in np.linspace(-1, 1, 41):
            a = abs(u); flat = min(1, a / .90); y = Y + .118 - .030 * flat ** 2 - (.10 * max(0, (flat - .80) / .20) ** 2) - sag * (1 - flat ** 4) ; zz = z * u / .90 if a < .90 else math.copysign(z + .004, u)
            if a >= .90: y = Y - .012 - (a - .90) / .10 * (.13 + .008 * math.sin(x * 23)); zz += math.copysign(.010 * math.sin(x * 17 + u) * (a - .9) / .1, u)
            r.append((x, y - .02 * (1 - en), zz))
        cloth.append(r)
    v, f = grid(cloth); o = obj('canvas', v, f, 'canvas', angle=70); mo = o.modifiers.new('s', 'SOLIDIFY'); mo.thickness = .006; mo.offset = -1
    for b in bx: tube([(b, Y + .124 - .03 * (abs(u)) ** 2 - .10 * max(0, (abs(u) - .8) / .2) ** 2, z * u) for u in np.linspace(-.99, .99, 15)], .006, 'seam', seg=6, res=2)
    outboard(.80 * L + .20, yr(3.9) + .03, 0, k=1.06); box(.10, .16, .62, 'gel', .79 * L, yr(3.9) - .03, 0, r=.03)
    cooler(2.25, fy, -.62, a=.12); rope_coil(3.05, fy + .01, .62); rope_coil(-2.05, fy + .01, -.55, r=.13, turns=3); towel(.62, fy + .47, -(w(.62) - .20), .50, .46, 'towel'); board(.15, 1.93, .05, 1.86, .06, 'boardw'); line([(-.3, 1.88, -z * .7), (-.3, 2.0, -.25), (-.3, 2.03, .05), (-.3, 2.0, .32), (-.3, 1.88, z * .7)], .006, 'webbing'); line([(.55, 1.88, -z * .7), (.55, 2.0, -.25), (.55, 2.03, .05), (.55, 2.0, .32), (.55, 1.88, z * .7)], .006, 'webbing')
    return L, .04
def boatB():
    L = 3.7; S = dict(x=[-.985, -.94, -.84, -.66, -.42, -.10, .25, .50, .76], b=[.004, .052, .120, .212, .322, .376, .384, .374, .352], sh=[.110, .105, .095, .074, .046, .006, -.022, -.030, -.034], k=[.06, -.06, -.13, -.18, -.215, -.235, -.240, -.240, -.235], strakes=1, flare=.66)
    H = hull(S, L); fy = -.595; X0, X1 = -.48 * L, .735 * L; w = inside(H, L, X0, X1, fy); rim(H, L, 0, 0, w=.13); foredeck(H, L, -.975 * L, X0 + .03, m='gel')
    yr = lambda x: float(np.interp(x, H['X'], H['ys'])); br = lambda x: float(np.interp(x, H['X'], H['b']))
    for x in (.0, .95): W = 2 * w(x) - .02; cushion(.44, .10, W, 'vinyl', x, fy + .40, 0, crown=.016); box(.38, .34, W - .03, 'liner', x, fy + .18, 0, r=.02); box(.446, .016, W + .004, 'navyv', x, fy + .352, 0, r=.006)
    cx = -1.05; box(.40, .60, .58, 'gel', cx, fy + .30, .42, r=.05, seg=4); box(.24, .045, .48, 'black', cx + .08, fy + .615, .42, r=.012, rot=(0, 0, .45)); torus(.15, .013, 'black', cx + .28, fy + .60, .42, rot=(0, 0, -1.0))
    for a in (0, 2.09, 4.19): line([(cx + .27, fy + .595, .42), (cx + .28 + .15 * math.cos(a) * .54, fy + .60 + .15 * math.cos(a) * .84, .42 + .15 * math.sin(a))], .008, 'steel')
    box(.014, .24, .58, 'glass', cx - .14, fy + .72, .42, r=.005, rot=(0, 0, -.5))
    tube([(-1.85, yr(-1.85) + .03, 0 + br(-1.85) - .10), (-2.05, yr(-2.0) + .20, br(-2.0) - .11), (-2.7, yr(-2.7) + .24, br(-2.7) - .09), (-3.15, yr(-3.15) + .25, br(-3.15) - .05), (-3.34, yr(-3.3) + .25, 0), (-3.15, yr(-3.15) + .25, -br(-3.15) + .05), (-2.7, yr(-2.7) + .24, -br(-2.7) + .09), (-2.05, yr(-2.0) + .20, -br(-2.0) + .11), (-1.85, yr(-1.85) + .03, -br(-1.85) + .10)], .015, 'steel', res=8)
    for s in (1, -1):
        line([(-2.7, yr(-2.7) + .02, s * (br(-2.7) - .09)), (-2.72, yr(-2.7) + .24, s * (br(-2.7) - .09))], .012, 'steel'); cleat(-2.35, yr(-2.35) + .035, s * (br(-2.35) - .22)); cleat(2.45, yr(2.45) + .03, s * (br(2.45) - .065)); tube([(.35, yr(.35) + .03, s * (br(.35) - .065)), (.38, yr(.4) + .085, s * (br(.4) - .065)), (.80, yr(.8) + .085, s * (br(.8) - .065)), (.83, yr(.83) + .03, s * (br(.83) - .065))], .012, 'steel')
        outboard(.76 * L + .19, yr(2.8) + .05, s * .42, k=.98)
    fender(.9, yr(.9), br(.9) + .095); fender(-.7, yr(-.7), -br(-.7) - .095); cooler(1.75, fy, .55, a=-.1, m='blue'); rope_coil(1.9, fy + .01, -.55); cleat(-3.0, yr(-3.0) + .045, 0); line([(-3.0, yr(-3) + .09, .02), (-3.35, yr(-3.3) + .05, .03), (-3.62, yr(-3.5) + .03, .0), (-3.72, yr(-3.6) - .28, .0), (-3.66, yr(-3.6) - .75, 0)], .011, 'rope')
    board(-.55, fy + .50, -.55, 1.82, .05, 'boardy'); towel(.95, fy + .475, .55, .42, .50, 'towel'); return L, -.28

def finish(name, L, wl):
    for o in list(bpy.data.objects):
        if o.type != 'MESH': continue
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = [o for o in bpy.data.objects if o.type == 'MESH'][0]; bpy.ops.object.join(); o = bpy.context.object; me = o.data; o.name = name
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(38)) if False else None
    # how closed in each point is: rays over the half of the world it faces, and the sky counts for more than the sides
    bv = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [p.vertices[:] for p in me.polygons]); D = []
    for i in range(40): a = i * 2.39996; z = 1 - (i + .5) / 40; r = math.sqrt(1 - z * z); D.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))
    nl = len(me.loops); CN = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', CN); CN = CN.reshape(-1, 3); VI = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', VI); CO = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', CO); CO = CO.reshape(-1, 3); PC = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('center', PC); PC = np.repeat(PC.reshape(-1, 3), 3, 0); A = np.empty(nl); cache = {}
    for li in range(nl):
        n = CN[li]; key = (int(VI[li]), round(float(n[0]), 1), round(float(n[1]), 1), round(float(n[2]), 1)); a = cache.get(key)
        if a is None:
            n = Vector(n); c = Vector(CO[VI[li]]); c = c + n * .006 + (Vector(PC[li]) - c) * .04; t = n.orthogonal().normalized(); b = n.cross(t); hit = tot = 0
            for d in D:
                w = t * d.x + b * d.y + n * d.z; k = d.z * (.35 + .65 * max(0, w.z * .5 + .5)); tot += k; h = bv.ray_cast(c, w, 1.6)
                if h[0] is not None: hit += k * (1 - .55 * min(1, h[3] / 1.6))
            a = cache[key] = 1 - hit / tot
        A[li] = a
    ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); ca.data.foreach_set('color', np.stack([A, A, A, np.ones(nl)], 1).astype(np.float32).ravel()); me.color_attributes.active_color = ca
    uv = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]; me.uv_layers.active = uv  # in metres, from whichever side it faces
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y)
    for l in list(me.uv_layers):
        if l != uv and l.name != uv.name: me.uv_layers.remove(l)
    o.scale = (1 / L,) * 3; bpy.ops.object.transform_apply(scale=True); print(name, len(me.polygons), 'tris', len(me.materials), 'materials')
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{name}.blend'); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_tangents=False)
if __name__ == '__main__':
    for name, fn in (('teboatA', boatA), ('teboatB', boatB)):
        bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); L, wl = fn(); finish(name, L, wl)
