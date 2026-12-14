import numpy as np,json,base64
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');I=np.load(SP+'triI.npy').reshape(-1,3)
r=json.load(open('hi3d_rig.json'));B=r['bones'];N=len(P)
b=np.frombuffer(base64.b64decode(r['skin']),np.uint8);SI=b[:N*4].reshape(N,4);SW=b[N*4:].reshape(N,4).astype(float)/255
Wf=np.zeros((N,len(B)))
for k in range(4):np.add.at(Wf,(np.arange(N),SI[:,k]),SW[:,k])
G={'elL':'aL','wrL':'aL','elR':'aR','wrR':'aR','thL':'lL','knL':'lL','anL':'lL','thR':'lR','knR':'lR','anR':'lR'}
grp=np.array([G.get(n,'c') for n in B]);gs=['c','aL','aR','lL','lR'];GW=np.stack([Wf[:,grp==g].sum(1) for g in gs],1)
d=np.zeros(len(I))
for a,c in((0,1),(1,2),(2,0)):d=np.maximum(d,np.abs(GW[I[:,a]]-GW[I[:,c]]).sum(1))
cy=P[I].mean(1)[:,1];gv=GW.argmax(1)[I]
def pair(x,y):return ((gv==x).any(1))&((gv==y).any(1))
legit=(pair(0,1)|pair(0,2))&(cy>0.62)|(pair(0,3)|pair(0,4))&(cy>0.42)
# 手・前腕と脚にまたがる三角形（手が太ももに触れてつながっている膜）は、ラベルで見て必ず切り離す
inv=np.load('inv.npy');lab=np.load('lab.npy')[inv];LG=np.array([{'elL':1,'wrL':1,'elR':2,'wrR':2,'thL':3,'knL':3,'thR':4,'knR':4,'hips':5}.get(n,0) for n in B])[lab][I]
arm=((LG==1)|(LG==2)).any(1);leg=((LG==3)|(LG==4)).any(1)|((LG==5).any(1)&(cy<0.56))
drop=np.where((d>1.2)&~legit)[0].astype(np.uint32);print('drop',len(drop));from collections import Counter;print(Counter([tuple(sorted(set(gs[x] for x in gv[t]))) for t in drop]))
r['drop']=base64.b64encode(drop.tobytes()).decode();json.dump(r,open('hi3d_rig.json','w'))
