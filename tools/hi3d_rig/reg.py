import sys;sys.path.insert(0,'.')
import numpy as np,json,base64
from PIL import Image
from scipy import ndimage
from joints import J
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');I=np.load(SP+'triI.npy').reshape(-1,3)
r=json.load(open('hi3d_rig.json'));n=r['n'];b=np.frombuffer(base64.b64decode(r['skin']),np.uint8);SI=b[:n*4].reshape(-1,4);SW=b[n*4:].reshape(-1,4)
dom=SI[np.arange(n),SW.argmax(1)]
pos=np.load('uvpos_f.npy');tid=np.load('uvtid.npy');cls=np.array(Image.open('hi3d_mask.png'))
# tid fill
cov=tid>=0;COV=cov.copy();_,(iy,ix)=ndimage.distance_transform_edt(~cov,return_indices=True);tid=tid[iy,ix]
bgm=cls==0;_,(iy,ix)=ndimage.distance_transform_edt(bgm,return_indices=True);cls=cls[iy,ix]
V=I[tid]  # R,R,3
d=np.linalg.norm(P[V]-pos[...,None,:],axis=-1);near=np.take_along_axis(V,d.argmin(-1)[...,None],-1)[...,0]
bone=dom[near]
NB=r['bones']
SEG={'hips':('hips',(0,.46,0)),'spine':('spine','neck'),'neck':('neck','head'),'head':('head','top'),
 'clL':('clL','shL'),'shL':('shL','elL'),'elL':('elL','wrL'),'wrL':('wrL','tipL'),
 'clR':('clR','shR'),'shR':('shR','elR'),'elR':('elR','wrR'),'wrR':('wrR','tipR'),
 'thL':('thL','knL'),'knL':('knL','anL'),'anL':('anL','toeL'),'thR':('thR','knR'),'knR':('knR','anR'),'anR':('anR','toeR')}
pt=lambda x:np.array(J[x] if isinstance(x,str) else x,float)
t=np.zeros(bone.shape)
for k,nm in enumerate(NB):
    m=bone==k;a=pt(SEG[nm][0]);bb=pt(SEG[nm][1]);ab=bb-a
    t[m]=np.clip(((pos[m]-a)@ab)/(ab@ab),0,1)
import matplotlib.colors as mc
img=np.asarray(Image.open(SP+'tri_img1.jpg').convert('RGB')).astype(float)/255;hsv=mc.rgb_to_hsv(img)
E=np.array([[.0089,.8886,.0744],[-.0369,.8789,.0745]]);de=np.min([np.linalg.norm(pos-e,axis=-1) for e in E],axis=0)
o5=cls==5;cls[o5&(hsv[...,1]>.4)]=2;cls[o5&(hsv[...,1]<=.4)]=1
cls[(de<.021)&(hsv[...,0]>.42)&(hsv[...,0]<.75)&(hsv[...,1]>.25)]=5
print('iris',(cls==5).sum())
# 唇は口のまわりだけ（顔の正中線を基準にした位置で決める）
FF=np.load('face_frame.npy');fa=(pos[...,0]-FF[0])*FF[2]+(pos[...,1]-FF[1])*FF[3];fb=(pos[...,0]-FF[0])*FF[4]+(pos[...,1]-FF[1])*FF[5]
mouth=(np.abs(fa)<.016)&(fb>-.045)&(fb<-.026)&(pos[...,2]>.055)
cls[(cls==6)&~mouth]=1
lipc=((fa/.0105)**2+((fb+.0348)/.0036)**2<1)&(pos[...,2]>.055)&np.isin(cls,[1,6]);cls[(cls==6)]=1;cls[lipc]=6;print('lip',(cls==6).sum())
# 頭のてっぺん・後頭部に「肌」と判定された点は髪（顔や首の肌は前側・低い所だけ）
yy=pos[...,1];zz=pos[...,2];xx=pos[...,0]
face=(zz>0.035)&(yy<0.945)&(np.abs(xx+0.014)<0.065)
st=np.isin(bone,[2,3])&np.isin(cls,[0,1])&~face&(yy>0.86)
print('to hair',st.sum());cls[st]=2
cf=(cls==2)&(zz>0)&(np.abs(xx+0.012)<0.092)&(yy>0.69)&(yy<0.80);print('chest top',cf.sum());cls[cf]=3
st2=(cls==1)&(hsv[...,1]>.5)&(hsv[...,2]<.75)&(yy>.6)&~face;print('strands',st2.sum());cls[st2]=2
hd=np.isin(bone,[2,3])&np.isin(cls,[3,4]);cls[hd&(hsv[...,1]>.4)]=2;cls[hd&(hsv[...,1]<=.4)]=1
import os
if os.path.exists('fixcls.npy') and not os.environ.get('REG0'):
    fc=np.load('fixcls.npy');cls[(fc>0)&np.isin(cls,[1,2])]=fc[(fc>0)&np.isin(cls,[1,2])]
reg=np.zeros(cls.shape+(3,),np.uint8);reg[...,0]=cls*32+bone;reg[...,1]=np.round(t*255);reg[...,2]=np.clip(np.round(pos[...,1]*255),0,255)
Image.fromarray(reg).save('/home/user/kuruma3d/mh/hi3d_reg.png' if not os.environ.get('REG0') else '/home/user/kuruma3d/mh/hi3d_reg0.png',optimize=True)
pq=np.zeros_like(reg);pq[...,0]=np.clip(np.round((pos[...,0]+.3)/.6*255),0,255);pq[...,1]=np.clip(np.round((pos[...,2]+.3)/.6*255),0,255);pq[...,2]=np.load('cov.npy')*255
Image.fromarray(pq).save('/home/user/kuruma3d/mh/hi3d_pos.png',optimize=True)
print(np.bincount(bone.ravel(),minlength=18))
