import numpy as np,json,base64
from scipy.sparse import coo_matrix,diags
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');I=np.load(SP+'triI.npy').reshape(-1,3);inv=np.load('inv.npy')
r=json.load(open('hi3d_rig.json'));B=r['bones'];N=len(P);M=inv.max()+1
b=np.frombuffer(base64.b64decode(r['skin']),np.uint8);SI=b[:N*4].reshape(N,4);SW=b[N*4:].reshape(N,4).astype(float)/255
Wf=np.zeros((N,len(B)))
for k in range(4):np.add.at(Wf,(np.arange(N),SI[:,k]),SW[:,k])
W=np.zeros((M,len(B)));cnt=np.bincount(inv,minlength=M);np.add.at(W,inv,Wf);W/=cnt[:,None]
G={'shL':1,'elL':1,'wrL':1,'shR':2,'elR':2,'wrR':2}
grp=np.array([G.get(n,0) for n in B])
IW=inv[I];e=np.vstack([IW[:,[0,1]],IW[:,[1,2]],IW[:,[2,0]]]);e=e[e[:,0]!=e[:,1]]
A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(M,M)).tocsr();A.data[:]=1
Dinv=diags(1/np.maximum(A.sum(1).A1,1))
u=np.unique(np.round(P,6),axis=0)
# band: arm-core contact below the shoulder top, 3 rings around group boundary
GW=np.stack([W[:,grp==g].sum(1) for g in range(3)],1);dg=GW.argmax(1)
bd=np.zeros(M,bool)
for a,c in e:
    if dg[a]!=dg[c] and {dg[a],dg[c]} in ({0,1},{0,2}):bd[a]=bd[c]=True
bd&=(u[:,1]<0.77)&(u[:,1]>0.5)
band=bd.copy()
for _ in range(3):band=band|((A@band.astype(float))>0)
print('band',band.sum())
for it in range(12):
    W2=Dinv@(A@W);W[band]=0.5*W[band]+0.5*W2[band]
W/=W.sum(1,keepdims=True)
Wv=W[inv]
idx=np.argsort(-Wv,1)[:,:4];ww=np.take_along_axis(Wv,idx,1);ww/=ww.sum(1,keepdims=True)
q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1)
r['skin']=base64.b64encode(np.concatenate([idx.astype(np.uint8).ravel(),q.astype(np.uint8).ravel()]).tobytes()).decode()
for k in ('cutT','capC','capT','dupT','dupV','dupS'):r.pop(k,None)
json.dump(r,open('hi3d_rig.json','w'))
