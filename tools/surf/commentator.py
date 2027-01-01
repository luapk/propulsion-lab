#!/usr/bin/env python3
"""Blender (pip install bpy): turns a rigged Meshy character into a commentator who can talk. 1 Jan 2027.
   python3 tools/surf/commentator.py buck|tez IN.glb OUT.glb
   Cuts the lips apart and puts a dark mouth behind them, adds eyelids and the shape keys open / blink / brow, puts the real logo on the hoodie, trims what the desk hides, and bakes the seated animations. Front is -Y, as Blender has it."""
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix, Euler, Quaternion
from mathutils.bvhtree import BVHTree
who, src, dst = sys.argv[1:4]; R = '/home/claude/propulsion-lab'
P = dict(
  buck=dict(lip=lambda x: 1.6632 + .0180 * (x / .0365) ** 2, mx=(-.0375, .036), jaw=.017, chin=(1.588, 1.560), depth=(-.055, -.088), skip=lambda v: v.x > .040 and v.z > 1.640 or v.y < -.1345, jx=.062, eyes=[(-.034, 1.7735, .0185, .0105), (.0293, 1.7735, .0175, .0105)], brow=(1.782, 1.820, .008), lid=(-.034, 1.7595), sway=1.0),
  tez=dict(lip=lambda x: 1.6812 + .03 * x + .0012 * (x / .036) ** 2, mx=(-.0355, .0395), jaw=.0135, chin=(1.628, 1.606), depth=(-.045, -.078), skip=lambda v: v.y < -.1235 and v.x < .004 and v.z < 1.676, jx=.060, eyes=[(-.0355, 1.7515, .0175, .0100), (.0455, 1.7515, .0195, .0105)], brow=(1.766, 1.806, .0065), lid=(.045, 1.7655), sway=.75),
  snakes=dict(lip=lambda x: 1.6520 + .0140 * (x / .037) ** 2, mx=(-.036, .036), jaw=.0175, chin=(1.530, 1.490), depth=(-.030, -.050), skip=lambda v: v.y < -.088, jx=.068, eyes=[(-.0344, 1.7460, .0215, .0088), (.0335, 1.7462, .0212, .0088)], brow=(1.795, 1.832, .009), lid=(-.034, 1.7625), sway=1.1))[who]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
me = next(o for o in bpy.data.objects if o.type == 'MESH'); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); arm.animation_data_clear()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
MW = me.matrix_world.copy(); MI = MW.inverted(); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
# ---- lighter: the head keeps all it has, the rest doesn't need it, and the desk hides everything under the hem
bm = bmesh.new(); bm.from_mesh(me.data); n0 = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); print('welded', n0, len(bm.verts)) # it comes split along every seam in the picture, and would open up there
if who != 'snakes': bmesh.ops.delete(bm, geom=[v for v in bm.verts if (MW @ v.co).z < .80 and abs((MW @ v.co).x) < .30], context='VERTS'); bm.to_mesh(me.data); bm.free()
bpy.context.view_layer.objects.active = me; me.select_set(True)  # (thinning it smears the picture along the seams: left alone)
if me.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
for p in me.data.polygons: p.use_smooth = True
# ---- the lips, cut apart along the line between them
bm = bmesh.new(); bm.from_mesh(me.data); bm.verts.ensure_lookup_table(); lip, (x0, x1) = P['lip'], P['mx']
def near(p): return x0 - .006 < p.x < x1 + .006 and p.y < P['depth'][1] and abs(p.z - lip(p.x)) < .030 and not P['skip'](p)
W = lambda v: MW @ v.co
for e in list(bm.edges):
    a, b = e.verts; pa, pb = W(a), W(b)
    if not (near(pa) and near(pb)): continue
    fa, fb = pa.z - lip(pa.x), pb.z - lip(pb.x)
    if fa * fb < 0:
        t = fa / (fa - fb); q = pa.lerp(pb, t)
        if x0 <= q.x <= x1: nv = bmesh.utils.edge_split(e, a, min(.97, max(.03, t)))[1]; nv.tag = True
on = lambda v: v.tag
for f in list(bm.faces):
    t = [v for v in f.verts if v.tag]
    if len(t) == 2 and not any(set(e.verts) == set(t) for e in f.edges): bmesh.utils.face_split(f, t[0], t[1])
cut = [e for e in bm.edges if e.verts[0].tag and e.verts[1].tag]; print(who, 'lip edges', len(cut)); bmesh.ops.split_edges(bm, edges=cut)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); low = bm.verts.layers.int.new('low')
cl = lambda x: max(x0, min(x1, x))
for v in bm.verts:
    p = W(v); v[low] = 1 if p.z < lip(cl(p.x)) else 0
    if abs(p.z - lip(cl(p.x))) < 2e-4 and p.y < P['depth'][1] and v.link_faces:  # on the cut: it belongs to whichever side its faces are
        q = sum(((MW @ f.calc_center_median()).z - lip(cl((MW @ f.calc_center_median()).x)) for f in v.link_faces)); v[low] = 1 if q < 0 else 0
# anything still tying the two lips together in the middle is a thread of stretched tooth: out
th = [f for f in bm.faces if len({v[low] for v in f.verts}) == 2 and all(near(W(v)) for v in f.verts) and x0 + .003 < (MW @ f.calc_center_median()).x < x1 - .003]; print('threads', len(th)); bmesh.ops.delete(bm, geom=th, context='FACES')
bm.to_mesh(me.data); bm.free(); lowa = [d.value for d in me.data.attributes['low'].data]
# ---- what is behind them, the eyelids, and the logo: little sheets laid on the face
dep = bpy.context.evaluated_depsgraph_get(); tree = BVHTree.FromPolygons([MW @ v.co for v in me.data.vertices], [tuple(p.vertices) for p in me.data.polygons])
def hit(x, z, y=-.6): h = tree.ray_cast(Vector((x, y, z)), Vector((0, 1, 0))); return h[0]
def mat(n, col, rough=.6, img=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    if img: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color']); m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha']); m.surface_render_method = 'BLENDED'
    return m
def sheet(name, pts, nx, ny, m, uv=True):
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(p) for p in pts], [], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]); o = bpy.data.objects.new(name, d); S.collection.objects.link(o); d.materials.append(m); u = d.uv_layers.new()
    for l in d.loops: k = l.vertex_index; u.data[l.index].uv = ((k % (nx + 1)) / nx, (k // (nx + 1)) / ny)
    for p in d.polygons: p.use_smooth = True
    return o
def skin(o, near=False):
    if near:
        from mathutils.kdtree import KDTree
        kd = KDTree(len(me.data.vertices)); [kd.insert(MW @ v.co, v.index) for v in me.data.vertices]; kd.balance()
        for v in o.data.vertices:
            for g in me.data.vertices[kd.find(v.co)[1]].groups: n = me.vertex_groups[g.group].name; (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([v.index], g.weight, 'REPLACE')
    else: o.vertex_groups.new(name='mixamorig:Head').add(range(len(o.data.vertices)), 1, 'REPLACE')
    o.parent = arm; o.modifiers.new('a', 'ARMATURE').object = arm
img = next(n.image for n in me.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and n.image); iw, ih = img.size; px = list(img.pixels); uvl = me.data.uv_layers.active.data
def colour(x, z):
    h = tree.ray_cast(Vector((x, -.6, z)), Vector((0, 1, 0))); f = me.data.polygons[h[2]]; from mathutils.interpolate import poly_3d_calc; w = poly_3d_calc([MW @ me.data.vertices[i].co for i in f.vertices], h[0]); u = sum((uvl[l].uv * k for l, k in zip(f.loop_indices, w)), Vector((0, 0))); i = (int((u.y % 1) * ih) * iw + int((u.x % 1) * iw)) * 4; return tuple((c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4) for c in px[i:i + 3])
extra = []
# the inside of the mouth: a dark bowl a few millimetres back, wide as the lips, with a tongue
nx, ny = 14, 8; pts = []
for j in range(ny + 1):
    for i in range(nx + 1):
        u, v = i / nx * 2 - 1, j / ny; x = (x0 + x1) / 2 + u * (x1 - x0) / 2 * 1.02; r = math.sqrt(max(0, 1 - u * u)); z = lip(x) + .0045 - v * (P['jaw'] * 1.5 + .006) * (.35 + .65 * r); b = hit(x, lip(x) - .0035) or hit(x, lip(x)); pts.append((x, b.y + .0045 + .017 * r * math.sin(math.pi * (.15 + .7 * v)), z))
o = sheet('mouth', pts, nx, ny, mat('mouth', (.035, .006, .007), .5)); skin(o); extra.append(o)
t = mat('tongue', (.36, .07, .07), .45); nx, ny = 10, 5; pts = []
for j in range(ny + 1):
    for i in range(nx + 1): u, v = i / nx * 2 - 1, j / ny; x = (x0 + x1) / 2 + u * (x1 - x0) * .30; b = hit((x0 + x1) / 2, lip(0) - .004); pts.append((x, b.y + .0055 + .012 * v, lip(x) - P['jaw'] * .62 - .004 * u * u + .0035 * math.sin(v * 2.4)))
tong = sheet('tongue', pts, nx, ny, t); skin(tong); extra.append(tong)
if who == 'tez':  # an upper row, just showing
    nx, ny = 12, 2; pts = []
    for j in range(ny + 1):
        for i in range(nx + 1): u = i / nx * 2 - 1; x = (x0 + x1) / 2 + u * (x1 - x0) * .36; b = hit(x, lip(x) + .003); pts.append((x, b.y + .0045 + .002 * u * u, lip(x) + .003 - j / ny * .0068 * (1 - .25 * u * u)))
    o = sheet('teeth', pts, nx, ny, mat('teeth', (.78, .74, .68), .3)); skin(o); extra.append(o)
lids = []; MIC = []
for k, (ex, ez, rx, rz) in enumerate(P['eyes']):
    nx, ny = 14, 9; pts = []
    for j in range(ny + 1):
        for i in range(nx + 1): u, v = i / nx * 2 - 1, 1 - 2 * j / ny; x, z = ex + u * rx * 1.06, ez + v * rz * 1.12 * math.sqrt(max(.02, 1 - u * u * .92)); ys = [h.y for h in (hit(x + a, z + b) for a in (-.002, 0, .002) for b in (-.002, 0, .002)) if h]; pts.append((x, sum(ys) / len(ys), z))
    o = sheet(f'lid{k}', pts, nx, ny, mat(f'lid{k}', colour(*P['lid']), .6)); skin(o); lids.append(o)
if who == 'tez':
    im = bpy.data.images.load(R + '/tex/fs_logo.png'); q = list(im.pixels)
    for i in range(0, len(q), 4): q[i], q[i + 1], q[i + 2] = .949, .886, .02
    im2 = bpy.data.images.new('fs_yellow', im.size[0], im.size[1], alpha=True); im2.pixels = q; im2.pack(); W_, H_ = .250, .250 * im.size[1] / im.size[0]; nx, ny = 26, 20; cx, cz = .0, 1.262
    pts = [(h.x, h.y - .0022, h.z) for h in (hit(cx + (i / nx - .5) * W_, cz + (j / ny - .5) * H_) for j in range(ny + 1) for i in range(nx + 1))]
    o = sheet('logo', pts, nx, ny, mat('logo', (1, 1, 1), .75, im2)); skin(o, True); extra.append(o)
if who == 'snakes':
    import numpy as np
    HC = Vector((0, .035, 1.735)); cap = []  # the scalp: everything behind his hairline, a shade darker so nothing grey shows between the dreads
    def scalp(p, n): return p.z > 1.69 and (p.y > -.005 or abs(p.x) > .070 and p.y > -.035 and p.z > 1.735 or p.z > 1.845 and p.y > -.055) and abs(p.x) < .105 and not (abs(p.x) > .082 and p.z < 1.80 and p.y < .055) and n.y > -.75
    nm = MW.to_3x3()
    for f in me.data.polygons:
        if scalp(MW @ f.center, nm @ f.normal): cap.append(f)
    vs = {}; fs = []
    for f in cap: fs.append([vs.setdefault(i, len(vs)) for i in f.vertices])
    d = bpy.data.meshes.new('scalp'); d.from_pydata([tuple(MW @ (me.data.vertices[i].co) + (nm @ me.data.vertices[i].normal) * .004) for i in vs], [], fs); o = bpy.data.objects.new('scalp', d); S.collection.objects.link(o); d.materials.append(mat('scalp', (.085, .045, .018), .9)); d.uv_layers.new(); skin(o); extra.append(o)
    for p in d.polygons: p.use_smooth = True
    # dreads, one at a time: out of the scalp, and then down under their own weight. Two thirds hang, the rest have been slept on
    rng = np.random.default_rng(11); pool = [(MW @ f.center, (nm @ f.normal).normalized(), f.area) for f in cap if (MW @ f.center).z > 1.70]; w = np.array([a for *_, a in pool]); roots = []
    for t in rng.choice(len(pool), 6000, p=w / w.sum()):
        p, n, _ = pool[t]
        if all((p - q).length > (.0135 if p.y < .06 else .0165) for q, _ in roots): roots.append((p, n))
    print('dreads', len(roots)); V, F, UV = [], [], []; SEG, SIDE = 14, 6
    for k, (p, n) in enumerate(roots):
        top = sm(1.78, 1.89, p.z); wild = rng.random() < .20 + .45 * top; L = rng.uniform(.50, .74) * (.80 if wild else 1.0); dr = Vector((n.x * 1.25, n.y * .9 + .12, n.z)); dr += Vector(rng.normal(0, .22, 3)); dr.z += .55 if wild else .15; dr.normalize()
        if dr.y < -.25 and abs(p.x) < .09: dr.y = -.15; dr.x += math.copysign(.6, p.x or rng.random() - .5); dr.normalize()
        g = rng.uniform(.5, 1.3) if wild else rng.uniform(2.6, 5.2); q = p - n * .004; v = dr.copy(); pts = [q.copy()]; h = L / SEG; ph = rng.uniform(0, 6.28); wb = rng.uniform(.10, .24)
        for i in range(SEG):
            v.z -= g * h; v += Vector((math.sin(ph + i * .9), math.cos(ph * 1.7 + i * .8), 0)) * wb * .30; v.normalize(); q = q + v * h
            # clear of his head, face, neck and shoulders
            e = q - HC; rr = math.sqrt((e.x / .118) ** 2 + (e.y / .125) ** 2 + (e.z / .175) ** 2)
            if rr < 1 and q.z > 1.55: q = HC + e / max(rr, .2)
            if q.z < 1.86 and abs(q.x) < .125 and q.y < .01: q.x = math.copysign(.125 + .02 * (i % 2), q.x)
            if 1.20 < q.z < 1.50:
                sh = 1.475 - .32 * max(0, abs(q.x) - .05); fr, bk = -.075, .165
                if q.z < sh and fr < q.y < bk and abs(q.x) < .24: q.y = fr - .012 if q.y < .03 else bk + .012
            pts.append(q.copy())
        R0 = rng.uniform(.0068, .0092); base = len(V); up = Vector((.3, .2, 1)).normalized(); prev = None
        for i, c in enumerate(pts):
            tn = ((pts[min(i + 1, SEG)] - pts[max(i - 1, 0)])).normalized(); a = (prev if prev else tn.orthogonal()); a = (a - tn * a.dot(tn)).normalized(); prev = a; b_ = tn.cross(a); u = i / SEG; rad = R0 * (1.0 + .10 * math.sin(i * 2.1 + ph)) * (1 - .30 * u) * (1 if i < SEG else .55)
            for j in range(SIDE + 1): th = j / SIDE * math.tau; V.append(tuple(c + (a * math.cos(th) + b_ * math.sin(th)) * rad)); UV.append(((j / SIDE) * .5 + .5 * (k % 2), u))
        for i in range(SEG):
            for j in range(SIDE): s0 = base + i * (SIDE + 1) + j; F.append((s0, s0 + 1, s0 + SIDE + 2, s0 + SIDE + 1))
        tip = len(V); V.append(tuple(pts[-1] + tn * .004)); UV.append((.25, 1)); F += [(base + SEG * (SIDE + 1) + j, base + SEG * (SIDE + 1) + j + 1, tip) for j in range(SIDE)]
    # a rope of felted hair, sun-bleached towards the ends. Two kinds side by side
    tw, th = 128, 1024; yy, xx = np.mgrid[0:th, 0:tw]; a = np.zeros((th, tw, 4)); u = (xx % 64) / 64; tone = np.where(xx < 64, 1.0, .82); vv = yy / th
    strand = .5 + .5 * np.sin((u * 2 + vv * 26) * math.tau + .5 * np.sin(vv * 90 + u * 6.28)); fine = .5 + .5 * np.sin((u * 9 + vv * 95) * math.tau); nz = rng.random((th, tw)); nz = (nz + np.roll(nz, 1, 0) + np.roll(nz, 1, 1)) / 3; l = (.66 + .24 * strand + .10 * fine + .42 * (nz - .5)) * tone
    c0, c1 = np.array([.62, .42, .22]), np.array([.93, .76, .52]); m_ = np.clip((vv - .05) * 1.05, 0, 1)[..., None]; a[..., :3] = np.clip((c0 * (1 - m_) + c1 * m_) * l[..., None], 0, 1); a[..., 3] = 1; im = bpy.data.images.new('dread', tw, th); im.pixels = a.astype(np.float32).ravel(); im.pack()
    d = bpy.data.meshes.new('dreads'); d.from_pydata(V, [], F); o = bpy.data.objects.new('dreads', d); S.collection.objects.link(o); dm = mat('dread', (1, 1, 1), .92, im); d.materials.append(dm); dm.surface_render_method = 'DITHERED'; ul = d.uv_layers.new()
    for lp in d.loops: ul.data[lp.index].uv = UV[lp.vertex_index]
    for p in d.polygons: p.use_smooth = True
    for lk in [x for x in dm.node_tree.links if x.to_socket.name == 'Alpha']: dm.node_tree.links.remove(lk)
    skin(o); dreads = o
    for nme, r0_, r1_, L0, L1, col in (('micb', .0135, .0165, -.105, .055, (.02, .02, .022)), ('mich', .024, .024, .055, .105, (.16, .16, .17))):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=20, radius1=r0_, radius2=r1_, depth=L1 - L0, cap_ends=True) if nme == 'micb' else bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=.0265)
        d = bpy.data.meshes.new(nme); bm.to_mesh(d); bm.free(); o = bpy.data.objects.new(nme, d); S.collection.objects.link(o); d.materials.append(mat(nme, col, .45 if nme == 'micb' else .8)); d.uv_layers.new(); MIC.append((o, (L0 + L1) / 2))
        for p in d.polygons: p.use_smooth = True
# ---- shape keys
def keys(o, fn):
    o.shape_key_add(name='Basis'); M = o.matrix_world.inverted(); w = o.matrix_world
    for n in ('open', 'blink', 'brow'):
        k = o.shape_key_add(name=n); k.slider_max = 1.5
        for i, v in enumerate(o.data.vertices): p = w @ v.co; d = fn(n, p, i); k.data[i].co = M @ (p + d)
cz0, cz1 = P['chin']; y0, y1 = P['depth']; xc = (x0 + x1) / 2
def face(n, p, i):
    if n == 'open' and p.z < 1.72 and lowa[i] and not P['skip'](p):
        k = sm(cz1, cz0, p.z) * sm(y0, y1, p.y) * (1 - sm(P['jx'] * .55, P['jx'], abs(p.x - xc))); e = abs(p.x - xc) / ((x1 - x0) / 2); k *= 1 - .8 * sm(.72, 1.0, e) * sm(.018, .0, lip(max(x0, min(x1, p.x))) - p.z); return Vector((0, .22, -1)) * P['jaw'] * k
    if n == 'open' and not lowa[i] and p.y < y1 and abs(p.x - xc) < (x1 - x0) / 2 and 0 <= p.z - lip(p.x) < .010 and who == 'tez': return Vector((0, 0, .0022 * (1 - sm(0, .010, p.z - lip(p.x))) * (1 - (abs(p.x - xc) / ((x1 - x0) / 2)) ** 2)))
    if n == 'brow': b0, b1, h = P['brow']; return Vector((0, 0, h * sm(b0 - .012, b0 + .004, p.z) * (1 - sm(b1, b1 + .022, p.z)) * sm(-.02, -.07, p.y) * (1 - sm(.055, .075, abs(p.x)))))
    return Vector((0, 0, 0))
keys(me, face); keys(tong, lambda n, p, i: Vector((0, .003, -P['jaw'] * .42)) if n == 'open' else Vector((0, 0, 0)))
for o in extra:
    if o is not tong: keys(o, lambda n, p, i: Vector((0, 0, 0)))
for o in lids:
    for v in o.data.vertices: v.co.y += .010  # asleep inside the head until they are wanted
    keys(o, lambda n, p, i: Vector((0, -.0122, 0)) if n == 'blink' else Vector((0, 0, 0)))
# ---- at the desk: its top is 1.10 up from where their feet would be. Hands are held by targets, and everything is baked down to bones
B = lambda n: arm.pose.bones['mixamorig:' + n]; DESK = 1.10; tg = {}
bpy.context.view_layer.objects.active = arm
for s, k in (('Left', 1), ('Right', -1)):
    e = bpy.data.objects.new('h' + s, None); S.collection.objects.link(e); p = bpy.data.objects.new('p' + s, None); S.collection.objects.link(p); p.location = (k * .62, .30, 1.12); c = B(s + 'ForeArm').constraints.new('IK'); c.target = e; c.pole_target = p; c.chain_count = 2; c.use_stretch = False; tg[s] = (e, p, c)
def polefix():
    best = {}
    for s, (e, p, c) in tg.items():
        r = []
        for a in range(-180, 180, 15): c.pole_angle = math.radians(a); bpy.context.view_layer.update(); el = (arm.matrix_world @ B(s + 'ForeArm').head); r.append(((el - p.location).length, a))
        c.pole_angle = math.radians(min(r)[1])
def hands(L, R_):
    for s, v in (('Left', L), ('Right', R_)): tg[s][0].location = v
REST = {'snakes': ((.235, -.02, .86), (-.105, -.235, 1.425)), 'buck': ((.17, -.33, DESK + .035), (-.20, -.30, DESK + .035)), 'tez': ((.13, -.30, DESK + .03), (-.13, -.33, DESK + .03))}[who]
hands(*REST); polefix(); bpy.context.view_layer.update()
def rot(n, x=0, y=0, z=0):
    """turn a bone in world axes: x nods, y tilts, z turns"""
    b = B(n); q = Euler((x, y, z)).to_quaternion(); m = (arm.matrix_world @ b.bone.matrix_local).to_quaternion(); b.rotation_mode = 'QUATERNION'; b.rotation_quaternion = m.inverted() @ q @ m
FPS = 15; S.render.fps = FPS; sway = P['sway']; random.seed(7)
ease = lambda t: t * t * (3 - 2 * t)
def track(ks, t):
    for (a, va), (b, vb) in zip(ks, ks[1:]):
        if a <= t <= b: u = ease((t - a) / (b - a)); return tuple(x + (y - x) * u for x, y in zip(va, vb))
    return ks[-1][1] if t > ks[-1][0] else ks[0][1]
r0, r1 = REST; up = lambda p, *d: tuple(a + b for a, b in zip(p, d)); Z = (0, 0, 0)
# name: length, left hand, right hand, head (nod, tilt, turn), chest (nod, tilt, turn). Degrees. Everything starts and ends where it began, so any one can follow any other
A = dict(
  idle=(6.0, [(0, r0), (6, r0)], [(0, r1), (6, r1)], [(0, Z), (1.6, (2, 1, -7)), (3.2, (-1, 0, 5)), (4.6, (3, -2, 2)), (6, Z)], [(0, Z), (3, (1.2, .6, -1.5)), (6, Z)]),
  talk1=(3.2, [(0, r0), (3.2, r0)], [(0, r1), (.5, up(r1, .03, -.02, .13)), (1.1, up(r1, -.05, -.05, .09)), (1.7, up(r1, .03, -.03, .15)), (2.3, up(r1, -.03, -.02, .07)), (3.2, r1)], [(0, Z), (.5, (-5, 0, 4)), (1.1, (4, 2, -3)), (1.7, (-4, -2, 5)), (2.4, (5, 0, 0)), (3.2, Z)], [(0, Z), (1, (3, 0, 3)), (2.2, (1, 0, -2)), (3.2, Z)]),
  talk2=(3.6, [(0, r0), (.6, up(r0, .05, -.03, .15)), (1.4, up(r0, .10, .0, .12)), (2.2, up(r0, .02, -.05, .17)), (3.6, r0)], [(0, r1), (.7, up(r1, -.05, -.03, .14)), (1.5, up(r1, -.10, .0, .11)), (2.3, up(r1, -.02, -.05, .16)), (3.6, r1)], [(0, Z), (.6, (-6, 3, -5)), (1.5, (3, -3, 6)), (2.4, (-3, 2, 0)), (3.6, Z)], [(0, Z), (1.2, (-2, 1, -3)), (2.4, (3, -1, 3)), (3.6, Z)]),
  talk3=(2.8, [(0, r0), (2.8, r0)], [(0, r1), (2.8, r1)], [(0, Z), (.5, (4, 4, 10)), (1.2, (-3, 5, 14)), (1.9, (4, 2, 10)), (2.8, Z)], [(0, Z), (1.2, (2, 2, 6)), (2.8, Z)]),
  lean=(3.6, [(0, r0), (.7, up(r0, .0, -.10, .01)), (2.9, up(r0, .0, -.10, .01)), (3.6, r0)], [(0, r1), (.7, up(r1, .0, -.09, .01)), (2.9, up(r1, .0, -.09, .01)), (3.6, r1)], [(0, Z), (.7, (-9, 0, 2)), (1.7, (-7, 2, -3)), (2.8, (-10, 0, 2)), (3.6, Z)], [(0, Z), (.7, (11, 0, 0)), (2.8, (12, 0, 1)), (3.6, Z)]),
  joy=(3.0, [(0, r0), (.16, up(r0, .02, .02, .02)), (.45, (.36, -.20, 1.78)), (.9, (.33, -.24, 1.70)), (1.3, (.38, -.18, 1.80)), (1.8, (.34, -.22, 1.68)), (3.0, r0)], [(0, r1), (.16, up(r1, -.02, .02, .02)), (.45, (-.36, -.20, 1.80)), (.9, (-.33, -.24, 1.70)), (1.3, (-.38, -.18, 1.79)), (1.8, (-.34, -.22, 1.67)), (3.0, r1)], [(0, Z), (.4, (-14, 0, 0)), (1.0, (-6, 3, 8)), (1.6, (-11, -3, -6)), (3.0, Z)], [(0, Z), (.4, (-7, 0, 0)), (1.5, (-4, 0, 2)), (3.0, Z)]),
  wince=(2.8, [(0, r0), (.3, (.11, -.17, 1.62)), (1.7, (.11, -.16, 1.63)), (2.8, r0)], [(0, r1), (.3, (-.12, -.17, 1.61)), (1.7, (-.12, -.16, 1.62)), (2.8, r1)], [(0, Z), (.28, (10, 8, -18)), (1.0, (12, 9, -20)), (1.8, (8, 4, -10)), (2.8, Z)], [(0, Z), (.28, (-6, 2, -6)), (1.6, (-4, 2, -5)), (2.8, Z)]),
  shrug=(2.4, [(0, r0), (.5, up(r0, .15, .02, .17)), (1.4, up(r0, .15, .02, .16)), (2.4, r0)], [(0, r1), (.5, up(r1, -.13, .02, .17)), (1.4, up(r1, -.13, .02, .16)), (2.4, r1)], [(0, Z), (.5, (2, 9, 5)), (1.4, (2, 8, 4)), (2.4, Z)], [(0, Z), (.5, (-2, 1, 0)), (2.4, Z)]),
  nod=(2.0, [(0, r0), (2, r0)], [(0, r1), (2, r1)], [(0, Z), (.35, (8, 0, 4)), (.7, (-3, 0, 4)), (1.05, (7, 0, 3)), (1.4, (-2, 0, 2)), (2, Z)], [(0, Z), (1, (1.5, 0, 1)), (2, Z)]),
)
if who == 'tez':  # she has her own way of going about it: still, dry, one hand at a time
    ear, chin, brow = (.118, -.045, 1.655), (-.035, -.165, 1.560), (.045, -.175, 1.790); fl, fr_ = (.035, -.335, DESK + .05), (-.045, -.315, DESK + .035)
    A.update(
      idle=(7.0, [(0, r0), (2.2, r0), (2.5, up(r0, .03, -.03, .03)), (2.8, r0), (7, r0)], [(0, r1), (7, r1)], [(0, Z), (1.2, (9, 0, 12)), (3.0, (11, 1, 14)), (3.9, (-1, 2, -4)), (5.6, (1, 3, -6)), (7, Z)], [(0, Z), (2, (1.5, 0, 3)), (5, (-1, 0, -2)), (7, Z)]),
      talk1=(3.4, [(0, r0), (.45, up(r0, .05, -.10, .10)), (.75, up(r0, .05, -.12, .05)), (1.15, up(r0, .07, -.10, .11)), (1.45, up(r0, .07, -.12, .05)), (2.2, up(r0, .03, -.05, .06)), (3.4, r0)], [(0, r1), (3.4, r1)], [(0, Z), (.5, (2, -4, -6)), (1.5, (4, -5, -8)), (2.4, (-3, -2, 2)), (3.4, Z)], [(0, Z), (.8, (4, 0, -4)), (2.2, (3, 0, -3)), (3.4, Z)]),
      talk2=(4.4, [(0, r0), (.8, ear), (1.6, up(ear, .01, .01, -.02)), (2.4, up(ear, .0, .0, .01)), (3.2, up(ear, .01, .01, -.03)), (4.4, r0)], [(0, r1), (4.4, r1)], [(0, Z), (.8, (5, 7, -6)), (2.0, (2, 8, -9)), (3.2, (5, 6, -5)), (4.4, Z)], [(0, Z), (.8, (3, 2, -2)), (3.3, (3, 2, -3)), (4.4, Z)]),
      talk3=(4.8, [(0, r0), (.9, fl), (3.8, fl), (4.8, r0)], [(0, r1), (.8, fr_), (3.9, fr_), (4.8, r1)], [(0, Z), (.9, (-4, -6, 9)), (2.2, (1, -8, 13)), (3.6, (-3, -4, 7)), (4.8, Z)], [(0, Z), (.9, (-6, 0, 3)), (3.7, (-7, 0, 4)), (4.8, Z)]),
      lean=(4.0, [(0, r0), (.6, up(r0, -.02, -.11, .01)), (3.2, up(r0, -.02, -.11, .01)), (4.0, r0)], [(0, r1), (.7, up(r1, .03, -.08, .01)), (3.2, up(r1, .03, -.08, .01)), (4.0, r1)], [(0, Z), (.6, (-6, 5, -9)), (2.0, (-4, 6, -12)), (3.1, (-7, 4, -7)), (4.0, Z)], [(0, Z), (.7, (10, 0, -3)), (3.2, (11, 0, -3)), (4.0, Z)]),
      joy=(3.2, [(0, r0), (.22, up(r0, .01, .03, .13)), (.38, r0), (.60, up(r0, .01, .03, .11)), (.76, r0), (3.2, r0)], [(0, r1), (.25, up(r1, -.01, .03, .14)), (.41, r1), (.64, up(r1, -.01, .03, .10)), (.80, r1), (3.2, r1)], [(0, Z), (.3, (-5, 0, 4)), (.8, (5, 0, 2)), (1.5, (-12, -6, 12)), (2.3, (-8, -4, 9)), (3.2, Z)], [(0, Z), (.3, (5, 0, 4)), (1.5, (-8, 0, 5)), (2.4, (-5, 0, 4)), (3.2, Z)]),
      wince=(3.2, [(0, r0), (.35, brow), (2.0, up(brow, .0, .0, -.01)), (3.2, r0)], [(0, r1), (3.2, r1)], [(0, Z), (.3, (14, -6, 10)), (1.2, (18, -5, 8)), (2.1, (12, -3, 4)), (3.2, Z)], [(0, Z), (.35, (7, 0, 3)), (2.0, (8, 0, 2)), (3.2, Z)]),
      shrug=(2.6, [(0, r0), (.55, up(r0, .15, -.03, .09)), (1.5, up(r0, .16, -.03, .08)), (2.6, r0)], [(0, r1), (2.6, r1)], [(0, Z), (.55, (-3, -10, -7)), (1.5, (-2, -11, -8)), (2.6, Z)], [(0, Z), (.6, (-3, -1, -3)), (2.6, Z)]),
      nod=(2.6, [(0, r0), (2.6, r0)], [(0, r1), (2.6, r1)], [(0, Z), (.6, (9, 3, 6)), (1.2, (1, 4, 8)), (1.8, (7, 3, 6)), (2.6, Z)], [(0, Z), (1.3, (2, 0, 2)), (2.6, Z)]))
if who == 'snakes':  # on his feet, microphone in one hand, the other doing the talking. He sways, and he can't stop looking at the sea
    sk, sea = (.345, -.155, 1.60), (.43, -.10, 1.44)
    A.update(
      idle=(8.0, [(0, r0), (4, up(r0, .015, .01, .005)), (8, r0)], [(0, r1), (4, up(r1, -.03, -.01, -.07)), (8, r1)], [(0, Z), (1.6, (1, 3, 16)), (3.6, (-1, 4, 20)), (4.8, (2, -2, -3)), (6.4, (0, -3, -5)), (8, Z)], [(0, Z), (2, (0, 2.2, 3)), (4, (1, 0, 0)), (6, (0, -2.2, -3)), (8, Z)]),
      talk1=(3.6, [(0, r0), (.6, (.30, -.24, 1.20)), (1.1, (.35, -.20, 1.12)), (1.6, (.29, -.25, 1.22)), (2.2, (.36, -.19, 1.13)), (3.6, r0)], [(0, r1), (3.6, r1)], [(0, Z), (.6, (-4, 4, 5)), (1.4, (4, -2, -5)), (2.3, (-3, 4, 3)), (3.6, Z)], [(0, Z), (.9, (2, 2.5, 3)), (2.2, (1, -2.5, -3)), (3.6, Z)]),
      talk2=(4.0, [(0, r0), (.8, sea), (1.6, up(sea, .02, -.03, .02)), (2.6, up(sea, .0, .0, -.02)), (4.0, r0)], [(0, r1), (4.0, r1)], [(0, Z), (.7, (-3, 2, 24)), (1.7, (-4, 3, 27)), (2.5, (1, 0, 3)), (4.0, Z)], [(0, Z), (.8, (-1, 1, 9)), (2.4, (0, 1, 5)), (4.0, Z)]),
      talk3=(4.0, [(0, r0), (.9, (.11, -.17, 1.20)), (3.0, (.11, -.17, 1.205)), (4.0, r0)], [(0, r1), (4.0, r1)], [(0, Z), (.8, (5, -6, -5)), (1.8, (-2, -7, -7)), (2.9, (5, -4, -3)), (4.0, Z)], [(0, Z), (1, (1, -2.5, -2)), (3, (2, -2, -1)), (4.0, Z)]),
      joy=(3.4, [(0, r0), (.45, sk), (.75, up(sk, .03, .0, .03)), (1.0, up(sk, -.02, .0, -.01)), (1.3, up(sk, .03, .0, .03)), (1.6, up(sk, -.02, .0, -.01)), (2.3, up(sk, .0, .0, .01)), (3.4, r0)], [(0, r1), (3.4, r1)], [(0, Z), (.45, (-8, 6, 5)), (1.2, (-3, -5, 0)), (2.0, (-7, 5, 4)), (3.4, Z)], [(0, Z), (.5, (-4, 3, 2)), (1.4, (-2, -3, -2)), (3.4, Z)]),
      shrug=(2.8, [(0, r0), (.6, (.36, -.17, 1.24)), (1.7, (.37, -.17, 1.23)), (2.8, r0)], [(0, r1), (2.8, r1)], [(0, Z), (.6, (1, 11, 5)), (1.6, (2, 10, 4)), (2.8, Z)], [(0, Z), (.6, (-2, 2, 0)), (2.8, Z)]),
      nod=(2.4, [(0, r0), (2.4, r0)], [(0, r1), (2.4, r1)], [(0, Z), (.5, (9, 2, 3)), (1.0, (-4, 2, 3)), (1.5, (7, 1, 2)), (2.4, Z)], [(0, Z), (1.2, (1, 1.5, 1)), (2.4, Z)]))
    for k in ('lean', 'wince'): A.pop(k)
if who == 'snakes':
    hands(*REST)
    for f_ in ('Index', 'Middle', 'Ring', 'Pinky'):
        for j in (1, 2, 3): b = B('RightHand%s%d' % (f_, j)); b.rotation_mode = 'QUATERNION'; b.rotation_quaternion = Quaternion((1, 0, 0), math.radians((62, 78, 48)[j - 1]))
    bpy.context.view_layer.update(); W_ = lambda n: (arm.matrix_world @ B(n).matrix).translation
    fist = (W_('RightHandMiddle1') + W_('RightHandMiddle3') + W_('RightHandMiddle2')) / 3; tip_ = Vector((-.020, -.165, 1.590)); ax = (tip_ - fist).normalized(); print('fist', fist, 'reach', (tip_ - fist).length); hb = B('RightHand'); deform = (arm.matrix_world @ hb.matrix @ hb.bone.matrix_local.inverted()).inverted()
    for o, c_ in MIC:
        M_ = Matrix.Translation(fist + ax * c_) @ ax.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for v in o.data.vertices: v.co = deform @ M_ @ v.co
        o.vertex_groups.new(name='mixamorig:RightHand').add(range(len(o.data.vertices)), 1, 'REPLACE'); o.parent = arm; o.modifiers.new('a', 'ARMATURE').object = arm
vl = bpy.context.view_layer; names = [b.name for b in arm.pose.bones]; baked = {}
for n, (L, hl, hr, hd, ch) in A.items():
    fr = []
    for f in range(round(L * FPS) + 1):
        t = f / FPS; br = math.sin(t / L * math.tau * max(1, round(L / 3))) ; hands(track(hl, t), track(hr, t)); k = math.pi / 180; c = [x * k * sway for x in track(ch, t)]; h = [x * k for x in track(hd, t)]
        for b, w in (('Spine', .3), ('Spine1', .35), ('Spine2', .35)): rot(b, c[0] * w + .006 * br, c[1] * w, c[2] * w)
        rot('Neck', h[0] * .35, h[1] * .35, h[2] * .35); rot('Head', h[0] * .65, h[1] * .65, h[2] * .65)
        # the wrist lies flat on the desk, and turns its palm in when it leaves it
        if who == 'snakes':
            vl.update(); lift = sm(1.0, 1.5, tg['Left'][0].location.z); rot_ = lambda b, ax, a: (setattr(b, 'rotation_mode', 'QUATERNION'), setattr(b, 'rotation_quaternion', Quaternion(ax, math.radians(a))))
            sh = n == 'joy' and .35 < t < 2.5; pt = n == 'talk2' and .5 < t < 2.9
            for fn in ('Index', 'Middle', 'Ring', 'Pinky'):
                for j in (1, 2, 3):
                    for s, a in (('Right', (62, 78, 48)[j - 1]), ('Left', 3 if sh and fn == 'Pinky' or pt and fn == 'Index' else (70, 84, 50)[j - 1] if sh or pt else (16, 20, 12)[j - 1])):
                        if 'mixamorig:%sHand%s%d' % (s, fn, j) in arm.pose.bones: rot_(B('%sHand%s%d' % (s, fn, j)), (1, 0, 0), a)
            vl.update(); fr.append({b.name: (arm.convert_space(pose_bone=b, matrix=b.matrix, from_space='POSE', to_space='LOCAL')).to_quaternion() for b in arm.pose.bones}); continue
        for s, sg in (('Left', 1), ('Right', -1)):
            z = tg[s][0].location.z; lift = sm(DESK + .05, DESK + .45, z); vl.update(); b = B(s + 'Hand'); m = (arm.matrix_world @ b.matrix).to_quaternion(); rest = (arm.matrix_world @ b.bone.matrix_local).to_quaternion(); flat = Euler((0, math.radians(sg * -52), 0)).to_quaternion() ; wantq = Euler((math.radians(-82 + 140 * lift), 0, math.radians(sg * (8 - 20 * lift)))).to_quaternion() @ Euler((0, math.radians(sg * 50), 0)).to_quaternion() @ rest; b.rotation_mode = 'QUATERNION'; par = b.parent; base = (arm.matrix_world @ par.matrix @ par.bone.matrix_local.inverted() @ b.bone.matrix_local).to_quaternion(); b.rotation_quaternion = base.inverted() @ wantq
        for s in ('Left', 'Right'):
            for fn in ('Index', 'Middle', 'Ring', 'Pinky'):
                for j, a in ((1, 14), (2, 18), (3, 12)):
                    if 'mixamorig:%sHand%s%d' % (s, fn, j) in arm.pose.bones: b = B('%sHand%s%d' % (s, fn, j)); b.rotation_mode = 'QUATERNION'; b.rotation_quaternion = Quaternion((1, 0, 0), math.radians(a))
        vl.update(); fr.append({b.name: (arm.convert_space(pose_bone=b, matrix=b.matrix, from_space='POSE', to_space='LOCAL')).to_quaternion() for b in arm.pose.bones})
    baked[n] = fr
for s in tg: B(s + 'ForeArm').constraints.remove(tg[s][2]); bpy.data.objects.remove(tg[s][0]); bpy.data.objects.remove(tg[s][1])
arm.animation_data_create(); moving = [b for b in names if any(abs(fr[i][b].dot(fr[0][b])) < .99999 or abs(fr[0][b].dot(Quaternion())) < .99999 for fr in baked.values() for i in range(len(fr)))]
for n, fr in baked.items():
    ac = bpy.data.actions.new(n); arm.animation_data.action = ac; prev = {}
    for f, d in enumerate(fr):
        for b in moving:
            q = d[b].copy()
            if b in prev and prev[b].dot(q) < 0: q.negate()
            prev[b] = q; pb = arm.pose.bones[b]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = n; tr.strips.new(n, 0, ac); arm.animation_data.action = None
print(who, 'faces', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), 'moving bones', len(moving))
bpy.ops.wm.save_as_mainfile(filepath=dst.replace('.glb', '.blend'))
bpy.ops.export_scene.gltf(filepath=dst, export_animation_mode='NLA_TRACKS', export_morph=True, export_morph_normal=False, export_apply=False, export_image_format='AUTO', export_optimize_animation_size=True, export_force_sampling=False, export_frame_range=False)
