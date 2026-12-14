import numpy as np,json
from scipy.spatial import cKDTree
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');I=np.load(SP+'triI.npy').reshape(-1,3);inv=np.load('inv.npy');IW=inv[I];T=len(I)
C=P[I].mean(1);n=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);ar=np.linalg.norm(n,axis=1)/2;nn=n/(2*ar[:,None]+1e-20)
def inside(p,t):
    a,b,c=P[I[t]];v0=b-a;v1=c-a;v2=p-a;d00=v0@v0;d01=v0@v1;d11=v1@v1;d20=v2@v0;d21=v2@v1;den=d00*d11-d01*d01
    if abs(den)<1e-16:return False
    v=(d11*d20-d01*d21)/den;w=(d00*d21-d01*d20)/den;return v>-.02 and w>-.02 and v+w<1.02
Tr=cKDTree(C);sel=np.where(C[:,1]>.5)[0];pairs=set()
for t in sel:
    for k in Tr.query_ball_point(C[t],.012):
        if k<=t or set(IW[k])&set(IW[t]):continue
        if abs(nn[k]@nn[t])<.75:continue
        # sample points of t projected onto k plane
        cnt=0
        for w in ((1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)):
            p=w[0]*P[I[t,0]]+w[1]*P[I[t,1]]+w[2]*P[I[t,2]];d=(p-C[k])@nn[k]
            if abs(d)<.0015 and inside(p-d*nn[k],k):cnt+=1
        if cnt>=2:pairs.add((t,k))
print('overlap pairs',len(pairs))
pr=np.array(sorted(pairs));np.save('zpairs.npy',pr)
ts=np.unique(pr.ravel());print('tris involved',len(ts));
h=np.histogram(C[ts][:,1],bins=np.arange(0,1.05,.1))[0];print(h)
