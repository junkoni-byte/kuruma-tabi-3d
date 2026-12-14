# テクスチャの全画素について「どの三角形の、立体のどこか」を正確に求める（小さな島も取りこぼさない）
import numpy as np
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');UV=np.load(SP+'triUV.npy');I=np.load(SP+'triI.npy').reshape(-1,3);R=1024
tid=-np.ones((R,R),np.int32);pos=np.zeros((R,R,3),np.float32);T=UV[I]*R
for ps in (0,1):
  for ti,t in enumerate(T):
    x0=int(max(0,np.floor(t[:,0].min()-1)));x1=int(min(R-1,np.ceil(t[:,0].max()+1)));y0=int(max(0,np.floor(t[:,1].min()-1)));y1=int(min(R-1,np.ceil(t[:,1].max()+1)))
    xs,ys=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
    a,b,c=t;d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(d)<1e-12:continue
    w0=((b[1]-c[1])*(xs-c[0])+(c[0]-b[0])*(ys-c[1]))/d;w1=((c[1]-a[1])*(xs-c[0])+(a[0]-c[0])*(ys-c[1]))/d;w2=1-w0-w1
    e=0 if ps==0 else 0.75/np.sqrt(abs(d))*2+0.02
    m=(w0>=-e)&(w1>=-e)&(w2>=-e)&(tid[y0:y1+1,x0:x1+1]<0)
    if not m.any():continue
    W=np.clip(np.stack([w0,w1,w2],-1),0,1);W/=W.sum(-1,keepdims=True);p=W@P[I[ti]]
    tid[y0:y1+1,x0:x1+1][m]=ti;pos[y0:y1+1,x0:x1+1][m]=p[m]
cov=tid>=0;np.save('cov.npy',cov);np.save('uvtid.npy',tid);np.save('uvpos.npy',pos);print('covered',cov.mean())
