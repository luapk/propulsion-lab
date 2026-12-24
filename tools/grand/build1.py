import numpy as np, trimesh, cv2, json
from scipy.sparse import coo_matrix
d=np.load('raw.npz'); V=d['V'].astype(float);F=d['F'];C=d['C'].astype(float);MT=d['MT']
# weld by position
key=np.round(V*1e5).astype(np.int64); _,ui,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
n=len(ui); P=V[ui]; Fi=inv[F]; ok=(Fi[:,0]!=Fi[:,1])&(Fi[:,1]!=Fi[:,2])&(Fi[:,0]!=Fi[:,2]); Fi=Fi[ok]; F0=F[ok]
sat=C.max(1)-C.min(1); br=((MT[:,2]>120)&(C[:,2]<C[:,0]-12))|(sat>55)
bv=np.zeros(n);cnt=np.zeros(n);np.add.at(bv,inv,br);np.add.at(cnt,inv,1);bv/=cnt
E=np.vstack([Fi[:,[0,1]],Fi[:,[1,2]],Fi[:,[2,0]]]);A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr();A.data[:]=1;deg=np.asarray(A.sum(1)).ravel()
f=bv.copy()
for _ in range(60): f=.5*f+.5*(A@f)/np.maximum(deg,1)
brass=(f>.5)&~((P[:,1]>.74)&((P[:,1]<1.165)|((P[:,1]<1.45)&(P[:,2]>.55)&(abs(P[:,0]-.02)<.70))))
m=trimesh.Trimesh(P,Fi,process=False)
st=brass&(P[:,1]>1.22)&(P[:,2]>.12)&(P[:,0]<.75); q=P[st]; cs=np.median(q,0)
for _ in range(4):
    u,sv,vt=np.linalg.svd(q-q.mean(0),full_matrices=False); t=(q-q.mean(0))@vt.T; ok_=(abs(t[:,1]-np.median(t[:,1]))<.045)&(abs(t[:,2]-np.median(t[:,2]))<.02); q=q[ok_]
c0=q.mean(0); t=(q-c0)@vt.T; lo_=np.percentile(t,1.5,0); hi_=np.percentile(t,98.5,0); print('strip',c0.round(3),vt.round(3).tolist(),lo_.round(4),hi_.round(4)); np.savez('strip.npz',c=c0,vt=vt,lo=lo_,hi=hi_)
dd=np.abs((P-c0)@vt.T-(lo_+hi_)/2); brass&=~((dd[:,0]<1.2)&(dd[:,1]<.07)&(dd[:,2]<.03)&(P[:,1]>1.2))
# inner outline of the case at y=1.14
sec=m.section(plane_origin=[0,1.14,0],plane_normal=[0,1,0]); S=.002; img=np.zeros((1300,1000),np.uint8)
for e in sec.entities:
    p=sec.vertices[e.points][:,[0,2]]; q=np.round((p+[1.0,1.3])/S).astype(np.int32); cv2.polylines(img,[q.reshape(-1,1,2)],False,255,2)
cv2.line(img,(0,int((.76+1.3)/S)),(999,int((.76+1.3)/S)),255,2)
cv2.imwrite('sec.png',img)
ff=img.copy();mask=np.zeros((1302,1002),np.uint8);cv2.floodFill(ff,mask,(500,600),128);reg=np.uint8(ff==128)*255
reg=cv2.morphologyEx(reg,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8))
c=max(cv2.findContours(reg,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)[:,0,:]*S-[1.0,1.3]
json.dump(c.tolist(),open('outline.json','w')); print('outline',c.min(0),c.max(0),len(c))
cen=P[Fi].mean(1); lo=P[Fi].min(1);hi=P[Fi].max(1)
gi=np.clip(np.round((cen[:,2]+1.3)/S).astype(int),0,1299),np.clip(np.round((cen[:,0]+1.0)/S).astype(int),0,999)
er=cv2.erode(reg,np.ones((5,5),np.uint8))>0; er2=cv2.dilate(reg,np.ones((9,9),np.uint8))>0
interior=er2[gi]&(cen[:,1]>1.03)&(cen[:,1]<1.125)&(cen[:,2]<.66)
interior|=(abs(cen[:,0]-.02)<.76)&(cen[:,1]>.95)&(cen[:,1]<1.10)&(cen[:,2]>.5)&(cen[:,2]<.86)
keys=(cen[:,0]>-.6775)&(cen[:,0]<.7175)&(cen[:,2]>.94)&(cen[:,2]<1.1455)&(cen[:,1]>.872)&(cen[:,1]<.96)&((cen[:,1]<.898)|(cen[:,2]>.9475))
print('interior',interior.sum(),'keys',keys.sum())
keep=~(interior|keys); Fi=Fi[keep]
ped=(P[:,1]<.30)&(P[:,2]>.5)
Fi=Fi; used=np.unique(Fi); mp=-np.ones(n,int); mp[used]=np.arange(len(used)); P2=P[used];F2=mp[Fi];b2=brass[used]
# drop floating crumbs
m2=trimesh.Trimesh(P2,F2,process=False); lab=trimesh.graph.connected_component_labels(m2.face_adjacency,node_count=len(F2)); u,ct=np.unique(lab,return_counts=True); print('parts',len(u),sorted(ct)[-12:]); cc=P2[F2].mean(1); good=[]
for q,c_ in zip(u,ct):
    if c_<400: continue
    a=cc[lab==q]; mn,mx=a.min(0),a.max(0)
    if c_<6000 and mn[1]>.95 and mx[1]<1.2 and mx[2]<.9 and mn[0]>-.72 and mx[0]<.76: print('drop',c_,mn.round(2),mx.round(2)); continue
    good.append(q)
F2=F2[np.isin(lab,good)]
# light smoothing of the skin for clean reflections, features kept by normal weighting
N=np.array(trimesh.Trimesh(P2,F2,process=False).vertex_normals)
E=np.unique(np.sort(np.vstack([F2[:,[0,1]],F2[:,[1,2]],F2[:,[2,0]]]),axis=1),axis=0); nn=len(P2); nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-9)
for it in range(10):                      # edge-aware: only neighbours facing nearly the same way are averaged
    w=np.clip(((N[E[:,0]]*N[E[:,1]]).sum(1)-.97)/.03,0,1)
    W=coo_matrix((np.r_[w,w],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(nn,nn)).tocsr()
    for _ in range(5): N=nz(N+W@N)
# flat panels are truly flat: snap to the dominant directions
fa=np.bincount(F2.ravel(),np.repeat(trimesh.Trimesh(P2,F2,process=False).area_faces/3,3),nn); left=fa.copy(); dirs=[]
for _ in range(22):
    q=np.round(N*40).astype(int); h=(q+50)@[1,101,10201]; b=np.bincount(h,left); t=b.argmax(); sel=(h==t)&(left>0)
    dn=nz((N[sel]*fa[sel,None]).sum(0)[None])[0]
    for _ in range(3): c=N@dn>np.cos(np.radians(2)); dn=nz((N[c]*fa[c,None]).sum(0)[None])[0]
    ax=np.abs(dn).argmax()
    if abs(dn[ax])>.9985: dn=np.eye(3)[ax]*np.sign(dn[ax])
    c=N@dn>np.cos(np.radians(6)); A_=left[c].sum(); left[c]=0
    curved=abs(dn[1])<.05 and not (abs(dn)>.999).any()
    if A_<.02: break
    print('panel',dn.round(3),round(float(A_),3),'curved' if curved else ''); 
    if not curved: dirs.append(dn)
N0=N.copy()
for dn in dirs:
    c=N0@dn; t=np.clip((np.degrees(np.arccos(np.clip(c,-1,1)))-3)/2.5,0,1); s_=t<1; N[s_]=nz(dn*(1-t[s_])[:,None]+N0[s_]*t[s_][:,None])
wall=(abs(N[:,1])<.07)&(P2[:,1]>.7)&(P2[:,1]<1.2); N[wall,1]=0; N=nz(N)
P2.astype('f4').tofile('b_pos.bin');np.asarray(N,'f4').tofile('b_nor.bin');b2.astype('f4').tofile('b_br.bin');F2.astype('u4').tofile('b_idx.bin');print(len(P2),len(F2),'brass',b2.mean())
