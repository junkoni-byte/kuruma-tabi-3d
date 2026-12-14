# あごの横〜耳の下：三角形ごとに「顔の肌」と「髪の色」が交互に貼られてギザギザに見える所を直す。
# 立体の位置で近くを調べ、肌に囲まれた髪色の画素は肌色に、髪に囲まれた肌色の画素は髪色に置きかえ、境目は少しぼかす。
import numpy as np
from scipy import ndimage
from PIL import Image
from scipy.spatial import cKDTree
SP='/tmp/claude-0/s/092045056986/scratchpad/'
img=np.asarray(Image.open(SP+'tri_img1.jpg').convert('RGB')).astype(float)
pos=np.load("uvpos.npy");cov=np.load("cov.npy")
reg=np.array(Image.open('/home/user/kuruma3d/mh/hi3d_reg0.png'));cl=reg[...,0]>>5;bo=reg[...,0]&31
x,y,z=pos[...,0],pos[...,1],pos[...,2];FF=np.load('face_frame.npy');fa=(x-FF[0])*FF[2]+(y-FF[1])*FF[3];fb=(x-FF[0])*FF[4]+(y-FF[1])*FF[5]
src=cov&(y>.76)&(y<.97)&(z>-.06)&np.isin(cl,[1,2])
zone=src&(y>.79)&(y<.95)&(z>-.03)&(z<.075)&(np.abs(fa)>.026)&(np.abs(fa)<.085)&(fb<.02)&~((np.abs(fb)<.013)&(np.abs(fa)<.046))
ps=pos[src];cs=img[src];ks=cl[src];T=cKDTree(ps);pz=pos[zone];kz=cl[zone]
IMZ=img[zone];nb=T.query_ball_point(pz,.013);newc=np.zeros((len(pz),3));newk=kz.copy()
for i,l in enumerate(nb):
    l=np.array(l);d2=((ps[l]-pz[i])**2).sum(1);w=np.exp(-d2/(2*.0055**2));sk=ks[l]==1;fs=(w*sk).sum()/w.sum()
    k=1 if fs>0.5 else 2;newk[i]=k;sel=ks[l]==k;w2=np.exp(-d2/(2*.0035**2))*sel
    if w2.sum()<1e-9:w2=w*sel
    mean=(cs[l]*w2[:,None]).sum(0)/w2.sum()
    if k==1:
        w3=np.exp(-d2/(2*.006**2))*sel;mean=(cs[l]*w3[:,None]).sum(0)/w3.sum()   # 肌どうし（明るい顔と、あご下の影）の境目は広めにぼかして、三角形の形が出ないようにする
        newc[i]=mean
    else:newc[i]=mean if k!=kz[i] else IMZ[i]
zi=np.where(zone);out=img.copy();out[zi]=newc
rgba=np.zeros(img.shape[:2]+(4,),np.uint8);rgba[...,:3]=np.clip(out,0,255);rgba[...,3]=zone*255
Image.fromarray(rgba).save('/home/user/kuruma3d/mh/hi3d_fix.png',optimize=True)
fc=np.zeros(cl.shape,np.uint8);fc[zi]=newk;np.save('fixcls.npy',fc)
print('zone texels',zone.sum(),'class changed',(newk!=kz).sum())

# あごのふち：顔の面が首の面に食いこんでギザギザに見える所は、顔側の色を首の色へなだらかに近づけて目立たなくする
neck=cov&(cl==1)&(y>.79)&(y<.845)&(np.abs(x+.012)<.04)&(z>-.03)&(z<.045)
tg=cov&(cl==1)&~neck&(y>.80)&(y<.90)&(z<.072)&(z>-.04)&~((np.abs(fb)<.013)&(np.abs(fa)<.046))&~((np.abs(fa)<.02)&(fb>-.045)&(z>.055))
TN=cKDTree(pos[neck]);cn=out[neck];pt=pos[tg];d,_=TN.query(pt);sel=d<.009
ti=np.where(tg);idx=np.where(sel)[0];nbn=TN.query_ball_point(pt[idx],.014);o2=out.copy()
for i,l in zip(idx,nbn):
    l=np.array(l);w=np.exp(-((pos[neck][l]-pt[i])**2).sum(1)/(2*.006**2));m=(cn[l]*w[:,None]).sum(0)/w.sum();k=(1-d[i]/.009)**.6
    o2[ti[0][i],ti[1][i]]=out[ti[0][i],ti[1][i]]*(1-k)+m*k
al=zone.copy();al[ti[0][idx],ti[1][idx]]=True
rgba=np.zeros(img.shape[:2]+(4,),np.uint8);rgba[...,:3]=np.clip(o2,0,255);rgba[...,3]=al*255
Image.fromarray(rgba).save('/home/user/kuruma3d/mh/hi3d_fix.png',optimize=True);print('jaw rim texels',len(idx))

# 脚の肌：三角形ごとに色味がばらついて、面が1枚だけ白っぽく浮いて見える所がある。立体の位置で近くの色とならして、色むらをなくす
legs=cov&(cl==1)&np.isin(bo,[0,12,13,15,16])&(y<.56)
pl=pos[legs];cl_=o2[legs];TL=cKDTree(pl);nbl=TL.query_ball_point(pl,.02);res=np.zeros_like(cl_)
for i,l in enumerate(nbl):
    l=np.array(l);w=np.exp(-((pl[l]-pl[i])**2).sum(1)/(2*.009**2));res[i]=(cl_[l]*w[:,None]).sum(0)/w.sum()
li=np.where(legs);o2[li]=cl_*.25+res*.75;al[li]=True
rgba=np.zeros(img.shape[:2]+(4,),np.uint8);rgba[...,:3]=np.clip(o2,0,255);rgba[...,3]=al*255
Image.fromarray(rgba).save('/home/user/kuruma3d/mh/hi3d_fix.png',optimize=True);print('leg texels',legs.sum())

# 顔の肌（左右の頬・あご・額）：三角形ごとの色むら（明るい面・暗い面のまだら）を、立体の位置でぼかしてなめらかにする。目・眉・鼻・口はそのまま
fs=cov&(cl==1)&np.isin(bo,[2,3])&(y>.80)&(y<.95)&(z>-.01)
feat=((np.abs(fa)>.0)&((((np.abs(fa)-.025)/.022)**2+(fb/.016)**2)<1))|((np.abs(fa)<.012)&(fb<-.002)&(fb>-.034))|((np.abs(fa)<.022)&(fb<-.026)&(fb>-.048))|((fb>.012)&(fb<.035)&(np.abs(fa)>.008)&(np.abs(fa)<.05))
fs&=~feat
pf=pos[fs];cf=o2[fs];TF=cKDTree(pf);nbf=TF.query_ball_point(pf,.009);rf=np.zeros_like(cf)
for i,l in enumerate(nbf):
    l=np.array(l);w=np.exp(-((pf[l]-pf[i])**2).sum(1)/(2*.0035**2));rf[i]=(cf[l]*w[:,None]).sum(0)/w.sum()
fi=np.where(fs);o2[fi]=cf*.15+rf*.85;al[fi]=True
rgba=np.zeros(img.shape[:2]+(4,),np.uint8);rgba[...,:3]=np.clip(o2,0,255);rgba[...,3]=al*255
Image.fromarray(rgba).save('/home/user/kuruma3d/mh/hi3d_fix.png',optimize=True);print('face texels',fs.sum())

# 顔のふちのすぐ後ろに見える髪の内側の面（顔のほうを向いた面）は、影になった濃い髪の色にする（すき間から明るいピンクの面が見えないように）
ih=np.load('innerhair.npy');tid=np.load('uvtid.npy')
mm=cov&(tid>=0)&ih[np.clip(tid,0,len(ih)-1)];mm=ndimage.binary_dilation(mm,iterations=1)&cov&(cl==2)
o2[mm]=o2[mm]*.32+np.array([34,18,12])*.68;al[mm]=True
rgba=np.zeros(img.shape[:2]+(4,),np.uint8);rgba[...,:3]=np.clip(o2,0,255);rgba[...,3]=al*255
Image.fromarray(rgba).save('/home/user/kuruma3d/mh/hi3d_fix.png',optimize=True);print('inner hair texels',mm.sum())
