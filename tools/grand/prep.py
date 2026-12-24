import trimesh, numpy as np
from PIL import Image
s=trimesh.load('m.glb',process=False); g=list(s.geometry.values())[0]; g=g.copy(); 
V=np.asarray(g.vertices,float); F=np.asarray(g.faces); uv=np.asarray(g.visual.uv); M=g.visual.material
print(V.shape,F.shape, s.graph.nodes_geometry, s.graph.get(list(s.graph.nodes_geometry)[0])[0])
bb=V.min(0),V.max(0); print(bb); k=2.35/(bb[1][2]-bb[0][2]); V=(V-[(bb[0][0]+bb[1][0])/2,bb[0][1],(bb[0][2]+bb[1][2])/2])*k
tex=np.asarray(M.baseColorTexture.convert('RGB')); mr=np.asarray(M.metallicRoughnessTexture.convert('RGB'))
h,w=tex.shape[:2]; px=np.clip((uv[:,0]%1*w).astype(int),0,w-1); py=np.clip(((1-uv[:,1]%1)*h).astype(int),0,h-1)
C=tex[py,px]; H,W=mr.shape[:2]; MT=mr[np.clip(((1-uv[:,1]%1)*H).astype(int),0,H-1),np.clip((uv[:,0]%1*W).astype(int),0,W-1)]
N=np.asarray(g.vertex_normals)
np.savez('raw.npz',V=V.astype('f4'),F=F,C=C,MT=MT,N=N.astype('f4'))
b=(V[:,2]>1.11)&(V[:,2]<1.13)&(V[:,1]>.86)&(V[:,1]<.95)
for x in np.arange(-.80,-.60,.01).tolist()+np.arange(.60,.80,.01).tolist():
    m=b&(abs(V[:,0]-x)<.005); print(round(x,2),round(V[m,1].max(),3) if m.any() else None,end=' | ')
print()
# z edge of naturals at x=0
m=(abs(V[:,0]-.01)<.004)&(V[:,1]>.8)&(V[:,1]<1)
for z in np.arange(1.12,1.18,.004): q=m&(abs(V[:,2]-z)<.002); print(round(z,3),round(V[q,1].max(),3) if q.any() else None,end=' | ')
print()
# height map from above without the lid: max y below 1.12
q=V[:,1]<1.09
gx=((V[q,0]+.9)/.004).astype(int);gz=((V[q,2]+1.2)/.004).astype(int);hm=np.zeros((600,450));np.maximum.at(hm,(gz,gx),V[q,1])
Image.fromarray(np.uint8(np.clip((hm-.75)/.34,0,1)*255)).resize((900,1200)).save('hm.png')
dark=(C.max(1)<90).sum(); print('dark',dark,'metal>128',(MT[:,2]>128).sum())
