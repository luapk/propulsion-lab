import bpy,json,math,sys,os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); P=json.load(open('/tmp/l3/shapes.json')); D=.95; BV=.055; root=bpy.data.objects.new('azimuth',None); bpy.context.collection.objects.link(root); objs=[]
mat=bpy.data.materials.new('white'); mat.use_nodes=True; n=mat.node_tree.nodes['Principled BSDF']; n.inputs['Base Color'].default_value=(.93,.93,.94,1); n.inputs['Roughness'].default_value=.38; n.inputs['Coat Weight'].default_value=.25; n.inputs['Coat Roughness'].default_value=.2
for i,p in enumerate(P):
    wave=i>=len(P)-2; c=bpy.data.curves.new(f's{i}','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; d=D*(.42 if wave else 1); c.extrude=d/2; c.bevel_depth=BV*(.8 if wave else 1); c.bevel_resolution=0
    a=sum(p[k][0]*p[(k+1)%len(p)][1]-p[(k+1)%len(p)][0]*p[k][1] for k in range(len(p))); p=p if a<0 else p[::-1]
    s=c.splines.new('POLY'); s.use_smooth=False; s.points.add(len(p)-1); s.use_cyclic_u=True
    for q,(x,y) in zip(s.points,p): q.co=(x,y,0,1)
    o=bpy.data.objects.new(f's{i}',c); bpy.context.collection.objects.link(o); o.parent=root; o.location=(.46,-.06,-d/2); c.materials.append(mat); objs.append(o)
if __name__=='__main__' and os.environ.get('GLB'):
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; o.parent=None; print('tris',sum(len(f.vertices)-2 for f in o.data.polygons)); bpy.ops.export_scene.gltf(filepath=os.environ['GLB'],use_selection=True,export_draco_mesh_compression_enable=False)
sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
def light(pos,e,size,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('a',l); o.location=pos; o.rotation_euler=(Vector((0,0,0))-Vector(pos)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o)
light((-6,11,16),4300,5); light((12,3,10),260,4,(1,.94,.86)); light((0,-9,6),14,8,(.7,.85,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.16
sc.render.engine='CYCLES'; sc.cycles.samples=int(os.environ.get('SPP','24')); sc.cycles.use_denoising=True; sc.cycles.max_bounces=3; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
RX,RY=int(os.environ.get('RX','1080')),int(os.environ.get('RY','620')); sc.render.resolution_x,sc.render.resolution_y=RX,RY
cam.sensor_fit='HORIZONTAL'; FOV=math.radians(52); cam.angle=FOV; Z=10.35/math.tan(FOV/2); co.location=(0,-4.6,Z); cam.shift_y=4.6/(2*9.75)
def pose(t):
    """t in seconds: swings round from side on and settles facing you, with a small overshoot"""
    e=1-math.exp(-2.7*t)*math.cos(2.9*t); s=min(1,t/2)*.035*math.sin(t*1.1-1.2); root.rotation_euler=((1-e)*.35,-(1-e)*math.radians(112)+s*1.6,(1-e)*-.10); k=.62+.38*min(1.05,1-math.exp(-5*t)); root.scale=(k,k,k)
OUT=os.environ.get('OUT','/tmp/l3/r'); os.makedirs(OUT,exist_ok=True)
for i in json.loads(os.environ.get('FR','[]')) :
    pose(i/24); sc.render.filepath=f'{OUT}/f{i:03d}.png'; bpy.ops.render.render(write_still=True)
