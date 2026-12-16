import numpy as np,json
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
data=json.load(open("keys.json"))
d=np.array([s[0] for s in data['steps']])
allcars=[(np.array([s[1][i][0] for s in data['steps']]),Rotation.from_quat(np.array([s[1][i][1] for s in data['steps']])[:,[1,2,3,0]]).as_matrix()) for i in range(3)]
for j in range(2):
 p,F=allcars[j]; q,G=allcars[j+1]
 u=F[:,:,0]+G[:,:,0];u=u/np.linalg.norm(u,axis=1,keepdims=True)
 def proj(a):return np.einsum('ij,ij->i',a,u)
 a,b=proj(F[:,:,2]),proj(G[:,:,2])
 sep=proj(p-q)+[-.185,-2.36][j]*proj(F[:,:,0])-[2.36,2.08][j]*proj(G[:,:,0])+np.minimum(.8*a,[4.83,4.24][j]*a)-np.maximum(.8*b,[4.24,3.84][j]*b)-1.41*(abs(proj(F[:,:,1]))+abs(proj(G[:,:,1])))
 print("gap",j,np.round([sep.min(),sep.max(),d[sep.argmin()]],3))
f=open('scene.bin','rb')
for group in json.load(open('groups.json')):
 v,n=group['verts'],group['n']
 if group['name']=='云':break
 p=np.fromfile(f,'<f4',v*9).reshape(3,v,3)[0][:,[0,2,1]]*[1,-1,1]
 idx=np.fromfile(f,'<u4',n).reshape(-1,3)
 tri=p[idx]
 P=np.concatenate([p,tri.mean(1),(tri[:,1]+tri[:,2])/2,(tri[:,0]+tri[:,1])/2,(tri[:,0]+tri[:,2])/2])
 tree=cKDTree(P)
 for j,(trans,mat) in enumerate(allcars):
  reach=[3.25,0,-.36][j]
  outs=tree.query_ball_point(trans+reach*mat[:,:,0],[4.84,3.64,3.62][j],return_sorted=False) if 0 else tree.query_ball_point(trans+reach*mat[:,:,0]+2.41*mat[:,:,2],[4.44,3.67,3.65][j],return_sorted=False)
  hist=[]
  for k,ids in enumerate(outs):
   if not ids:continue
   L=(P[ids]-trans[k])@mat[k]
   x,y,h=L.T
   C=(abs(y)<1.5)&(h>.24)&(h<[4.91,4.28,3.93][j])&(x>[-.21,-2.37,-2.9][j])&(x<[6.29,2.37,2.095][j])
   if j==0:C&=((x<2.61)|(h<3.43)|((x>4.49)&(x<5.7)&(h<4.08)))
   if group["name"][:2] in ("01","02"):
    spans=[[(1.23,1.02),(3.57,1.02),(5.18,.445)],[(-1.606,.439),(1.606,.439)],[(-1.3545,.439),(1.3545,.439)]][j]
    C&=(h>.53)|np.any([(x-ax)**2+(h-r)**2<r*r for ax,r in spans],axis=0)
   if j==2:C&=((x>-2.1)|(h<1.93))
   if np.any(C):hist.append((d[k],L[C][0]))
  if hist:
   print(group['name'],j,len(hist),round(hist[0][0],2),round(hist[-1][0],2),np.round(hist[len(hist)//2][1],3))
