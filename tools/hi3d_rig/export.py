import sys;sys.path.insert(0,'.')
import numpy as np,json
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage
import ortho
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=ortho.P;img=np.asarray(Image.open(SP+'tri_img1.jpg').convert('RGB'))
r=json.load(open('hi3d_rig.json'))
# ---- face frame (measured from the front view) ----
EL=np.array([.012,.889]);ER=np.array([-.038,.8805]);M=(EL+ER)/2;Rv=(EL-ER);Rv/=np.linalg.norm(Rv);Uv=np.array([-Rv[1],Rv[0]])
out,zb,tb=ortho.render(img,0,1,2,1,-.11,.09,.80,.99,W_=800,ret=True);H_=out.shape[0]
def zat(x,y):
    px=int(np.clip((x+.11)/.2*800,0,799));py=int(np.clip((.99-y)/.19*H_,0,H_-1));return float(zb[py,px])
def cat(x,y):
    px=int(np.clip((x+.11)/.2*800,0,799));py=int(np.clip((.99-y)/.19*H_,0,H_-1));return out[max(0,py-2):py+3,max(0,px-2):px+3].reshape(-1,3).mean(0)
eyes=[];lids=[];hw,hh,nx,ny=.0145,.0085,9,6
for E in (EL,ER):
    ez=zat(*E);eyes.append([float(E[0]),float(E[1]),ez]);V=[]
    for j in range(ny):
        for i in range(nx):
            a=-hw+2*hw*i/(nx-1);b=hh-2*hh*j/(ny-1);q=E+a*Rv+b*Uv
            zs=[zat(*(q+d)) for d in ([0,0],[.002,0],[-.002,0],[0,.002],[0,-.002])];z=float(np.median([v for v in zs if v>-1] or [ez]))
            V.append([float(q[0]),float(q[1]),z+.0016])
    Vn=np.array(V).reshape(ny,nx,3)
    for _ in range(2):Vn[...,2]=ndimage.uniform_filter(Vn[...,2],3,mode='nearest')
    top=E+(hh+.0035)*Uv;col=np.mean([cat(*(top+a*Rv)) for a in (-.008,-.004,0,.004,.008)],0)
    lids.append({'v':np.round(Vn.reshape(-1,3),5).tolist(),'nx':nx,'ny':ny,'col':[209,169,150]})
r['face']={'M':[float(M[0]),float(M[1]),zat(*M)],'R':[float(Rv[0]),float(Rv[1])],'U':[float(Uv[0]),float(Uv[1])]};r['eyes']=eyes;r['lids']=lids
print('face',r['face'],'eyes',eyes,[l['col'] for l in lids])
# ---- feet bounds ----
feet={}
for s,n in ((1,'L'),(-1,'R')):
    q=P[(P[:,1]<.045)&(np.sign(P[:,0])==s)];feet[n]=[float(q[:,0].min()),float(q[:,0].max()),float(q[:,2].min()),float(q[:,2].max())]
r['feet']=feet;print('feet',feet)
# ---- skirt profile ----
S=np.load('S.npy');SL=np.load('SL.npy');NB=r['bones'];ok=np.isin(SL,[NB.index(n) for n in ['hips','spine','thL','thR','knL','knR']])
c0=np.array([.003,.012]);NA=40;ys=np.round(np.arange(.63,.115,-.01),3);prof=[]
for y in ys:
    m=ok&(np.abs(S[:,1]-y)<.006);q=S[m][:,[0,2]]-c0;th=np.arctan2(q[:,0],q[:,1]);rr=np.hypot(q[:,0],q[:,1]);b=((th+np.pi)/(2*np.pi)*NA).astype(int)%NA
    rb=np.zeros(NA)
    for k in range(NA):
        v=rr[b==k];rb[k]=v.max() if len(v) else np.nan
    idx=np.arange(NA);g=~np.isnan(rb);rb=np.interp(idx,np.r_[idx[g]-NA,idx[g],idx[g]+NA],np.r_[rb[g],rb[g],rb[g]])
    prof.append(rb)
prof=np.array(prof)
prof=ndimage.uniform_filter1d(prof,3,axis=1,mode='wrap')
dr=prof.copy()
for i in range(1,len(ys)):dr[i]=np.maximum(prof[i],dr[i-1])   # 布は上の広い所から下へ垂れる
dr=ndimage.uniform_filter1d(dr,5,axis=1,mode='wrap')
r['skirt']={'c':c0.tolist(),'ys':ys.tolist(),'r':np.round(dr,4).tolist(),'body':np.round(prof,4).tolist()}
print('skirt waist r',dr[0].min().round(3),dr[0].max().round(3),'hip',dr[12].min().round(3),dr[12].max().round(3))
r['flip']=[int(t) for t in np.where(np.load('flip.npy'))[0]]
r['zrm']=[int(t) for t in np.load('zrm.npy')]   # 重なって画面でちらつく（ギザギザに見える）面   # 表裏が逆になっている三角形（向きを直す）
r['hflat']=np.load('hflat.npy').tolist() if __import__('os').path.exists('hflat.npy') else []   # 顔にぴったり重なる髪の内側の面（顔のふちから見えて、すき間のように見える）
json.dump(r,open('hi3d_rig.json','w'))
np.save('face_frame.npy',np.r_[M,Rv,Uv])
