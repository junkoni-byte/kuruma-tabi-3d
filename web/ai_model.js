// 取り込んだ人物モデル（Hi3D / Tripo で生成された GLB）に、ゲームの骨（MH の骨格）を入れて使う
// 形やテクスチャはそのまま。骨の位置と頂点の重みは、モデルを測って前もって計算したもの（mh/hi3d_rig.json）
import * as THREE from 'three';
export const AIM={ready:false,_p:null};
AIM.load=function(){if(this._p)return this._p;this._p=(async()=>{
  const[rig,txt]=await Promise.all([fetch('mh/hi3d_rig.json').then(r=>{if(!r.ok)throw new Error('hi3d_rig');return r.json()}),fetch('mh/hi3d_data.txt').then(r=>{if(!r.ok)throw new Error('hi3d_data');return r.text()})]);
  const s=atob(txt.trim()),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  const{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const gl=await new Promise((ok,ng)=>new GLTFLoader().parse(u.buffer,'',ok,ng));
  let mesh=null;gl.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});
  let geo=mesh.geometry;const n=geo.attributes.position.count;if(n!==rig.n)throw new Error('hi3d vertex count');
  const sb=atob(rig.skin),b=new Uint8Array(sb.length);for(let i=0;i<sb.length;i++)b[i]=sb.charCodeAt(i);
  const si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n*4;i++){si[i]=b[i];sw[i]=b[n*4+i]/255}
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  // 腕と体（または脚）が触れ合って皮膚がつながっている所は切り離し、腕側・体側それぞれの切り口をふたでふさぐ
  // （腕を動かしても、皮膚が膜のように引き伸ばされたり、体にくっついたままにならないように）
  // 表裏が逆向きになっている三角形を直す（そのままだと、そこだけ光の当たり方が逆になって白く浮いて見える）
  if(rig.flip&&geo.index){const ix=geo.index.array;for(const t of rig.flip){const a=ix[t*3+1];ix[t*3+1]=ix[t*3+2];ix[t*3+2]=a}geo.index.needsUpdate=true}
  if(rig.cutT){const q=atob(rig.cutT),a8=new Uint8Array(q.length);for(let i=0;i<q.length;i++)a8[i]=q.charCodeAt(i);const cut=new Set(new Uint32Array(a8.buffer));
    const C=rig.capC||[],T=rig.capT||[],m=C.length+T.length*2,A=geo.attributes,nn=n+m;
    const grow=(at,k,Ty)=>{const o=new Ty(nn*k);o.set(at.array.length===n*k?at.array:at.array.subarray(0,n*k));return o};
    const po=grow(A.position,3,Float32Array),no=grow(A.normal,3,Float32Array),uo=grow(A.uv,2,Float32Array),io=grow(A.skinIndex,4,Uint16Array),wo=grow(A.skinWeight,4,Float32Array);
    const nsum=C.map(()=>[0,0,0]);for(const[a,b,c]of T)for(const v of[a,b])for(let k=0;k<3;k++)nsum[c][k]+=A.normal.getComponent(v,k);
    // ふたは、切り口のふちの頂点を複製して作る（テクスチャは1点の肌の色だけを使い、模様が乱れないように）
    const cu=C.map(([p,uvv])=>[A.uv.getX(uvv),A.uv.getY(uvv)]);let d=n;
    const put=(src,c,pos,nrm,ix,w)=>{for(let k=0;k<3;k++){po[d*3+k]=pos?pos[k]:A.position.getComponent(src,k);no[d*3+k]=nrm[k]}uo[d*2]=cu[c][0];uo[d*2+1]=cu[c][1];
      for(let k=0;k<4;k++){io[d*4+k]=ix?ix[k]:A.skinIndex.getComponent(src,k);wo[d*4+k]=w?w[k]/255:A.skinWeight.getComponent(src,k)}return d++};
    const ctrI=C.map(([p,uvv,ix,w],j)=>{const l=Math.hypot(...nsum[j])||1;return put(0,j,p,nsum[j].map(x=>x/l),ix,w)});
    const ix=geo.index.array,out=[];for(let t=0;t<ix.length/3;t++)if(!cut.has(t))out.push(ix[t*3],ix[t*3+1],ix[t*3+2]);
    for(const[a,b,c]of T){const l=Math.hypot(...nsum[c])||1,nr=nsum[c].map(x=>x/l);out.push(put(a,c,null,nr),put(b,c,null,nr),ctrI[c])}
    const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(po,3));g2.setAttribute('normal',new THREE.BufferAttribute(no,3));g2.setAttribute('uv',new THREE.BufferAttribute(uo,2));
    g2.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(io,4));g2.setAttribute('skinWeight',new THREE.Float32BufferAttribute(wo,4));g2.setIndex(out);mesh.geometry=g2}
  geo=mesh.geometry;
  const mat=mesh.material;
  // きせかえ・色変えに使う地図（テクスチャの1画素ごとに、体のどの部分か・何の色か・体のどこにあるか）
  const img=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(u);const bm=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});return px(bm)};
  const px=bm=>{const cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);return g.getImageData(0,0,cv.width,cv.height)};
  try{const[rg,ps]=await Promise.all([img('mh/hi3d_reg.png'),img('mh/hi3d_pos.png')]);this.reg=rg;this.pos=ps;
    if(mat.map&&mat.map.image){const im=mat.map.image,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
      // あごの横の、肌と髪の境目のギザギザをならした修正画像を重ねる
      try{const r=await fetch('mh/hi3d_fix.png');if(r.ok)g.drawImage(await createImageBitmap(await r.blob()),0,0)}catch(e){}
      this.base=g.getImageData(0,0,cv.width,cv.height);this.baseCv=cv}}catch(e){console.warn('hi3d maps',e)}
  // 目のまわりの画素を調べておく（まばたき用）。顔の正中線を基準に、左右の目それぞれのだ円の中
  if(this.reg&&rig.face&&rig.eyes){const F=rig.face,[Mx,My]=F.M,[Rx,Ry]=F.R,[Ux,Uy]=F.U,E=rig.eyes,ea=Math.hypot(E[0][0]-E[1][0],E[0][1]-E[1][1])/2,Rg=this.reg.data,Pp=this.pos.data,NN=this.reg.width*this.reg.height,eye=[],ring=[[],[]],HW=.0138,HH=.0082;
    for(let i=0;i<NN;i++){const j=i*4;if(!Pp[j+2])continue;const y=Rg[j+2]/255;if(y<.85||y>.93)continue;const cl=Rg[j]>>5;if(cl===2)continue;const x=Pp[j]/255*.6-.3,z=Pp[j+1]/255*.6-.3;if(z<.05)continue;
      const a=(x-Mx)*Rx+(y-My)*Ry,b=(x-Mx)*Ux+(y-My)*Uy;for(const sg of[1,-1]){const da=(a-sg*ea)/HW,db=b/HH;if(da*da+db*db<1)eye.push([j,da,db,sg>0?0:1]);else if(cl===1&&Math.abs(da)<.8&&b>HH+.0015&&b<HH+.0055)ring[sg>0?0:1].push(j)}}
    this.eyeTex=eye;this.eyeRing=ring}
  // あごのふち〜耳の下：顔の面のふちが、のこぎりの歯のようにとがった形になっている所を見つけて、頂点をならす（髪の束は動かさない）
  if(this.reg){const A=geo.attributes.position,U=geo.attributes.uv,ix=geo.index.array,N=A.count,key=new Map(),id=new Uint32Array(N),P=[],Rg=this.reg,RW=Rg.width,RH=Rg.height;
    for(let i=0;i<N;i++){const k=Math.round(A.getX(i)*2e5)+','+Math.round(A.getY(i)*2e5)+','+Math.round(A.getZ(i)*2e5);let q=key.get(k);if(q===undefined){q=P.length/3;key.set(k,q);P.push(A.getX(i),A.getY(i),A.getZ(i))}id[i]=q}
    const M=P.length/3,skin=new Uint8Array(M),hair=new Uint8Array(M),nb=Array.from({length:M},()=>new Set()),ns=new Float32Array(M*3),mn=new Float32Array(M).fill(1),fn=[];
    for(let i=0;i<N;i++){const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH)));const v_=Rg.data[(py*RW+px)*4],c_=v_>>5,b_=v_&31;if(c_===2)hair[id[i]]=1;else if(c_===1&&(b_===12||b_===13||b_===15||b_===16))skin[id[i]]=1;else if(b_>=4&&b_<=11)hair[id[i]]=1}   // 腕・手（指）は動かさない
    const va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3();
    for(let t=0;t<ix.length;t+=3){const a=id[ix[t]],b=id[ix[t+1]],c=id[ix[t+2]];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b);va.fromArray(P,a*3);vb.fromArray(P,b*3).sub(va);vc.fromArray(P,c*3).sub(va);vb.cross(vc).normalize();fn.push(vb.x,vb.y,vb.z);for(const q of[a,b,c]){ns[q*3]+=vb.x;ns[q*3+1]+=vb.y;ns[q*3+2]+=vb.z}}
    for(let t=0;t<ix.length;t+=3)for(let k=0;k<3;k++){const q=id[ix[t+k]],l=Math.hypot(ns[q*3],ns[q*3+1],ns[q*3+2])||1,d=(fn[t]*ns[q*3]+fn[t+1]*ns[q*3+1]+fn[t+2]*ns[q*3+2])/l;if(d<mn[q])mn[q]=d}
    const F=rig.face,side=q=>{const x=P[q*3],y=P[q*3+1],a=Math.abs((x-F.M[0])*F.R[0]+(y-F.M[1])*F.R[1]),b=(x-F.M[0])*F.U[0]+(y-F.M[1])*F.U[1];return y>.78&&y<.93&&P[q*3+2]>-.04&&!hair[q]&&!(a<.022&&b>-.058)&&!(b>-.014&&a<.046)};   // 目・鼻・口のある顔の正面は動かさない
    const inz=new Uint8Array(M);for(let q=0;q<M;q++)if(side(q)&&mn[q]<.25)inz[q]=1;
    for(let r=0;r<2;r++){const add=[];for(let q=0;q<M;q++)if(inz[q])for(const k of nb[q])if(!inz[k]&&side(k))add.push(k);for(const k of add)inz[k]=1}
    const Q=Float64Array.from(P);for(let it=0;it<12;it++){const S=Q.slice();for(let q=0;q<M;q++){if(!inz[q])continue;let sx=0,sy=0,sz=0,n=0;for(const k of nb[q]){if(hair[k])continue;sx+=S[k*3];sy+=S[k*3+1];sz+=S[k*3+2];n++}if(!n)continue;Q[q*3]+=.5*(sx/n-S[q*3]);Q[q*3+1]+=.5*(sy/n-S[q*3+1]);Q[q*3+2]+=.5*(sz/n-S[q*3+2])}}
    for(let i=0;i<N;i++){const q=id[i];if(inz[q])A.setXYZ(i,Q[q*3],Q[q*3+1],Q[q*3+2])}}
  // 法線を作り直す：テクスチャの継ぎ目で頂点が分かれている所も、同じ位置なら同じ法線にする（継ぎ目が線になって見えないように）
  {const A=geo.attributes.position,ix=geo.index.array,N=A.count,key=new Map(),id=new Uint32Array(N);let m=0;
    for(let i=0;i<N;i++){const k=Math.round(A.getX(i)*2e5)+','+Math.round(A.getY(i)*2e5)+','+Math.round(A.getZ(i)*2e5);let j=key.get(k);if(j===undefined){j=m++;key.set(k,j)}id[i]=j}
    // 法線は、ごく近い頂点（0.5mm以内。すき間のある継ぎ目）もまとめて平均する：継ぎ目が光の当たり方で線に見えないように
    const kn=new Map(),idn=new Uint32Array(N);let mn_=0;for(let i=0;i<N;i++){const k=Math.round(A.getX(i)*2000)+','+Math.round(A.getY(i)*2000)+','+Math.round(A.getZ(i)*2000);let j=kn.get(k);if(j===undefined){j=mn_++;kn.set(k,j)}idn[i]=j}
    const mag=new Float64Array(mn_),N0=geo.attributes.normal;
    let acc=new Float64Array(mn_*3);const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    // 面の向き（頂点の並び順）が、まわりの面と逆になっている三角形は並び順を直す。そのうえで法線を作り直す（向きが逆の面だけ白く浮いて見えるのを防ぐ）
    for(let pass=0;pass<3;pass++){acc=new Float64Array(mn_*3);mag.fill(0);const fnv=new Float32Array(ix.length);
      for(let t=0;t<ix.length;t+=3){a.fromBufferAttribute(A,ix[t]);b.fromBufferAttribute(A,ix[t+1]);c.fromBufferAttribute(A,ix[t+2]);b.sub(a);c.sub(a);b.cross(c);fnv[t]=b.x;fnv[t+1]=b.y;fnv[t+2]=b.z;const bl=b.length();for(let k=0;k<3;k++){const j=idn[ix[t+k]]*3;acc[j]+=b.x;acc[j+1]+=b.y;acc[j+2]+=b.z;mag[j/3]+=bl}}
      if(pass===2)break;let nf=0;
      // 直すのは髪と頭まわりだけ（服のすそなど、もともと折り返しのある所は触らない）
      if(!this._hv&&this.reg){const U=geo.attributes.uv,Rg=this.reg,RW=Rg.width,RH=Rg.height,hv=this._hv=new Uint8Array(N);for(let i=0;i<N;i++){const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH)));if((Rg.data[(py*RW+px)*4]>>5)===2||A.getY(i)>.8)hv[i]=1}}
      const hv=this._hv;
      for(let t=0;t<ix.length;t+=3){if(hv&&!(hv[ix[t]]||hv[ix[t+1]]||hv[ix[t+2]]))continue;let sx=0,sy=0,sz=0;for(let k=0;k<3;k++){const j=idn[ix[t+k]]*3;sx+=acc[j];sy+=acc[j+1];sz+=acc[j+2]}
        sx-=3*fnv[t];sy-=3*fnv[t+1];sz-=3*fnv[t+2];   // 自分の面をのぞいた、まわりの向き
        const l=Math.hypot(sx,sy,sz),fl=Math.hypot(fnv[t],fnv[t+1],fnv[t+2]);if(l>1e-12&&fl>0&&(sx*fnv[t]+sy*fnv[t+1]+sz*fnv[t+2])/(l*fl)<-.3){const q=ix[t+1];ix[t+1]=ix[t+2];ix[t+2]=q;nf++}}
      if(!nf)break;geo.index.needsUpdate=true}
    const nr=new Float32Array(N*3);for(let i=0;i<N;i++){const j=idn[i]*3,l=Math.hypot(acc[j],acc[j+1],acc[j+2]);
      // 表と裏の面が重なって向きが打ち消し合う所（平均がほぼゼロ）は、元データの法線をそのまま使う（面がまっ白に光るのを防ぐ）
      if(l<.3*mag[j/3]||!l){if(N0){nr[i*3]=N0.getX(i);nr[i*3+1]=N0.getY(i);nr[i*3+2]=N0.getZ(i)}else nr[i*3+1]=1;continue}
      nr[i*3]=acc[j]/l;nr[i*3+1]=acc[j+1]/l;nr[i*3+2]=acc[j+2]/l}
    geo.setAttribute('normal',new THREE.BufferAttribute(nr,3));this.weld=id;this.weldN=m}
  mat.metalnessMap=null;mat.roughnessMap=null;mat.metalness=0;mat.roughness=.76;   // つやの画像も使わず、肌や布らしい落ち着いた質感にそろえる（面がぎらっと白く光るのを防ぐ）
  mat.normalMap=null;   // 元データの凹凸用の画像（法線マップ）は、テクスチャの継ぎ目に沿って縫い目のような筋が出るので使わない
  mat.side=THREE.DoubleSide;mat.shadowSide=THREE.BackSide;   /* 自分の影で髪がギザギザに黒くならないように */
  this.geo=geo;this.mat=mat;this.rig=rig;this.ready=true})();return this._p};

// ---- きせかえと色 ----
// 元のテクスチャの各色のおよその平均（この色を基準に、明るさのむらを残したまま色を置きかえる）
const MEAN={skin:[209,169,154],hair:[50,26,17],top:[17,9,9],shorts:[23,33,45],lip:[187,128,118]};
// 画面に見えるおよその色（色見本のいちばん左）。選んだ色がこの見え方の色になるよう、明るさをそろえる
const DISP={hair:[184,98,42],skin:[240,214,200],lip:[224,150,140]};
export const AI_DEF={aiTop:'orig',aiTopC:'#1d1d22',aiTopP:'plain',aiBtm:'orig',aiBtmC:'#24365e',aiBtmP:'plain',aiShoe:'none',aiShoeC:'#f3efe6',aiHairC:'#b8622a',aiSkin:'#f0d6c8',aiIris:'#5a7bd0',aiLip:'#e0968c',aiEye:0,aiFaceW:0,aiChin:0,aiHead:0,aiExp:'orig'};
const hex=h=>{const n=parseInt((h||'#000').slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const hue=([r,g,b])=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;if(!d)return[0,0,M/255];let h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[(h/6+1)%1,d/M,M/255]};
const hsv2=(h,s,v)=>{const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);const[r,g,b]=[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];return[r*255,g*255,b*255]};
// 服のきまり：体のどの部分（骨・高さ・位置）に、どの服（1=トップス 2=ボトムス 3=くつ）がかかるか
function garm(o,cl,bo,t,y,x,z){const front=z>.015&&Math.abs(x+.012)<.05,K2=o.aiBtm,skirt=K2[0]==='s';
  const isTop=()=>{const k=o.aiTop;if(k==='orig'||cl===4)return false;if(cl===3&&bo!==2&&bo!==3)return true;
    if(bo===1)return y<(k==='tank'?(front?.755:.79):(front?.775:.80));if(bo===0)return y>(skirt?.60:.555);if(bo===4||bo===8)return k!=='tank'||t<.35;
    if(bo===5||bo===9)return k==='long'||(k==='tee'&&t<.42);if(bo===6||bo===10)return k==='long'&&t<.93;return false};
  const isBtm=()=>{if(K2==='orig')return false;if(cl===4)return true;if(bo===0)return y<.6;if(skirt)return(bo===12||bo===15)&&t<.3;if(bo===12||bo===15)return true;if(bo===13||bo===16)return t<(K2==='long'?.93:.12);return false};
  const isShoe=()=>{const k=o.aiShoe;if(k==='none')return false;if(bo===14||bo===17)return true;if(bo===13||bo===16)return t>(k==='boots'?.45:.93);return false};
  return isShoe()?3:cl===4&&isBtm()?2:isTop()?1:isBtm()?2:0}
AIM.texFor=function(c){if(!this.base||!this.reg)return this.mat;const keys=Object.keys(AI_DEF).filter(k=>!/^ai(Eye|FaceW|Chin|Head|Exp)$/.test(k)),v=keys.map(k=>c[k]??AI_DEF[k]),key=v.join('|');
  this._mc=this._mc||new Map();if(this._mc.has(key))return this._mc.get(key);
  const o=Object.fromEntries(keys.map((k,i)=>[k,v[i]])),same=k=>o[k]===AI_DEF[k];
  const mkTx=cv=>{const tx=new THREE.CanvasTexture(cv),m0=this.mat.map;tx.flipY=m0.flipY;tx.colorSpace=m0.colorSpace;tx.wrapS=m0.wrapS;tx.wrapT=m0.wrapT;tx.anisotropy=4;return tx};
  const mkMat=cv=>{const m=this.mat.clone();m.map=mkTx(cv);m.userData={open:m.map};
    if(this.eyeTex&&this.eyeTex.length){   // 目を閉じた顔：目のだ円の中をまぶたの肌色でぬり、下のふちにまつ毛の線を描く
      const c2=document.createElement('canvas');c2.width=cv.width;c2.height=cv.height;const g2=c2.getContext('2d',{willReadFrequently:true});g2.drawImage(cv,0,0);const im=g2.getImageData(0,0,cv.width,cv.height),D=im.data,lid=[0,1].map(e=>{const r=this.eyeRing[e],a=[0,0,0];for(const j of r)for(let k=0;k<3;k++)a[k]+=D[j+k];return r.length?a.map(v=>v/r.length):[215,175,158]});
      for(const[j,da,db,e]of this.eyeTex){const L=lid[e],line=-.42+.5*da*da,dl=Math.abs(db-line),sh=.93+.07*Math.min(1,(db+1)/1.2);let r=L[0]*sh,g=L[1]*sh,b=L[2]*sh;if(dl<.2&&Math.abs(da)<.93){const k=dl<.11?1:1-(dl-.11)/.09;r+=(88-r)*k;g+=(56-g)*k;b+=(44-b)*k}D[j]=r;D[j+1]=g;D[j+2]=b}
      g2.putImageData(im,0,0);m.userData.closed=mkTx(c2)}
    return m};
  if(keys.every(same)){if(!this.mat0)this.mat0=this.baseCv?mkMat(this.baseCv):this.mat;return this.mat0}
  const B=this.base.data,R=this.reg.data,P=this.pos.data,N=this.base.width*this.base.height,out=new ImageData(this.base.width,this.base.height),O=out.data,JT=this.rig.joints;
  const tc=hex(o.aiTopC),bc=hex(o.aiBtmC),sc=hex(o.aiShoeC),hc=hex(o.aiHairC),sk=hex(o.aiSkin),lc=hex(o.aiLip),ih=hue(hex(o.aiIris))[0];
  const LUM=a=>.3*a[0]+.59*a[1]+.11*a[2],Lr={1:LUM(MEAN.skin),2:LUM(MEAN.hair),3:LUM(MEAN.top),4:LUM(MEAN.shorts),5:60,6:LUM(MEAN.lip),0:LUM(MEAN.skin)};
  // 体の軸のまわりの位置（柄を体に巻き付けるため）。腕・脚は骨の線、胴体は体の中心線のまわり
  const AX={};const SEG={shL:['shL','elL',.03],elL:['elL','wrL',.025],shR:['shR','elR',.03],elR:['elR','wrR',.025],thL:['thL','knL',.055],knL:['knL','anL',.04],thR:['thR','knR',.055],knR:['knR','anR',.04],anL:['anL','toeL',.03],anR:['anR','toeR',.03]};
  const BN=this.rig.bones;BN.forEach((n,i)=>{if(SEG[n]){const[a,b,r]=SEG[n];AX[i]=[JT[a],JT[b],r]}});
  const pat=(kind,u,y,col)=>{if(kind==='border'){return Math.floor(y/.024)%2?col:col.map(x=>x+(255-x)*.8)}
    if(kind==='check'){const a=Math.floor(y/.02)%2,b=Math.floor(u/.02)%2;return a&&b?col.map(x=>x*.55):a||b?col.map(x=>x*.8+30):col.map(x=>x+(255-x)*.15)}
    if(kind==='dot'){const cu=u/.03,cy=y/.03,du=cu-Math.round(cu),dy=cy-Math.round(cy);return du*du+dy*dy<.07?col.map(x=>x+(255-x)*.85):col}return col};
  for(let i=0;i<N;i++){const j=i*4,cl=R[j]>>5;let bo=R[j]&31;const t=R[j+1]/255,y=R[j+2]/255,x=P[j]/255*.6-.3,z=P[j+1]/255*.6-.3;
    let r=B[j],g=B[j+1],b=B[j+2];const L=.3*r+.59*g+.11*b;
    // 1. もとの部分の色を変える
    if(cl===1||cl===0){if(!same('aiSkin')){r*=sk[0]/DISP.skin[0];g*=sk[1]/DISP.skin[1];b*=sk[2]/DISP.skin[2]}}
    else if(cl===2){if(!same('aiHairC')){const k=Math.min(1.6,L/Lr[2])*Lr[2]/LUM(DISP.hair)*1.8;r=hc[0]*k;g=hc[1]*k;b=hc[2]*k}}
    else if(cl===3){if(o.aiTop==='orig'&&!same('aiTopC')){const k=Math.min(2.2,.35+L/Lr[3]*.65);r=tc[0]*k;g=tc[1]*k;b=tc[2]*k}}
    else if(cl===4){if(o.aiBtm==='orig'&&!same('aiBtmC')){const k=Math.min(2,L/Lr[4]);r=bc[0]*k;g=bc[1]*k;b=bc[2]*k}}
    else if(cl===5){if(!same('aiIris')){const[h0,s0,v0]=hue([r,g,b]);if(s0>.15)[r,g,b]=hsv2(ih,s0,v0)}}
    else if(cl===6){if(!same('aiLip')){r*=lc[0]/DISP.lip[0];g*=lc[1]/DISP.lip[1];b*=lc[2]/DISP.lip[2]}}
    // 2. 服を重ねて描く（髪・瞳・唇の上には描かない）
    // 髪と判定された所でも、胴体・腕・脚の上のごく暗い所は「髪のすき間から見える服」として服の色をぬる（黒い元の服が残って見えないように）
    const dk=cl===2&&L<34&&y<.80&&y>.3;if(dk&&(bo===2||bo===3))bo=1;
    if((cl!==2||dk)&&cl!==5&&cl!==6){let col=null,kind='plain',mul=1;
      const gk=garm(o,cl,bo,t,y,x,z),skirt=o.aiBtm[0]==='s';
      if(gk===3){col=sc;mul=.8}else if(gk===2){col=bc;kind=skirt?'plain':o.aiBtmP;if(skirt)mul=.6}else if(gk===1){col=tc;kind=o.aiTopP}
      if(col){let u;const ax=AX[bo];if(ax){const[a,bb,rad]=ax,cx=a[0]+(bb[0]-a[0])*t,cz=a[2]+(bb[2]-a[2])*t;u=Math.atan2(x-cx,z-cz)*rad}else u=Math.atan2(x+.012,z)*.1;
        const cc=pat(kind,u,y,col),k=(dk?.8:Math.max(.62,Math.min(1.05,.82+(cl===3||cl===4?.1:.3)*(L/Lr[cl]-1))))*mul;   /* 下の服や肌の濃淡は少しだけ残し、ほぼ平らな布の色にする */r=cc[0]*k;g=cc[1]*k;b=cc[2]*k}}
    O[j]=r>255?255:r;O[j+1]=g>255?255:g;O[j+2]=b>255?255:b;O[j+3]=255}
  const cv=document.createElement('canvas');cv.width=out.width;cv.height=out.height;cv.getContext('2d').putImageData(out,0,0);
  const m=mkMat(cv);if(this._mc.size>6){const[k0,m1]=this._mc.entries().next().value;for(const k of['open','closed'])m1.userData[k]&&m1.userData[k].dispose();m1.dispose();this._mc.delete(k0)}this._mc.set(key,m);return m};

// ---- 顔の形（目の大きさ・顔の幅・あごの長さ）：骨に結び付ける前の形を少し動かす ----
// 顔はもとのモデルで少し傾いているので、顔の正中線（両目の真ん中を通る線）を基準にした座標で、左右対称に動かす
AIM.defPt=function(x,y,z,hair,head,c){const F=this.rig.face;if(!F||y<.76)return[x,y,z];const e=c.aiEye||0,fw=c.aiFaceW||0,cn=c.aiChin||0,ex=c.aiExp&&c.aiExp!=='orig'?c.aiExp:'';if(!e&&!fw&&!cn&&!ex)return[x,y,z];
  const[Mx,My]=F.M,[Rx,Ry]=F.R,[Ux,Uy]=F.U;let a=(x-Mx)*Rx+(y-My)*Ry,b=(x-Mx)*Ux+(y-My)*Uy;const E=this.rig.eyes,ea=Math.hypot(E[0][0]-E[1][0],E[0][1]-E[1][1])/2,ez=(E[0][2]+E[1][2])/2;
  if(e&&!hair)for(const sg of[1,-1]){const da=a-sg*ea,dz=z-ez,d=Math.hypot(da,b,dz*.6);if(d<.03&&dz>-.03){const f=(1-d/.03)**2*e*.28;a+=da*f;b+=b*f;z+=dz*f*.3}}
  if(fw&&head&&b>-.09&&b<.05){const g=Math.max(0,1-Math.abs(b+.03)/.07)*(z>-.01?1:.6);a*=1+fw*.1*g}
  if(cn&&head&&!hair&&z>.005&&b<-.005&&b>-.095&&Math.abs(a)<.06){const w=Math.min(1,(-.005-b)/.035)*(1-(a/.06)**2);b-=cn*.014*w;z+=cn*.004*w}
  // 表情：口角・まゆ・目の開き方を、顔の正中線に対して左右対称に動かす
  if(ex&&head&&!hair&&z>.03){const A=Math.abs(a),sg=a<0?-1:1,G=(da,db,sd)=>Math.exp(-(da*da+db*db)/(2*sd*sd)),mc=G(A-.012,b+.035,.007),bi=G(A-.009,b-.016,.008),bo2=G(A-.03,b-.016,.009),ey=Math.max(0,1-Math.hypot(A-ea,b)/.02),lo=G(A,b+.045,.012);
    if(ex==='smile'){b+=.006*mc;a+=sg*.0028*mc;const ck=G(A-.024,b+.022,.012);b+=.002*ck;z+=.0015*ck;b-=b*.26*ey}
    else if(ex==='serious'){b-=.0042*bi;b+=.002*bo2;b-=.0016*mc;b-=b*.1*ey}
    else if(ex==='surprise'){b+=b*.22*ey;b+=.0052*(bi+bo2*.8);b-=.0045*lo;a-=sg*.0015*mc}
    else if(ex==='sad'){b+=.0045*bi;b-=.0026*bo2;b-=.0052*mc;b-=b*.08*ey}}
  return[Mx+a*Rx+b*Ux,My+a*Ry+b*Uy,z]};
AIM.shape=function(ge,c){if(!(c.aiEye||c.aiFaceW||c.aiChin||(c.aiExp&&c.aiExp!=='orig')))return;const A=ge.attributes.position,U=ge.attributes.uv,R=this.reg,W=R?R.width:0,H=R?R.height:0;
  // 同じ位置に重なった頂点（テクスチャの継ぎ目）は同じだけ動かすよう、位置ごとに「髪か」「頭か」をまとめておく
  const id=this.weld,n=this.weldN,hair=new Uint8Array(n),head=new Uint8Array(n);
  for(let i=0;i<A.count;i++){if(A.getY(i)<.76)continue;let cl=1,bo=3;if(R){const px=Math.min(W-1,Math.max(0,Math.floor(U.getX(i)*W))),py=Math.min(H-1,Math.max(0,Math.floor(U.getY(i)*H))),v=R.data[(py*W+px)*4];cl=v>>5;bo=v&31}
    if(cl===2)hair[id[i]]=1;if(bo===3||bo===2)head[id[i]]=1}
  for(let i=0;i<A.count;i++){const y=A.getY(i);if(y<.76)continue;const q=this.defPt(A.getX(i),y,A.getZ(i),!!hair[id[i]],!!head[id[i]],c);A.setXYZ(i,q[0],q[1],q[2])}A.needsUpdate=true};

// ---- 立体の小物：くつ・スカート・まぶた ----
const CV=h=>new THREE.Color(h);
function loft(st,col,closed=true){   // st: 断面（点の列）の並び。となり合う断面を面でつなぐ
  const pos=[],colr=[],idx=[],m=st[0].p.length;for(const q of st)for(const v of q.p){pos.push(v[0],v[1],v[2]);const c=q.c||col;colr.push(c.r,c.g,c.b)}
  for(let i=0;i<st.length-1;i++)for(let k=0;k<m-1;k++){const a=i*m+k,b=a+1,c=a+m,d=c+1;idx.push(a,c,b,b,c,d)}
  if(closed)for(const i of[0,st.length-1]){const o=pos.length/3,q=st[i].p,ce=[0,0,0];for(const v of q)for(let k=0;k<3;k++)ce[k]+=v[k]/m;pos.push(...ce);const c=st[i].c||col;colr.push(c.r,c.g,c.b);for(let k=0;k<m-1;k++)idx.push(o,i*m+k,i*m+k+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colr,3));g.setIndex(idx);g.computeVertexNormals();return g}
const lerpT=(T,t)=>{let i=0;while(i<T.length-2&&t>T[i+1][0])i++;const[a,va]=T[i],[b,vb]=T[i+1],k=Math.max(0,Math.min(1,(t-a)/(b-a)));return va+(vb-va)*k};
// くつ：足の大きさ（モデルを測った値）に合わせて、くつ底・甲・つま先を組み立てる。単位はモデルの大きさ（身長=1）
AIM.mkShoe=function(S,kind,hexc){const b=this.rig.feet[S],cx=(b[0]+b[1])/2,hw=(b[1]-b[0])/2+.006,z0=b[2]-.007,z1=b[3]+.009,Lz=z1-z0,col=CV(hexc),white=CV('#f4f1ea'),dark=CV('#3a3028'),boots=kind==='boots';
  const Wt=[[0,.45],[.06,.74],[.22,.84],[.45,.9],[.7,1],[.85,.93],[.95,.68],[1,.3]],Ht=boots?[[0,.1],[.3,.1],[.5,.075],[.66,.055],[.85,.045],[1,.028]]:[[0,.082],[.25,.09],[.42,.078],[.6,.056],[.8,.043],[.93,.036],[1,.024]];
  const g=new THREE.Group(),sole=[],up=[],N=14,sy=boots?.02:.016;
  for(let i=0;i<=N;i++){const t=i/N,z=z0+Lz*t,w=hw*lerpT(Wt,t),h=lerpT(Ht,t)+.008;
    sole.push({p:[[cx-w*1.05,0,z],[cx-w*1.07,sy,z],[cx+w*1.07,sy,z],[cx+w*1.05,0,z],[cx-w*1.05,0,z]]});
    const p=[];for(let k=0;k<=10;k++){const f=Math.PI*k/10,c=Math.cos(f),sn=Math.sin(f);p.push([cx-w*Math.sign(c)*Math.abs(c)**.7,sy-.002+(h-sy)*sn**.75,z])}
    up.push({p,c:!boots&&t>.84?white:null})}
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:boots?.6:.8,side:THREE.DoubleSide});
  g.add(new THREE.Mesh(loft(sole,boots?dark:white),mat),new THREE.Mesh(loft(up,col),mat));
  if(!boots)for(let k=0;k<4;k++){const t=.5+k*.075,z=z0+Lz*t,w=hw*lerpT(Wt,t)*.55,h=lerpT(Ht,t)+.0095,l=new THREE.Mesh(new THREE.BoxGeometry(w*2,.003,.006),new THREE.MeshStandardMaterial({color:'#f4f1ea',roughness:.9}));l.position.set(cx,h,z);l.rotation.x=.32;g.add(l)}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true}});return g};
AIM.mkShaft=function(S,hexc){const J=this.rig.joints,a=J['an'+S],k=J['kn'+S],col=CV(hexc),st=[],dir=[k[0]-a[0],k[1]-a[1],k[2]-a[2]];
  for(let i=0;i<=6;i++){const y=.05+.17*i/6,t=(y-a[1])/dir[1],cx=a[0]+dir[0]*t,cz=a[2]+dir[2]*t+.004,r=.034+.01*(i/6)+(i===6?.002:0),p=[];for(let q=0;q<=16;q++){const f=q/16*Math.PI*2;p.push([cx+r*Math.sin(f),y,cz+r*1.08*Math.cos(f)])}st.push({p})}
  const m=new THREE.Mesh(loft(st,col,false),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide}));m.castShadow=true;return m};
// 柄の小さな画像
function patTex(kind,hexc){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),c=CV(hexc),css=(k,w=0)=>'#'+new THREE.Color(c.r*k+w*(1-c.r*k),c.g*k+w*(1-c.g*k),c.b*k+w*(1-c.b*k)).getHexString();
  g.fillStyle=css(1);g.fillRect(0,0,64,64);
  if(kind==='border'){g.fillStyle=css(1,.8);g.fillRect(0,0,64,16);g.fillRect(0,32,64,16)}
  else if(kind==='check'){g.fillStyle=css(.8,.12);g.fillRect(0,0,32,64);g.fillRect(0,0,64,32);g.fillStyle=css(.55);g.fillRect(0,0,32,32)}
  else if(kind==='dot'){g.fillStyle=css(1,.85);for(const[x,y]of[[16,16],[48,48]]){g.beginPath();g.arc(x,y,8,0,7);g.fill()}}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
// スカート：腰から下へ広がる布。体の太さを高さごとに測った型紙（rig.skirt）より外側に作り、腰と太ももの骨に結び付けて歩きや座りについて動く
AIM.mkSkirt=function(kind,hexc,pat,s){const K=this.rig.skirt,B=this.rig.bones,bi=n=>B.indexOf(n),[cx,cz]=K.c,ys=K.ys,NA=K.r[0].length,hem=kind==='skirtS'?.435:kind==='skirtM'?.315:.15,yw=.612,flare=kind==='skirtL'?.1:kind==='skirtM'?.14:.17;
  const rows=[];for(let i=0;i<ys.length;i++)if(ys[i]<=yw+.012&&ys[i]>=hem-.001)rows.push(i);const NC=96,pos=[],uv=[],si=[],sw=[],idx=[],ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  // すその線は、いちばん外へ張り出す所より内側に入らない（布がまっすぐ垂れる）
  const base=rows.map(i=>K.r[i]);
  rows.forEach((ri,j)=>{const y=ys[ri],dn=yw-y,pl=ss(.01,.1,dn);
    for(let q=0;q<=NC;q++){const f=q/NC*NA,k0=Math.floor(f)%NA,k1=(k0+1)%NA,fr=f-Math.floor(f),th=-Math.PI+q/NC*Math.PI*2;let r=base[j][k0]*(1-fr)+base[j][k1]*fr;
      r+=.007+flare*dn*(.55+.45*pl)+.016*ss(-.2,.6,Math.cos(th))*ss(.6,.52,y);   /* 前側は少しゆとりを持たせる（座ったとき太ももが布を突き抜けにくいように） */r*=1+.022*pl*Math.cos(q/NC*Math.PI*2*16);const x=cx+r*Math.sin(th),z=cz+r*Math.cos(th);pos.push(x*s,y*s,z*s);uv.push(q/NC*10,dn*14);
      const fr2=ss(-.03,.05,z-cz),a=ss(.565,.46,y)*(.62+.36*fr2),kk=ss(.30,.2,y)*.7,sL=ss(-.085,.085,x-cx)   /* 前側は太ももにしっかりついて動く（座ると太ももの上に乗る）。後ろ側はゆるめ */,w=[[bi('hips'),1-a],[bi('thL'),a*sL*(1-kk)],[bi('thR'),a*(1-sL)*(1-kk)],[bi('knL'),a*sL*kk],[bi('knR'),a*(1-sL)*kk]].sort((p,q)=>q[1]-p[1]).slice(0,4),tot=w.reduce((p,q)=>p+q[1],0);
      for(const[b,v]of w){si.push(b);sw.push(v/tot)}}});
  for(let j=0;j<rows.length-1;j++)for(let q=0;q<NC;q++){const a=j*(NC+1)+q,b=a+1,c=a+NC+1,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({map:patTex(pat,hexc),roughness:.9,side:THREE.DoubleSide}));m.castShadow=true;m.frustumCulled=false;return m};
// 厚みのある服：体の表面のうち服がかかる部分を写し取り、でこぼこをならして少し外へふくらませた「布の層」を作る。
// 体にぴったり貼り付かず、すそやそで口に段がつく。骨の重みは体と同じなので、動きにはそのままついてくる
AIM.mkCloth=function(ge,c,s,hide){const R=this.reg;if(!R)return[];const o={...AI_DEF,...c},A=ge.attributes.position,U=ge.attributes.uv,Nn=this.geo.attributes.normal,SI=ge.attributes.skinIndex,SW=ge.attributes.skinWeight,ix=ge.index.array,N=A.count,id=this.weld,M=this.weldN,W=R.width,H=R.height,Pp=this.pos.data;
  const code=new Uint8Array(N),bone=new Uint8Array(N),tt=new Float32Array(N),old=new Uint8Array(N);
  for(let i=0;i<N;i++){const px=Math.min(W-1,Math.max(0,Math.floor(U.getX(i)*W))),py=Math.min(H-1,Math.max(0,Math.floor(U.getY(i)*H))),j=(py*W+px)*4,v=R.data[j],cl=v>>5,bo=v&31;bone[i]=bo;tt[i]=R.data[j+1]/255;
    if(cl===3||cl===4)old[i]=1;if(cl===2||cl===5||cl===6)continue;const k=garm(o,cl,bo,tt[i],R.data[j+2]/255,Pp[j]/255*.6-.3,Pp[j+1]/255*.6-.3);code[i]=k===3?0:k}
  const out=[],JT=this.rig.joints,BN=this.rig.bones,SEG={shL:['shL','elL',.03],elL:['elL','wrL',.025],shR:['shR','elR',.03],elR:['elR','wrR',.025],thL:['thL','knL',.055],knL:['knL','anL',.04],thR:['thR','knR',.055],knR:['knR','anR',.04]};
  for(const[gk,kind,col,th,its]of[[1,o.aiTopP,o.aiTopC,.0075,6],[2,o.aiBtmP,o.aiBtmC,.008,6]]){if(gk===1&&o.aiTop==='orig')continue;if(gk===2&&(o.aiBtm==='orig'||o.aiBtm[0]==='s'))continue;
    const loc=new Int32Array(M).fill(-1),src=[],idx=[];for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],d=ix[t+2];if(code[a]!==gk||code[b]!==gk||code[d]!==gk)continue;if(hide)hide.add(t);for(const v of[a,b,d]){const w=id[v];if(loc[w]<0){loc[w]=src.length;src.push(v)}idx.push(loc[w])}}
    const n=src.length;if(n<30)continue;const P0=new Float32Array(n*3),Nr=new Float32Array(n*3),nb=Array.from({length:n},()=>new Set());
    for(let k=0;k<n;k++){const v=src[k];P0[k*3]=A.getX(v);P0[k*3+1]=A.getY(v);P0[k*3+2]=A.getZ(v);Nr[k*3]=Nn.getX(v);Nr[k*3+1]=Nn.getY(v);Nr[k*3+2]=Nn.getZ(v)}
    for(let t=0;t<idx.length;t+=3){const a=idx[t],b=idx[t+1],d=idx[t+2];nb[a].add(b).add(d);nb[b].add(a).add(d);nb[d].add(a).add(b)}
    const Q=Float32Array.from(P0),fr=new Uint8Array(n);if(gk===2)for(let k=0;k<n;k++)fr[k]=old[src[k]];   // すそのギザギザをならすのはボトムスだけ（トップスは形をくずさない）
    for(let it=0;it<its+(gk===2?26:0);it++){const S=Q.slice(),only=it>=its+4;for(let k=0;k<n;k++){if(only&&!fr[k])continue;const m=nb[k].size;if(!m)continue;let sx=0,sy=0,sz=0;for(const q of nb[k]){sx+=S[q*3];sy+=S[q*3+1];sz+=S[q*3+2]}
      let x=S[k*3]+.5*(sx/m-S[k*3]),y=S[k*3+1]+.5*(sy/m-S[k*3+1]),z=S[k*3+2]+.5*(sz/m-S[k*3+2]);const d=(x-P0[k*3])*Nr[k*3]+(y-P0[k*3+1])*Nr[k*3+1]+(z-P0[k*3+2])*Nr[k*3+2];if(d<0&&!fr[k]){x-=Nr[k*3]*d;y-=Nr[k*3+1]*d;z-=Nr[k*3+2]*d}   // 体の内側へは入らない（ふくらむ向きだけ）。元の服のしわ・すそのギザギザの所は、自由にならして平らにする
      Q[k*3]=x;Q[k*3+1]=y;Q[k*3+2]=z}}
    const pos=new Float32Array(n*3),uv=new Float32Array(n*2),si=new Uint16Array(n*4),sw=new Float32Array(n*4);
    for(let k=0;k<n;k++){const v=src[k],x=Q[k*3]+Nr[k*3]*th,y=Q[k*3+1]+Nr[k*3+1]*th,z=Q[k*3+2]+Nr[k*3+2]*th;pos[k*3]=x*s;pos[k*3+1]=y*s;pos[k*3+2]=z*s;
      const sg=SEG[BN[bone[v]]];let u,vv=y;if(sg){const a=JT[sg[0]],b=JT[sg[1]],t=tt[v];u=Math.atan2(x-(a[0]+(b[0]-a[0])*t),z-(a[2]+(b[2]-a[2])*t))*sg[2]}else u=Math.atan2(x+.012,z)*.1;uv[k*2]=u/.048;uv[k*2+1]=vv/.048;
      for(let q=0;q<4;q++){si[k*4+q]=SI.getComponent(v,q);sw[k*4+q]=SW.getComponent(v,q)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
    const m=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({map:patTex(kind,col),roughness:.92,side:THREE.DoubleSide}));m.castShadow=true;m.frustumCulled=false;out.push(m)}
  return out};
// まばたき：目を閉じた顔のテクスチャをもう1枚用意しておき、まばたきの一瞬だけ切りかえる（まぶたを顔の表面にそのまま描くので、浮いたりずれたりしない）
AIM.blink=function(ch,dt){const m=ch.ai&&ch.ai.material,u=m&&m.userData;if(!u||!u.closed)return;const want=ch.blink<0?u.closed:u.open;if(m.map!==want)m.map=want};

// MH.build で作った人物（骨・動きの仕組み）を土台に、見た目だけ取り込んだモデルに入れ替える
AIM.apply=function(ch,c={}){
  const J=ch.J,R=this.rig.joints,s=ch.p.H,V=THREE.Vector3,W=k=>new V(...R[k]).multiplyScalar(s);
  // 1. 骨の位置をモデルの関節に合わせる（回転なし＝腕と脚がまっすぐ下の姿勢で）
  for(const n of['hips','spine','neck','head','clL','clR'])J[n].rotation.set(0,0,0);
  for(const S of['L','R'])for(const n of['sh','el','wr','th','kn','an'])J[n+S].rotation.set(0,0,0);
  J.head.scale.setScalar(1);
  J.hips.position.copy(W('hips'));J.spine.position.copy(W('spine').sub(W('hips')));J.neck.position.copy(W('neck').sub(W('spine')));J.head.position.copy(W('head').sub(W('neck')));
  const len={};
  for(const S of['L','R']){J['cl'+S].position.copy(W('cl'+S).sub(W('spine')));J['sh'+S].position.copy(W('sh'+S).sub(W('cl'+S)));J['th'+S].position.copy(W('th'+S).sub(W('hips')));
    for(const[a,b,c]of[['sh','el','wr'],['th','kn','an']]){const l1=W(b+S).distanceTo(W(a+S)),l2=W(c+S).distanceTo(W(b+S));len[a+S]=[l1,l2];J[b+S].position.set(0,-l1,0);J[c+S].position.set(0,-l2,0)}}
  J.hc.position.copy(new V(0,.915,.035).multiplyScalar(s).sub(W('head')));J.hc.scale.set(1,1,1);
  // 頭の頂点だけを受け持つ骨（一人称視点のとき、頭を小さくたたんでカメラの邪魔をしないように）
  const hb=new THREE.Bone();J.head.add(hb);ch.hh=hb;
  // 2. モデルの腕・脚の向きに骨を合わせた姿勢で結び付ける
  // 腕は、もとの形より少しだけ体から離した位置を「ふつうの姿勢」にする（胸や腰に腕がくっついて見えないように）
  const DOWN=new V(0,-1,0),SPREAD=.08;
  for(const S of['L','R'])for(const[a,b,c]of[['sh','el','wr'],['th','kn','an']]){
    const d1=W(b+S).sub(W(a+S)).normalize(),d2=W(c+S).sub(W(b+S)).normalize(),q1=new THREE.Quaternion().setFromUnitVectors(DOWN,d1),sp=a==='sh'?SPREAD*(S==='L'?1:-1):0,qd=new THREE.Quaternion().setFromUnitVectors(d1,d2);
    J[a+S].quaternion.copy(q1).premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0,0,1),-sp));J[b+S].quaternion.copy(q1.clone().invert().multiply(qd).multiply(q1));if(a==='th')J[c+S].quaternion.copy(qd.clone().multiply(q1).invert())}
  ch.root.updateMatrixWorld(true);
  const bones=this.rig.bones.map(n=>n==='head'?hb:J[n]);
  const ge=this.geo.clone();this.shape(ge,c);const geU=ge.clone();ge.scale(s,s,s);ge.computeBoundingSphere();
  const sm=new THREE.SkinnedMesh(ge,this.texFor(c));sm.castShadow=true;sm.receiveShadow=false;   /* 自分の髪の影が顔や髪にギザギザに落ちるのを防ぐ（地面への影は落とす） */sm.frustumCulled=false;
  // 元の人物の見た目は隠す（骨と手の持ち方の情報はそのまま使う）
  ch.root.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints)o.visible=false});
  const skel=new THREE.Skeleton(bones);ch.root.add(sm);sm.bind(skel);
  // 立体の小物を、骨がモデルの形に合っているこの姿勢のうちに取り付ける
  ch.aiX=[];const R0=new THREE.Group();ch.root.add(R0);R0.scale.setScalar(s);R0.updateMatrixWorld(true);
  if(c.aiShoe&&c.aiShoe!=='none'&&this.rig.feet)for(const S of['L','R']){const g=this.mkShoe(S,c.aiShoe,c.aiShoeC||AI_DEF.aiShoeC);R0.add(g);g.updateMatrixWorld(true);J['an'+S].attach(g);ch.aiX.push(g);
    if(c.aiShoe==='boots'){const h=this.mkShaft(S,c.aiShoeC||AI_DEF.aiShoeC);R0.add(h);h.updateMatrixWorld(true);J['kn'+S].attach(h);ch.aiX.push(h)}}
  ch.root.remove(R0);
  // 布の層ですっかり隠れる体の面は描かない（元の服のすそのギザギザなどが、新しい服を突き抜けて見えないように）
  {const hide=new Set(),cl=this.mkCloth(geU,c,s,hide);for(const m of cl){ch.root.add(m);m.bind(skel,sm.bindMatrix)}
    if(hide.size){const ix=ge.index.array,out=[];for(let t=0;t<ix.length;t+=3)if(!hide.has(t))out.push(ix[t],ix[t+1],ix[t+2]);ge.setIndex(out)}}
  if(c.aiBtm&&c.aiBtm[0]==='s'&&this.rig.skirt){const sk=this.mkSkirt(c.aiBtm,c.aiBtmC||AI_DEF.aiBtmC,c.aiBtmP||'plain',s);ch.root.add(sk);sk.bind(skel,sm.bindMatrix);ch.aiSkirt=sk}

  for(const S of['L','R'])for(const n of['sh','el','wr','th','kn','an'])J[n+S].rotation.set(0,0,0);
  // 3. 歩き方・座り方の計算に使う寸法を、このモデルに合わせる
  const ankleY=W('anL').y,[thighL,shinL]=len.thL,hipY=ankleY+shinL+thighL-(W('thL').y-W('hips').y)+.004*s;   // 足の裏が地面より下にならないよう、わずかに上げる
  J.hips.position.y=hipY;
  Object.assign(ch.p,{hipY,legL:thighL+shinL+ankleY,thighL,shinL,ankH:ankleY,rTh:.058*s,uaL:len.shL[0],rh:.075*s});
  // 腕が体をよける判定（体の太さの輪）も、このモデルの体型に合わせる
  if(this.rig.col)ch.col={sy:W('spine').y,hy:W('hips').y,rings:this.rig.col.map(q=>q.map(x=>x*s))};
  ch.hhS=1+(c.aiHead||0)*.12;ch.ai=sm;ch.root.updateMatrixWorld(true);return ch};
