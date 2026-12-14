import sys,json,base64;sys.path.insert(0,'.')
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from joints import J
SP='/tmp/claude-0/s/092045056986/scratchpad/'
P=np.load(SP+'triP.npy');I=np.load(SP+'triI.npy').reshape(-1,3);hsv=np.load('vhsv.npy');N=len(P)
u,inv=np.unique(np.round(P,6),axis=0,return_inverse=True);inv=inv.ravel();M=len(u)
# bones: name -> (start,end)  ; parent relations for blending
SEG={'hips':('hips',(0,.46,0)),'spine':('spine','neck'),'neck':('neck','head'),'head':('head','top'),
 'clL':('clL','shL'),'shL':('shL','elL'),'elL':('elL','wrL'),'wrL':('wrL','tipL'),
 'clR':('clR','shR'),'shR':('shR','elR'),'elR':('elR','wrR'),'wrR':('wrR','tipR'),
 'thL':('thL','knL'),'knL':('knL','anL'),'anL':('anL','toeL'),'thR':('thR','knR'),'knR':('knR','anR'),'anR':('anR','toeR')}
PAR={'spine':'hips','neck':'spine','head':'neck','clL':'spine','shL':'clL','elL':'shL','wrL':'elL','clR':'spine','shR':'clR','elR':'shR','wrR':'elR','thL':'hips','knL':'thL','anL':'knL','thR':'hips','knR':'thR','anR':'knR'}
NB=list(SEG);bi={n:i for i,n in enumerate(NB)}
def pt(x):return np.array(J[x] if isinstance(x,str) else x,float)
A=np.array([pt(SEG[n][0]) for n in NB]);B=np.array([pt(SEG[n][1]) for n in NB])
def segd(X):
    D=np.zeros((len(X),len(NB)));T=np.zeros_like(D)
    for k in range(len(NB)):
        ab=B[k]-A[k];t=np.clip(((X-A[k])@ab)/(ab@ab),0,1);D[:,k]=np.linalg.norm(X-(A[k]+t[:,None]*ab),axis=1);T[:,k]=t
    return D,T
D,T=segd(u)
RAD={'hips':.075,'spine':.075,'neck':.025,'head':.07,'clL':.03,'clR':.03,'shL':.024,'shR':.024,'elL':.019,'elR':.019,'wrL':.018,'wrR':.018,'thL':.05,'thR':.05,'knL':.032,'knR':.032,'anL':.025,'anR':.025}
DE=D-np.array([RAD[n] for n in NB])[None,:]
near=DE.argmin(1)
srt=np.sort(DE,1);seed=(srt[:,1]-srt[:,0])>0.014
print('seeds',seed.sum(),np.bincount(near[seed],minlength=len(NB)))
e=np.vstack([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);e=inv[e];e=e[e[:,0]!=e[:,1]]
L=np.linalg.norm(u[e[:,0]]-u[e[:,1]],axis=1)
G=coo_matrix((np.r_[L,L],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(M,M)).tocsr()
si=np.where(seed)[0]
dist,pred,src=dijkstra(G,indices=si,min_only=True,return_predecessors=True)
lab=near[src];lab[seed]=near[seed]
IW=inv[I];fn=np.cross(u[IW[:,1]]-u[IW[:,0]],u[IW[:,2]]-u[IW[:,0]]);VN=np.zeros((M,3))
for k in range(3):np.add.at(VN,IW[:,k],fn)
VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-12
CHAIN={'L':['shL','elL','wrL','clL'],'R':['shR','elR','wrR','clR'],'l':['thL','knL','anL'],'r':['thR','knR','anR']}
fl=0
for v in range(M):
    l=NB[lab[v]];g=[c for c in CHAIN.values() if l in c]
    if not g:continue
    k=lab[v];ab=B[k]-A[k];t=np.clip((u[v]-A[k])@ab/(ab@ab),0,1);r=u[v]-(A[k]+t*ab);r/=np.linalg.norm(r)+1e-9
    if VN[v]@r< -0.25:
        de=DE[v].copy();de[[bi[c] for c in g[0]]]=9;lab[v]=de.argmin();fl+=1
print('flipped',fl)
dl=DE[np.arange(M),lab];bad=(dl>0.012)&(dl>DE.min(1)+0.012);print('relabel',bad.sum());lab[bad]=near[bad]
# arm cylinder: vertices clearly inside an arm's tube belong to that arm (unless the surface faces the arm axis = contact)
forced=0
for S in 'LR':
    for n,rr in (('sh'+S,.034),('el'+S,.027),('wr'+S,.03)):
        k=bi[n];ab=B[k]-A[k];t=((u-A[k])@ab)/(ab@ab);tc=np.clip(t,0,1);rv=u-(A[k]+tc[:,None]*ab);rd=np.linalg.norm(rv,axis=1)
        face=(VN*rv).sum(1)/(rd+1e-9)
        m=(rd<rr)&(t>(0.12 if n.startswith('sh') else -0.05))&(t<1.05)&(face>-0.1)&(lab!=k)
        m&=~np.isin(lab,[bi[x] for x in ('sh'+S,'el'+S,'wr'+S)])
        lab[m]=k;forced+=m.sum()
print('forced arm',forced)
# shorts (blue) never on the arm bones
bh=np.zeros(M);np.add.at(bh,inv,((hsv[:,0]>0.5)&(hsv[:,0]<0.7)&(hsv[:,1]>0.2)).astype(float));cn=np.bincount(inv,minlength=M)
blue=bh/cn>0.5;ARMB=[bi[n] for n in ['shL','elL','wrL','shR','elR','wrR']]
for v in np.where(blue&np.isin(lab,ARMB))[0]:
    de=DE[v].copy();de[ARMB]=9;lab[v]=de.argmin()
print('blue fixed',(blue&np.isin(lab,ARMB)).sum())
# weights among label + parent + children, by euclid distance power
CH={n:[c for c,p in PAR.items() if p==n] for n in NB}
W=np.zeros((M,len(NB)))
for v in range(M):
    l=NB[lab[v]];cand=[l]+([PAR[l]] if l in PAR else [])+CH[l]
    ks=[bi[c] for c in cand];d=np.maximum(D[v,ks],1e-3)
    w=(D[v,bi[l]]/d)**5  # label bone gets 1
    W[v,ks]=w
W/=W.sum(1,keepdims=True)
# hair override (per original vertex, using color), mapped back
hs=np.zeros(M);cnt=np.zeros(M)
hair_o=(hsv[:,1]>0.42)&(hsv[:,0]<0.11)&(hsv[:,2]<0.9)&(P[:,1]>0.62)
np.add.at(hs,inv,hair_o.astype(float));np.add.at(cnt,inv,1);hair=(hs/cnt)>0.5
# keep face/neck skin: hair only if not near arms label (strands touching arms still head)
y=u[:,1]
wh=np.clip((y-0.64)/0.2,0,1)**0.7
# dilate hair 2 rings into dark/non-skin neighbours (crevices), and all above chin
vs=np.zeros(M);vv=np.zeros(M);np.add.at(vs,inv,hsv[:,1]);np.add.at(vv,inv,hsv[:,2]);vs/=cnt;vv/=cnt
for _ in range(2):
    nb=np.zeros(M,bool);m=hair[e[:,0]];nb[e[m,1]]=True;m=hair[e[:,1]];nb[e[m,0]]=True
    hair|=nb&(y>0.62)&((vv<0.45)|(vs>0.42))
hair|=(y>0.86)
hair&=~np.isin(lab,ARMB)
# 胸の前の服（黒い服は髪と色が近い）は髪にしない：胴体の表面に貼り付いている点
chestS=((DE[:,bi['spine']]<0.012)&(y<0.80)&(u[:,2]>0))|((u[:,2]>0)&(y>0.69)&(y<0.80)&(np.abs(u[:,0]+0.012)<0.092))
print('chest not hair',(hair&chestS).sum());hair&=~chestS
armd=np.min([D[:,bi[n]]-{'sh':.034,'el':.028,'wr':.03}[n[:2]] for n in ['shL','elL','wrL','shR','elR','wrR']],axis=0)
hair&=armd>0.012
# 頭・首・髪の重みは、場所だけで決まるなめらかな場にする（境目でギザギザに裂けないように）
from scipy.sparse import diags as _dg
def sstep(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
Aj=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(M,M)).tocsr();Aj.data[:]=1;Dj=_dg(1/np.maximum(Aj.sum(1).A1,1))
d_=y+0.3*u[:,2]                      # あごの下からうなじへ向かう、少し前下がりの面
g=hair.astype(float)
g*=np.where(y<0.82,sstep(0.004,0.03,np.minimum(DE[:,bi['spine']],DE[:,bi['hips']])),1)   # 肩・胸・背中に乗っている髪は体について動く
for _ in range(6):g=0.5*g+0.5*(Dj@(Aj@g))
f_in=sstep(0.80,0.845,d_);f_out=sstep(0.66,0.87,d_)
wh=f_in+(f_out-f_in)*g
wh[np.isin(lab,ARMB)]=f_in[np.isin(lab,ARMB)]
for _ in range(4):
    w2=Dj@(Aj@wh);m_=(d_>0.6)&(d_<0.9);wh[m_]=0.5*wh[m_]+0.5*w2[m_]
wh[d_>=0.9]=1
hI=bi['head'];R_=W.copy();R_[:,hI]=0;rs=R_.sum(1);z_=rs<1e-6;R_[z_]=0;R_[z_,bi['neck']]=1;R_/=R_.sum(1,keepdims=True)
# 髪で頭より下にある部分は、残りを首と背骨で分ける
hn=sstep(0.72,0.80,d_);hm=hair&~np.isin(lab,ARMB)
R_[hm]=0;R_[hm,bi['neck']]=hn[hm];R_[hm,bi['spine']]=1-hn[hm]
W=R_*(1-wh)[:,None];W[:,hI]+=wh
print('hair verts',hair.sum())
# top-4, quantize
idx=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,idx,1);ww/=ww.sum(1,keepdims=True)
q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1)
SI=idx[inv].astype(np.uint8);SW=q[inv].astype(np.uint8)
np.save('lab.npy',lab);np.save('hair.npy',hair);np.save('inv.npy',inv)
blob=np.concatenate([SI.ravel(),SW.ravel()]).tobytes()
out={'bones':NB,'joints':{k:list(map(float,v)) for k,v in J.items()},'n':int(N),'skin':base64.b64encode(blob).decode()}
json.dump(out,open('hi3d_rig.json','w'))
print('ok',len(blob))
