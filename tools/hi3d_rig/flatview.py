# 3/4 view, flat-shaded by face normal (and by vertex normal) of a given geometry json
import sys,json,numpy as np
from PIL import Image
d=json.load(open(sys.argv[1]));P=np.array(d['p']).reshape(-1,3);N=np.array(d['n']).reshape(-1,3);I=np.array(d['i']).reshape(-1,3)
ang=np.radians(float(sys.argv[2]));R=np.array([[np.cos(ang),0,-np.sin(ang)],[0,1,0],[np.sin(ang),0,np.cos(ang)]]);Q=P@R.T;NQ=N@R.T
h0,h1,v0,v1=-.09,.11,.78,.96;W=700;H=int(W*(v1-v0)/(h1-h0));zb=np.full((H,W),-9.);out=np.zeros((H,W,3));L=np.array([.4,.5,.75]);L/=np.linalg.norm(L)
for t in range(len(I)):
    a,b,c=I[t];p=Q[[a,b,c]]
    if p[:,1].max()<v0 or p[:,1].min()>v1:continue
    sx=(p[:,0]-h0)/(h1-h0)*W;sy=(v1-p[:,1])/(v1-v0)*H
    x0=int(max(0,np.floor(sx.min())));x1=int(min(W-1,np.ceil(sx.max())));y0=int(max(0,np.floor(sy.min())));y1=int(min(H-1,np.ceil(sy.max())))
    if x1<x0 or y1<y0:continue
    xs,ys=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);dd=(sy[1]-sy[2])*(sx[0]-sx[2])+(sx[2]-sx[1])*(sy[0]-sy[2])
    if abs(dd)<1e-9:continue
    w0=((sy[1]-sy[2])*(xs-sx[2])+(sx[2]-sx[1])*(ys-sy[2]))/dd;w1=((sy[2]-sy[0])*(xs-sx[2])+(sx[0]-sx[2])*(ys-sy[2]))/dd;w2=1-w0-w1
    m=(w0>=0)&(w1>=0)&(w2>=0);z=w0*p[0,2]+w1*p[1,2]+w2*p[2,2];sub=zb[y0:y1+1,x0:x1+1];m&=z>sub
    if not m.any():continue
    nv=w0[...,None]*NQ[a]+w1[...,None]*NQ[b]+w2[...,None]*NQ[c];nv/=np.linalg.norm(nv,axis=-1,keepdims=True)+1e-9
    sh=np.abs(nv@L)*.8+.2
    sub[m]=z[m];out[y0:y1+1,x0:x1+1][m]=sh[m][:,None]*np.array([235,215,205])
Image.fromarray(out.clip(0,255).astype(np.uint8)).save(sys.argv[3])
