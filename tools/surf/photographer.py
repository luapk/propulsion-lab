"""The photographer (Paul picked G, pink oilskin): both hands on the camera, one under the lens, watching the sea. Posed once in Blender and saved as a plain still mesh.
   python3 tools/surf/photographer.py photog_r.glb out.glb"""
import bpy, sys, math
from mathutils import Vector, Matrix
SRC, OUT = sys.argv[1:3]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
if bpy.data.objects.get('Icosphere'): bpy.data.objects.remove(bpy.data.objects['Icosphere'])
m = bpy.data.objects['Mesh_0']; a = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; sc = bpy.context.scene
PB = lambda n: a.pose.bones['mixamorig:' + n]
def upd(): bpy.context.view_layer.update()
def turn(n, R):  # about the joint, in world axes
    b = PB(n); w = a.matrix_world @ b.matrix; p = w.translation.copy(); w = Matrix.Translation(p) @ R.to_4x4() @ Matrix.Translation(-p) @ w; b.matrix = a.matrix_world.inverted() @ w; upd()
def head(n): return (a.matrix_world @ PB(n).matrix).translation.copy()
def aim(n, child, to):
    p = head(n); turn(n, (head(child) - p).rotation_difference(Vector(to) - p).to_matrix())
def reach(side, hand, pole):
    s, e, w = [head(side + x) for x in ('Arm', 'ForeArm', 'Hand')]; l1, l2 = (e - s).length, (w - e).length; t = Vector(hand); d = t - s; D = min(d.length, (l1 + l2) * .995); u = d.normalized(); k = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = math.sqrt(max(0, l1 * l1 - k * k)); q = Vector(pole) - s; q = (q - u * q.dot(u)).normalized(); aim(side + 'Arm', side + 'ForeArm', s + u * k + q * h); aim(side + 'ForeArm', side + 'Hand', s + u * D)
# camera body about (0, -.24, 1.02); lens runs down and out to (0.04, -.42, .76)
for b in a.pose.bones: b.rotation_mode = 'QUATERNION'
L = 1  # his left is +x
reach('Right', (-.155, -.235, 1.05), (-.55, .10, .85)); reach('Left', (.135, -.315, .84), (.55, .10, .80))
mid = lambda s: head(s + 'HandMiddle1')
aim('RightHand', 'RightHandMiddle1', (-.075, -.29, 1.015)); aim('LeftHand', 'LeftHandMiddle1', (.05, -.37, .80))
for s, c in (('Right', (-.0, -.31, 1.0)), ('Left', (-.02, -.33, .82))):
    for f in ('Middle', 'Index', 'Ring', 'Pinky'):
        for j in (1, 2): aim(f'{s}Hand{f}{j}', f'{s}Hand{f}{j+1}', Vector(c) + Vector((0, 0, {'Index': .02, 'Middle': 0, 'Ring': -.02, 'Pinky': -.04}[f] * (1 if s == 'Right' else .3))))
turn('Neck', Matrix.Rotation(math.radians(-6), 3, 'X')); turn('Head', Matrix.Rotation(math.radians(-6), 3, 'X'))
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(m.evaluated_get(dg), depsgraph=dg); me.transform(m.matrix_world); o = bpy.data.objects.new('photog', me); sc.collection.objects.link(o)
for x in list(bpy.data.objects):
    if x is not o: bpy.data.objects.remove(x)
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .4
bpy.ops.export_scene.gltf(filepath=OUT, export_apply=True, use_selection=True)
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; c.type = 'ORTHO'; c.ortho_scale = 1.5
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (.8, .8, .8); sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.render.resolution_x = sc.render.resolution_y = 700
s = bpy.data.lights.new('s', 'SUN'); s.energy = 3; so = bpy.data.objects.new('s', s); so.rotation_euler = (.9, 0, .5); sc.collection.objects.link(so)
for i, r in enumerate((0, 40, -90)):
    q = math.radians(r); co.location = (5 * math.sin(q), -5 * math.cos(q), 1.25); co.rotation_euler = (math.pi / 2, 0, q); sc.render.filepath = f'/tmp/sp/ph{i}.png'; bpy.ops.render.render(write_still=True)
