# 頭の中を埋める「頭のしん」：顔の面と髪の内側のあいだのすき間から、頭の中（裏側）が見えないようにする
import numpy as np,json
from PIL import Image
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');U=np.load(SP+'triUV.npy')
reg=np.array(Image.open('reg0.png'));cl=reg[...,0]>>5;bo=reg[...,0]&31;img=np.asarray(Image.open(SP+'tri_img1.jpg').convert('RGB')).astype(float)
fx=np.array(Image.open('/home/user/kuruma3d/mh/hi3d_fix.png').convert('RGBA')).astype(float);a=fx[...,3:]/255;img=img*(1-a)+fx[...,:3]*a
vu=np.clip((U*1024).astype(int),0,1023);vc=cl[vu[:,1],vu[:,0]];vb=bo[vu[:,1],vu[:,0]];col=img[vu[:,1],vu[:,0]]
c=np.array([-.012,.885,-.01])
hv=np.where(((vb==3)|(vb==2))&(P[:,1]>.77))[0];D=P[hv]-c;r=np.linalg.norm(D,axis=1);Dn=D/r[:,None]
NT,NP=28,48;th=np.linspace(0,np.pi,NT);ph=np.linspace(0,2*np.pi,NP,endpoint=False)
R=np.full((NT,NP),np.nan)
for i,t in enumerate(th):
    for j,p in enumerate(ph):
        d=np.array([np.sin(t)*np.sin(p),np.cos(t),np.sin(t)*np.cos(p)])
        m=(Dn@d)>np.cos(np.radians(7))
        if m.sum():R[i,j]=r[m].min()*.93-.003
# fill holes & smooth (min-filter to stay inside)
for it in range(40):
    for i in range(NT):
        for j in range(NP):
            if np.isnan(R[i,j]):
                nb=[R[k,l%NP] for k in (i-1,i,i+1) for l in (j-1,j,j+1) if 0<=k<NT and not np.isnan(R[k,l%NP])]
                if nb:R[i,j]=min(nb)
R=np.nan_to_num(R,nan=.05)
for it in range(3):
    S=R.copy()
    for i in range(1,NT-1):
        for j in range(NP):R[i,j]=min(S[i,j],(S[i-1,j]+S[i+1,j]+S[i,(j-1)%NP]+S[i,(j+1)%NP]+4*S[i,j])/8)
R[0,:]=R[1,:].mean();R[-1,:]=R[-2,:].mean()
# colors: nearest face/neck skin vertex color
sk=np.where((vc==1)&((vb==3)|(vb==2))&(P[:,1]>.77))[0]
from scipy.spatial import cKDTree
T=cKDTree(P[sk]);C=np.zeros((NT,NP,3))
for i,t in enumerate(th):
    for j,p in enumerate(ph):
        d=np.array([np.sin(t)*np.sin(p),np.cos(t),np.sin(t)*np.cos(p)]);q=c+d*R[i,j];dd,ii=T.query(q,k=6);w=1/(dd+.002);C[i,j]=(col[sk[ii]]*w[:,None]).sum(0)/w.sum()
r=json.load(open('hi3d_rig.json'));r['skull']={'c':c.tolist(),'nt':NT,'np':NP,'r':np.round(R,4).ravel().tolist(),'col':np.round(C).astype(int).ravel().tolist()}
json.dump(r,open('hi3d_rig.json','w'));print('R range',R.min().round(3),R.max().round(3))
