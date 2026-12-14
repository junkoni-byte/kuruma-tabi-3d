import sys;sys.path.insert(0,'.')
import numpy as np
from joints import J
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');I=np.load(SP+'triI.npy').reshape(-1,3);inv=np.load('inv.npy');lab=np.load('lab.npy')[inv]
NB=['hips','spine','neck','head','clL','shL','elL','wrL','clR','shR','elR','wrR','thL','knL','anL','thR','knR','anR']
rng=np.random.default_rng(0)
a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]];ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
n=400000;ti=rng.choice(len(I),n,p=ar/ar.sum());r1=np.sqrt(rng.random(n));r2=rng.random(n)
w=np.stack([1-r1,r1*(1-r2),r1*r2],1);S=(w[:,:,None]*P[I[ti]]).sum(1);SL=lab[I[ti]][np.arange(n),w.argmax(1)]
np.save('S.npy',S);np.save('SL.npy',SL);np.save('Sti.npy',ti);np.save('Sw.npy',w)
if __name__=='__main__':
  for a,b,names in [('shL','elL',['shL']),('elL','wrL',['elL']),('shR','elR',['shR']),('elR','wrR',['elR']),('thL','knL',['thL']),('thR','knR',['thR']),('knL','anL',['knL'])]:
    A=np.array(J[a]);B=np.array(J[b]);ax=B-A;L=np.linalg.norm(ax);ax/=L
    e1=np.cross(ax,[0,0,1]);e1/=np.linalg.norm(e1);e2=np.cross(ax,e1)
    m=np.isin(SL,[NB.index(x) for x in names]);Q=S[m]-A;t=Q@ax/L
    print(a,'n',m.sum(),'e1',e1.round(2),'e2',e2.round(2))
    for t0 in np.arange(0.0,1,0.1):
        s=(t>t0)&(t<t0+.1);q=Q[s];u=q@e1;v=q@e2;th=np.degrees(np.arctan2(v,u));h=np.histogram(th,bins=24,range=(-180,180))[0]
        rr=np.hypot(u,v)
        print('  t%.2f n%5d  wx %.3f wz %.3f r50 %.3f cov %s'%(t0,s.sum(),np.ptp(u) if len(u) else 0,np.ptp(v) if len(v) else 0,np.median(rr) if len(rr) else 0,''.join('#' if x>3 else '.' for x in h)))
