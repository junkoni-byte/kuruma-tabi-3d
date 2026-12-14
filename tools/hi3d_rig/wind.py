import numpy as np,collections
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');I=np.load(SP+'triI.npy').reshape(-1,3);inv=np.load('inv.npy');IW=inv[I];T=len(I)
em=collections.defaultdict(list)
for t,(a,b,c) in enumerate(IW):
    for u,v in ((a,b),(b,c),(c,a)):em[(min(u,v),max(u,v))].append((t,u<v))
adj=collections.defaultdict(list)
for k,l in em.items():
    if len(l)==2:
        (t1,d1),(t2,d2)=l
        if d1!=d2:adj[t1].append(t2);adj[t2].append(t1)
reg=-np.ones(T,int);nr=0
for s in range(T):
    if reg[s]>=0:continue
    reg[s]=nr;st=[s]
    while st:
        t=st.pop()
        for t2 in adj[t]:
            if reg[t2]<0:reg[t2]=nr;st.append(t2)
    nr+=1
A=P[I[:,0]];B=P[I[:,1]];C=P[I[:,2]];E1=B-A;E2=C-A;Nf=np.cross(E1,E2);ar=np.linalg.norm(Nf,axis=1);Nn=Nf/(ar[:,None]+1e-20);Cn=(A+B+C)/3
out=np.zeros(T,bool)
for s in range(0,T,400):
    O=Cn[s:s+400]+Nn[s:s+400]*1e-5;D=Nn[s:s+400]            # rays (n,3)
    h=np.cross(D[:,None,:],E2[None]);a=(E1[None]*h).sum(-1);ok=np.abs(a)>1e-14;f=1/np.where(ok,a,1)
    sv=O[:,None,:]-A[None];u=f*(sv*h).sum(-1);q=np.cross(sv,E1[None]);v=f*(D[:,None,:]*q).sum(-1);tt=f*(E2[None]*q).sum(-1)
    hit=ok&(u>=0)&(v>=0)&(u+v<=1)&(tt>1e-7)
    out[s:s+400]=hit.sum(1)%2==0
print('regions',nr,'outward frac',out.mean())
flip=np.zeros(T,bool)
for r in range(nr):
    m=reg==r;w=ar[m];fo=(w*out[m]).sum()/w.sum()
    if fo<0.5:flip[m]=True
print('flip',flip.sum(),'big regions',sorted(np.bincount(reg))[-6:])
np.save('flip.npy',flip)
# check remaining inconsistency
IW2=IW.copy();IW2[flip]=IW2[flip][:,[0,2,1]];dc=collections.Counter()
for a,b,c in IW2:
    for u_,v_ in ((a,b),(b,c),(c,a)):dc[(u_,v_)]+=1
print('dir edges dup',sum(1 for v in dc.values() if v>1))
