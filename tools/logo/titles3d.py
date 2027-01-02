# the trailer's titles as real letters: extruded, bevelled, lit as the logo is. They decode as before, each one turning to face you as it lands; then the gold light goes by.
# PASS=white|gold  FR=[film frames]  OUT=dir
import bpy,json,math,os,random
from mathutils import Vector
from PIL import ImageFont
FPS,B=24,.6671; PASS=os.environ.get('PASS','white'); WT=os.environ.get('WT','700'); TTF=f'/tmp/l3/orb{WT}.ttf'; U=100 # film pixels (1080 wide) to a unit
TIT=[("UNLOCK\nTHE WORLD'S\nBEST SPOTS",6.25,10.0,65.25,9,99),("RIDE LIKE\nNEVER BEFORE",18.15,21.5,65.25,9,99),("FIND\nYOUR FLOW",30.6,35.4,65.25,9,99)]+[(s,40+i,41+i if i<3 else 44.2,51,10.5,0) for i,s in enumerate(['NAZARÉ','PIPELINE','J-BAY',"TEAHUPO'O"])]
GL='ABCDEFGHJKLMNPRSTUVXYZ0123456789/+=<>'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def new(n,d): o=bpy.data.objects.new(n,d); bpy.context.collection.objects.link(o); return o
mat=bpy.data.materials.new('m'); mat.use_nodes=True; n=mat.node_tree.nodes['Principled BSDF']; I=n.inputs
GL_=PASS=='glass'
if GL_: I['Base Color'].default_value=(*json.loads(os.environ.get('TCOL','[1,1,1]')),1); I['Coat Weight'].default_value=float(os.environ.get('COAT','0')); I['Coat Roughness'].default_value=.10; I['Transmission Weight'].default_value=1; I['IOR'].default_value=float(os.environ.get('IOR','1.45')); I['Roughness'].default_value=float(os.environ.get('RGH','0.0')); I['Specular IOR Level'].default_value=.8
elif PASS=='white': I['Base Color'].default_value=(.94,.94,.95,1); I['Roughness'].default_value=.36; I['Coat Weight'].default_value=.25; I['Coat Roughness'].default_value=.2
else:
    I['Base Color'].default_value=(.95,.62,.20,1); I['Metallic'].default_value=1; I['Roughness'].default_value=.24; I['Coat Weight'].default_value=1; I['Coat Roughness'].default_value=.07; I['Coat Tint'].default_value=(1,.86,.55,1)
font=bpy.data.fonts.load(TTF); MS={}; DEP=float(os.environ.get('DEP','.34'))
pf=ImageFont.truetype(TTF,1000); bb=pf.getbbox('H',anchor='ls'); capem=(bb[3]-bb[1])/1000
def mesh(ch,size):
    if (ch,size) not in MS:
        c=bpy.data.curves.new('t','FONT'); c.font=font; c.body='H'; c.size=1; o=new('t',c); bpy.context.view_layer.update(); k=capem/o.dimensions.y # blender's size against the font's em
        c.body=ch; c.size=size*k/U; c.extrude=DEP/2-.012; c.bevel_depth=.012; c.bevel_resolution=1; c.offset=-.006; c.resolution_u=6; bpy.context.view_layer.update(); m=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m.materials.clear(); m.materials.append(mat); bpy.data.objects.remove(o); MS[ch,size]=m
    return MS[ch,size]
root=new('root',None); pool=[new(f'l{i}',None) for i in range(0)]
def lay(T):
    s,i0,i1,size,sp,lead=T; F=ImageFont.truetype(TTF,1000); L=[]; ls=s.split('\n'); ad=lambda c:F.getlength(c)*size/1000; c=0
    for r,ln in enumerate(ls):
        w=sum(ad(ch)+sp for ch in ln)-sp; x=-w/2; y=((len(ls)-1)/2-r)*lead-capem*size/2
        for ch in ln:
            if ch!=' ': L.append((c,ch,x+ad(ch)/2,y,ad(ch)))
            x+=ad(ch)+sp; c+=1
    return L,c,ad
def light(pos,e,size,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=col; o=new('a',l); o.location=pos; o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']
FOV=math.radians(30); Z=5.4/math.tan(FOV/2); YC=-6.2; HZ=11; rig=new('rig',None); rig.rotation_euler=(0,0,math.radians(-24))
if GL_:
    # clear, with the film itself on a board behind, so it is the real picture that bends through them; and the light that went by in gold goes by in white
    bg.inputs[0].default_value=(.80,.90,1,1); bg.inputs[1].default_value=.55
    def strip(dx,wd,e,col): l=bpy.data.lights.new('s','AREA'); l.shape='RECTANGLE'; l.size=wd; l.size_y=40; l.energy=e*wd*40; l.color=col; o=new('s',l); o.parent=rig; o.location=(dx,0,HZ); o.visible_camera=False; o.visible_transmission=False
    se=float(os.environ.get('SE','1')); strip(0,2.2,34*se,(.86,1,.97)); strip(.9,.35,90*se,(1,1,1)); strip(-1.9,.5,22*se,(.7,1,.95))
    light((-5,9,9),900,1.2); light((7,4,6),260,1.0)
    BD=float(os.environ.get('BD','1.6')); k_=(Z+BD)/Z; bpy.ops.mesh.primitive_plane_add(size=1,location=(0,-YC*BD/Z,-BD)); pl=bpy.context.object; pl.scale=(10.8*k_,10.8*k_,1); em=bpy.data.materials.new('e'); em.use_nodes=True; t_=em.node_tree; t_.nodes.clear(); im_=t_.nodes.new('ShaderNodeTexImage'); im_.extension='EXTEND'; e_=t_.nodes.new('ShaderNodeEmission'); ou=t_.nodes.new('ShaderNodeOutputMaterial'); t_.links.new(im_.outputs[0],e_.inputs[0]); t_.links.new(e_.outputs[0],ou.inputs[0]); pl.data.materials.append(em); pl.visible_shadow=False
elif PASS=='white': light((-6,11,16),4300,5); light((12,3,10),260,4,(1,.94,.86)); light((0,-9,6),10,8,(.7,.85,1)); bg.inputs[0].default_value=(.75,.82,.95,1); bg.inputs[1].default_value=.16
else:
    bg.inputs[1].default_value=0
    def strip(dx,wd,e,col): l=bpy.data.lights.new('s','AREA'); l.shape='RECTANGLE'; l.size=wd; l.size_y=40; l.energy=e*wd*40; l.color=col; o=new('s',l); o.parent=rig; o.location=(dx,0,HZ); o.visible_camera=False
    strip(0,1.5,13,(1,.70,.26)); strip(.6,.3,30,(1,.90,.62)); strip(-2.4,.28,9,(1,.66,.25))
cam=bpy.data.cameras.new('c'); co=new('c',cam); sc.camera=co; cam.sensor_fit='HORIZONTAL'; cam.angle=FOV; co.location=(0,YC,Z); cam.shift_y=-YC/10.8
sc.render.engine='CYCLES'; sc.cycles.samples=int(os.environ.get('SPP','20')); sc.cycles.use_denoising=True; sc.cycles.max_bounces=3; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.resolution_x,sc.render.resolution_y=1080,420; sc.render.use_persistent_data=True
if GL_: sc.cycles.max_bounces=10; sc.cycles.transmission_bounces=8; sc.cycles.caustics_refractive=False; sc.cycles.caustics_reflective=False; sc.cycles.samples=int(os.environ.get('SPP','48'))
OUT=os.environ.get('OUT',f'/tmp/l3/ttl/{PASS}'); os.makedirs(OUT,exist_ok=True)
def which(i):
    t=i/FPS
    for T in TIT:
        if T[1]*B<=t+1e-4<T[2]*B: return T,t-T[1]*B
    return None,0
def sweep(T,a):
    d=(T[2]-T[1])*B; big=T[5]>0; s,l=((.42,.98) if T[1]==6.25 else (.62,1.25) if d<2.6 else (.9,1.25)) if big else (.14,.52); q=(a-s)/l
    return None if not 0<=q<=1 else (-1+2*(q*q*(3-2*q)*.5+q*.5))*(10 if big else 9)
obs=[]
for i in json.loads(os.environ['FR']):
    T,a=which(i)
    if not T: continue
    x=sweep(T,a)
    if PASS=='gold' and x is None: continue
    if GL_: im_.image=bpy.data.images.load(f'/tmp/l3/ttl/plate/f{i:03d}.png',check_existing=True); rig.location=(60,0,0)
    if x is not None: rig.location=(x,-YC*HZ/Z*1.0,0)
    for o in obs: bpy.data.objects.remove(o)
    obs=[]; L,nc,ad=lay(T); big=T[5]>0; k=a/(.55 if big else .17)*(nc if big else nc+2); rnd=random.Random((i//2 if big else i)*7+1); hold=4 if big else 2; per=(.55/nc if big else .17/(nc+2))
    root.rotation_euler=(0,math.radians((-7+14*min(1,a/((T[2]-T[1])*B))) if big else -5+10*min(1,a/.667)),0)
    for c,ch,cx,y,aw in L:
        if c>=k: continue
        g=ch if c<k-hold else rnd.choice(GL); u=a-c*per; e=1-math.exp(-(9 if big else 16)*u)*math.cos((7 if big else 12)*u); p=new('p',None); p.parent=root; p.location=(cx/U,y/U,0); p.rotation_euler=(0,-(1-e)*math.radians(105),0); o=new('g',mesh(g,T[3])); o.parent=p; o.location=(-ad(g)/2/U,0,0); obs+=[o,p]
    sc.render.filepath=f'{OUT}/f{i:03d}.png'; bpy.ops.render.render(write_still=True)
