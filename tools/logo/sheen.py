PASS=__import__('os').environ.get('PASS','gold')
# a gold light travels past the real letters. Polished, black underneath, lit by nothing else, so what comes out is only the gleam, to be added over the white logo
import os,sys,math,json
FRS=json.loads(os.environ['SF']); os.environ['FR']='[]'; src=open('/tmp/l3/build.py').read(); __name__='b'; exec(compile(src,'build.py','exec'))
for o in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
w.node_tree.nodes['Background'].inputs[1].default_value=0
n.inputs['Base Color'].default_value=(.95,.62,.20,1); n.inputs['Metallic'].default_value=1; n.inputs['Roughness'].default_value=.24; n.inputs['Coat Weight'].default_value=1; n.inputs['Coat Roughness'].default_value=.07; n.inputs['Coat Tint'].default_value=(1,.86,.55,1)
nt=mat.node_tree; no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.1; no.inputs['Detail'].default_value=2; bp_=nt.nodes.new('ShaderNodeBump'); bp_.inputs['Strength'].default_value=.05; bp_.inputs['Distance'].default_value=.5; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],no.inputs['Vector']); nt.links.new(no.outputs['Fac'],bp_.inputs['Height']); nt.links.new(bp_.outputs['Normal'],n.inputs['Normal']) # the metal isn't quite flat, so the band bends as it goes
if PASS=='refl': # a mirror, seeing only the beach behind you: the film's own frame on a great board out past the camera
    import cv2,numpy as np
    n.inputs['Base Color'].default_value=(.97,.97,1,1); n.inputs['Roughness'].default_value=.10; n.inputs['Coat Weight'].default_value=0; bp_.inputs['Strength'].default_value=.10
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,2,26)); pl=bpy.context.object; pl.scale=(58,58,1); pl.visible_camera=False; em=bpy.data.materials.new('e'); em.use_nodes=True; t_=em.node_tree; t_.nodes.clear(); im_=t_.nodes.new('ShaderNodeTexImage'); e_=t_.nodes.new('ShaderNodeEmission'); ou=t_.nodes.new('ShaderNodeOutputMaterial'); t_.links.new(im_.outputs[0],e_.inputs[0]); t_.links.new(e_.outputs[0],ou.inputs[0]); pl.data.materials.append(em); im_.image=bpy.data.images.new('m',360,360)
    FF=sorted(__import__('glob').glob('/tmp/r2/ploc4/*.jpg'))
HZ=12; rig=bpy.data.objects.new('rig',None); bpy.context.collection.objects.link(rig)
def strip(dx,wd,e,col):
    l=bpy.data.lights.new('s','AREA'); l.shape='RECTANGLE'; l.size=wd; l.size_y=46; l.energy=e*wd*46; l.color=col; o=bpy.data.objects.new('s',l); o.parent=rig; o.location=(dx,0,HZ); o.visible_camera=False; bpy.context.collection.objects.link(o)
if PASS=='gold': strip(0,2.6,13,(1,.70,.26)); strip(1.0,.5,30,(1,.90,.62)); strip(-4.2,.45,9,(1,.66,.25))
rig.rotation_euler=(0,0,math.radians(-24))
SW=[(.85,1.6),(4.6,1.55)] # starts, lasts (seconds on the logo's own clock)
def sweep(t):
    for a,d in SW:
        if a<=t<=a+d: q=(t-a)/d; return -25+50*(q*q*(3-2*q)*.55+q*.45)
    return None
sc.cycles.samples=int(os.environ.get('SPP','24')); O=os.environ.get('OUT','/tmp/l3/sheen'); os.makedirs(O,exist_ok=True)
for i in FRS:
    x=sweep(i/24) if PASS=='gold' else 0
    if x is None: continue
    if PASS=='refl':
        a=cv2.cvtColor(cv2.imread(FF[min(i,len(FF)-1)]),cv2.COLOR_BGR2RGB)[60:780]; a=cv2.GaussianBlur(cv2.resize(a,(360,360),interpolation=3),(0,0),2.2).astype(np.float32)/255; a=np.clip((a-.5)*1.25+.5,0,1)**2.2; im_.image.pixels.foreach_set(np.dstack([a[::-1],np.ones((360,360),np.float32)]).astype(np.float32).ravel()); im_.image.update()
    pose(i/24); rig.location=(x,0,0); sc.render.filepath=f'{O}/f{i:03d}.png'; bpy.ops.render.render(write_still=True)
