import numpy as np,json,base64
from PIL import Image
from scipy import ndimage
import matplotlib.colors as mc
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');UV=np.load(SP+'triUV.npy');I=np.load(SP+'triI.npy').reshape(-1,3)
pos=np.load('uvpos.npy');tid=np.load('uvtid.npy');R=1024
hair=np.load('hair.npy')[np.load('inv.npy')]
# splat tiny triangles (vertex & centroid)
for t,(a,b,c) in enumerate(I):
    for w in ((1,0,0),(0,1,0),(0,0,1),(1/3,1/3,1/3)):
        uv=w[0]*UV[a]+w[1]*UV[b]+w[2]*UV[c];x=min(R-1,int(uv[0]*R));y=min(R-1,int(uv[1]*R))
        if tid[y,x]<0:tid[y,x]=t;pos[y,x]=w[0]*P[a]+w[1]*P[b]+w[2]*P[c]
cov=tid>=0
_,(iy,ix)=ndimage.distance_transform_edt(~cov,return_indices=True)
tid=tid[iy,ix];pos=pos[iy,ix]
img=np.asarray(Image.open(SP+'tri_img1.jpg').convert('RGB')).astype(float)/255
hsv=mc.rgb_to_hsv(img);H,S,V=hsv[...,0],hsv[...,1],hsv[...,2]
x,y,z=pos[...,0],pos[...,1],pos[...,2]
htri=hair[I].any(1)[tid]
cls=np.zeros((R,R),np.uint8)
skin=(H<0.12)|(H>0.95)
cls[skin&(S<0.65)&(V>0.3)]=1
hairc=((H<0.12)|(H>0.97))&(((S-0.6*V)>0.15)|(S>0.52))&(y>0.5)&((V>0.1)|htri)
cls[htri&~hairc&(y>0.62)&((S-0.6*V)>0.05)]=2
cls[hairc]=2
top=(y>0.655)&(y<0.845)&(np.abs(x)<0.115)&(V<0.33)&~htri&~((y>0.80)&(np.abs(x)<0.03)&(z>0.0))
cls[top]=3
sh=(y>0.45)&(y<0.65)&(((H>0.5)&(H<0.72)&(S>0.15))|((V<0.3)&(S<0.5)))
cls[sh&~htri]=4
iris=(y>0.86)&(z>0.04)&(H>0.42)&(H<0.72)&(S>0.25)&(np.abs(x)<0.07)
cls[iris]=5
lip=(y>0.84)&(y<0.91)&(np.abs(x+0.012)<0.03)&(z>0.04)&((H<0.04)|(H>0.9))&(S>0.3)&(V>0.35)&~htri
cls[lip]=6
Image.fromarray(cls).save('hi3d_mask.png',optimize=True)
for k,n in enumerate(['bg','skin','hair','top','shorts','iris','lip']):
    m=cls==k;print(n,m.sum(),img[m].mean(0).round(3) if m.sum() else '')
def ctr(m):return pos[m].mean(0).round(4)
for s in (1,-1):print('eye',s,ctr(iris&(np.sign(x+0.014)==s)),(iris&(np.sign(x+0.014)==s)).sum())
print('lip',ctr(lip))
np.save('uvpos_f.npy',pos)
vis=(np.array([[0,0,0],[230,190,160],[200,90,20],[60,60,60],[40,70,200],[0,220,255],[255,0,80]])[cls]).astype(np.uint8)
Image.fromarray(np.hstack([(img*255).astype(np.uint8),vis])).resize((1600,800)).save('maskvis.png')
