import numpy as np,sys
from PIL import Image
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');UV=np.load(SP+'triUV.npy');I=np.load(SP+'triI.npy').reshape(-1,3)
def render(img,hax,vax,dax,dsign,h0,h1,v0,v1,W_=700,flip=False,ret=False):
    H_=int(W_*(v1-v0)/(h1-h0));zb=np.full((H_,W_),-9.0);out=np.zeros((H_,W_,3),np.uint8);tb=-np.ones((H_,W_),int)
    for t in range(len(I)):
        p=P[I[t]]
        if p[:,vax].max()<v0 or p[:,vax].min()>v1 or p[:,hax].max()<h0 or p[:,hax].min()>h1:continue
        uv=UV[I[t]];sx=(p[:,hax]-h0)/(h1-h0)*W_
        if flip:sx=W_-sx
        sy=(v1-p[:,vax])/(v1-v0)*H_
        a0=int(max(0,np.floor(sx.min())));a1=int(min(W_-1,np.ceil(sx.max())));b0=int(max(0,np.floor(sy.min())));b1=int(min(H_-1,np.ceil(sy.max())))
        if a1<a0 or b1<b0:continue
        xs,ys=np.meshgrid(np.arange(a0,a1+1)+.5,np.arange(b0,b1+1)+.5)
        d=(sy[1]-sy[2])*(sx[0]-sx[2])+(sx[2]-sx[1])*(sy[0]-sy[2])
        if abs(d)<1e-9:continue
        w0=((sy[1]-sy[2])*(xs-sx[2])+(sx[2]-sx[1])*(ys-sy[2]))/d;w1=((sy[2]-sy[0])*(xs-sx[2])+(sx[0]-sx[2])*(ys-sy[2]))/d;w2=1-w0-w1
        m=(w0>=0)&(w1>=0)&(w2>=0);z=(w0*p[0,dax]+w1*p[1,dax]+w2*p[2,dax])*dsign
        sub=zb[b0:b1+1,a0:a1+1];m&=z>sub
        if not m.any():continue
        u=w0*uv[0,0]+w1*uv[1,0]+w2*uv[2,0];v=w0*uv[0,1]+w1*uv[1,1]+w2*uv[2,1]
        c=img[np.clip((v*img.shape[0]).astype(int),0,img.shape[0]-1),np.clip((u*img.shape[1]).astype(int),0,img.shape[1]-1)]
        sub[m]=z[m];out[b0:b1+1,a0:a1+1][m]=c[m];tb[b0:b1+1,a0:a1+1][m]=t
    return (out,zb,tb) if ret else out
if __name__=='__main__':
    img=np.asarray(Image.open(SP+'tri_img1.jpg').convert('RGB'))
    reg=np.array(Image.open('/home/user/kuruma3d/mh/hi3d_reg.png'));cl=reg[...,0]>>5
    pal=np.array([[255,255,0],[230,190,160],[200,90,20],[60,60,60],[40,70,200],[0,220,255],[255,0,80]],np.uint8)[cl]
    a=render(img,2,1,0,1,-.08,.12,.78,.95);b=render(pal,2,1,0,1,-.08,.12,.78,.95)
    c=render(img,2,1,0,-1,-.08,.12,.78,.95,flip=True);d=render(pal,2,1,0,-1,-.08,.12,.78,.95,flip=True)
    Image.fromarray(np.hstack([a,b,c,d])).save('../ai/jaw_side.png')
