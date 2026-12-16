// 写実人物モジュール：MakeHuman（CC0）の素体・骨の重み・変形ターゲット・肌／髪／目の素材から人物を組み立てる
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const MH={ready:false};
let M_=null,BIN=null;const TEX={};
MH.load=async function(){const[j,b,lt]=await Promise.all([fetch('mh/mh.json').then(r=>{if(!r.ok)throw new Error('mh.json');return r.json()}),fetch('mh/mh_data.txt').then(r=>{if(!r.ok)throw new Error('mh_data');return r.text()}),fetch('mh/lips.json').then(r=>r.ok?r.json():null).catch(()=>null)]);M_=j;M_.LT=lt;const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);BIN=u.buffer;MH.ready=true};
const TA={float32:Float32Array,uint16:Uint16Array,uint8:Uint8Array,int16:Int16Array,uint32:Uint32Array};
const arr=n=>{const a=M_.arr[n];return new TA[a[2]](BIN,a[0],a[1])};
const loader=new THREE.TextureLoader();
function tex(name,lin){
  if(!TEX[name]){
    // 仮の1×1画像を一度GPUへ送ると、その大きさで場所が確保されるため、届いた本物の画像が書きこめず（無地の灰色のまま）になる。
    // 画像が届いたら、いったんGPU側のテクスチャを捨てて、本物の大きさで作り直す
    const t=loader.load('mh/'+name,tx=>{if(tx.userData.tile){tx.userData.tile=false;tx.dispose();tx.needsUpdate=true}});
    if(!lin)t.colorSpace=THREE.SRGBColorSpace;
    // 着替え直後に画像が届くまで、真っ黒な服や不正な法線を表示しない。
    if(name.startsWith('c_')&&!t.image){
      const tile=document.createElement('canvas');tile.width=tile.height=1;
      const ctx=tile.getContext('2d');
      ctx.fillStyle=lin?'#8080ff':'#a4a7ae';ctx.fillRect(0,0,1,1);
      t.image=tile;t.userData.tile=true;t.needsUpdate=true;
    }
    t.anisotropy=4;TEX[name]=t;
  }
  return TEX[name];
}
// 仕立て済みの衣服（シワの法線マップ付き）：服装 → [服, 靴]
const GARM={f:{ref:['c_fcas1','c_shoe5'],casual:['c_fcas1','c_shoe5'],dress:['c_fcas2','c_shoe5'],suit:['c_feleg','c_shoe4'],uniform:['c_feleg','c_shoe1'],jersey:['c_fsport','c_shoe6'],outdoor:['c_mcas5','c_shoe2'],down:['c_mcas5','c_shoe2']},
  m:{ref:['c_mcas4','c_shoe5'],casual:['c_mcas4','c_shoe5'],dress:['c_mcas6','c_shoe5'],suit:['c_meleg','c_shoe4'],uniform:['c_meleg','c_shoe1'],jersey:['c_mcas2','c_shoe6'],outdoor:['c_mcas5','c_shoe2'],down:['c_mcas5','c_shoe2']}};
const _fab={};function fabricTex(kind){if(_fab[kind])return _fab[kind];const S=64,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),im=g.createImageData(S,S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let nx=0,ny=0;
    if(kind==='knit'){const u=(x%16)/16;nx=Math.sin(u*Math.PI*2)*.75;ny=Math.sin((y/8+Math.abs(u-.5)*1.6)*Math.PI*2)*.45}
    else if(kind==='straw'){const cx=Math.floor(x/8),cy=Math.floor(y/8),o=(cx+cy)%2;if(o)nx=Math.sin((y%8)/8*Math.PI*2)*.6;else ny=Math.sin((x%8)/8*Math.PI*2)*.6;nx+=Math.sin((x%8)/8*Math.PI)*.25-.12;ny+=Math.sin((y%8)/8*Math.PI)*.25-.12}
    else{nx=Math.sin(x/4*Math.PI*2)*.22;ny=Math.sin(y/4*Math.PI*2)*.22}
    const l=Math.hypot(nx,ny,1),i=(y*S+x)*4;im.data[i]=(nx/l*.5+.5)*255;im.data[i+1]=(ny/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;const r={knit:[10,5],straw:[12,6],cloth:[20,10]}[kind];t.repeat.set(r[0],r[1]);return _fab[kind]=t}
let _wr=null;function wrinkleTex(){if(_wr)return _wr;const S=256,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),im=g.createImageData(S,S),h=new Float32Array(S*S);
  const f=(x,y)=>Math.sin(x*.11+Math.sin(y*.05)*2.2)*.5+Math.sin(x*.047-y*.083+1.3)*.8+Math.sin(y*.19+Math.sin(x*.07)*1.5)*.25+Math.sin((x+y)*.31)*.08;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S*Math.PI*2,v=y/S*Math.PI*2;h[y*S+x]=Math.sin(u*3+Math.sin(v*2)*1.6)*.5+Math.sin(u*2-v*3+1.3)*.6+Math.sin(v*5+Math.sin(u*3)*1.2)*.25+Math.sin((u+v)*9)*.06}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=(h[y*S+(x+1)%S]-h[y*S+(x+S-1)%S])*2.2,dy=(h[((y+1)%S)*S+x]-h[((y+S-1)%S)*S+x])*2.2,l=Math.hypot(dx,dy,1),i=(y*S+x)*4;im.data[i]=(-dx/l*.5+.5)*255;im.data[i+1]=(-dy/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}
  g.putImageData(im,0,0);_wr=new THREE.CanvasTexture(cv);_wr.wrapS=_wr.wrapT=THREE.RepeatWrapping;_wr.repeat.set(3,3);return _wr}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
// 髪型は3つ：前髪ありのミディアム（ボブ）、前髪の長いショート、前髪ありのロング。[女性, 男性, 前髪を借りる髪型, 前髪の下端（目の高さからの距離）, 毛先を詰める割合（ミディアム）]
const HAIRMAP={bob:['long01','short01','bob02',.5,.3],short:['short03','short03'],long:['long01','long01','bob02',.15]};
const AGEH={kid:[1.22,1.25],teen:[1.56,1.66],a20:[1.59,1.72],mid:[1.58,1.71],sen:[1.53,1.65]};
function eyeFile(hex){const c=new THREE.Color(hex),h={};c.getHSL(h);if(h.s<.18)return'grey';const d=h.h*360;if(d<50||d>330)return h.l<.3?'brown':'brownlight';if(d<170)return'green';if(d<215)return'lightblue';return'blue'}
// 髪の表面用の小さなタイル模様（全キャラクター共通・256px）：毛束ごとのツヤのムラ（0.35〜0.65の縦筋）と、縦の細かい凹凸
let _hr=null,_hn=null;
function hairRough(){if(_hr)return _hr;const W=256,H=64,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');let sd=5;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let x=0;x<W;){const w=1+(rnd()*3|0),v=(.35+.3*rnd())*255|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,w,H);x+=w}
  for(let k=0;k<160;k++){const v=(.35+.3*rnd())*255|0;g.fillStyle=`rgba(${v},${v},${v},.6)`;g.fillRect(rnd()*W,rnd()*H,1,8+rnd()*30)}
  _hr=new THREE.CanvasTexture(cv);_hr.wrapS=_hr.wrapT=THREE.RepeatWrapping;_hr.repeat.set(6,2);return _hr}
function hairStrandN(){if(_hn)return _hn;const W=256,H=16,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),im=g.createImageData(W,H),h=new Float32Array(W);let sd=9;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let x=0;x<W;x++)h[x]=rnd();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=(h[(x+1)%W]-h[(x+W-1)%W])*1.4,l=Math.hypot(dx,1),i=(y*W+x)*4;im.data[i]=(-dx/l*.5+.5)*255;im.data[i+1]=128;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255}
  g.putImageData(im,0,0);_hn=new THREE.CanvasTexture(cv);_hn.wrapS=_hn.wrapT=THREE.RepeatWrapping;_hn.repeat.set(6,1);return _hn}
MH.build=function(c,opt){
  const m=c.gender==='m',kid=c.age==='kid',sen=c.age==='sen',g=m?'male':'female';
  // ---------- 1. shape: base + macro targets ----------
  const P=new Float32Array(arr('V')),NV=P.length/3;
  const ages={kid:[['child',1]],teen:[['child',.3],['young',.7]],a20:[['young',1]],mid:[['young',.6],['old',.4]],sen:[['old',1]]}[c.age]||[['young',1]];
  const bodies={slim:[['averagemuscle-minweight',.7],['averagemuscle-averageweight',.3]],std:[['averagemuscle-averageweight',.8],['averagemuscle-minweight',.2]],stur:[['maxmuscle-averageweight',.8],['averagemuscle-averageweight',.2]],plump:[['averagemuscle-maxweight',.65],['averagemuscle-averageweight',.35]]}[c.body]||[['averagemuscle-averageweight',1]];
  const has=n=>!!(M_.arr['S_'+n+'_i']||M_.arr['T_'+n]);
  const add=(dst,name,w)=>{const k=w/M_.qs;if(M_.arr['S_'+name+'_i']){const ix=arr('S_'+name+'_i'),d=arr('S_'+name+'_d');for(let j=0;j<ix.length;j++){const v=ix[j]*3;dst[v]+=d[j*3]*k;dst[v+1]+=d[j*3+1]*k;dst[v+2]+=d[j*3+2]*k}return}
    const t=arr('T_'+name);for(let i=0;i<dst.length;i++)dst[i]+=t[i]*k};
  for(const[a,wa]of ages){for(const[b,wb]of bodies)add(P,`u-${g}-${a}-${b}`,wa*wb);add(P,`asian-${g}-${a}`,wa)}
  // 顔の形と表情のモーフ（スライダーの値から）。写真の女性モードでは、写真に合わせた後にスライダーの変化分だけ足す
  const faceMorph=(dst,cc)=>{const E={smile:[.24,.28,.1,.12],grin:[.24,.28,.1,.12],normal:[.1,.18,.06,.05],cool:[0,0,0,0]}[cc.exp]||[.1,.18,.06,.05];
    if(has('chinback'))add(dst,'chinback',.5);
    if(cc.exp==='grin'&&has('mopen')){add(dst,'mopen',.018);add(dst,'mpart',.55);add(dst,'melev',.42);add(dst,'smile',.3)}else if(cc.exp==='smile'&&has('smile')){add(dst,'smile',.2);if(has('melev'))add(dst,'melev',.1)}else if(false){add(dst,'smile',.17);if(has('melev'))add(dst,'melev',.06)}
    {const ET={round:[['eyeh2P',.42],['eyeh13P',.18]],almond:[['eyeh2P',.35],['eyeangP',.3],['epiOut',.3]],long:[['eyeh2N',.45],['epiOut',.5]],deep:[['eyefoldU',.8],['eyeh2P',.15]],std:[]}[cc.eyeT||'round']||[];for(const[n,w]of ET)if(has(n))add(dst,n,w)}
    if(has('browup')){add(dst,'smile',E[0]);add(dst,'browup',E[1]);add(dst,'browin',E[2]);add(dst,'slit',E[3])}else if(cc.exp==='smile'||cc.exp==='grin')add(dst,'smile',.45);
    if(has('eyebig')){const es=cc.eyeS==null?.5:cc.eyeS,fr=cc.faceR==null?.4:cc.faceR;if(es>0)add(dst,'eyebig',es*1.4);else add(dst,'eyesmall',-es);if(fr>0){add(dst,'round',fr);add(dst,'cheek',fr*.6)}else add(dst,'sharp',-fr)}
    {const mod=(v,pos,neg,k=1)=>{v=v||0;if(v>0&&has(pos))add(dst,pos,v*k);else if(v<0&&has(neg))add(dst,neg,-v*k)};mod(cc.noseS,'nosebig','nosesmall');mod(cc.noseW,'nosewide','nosenarrow');mod(cc.lipV,'lipfull','lipthin');mod(cc.mouthW,'mouthwide','mouthsmall');mod(cc.eyeA,'eyeangP','eyeangN',1.2);
    {const FT={model:[['oval',.75],['cheekboneN',.5],['jawN',.5],['chinwN',.3],['headfatN',.3]],egg:[['oval',.9]],round:[['round',.7],['cheek',.3]],long:[['rect',.5],['chinhP',.4]],sharp:[['sharp',.7],['cheekboneP',.2]],base:[['square',.6],['jawP',.3]],std:[]}[cc.faceT||'model']||[];for(const[n,w]of FT)if(has(n))add(dst,n,w)}
    mod(cc.cheekB,'cheekboneP','cheekboneN');mod(cc.cheekH,'cheekUp','cheekDown');mod(cc.earP==null?.7:cc.earP,'earFwd','earBack',1.3);mod(cc.cheekV,'cheek','cheekvolN');mod(cc.chinW,'chinwP','chinwN');mod(cc.chinH,'chinhP','chinhN');mod(cc.jawW,'jawP','jawN');0}};
  // やわらかい表情：口角・眉・目元 ＋ 顔だけ少し幼い丸みを混ぜる
  {faceMorph(P,c);
    const kb=c.age==='kid'?0:(c.age==='sen'?.12:(m?.2:.34))+((c.faceT||'model')==='model'?.12:0);
    if(kb>0){const si=arr('skinI'),sw=arr('skinW'),hi=M_.bones.indexOf('head'),tc=arr(`T_u-${g}-child-averagemuscle-averageweight`),ty=arr(`T_u-${g}-young-averagemuscle-averageweight`),n=P.length/3,hw_=new Float32Array(n);
      let mx=0,my=0,mz=0,ws=0;for(let v=0;v<n;v++){let w=0;for(let k=0;k<4;k++)if(si[v*4+k]===hi)w+=sw[v*4+k];hw_[v]=w*w*(3-2*w);if(w>.5){mx+=(tc[v*3]-ty[v*3])*w;my+=(tc[v*3+1]-ty[v*3+1])*w;mz+=(tc[v*3+2]-ty[v*3+2])*w;ws+=w}}
      mx/=ws;my/=ws;mz/=ws;const s=kb/M_.qs;for(let v=0;v<n;v++){const w=hw_[v]*s;if(w>0){P[v*3]+=(tc[v*3]-ty[v*3]-mx)*w;P[v*3+1]+=(tc[v*3+1]-ty[v*3+1]-my)*w;P[v*3+2]+=(tc[v*3+2]-ty[v*3+2]-mz)*w}}}}
  const EXM=new Float32Array(P.length);if(has('smile'))add(EXM,'smile',.3);const BL=new Float32Array(P.length);if(has('blink'))add(BL,'blink',1);else{add(BL,'blink-left',1);add(BL,'blink-right',1)}
  // metres, feet on the ground, target height
  const bmap=arr('bmap'),buv=arr('buv'),btri=arr('btri'),SI=arr('skinI').slice(),SW=arr('skinW').slice();
  let y0=1e9,y1=-1e9;for(let k=0;k<bmap.length;k++){const y=P[bmap[k]*3+1];if(y<y0)y0=y;if(y>y1)y1=y}
  const Ht=c.hgt?clamp(c.hgt/100,.95,2.05):(AGEH[c.age]||AGEH.a20)[m?1:0],K=Ht/(y1-y0);
  for(let i=0;i<NV;i++){P[i*3]*=K;P[i*3+1]=(P[i*3+1]-y0)*K;P[i*3+2]*=K}
  // 参考写真の顔に合わせる：瞳の間隔の半分 ht を物差しに、写真から測った目印（目・鼻・口・あご・横顔）の位置へ顔の面をなめらかに動かす
  let K2=1;   // 頭のてっぺんは動かさない（髪から地肌が出ないように）
  for(let i=0;i<BL.length;i++){BL[i]*=K*K2;EXM[i]*=K*K2}
  // 目の横幅のスライダー：左右それぞれの目のまわりを、目の中心から横方向に広げる／縮める（目玉は丸いまま。あとで目玉の横の伸びを打ち消す）
  let eyeWK=1;{const ew=clamp(c.eyeW||0,-1,1);if(ew){const ep=M_.proxies.eyes,efi=arr('eyes_fi'),efw=arr('eyes_fw'),f=1+.16*ew;eyeWK=f;
    for(const s of[1,-1]){let cx=0,cy=0,cz=0,n=0,x0=1e9,x1=-1e9;for(let i=0;i<ep.n;i++){let x=0,y=0,z=0;for(let j=0;j<3;j++){const v=efi[i*3+j],w=efw[i*3+j];x+=P[v*3]*w;y+=P[v*3+1]*w;z+=P[v*3+2]*w}if(Math.sign(x)!==s)continue;cx+=x;cy+=y;cz+=z;n++;x0=Math.min(x0,x);x1=Math.max(x1,x)}if(!n)continue;cx/=n;cy/=n;cz/=n;const r=(x1-x0)/2;
      for(let v=0;v<NV;v++){const x=P[v*3];if(Math.sign(x)!==s)continue;const dx=x-cx,dy=P[v*3+1]-cy,dz=P[v*3+2]-cz;if(dz<-2*r)continue;const w=Math.exp(-((dx/(1.9*r))**2)-((dy/(1.25*r))**2));if(w<.01)continue;P[v*3]+=dx*(f-1)*w*(dx*s<0?.4:1)}}}}
  // 顔の幅のスライダー：こめかみの下（目の高さ〜頬骨の横）の幅だけを広げる／狭める。目・鼻・口とあご先は動かさない
  {const fw=clamp(c.faceW||0,-1,1);if(fw){const ep=M_.proxies.eyes,efi=arr('eyes_fi'),efw=arr('eyes_fw'),hi=M_.bones.indexOf('head');let ex=0,ey=0,ez=0,n=0;
    for(let i=0;i<ep.n;i++){let x=0,y=0,z=0;for(let j=0;j<3;j++){const v=efi[i*3+j],w=efw[i*3+j];x+=P[v*3]*w;y+=P[v*3+1]*w;z+=P[v*3+2]*w}ex+=Math.abs(x);ey+=y;ez+=z;n++}
    if(n){ex/=n;ey/=n;ez/=n;const ht=ex,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},yc=ey-.55*ht;
      for(let v=0;v<NV;v++){let w=0;for(let k=0;k<4;k++)if(SI[v*4+k]===hi)w+=SW[v*4+k];if(w<=0)continue;const x=P[v*3],ax=Math.abs(x),dy=(P[v*3+1]-yc)/ht;
        const g=Math.exp(-((dy/1.05)**2))*ss(1.15*ht,2.1*ht,ax)*ss(ez-5.5*ht,ez-2.5*ht,P[v*3+2])*Math.min(1,w*1.4);if(g>.002)P[v*3]=x*(1+.15*fw*g)}}}}
  // 体型を三面図（正面・横）に合わせる：高さごとの体の幅（脚は内側と外側）と前後の厚みを、身長に対する比で合わせる。腕・首・頭は動かさない
  
  const jp=n=>{const l=M_.joints[n],v=new THREE.Vector3();for(const i of l)v.x+=P[i*3],v.y+=P[i*3+1],v.z+=P[i*3+2];return v.multiplyScalar(1/l.length)};
  const JP={};for(const n in M_.joints)JP[n]=jp(n);
  // 右手の「握る形」：手の頂点から指の向き・手のひらの向きを求め、指の付け根から先を手のひら側へ丸める（指の骨がないモデル用）
  const GR=new Float32Array(P.length);let GRIP=null;{const bi=M_.bones.indexOf('wrR'),ids=[],ws=[];for(let v=0;v<NV;v++){let w=0;for(let k=0;k<4;k++)if(SI[v*4+k]===bi)w+=SW[v*4+k];if(w>.4){ids.push(v);ws.push(w)}}
    if(ids.length>30){const V=i=>new THREE.Vector3(P[i*3],P[i*3+1],P[i*3+2]),c=new THREE.Vector3();for(const i of ids)c.add(V(i));c.divideScalar(ids.length);const W=JP.wrR||c.clone();
      const C=[0,0,0,0,0,0,0,0,0];for(const i of ids){const d=V(i).sub(c).toArray();for(let a=0;a<3;a++)for(let b=0;b<3;b++)C[a*3+b]+=d[a]*d[b]}const mul=v=>new THREE.Vector3(C[0]*v.x+C[1]*v.y+C[2]*v.z,C[3]*v.x+C[4]*v.y+C[5]*v.z,C[6]*v.x+C[7]*v.y+C[8]*v.z);
      let f=new THREE.Vector3(-1,-.5,.1);for(let i=0;i<50;i++)f=mul(f).normalize();if(f.dot(c.clone().sub(W))<0)f.negate();let g=new THREE.Vector3(.2,.1,1);for(let i=0;i<50;i++){g=mul(g);g.addScaledVector(f,-g.dot(f)).normalize()}const n=new THREE.Vector3().crossVectors(f,g).normalize();
      let L=0;for(const i of ids)L=Math.max(L,V(i).sub(W).dot(f));let tip=0,cnt=0;for(const i of ids){const r=V(i).sub(c);if(V(i).sub(W).dot(f)>L*.85){tip+=r.dot(n);cnt++}}if(cnt&&tip<0)n.negate();
      // 指を3つの関節（付け根・第2関節・第1関節）で順に曲げる。先の関節から順に回すと、手前の関節の回転で先がいっしょに動く
      const kn=L*.48,ax=new THREE.Vector3().crossVectors(f,n).normalize(),q=new THREE.Quaternion(),JT=[.56*L,.75*L,.875*L],JA=[.8,1.2,.6];
      const curl=(p0,thumb)=>{const t=p0.clone().sub(W).dot(f),pp=p0.clone();for(let k=2;k>=0;k--){const u=Math.min(1,Math.max(0,(t-JT[k])/.012+.5)),w=u*u*(3-2*u);if(w<=0)continue;const pv=W.clone().addScaledVector(f,JT[k]);q.setFromAxisAngle(ax,JA[k]*w*(1-.85*thumb));pp.sub(pv).applyQuaternion(q).add(pv)}return pp};
      ids.forEach((i,j)=>{const p=V(i),r0=p.clone().sub(W);if(r0.dot(f)<=JT[0]-.01)return;const tf=Math.min(1,Math.max(0,(r0.dot(g)/L-.54)/.05));/* 親指はあまり曲げない */const r=curl(p,tf).sub(p).multiplyScalar(Math.min(1,ws[j]*1.4));GR[i*3]=r.x;GR[i*3+1]=r.y;GR[i*3+2]=r.z});
      let gc=0,gn=0;for(const i of ids){const r=V(i).sub(W);if(r.dot(f)>JT[0]){const gg=r.dot(g)/L;if(gg<.54){gc+=gg;gn++}}}gc=gn?gc/gn:0;   /* 人差し指〜小指の幅の中心 */
      {let gs=0,gk=0;for(const i of ids){const r=V(i).sub(W);if(r.dot(f)>JT[1]){const gg=r.dot(g)/L;if(gg>.2&&gg<.54){gs+=gg;gk++}}}if(gk)gc=gs/gk}   /* 持ち手の穴は人差し指と中指の高さに（薬指・小指はその下でカップを支える） */
      // 曲げた指の中心線から、持ち手の穴を通る位置（中節のあたり）と、指の外側の向きを求める
      const cl=[];for(let tt=JT[0];tt<=.97*L;tt+=.02*L)cl.push(curl(W.clone().addScaledVector(f,tt).addScaledVector(g,gc*L),0));const c0=new THREE.Vector3();for(const v of cl)c0.add(v);c0.divideScalar(cl.length);
      const H=curl(W.clone().addScaledVector(f,(JT[1]+JT[2])/2).addScaledVector(g,gc*L),0),uo=new THREE.Vector3();
      const P0=cl[0],P1=H,P2=cl[cl.length-1],aa=P1.clone().sub(P0),bb=P2.clone().sub(P0),ab=new THREE.Vector3().crossVectors(aa,bb),cc=new THREE.Vector3().crossVectors(bb.clone().multiplyScalar(aa.lengthSq()).sub(aa.clone().multiplyScalar(bb.lengthSq())),ab).divideScalar(2*Math.max(1e-9,ab.lengthSq()));
      const ctr=P0.clone().add(cc);uo.copy(H).sub(ctr).normalize();const bar=ctr;   /* 持ち手の縦の部分は、曲げた指がつくる輪の内側（円の中心）に */
      GRIP={p:bar.clone().addScaledVector(uo,.016),u:uo,f:f.clone(),n:n.clone(),g:g.clone(),L};
      if(typeof window!=='undefined')window.__gripInfo={n:ids.length,L:+L.toFixed(3),f:f.toArray().map(x=>+x.toFixed(2)),nrm:n.toArray().map(x=>+x.toFixed(2))}}}
  // ---------- 2. skeleton (bound in the model's A-pose so that zero rotation = arms and legs straight down) ----------
  const WRZ={value:new Array(10).fill(0)};   // 関節ごとのしわの強さ（毎フレーム animChar が更新）
  const root=new THREE.Group(),J={},bones=[];const BN=M_.bones.concat(['clL','clR']);
  const bone=(n,par,wp,pw)=>{const b=new THREE.Bone();b.position.copy(wp).sub(pw);par.add(b);J[n]=b;return b};
  bone('hips',root,JP.hips,new THREE.Vector3());bone('spine',J.hips,JP.spine,JP.hips);bone('neck',J.spine,JP.neck,JP.spine);bone('head',J.neck,JP.head,JP.neck);
  // 鎖骨の骨（左右）：首の付け根から肩へ。腕を高く上げるとき、肩全体をいっしょに持ち上げる
  const CLP={};for(const S of['L','R']){const sp=JP['sh'+S];CLP[S]=new THREE.Vector3(sp.x*.18,sp.y+.012,sp.z+.012);bone('cl'+S,J.spine,CLP[S],JP.spine)}
  const DOWN=new THREE.Vector3(0,-1,0),dims={};
  for(const S of['L','R']){
    for(const[a,b,c_,par,pj]of[['sh','el','wr',J['cl'+S],CLP[S]],['th','kn','an',J.hips,JP.hips]]){
      const p0=JP[a+S],p1=JP[b+S],p2=JP[c_+S],d1=p1.clone().sub(p0),d2=p2.clone().sub(p1),l1=d1.length(),l2=d2.length();d1.normalize();d2.normalize();
      const q1=new THREE.Quaternion().setFromUnitVectors(DOWN,d1),qd=new THREE.Quaternion().setFromUnitVectors(d1,d2);
      const b1=new THREE.Bone();b1.position.copy(p0).sub(pj);b1.quaternion.copy(q1);par.add(b1);J[a+S]=b1;
      const b2=new THREE.Bone();b2.position.set(0,-l1,0);b2.quaternion.copy(q1.clone().invert().multiply(qd).multiply(q1));b1.add(b2);J[b+S]=b2;
      const b3=new THREE.Bone();b3.position.set(0,-l2,0);b2.add(b3);J[c_+S]=b3;
      if(a==='th'){b3.quaternion.copy(qd.clone().multiply(q1).invert())}
      dims[a+S]=[l1,l2]}}
  // 肩まわりの頂点の結び付けをなだらかに：腕を上げたとき、肩の丸み（三角筋）や袖が胴体に取り残されず、腕といっしょに動くように
  {const bix=n=>BN.indexOf(n),SP=bix('spine');for(const S of['L','R']){const B=bix('sh'+S),p0=JP['sh'+S],d1=JP['el'+S].clone().sub(p0),L=d1.length();d1.normalize();
    const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},r=new THREE.Vector3();
    for(let v=0;v<NV;v++){if(Math.sign(P[v*3])!==Math.sign(p0.x))continue;r.set(P[v*3]-p0.x,P[v*3+1]-p0.y,P[v*3+2]-p0.z);const s=r.dot(d1),rad=Math.sqrt(Math.max(0,r.lengthSq()-s*s));if(s<-.11||s>.45*L||rad>.13)continue;
      let wH=0,wB=0,slot=-1,lo=0;for(let k=0;k<4;k++){const bi=SI[v*4+k],w=SW[v*4+k];if(bi===B){wB=w;slot=k}if(bi===bix('neck')||bi===bix('head'))wH+=w}if(wH>.2)continue;
      // 腕の付け根から上へ向かってなだらかに腕の重みを減らす（脇の下・胸の中央は胴体のまま）
      const tgt=ss(-.05,.03,s)*(1-ss(.07,.1,rad));const blend=1-ss(.08,.12,r.length());const nw=wB+(Math.max(wB,tgt)-wB)*blend;if(Math.abs(nw-wB)<.01)continue;
      if(slot<0){let mn=9;for(let k=0;k<4;k++)if(SW[v*4+k]<mn){mn=SW[v*4+k];slot=k}SI[v*4+slot]=B;SW[v*4+slot]=0;wB=0}
      const rest=1-wB,nr=1-nw;for(let k=0;k<4;k++){if(k===slot)continue;SW[v*4+k]=rest>1e-5?SW[v*4+k]*nr/rest:0}SW[v*4+slot]=nw;
      if(rest<=1e-5){let sk=-1;for(let k=0;k<4;k++)if(k!==slot&&(SW[v*4+k]===0)){sk=k;break}if(sk>=0){SI[v*4+sk]=SP;SW[v*4+sk]=nr}}}}}
  // 鎖骨の重み：首の付け根〜肩の上（腋の下より上）の胴体の頂点を、肩に近いほど鎖骨の骨へ
  {const bix=n=>BN.indexOf(n),SP=bix('spine'),NK=bix('neck');for(const S of['L','R']){const C=bix('cl'+S),a=CLP[S],b=JP['sh'+S],ab=b.clone().sub(a),L2=ab.lengthSq(),ss=(x0,x1,x)=>{const t=clamp((x-x0)/(x1-x0),0,1);return t*t*(3-2*t)};
    for(let v=0;v<NV;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(Math.sign(x)!==Math.sign(b.x)||y<b.y-.075)continue;let ws=0,slS=-1;for(let k=0;k<4;k++){if(SI[v*4+k]===SP){ws=SW[v*4+k];slS=k}}if(ws<=.01)continue;
      const t=((x-a.x)*ab.x+(y-a.y)*ab.y+(z-a.z)*ab.z)/L2,px=a.x+ab.x*t,py=a.y+ab.y*t,pz=a.z+ab.z*t,rad=Math.hypot(x-px,y-py,z-pz);
      const wc=ss(.1,.9,t)*(1-ss(.07,.12,rad))*ss(b.y-.075,b.y-.035,y);if(wc<.01)continue;
      let sl=-1,mn=9;for(let k=0;k<4;k++){if(SI[v*4+k]===C){sl=k;break}if(k!==slS&&SW[v*4+k]<mn){mn=SW[v*4+k];sl=k}}if(SI[v*4+sl]!==C){const lost=SW[v*4+sl];SW[v*4+slS]+=lost;ws+=lost;SI[v*4+sl]=C;SW[v*4+sl]=0}
      const mv=ws*wc;SW[v*4+slS]-=mv;SW[v*4+sl]+=mv}}}
  for(const n of BN)bones.push(J[n]);
  root.updateMatrixWorld(true);
  // ---------- 3. per-vertex regions ----------
  const wOf=(v,bi)=>{let s=0;for(let k=0;k<4;k++)if(SI[v*4+k]===bi)s+=SW[v*4+k];return s};
  const bi=n=>BN.indexOf(n);const HIP=bi('hips'),SPN=bi('spine'),NEK=bi('neck'),HED=bi('head');
  const prm=(v,a,b)=>{const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z;return((P[v*3]-a.x)*ax+(P[v*3+1]-a.y)*ay+(P[v*3+2]-a.z)*az)/(ax*ax+ay*ay+az*az)};
  const armP=new Float32Array(NV).fill(-1),legP=new Float32Array(NV).fill(-1),tor=new Uint8Array(NV),foot=new Uint8Array(NV),hand=new Uint8Array(NV),headV=new Uint8Array(NV);
  for(let v=0;v<NV;v++){const wt=wOf(v,HIP)+wOf(v,SPN);if(wt>=.5)tor[v]=1;if(wOf(v,HED)+wOf(v,NEK)>.5)headV[v]=1;
    for(const S of['L','R']){const wa=wOf(v,bi('sh'+S))+wOf(v,bi('el'+S)),wh=wOf(v,bi('wr'+S));if(wh>.5)hand[v]=1;else if(wa+wh>.5){const u=prm(v,JP['sh'+S],JP['el'+S]);armP[v]=u<1?Math.max(u,0):1+clamp(prm(v,JP['el'+S],JP['wr'+S]),0,1)}
      const wl=wOf(v,bi('th'+S))+wOf(v,bi('kn'+S)),wf=wOf(v,bi('an'+S));if(wf>.5)foot[v]=1;else if(wl+wf>.5){const u=prm(v,JP['th'+S],JP['kn'+S]);legP[v]=u<1?Math.max(u,0):1+clamp(prm(v,JP['kn'+S],JP['an'+S]),0,1)}}}
  const waistY=JP.spine.y,collarY=JP.neck.y+.004,hemY=JP.thL.y-.01;
  let rN=0,zN=0,nN=0;for(let v=0;v<NV;v++)if(wOf(v,NEK)>.5&&Math.abs(P[v*3+1]-(JP.neck.y+.035))<.015){rN=Math.max(rN,Math.abs(P[v*3]));zN+=P[v*3+2];nN++}zN=nN?zN/nN:0;if(!rN)rN=.055;
  const hw=new Float32Array(NV);for(let v=0;v<NV;v++)hw[v]=wOf(v,HED);
  const under=v=>{const y=P[v*3+1];return y<collarY||(hw[v]<.25&&y<JP.neck.y+.075&&Math.hypot(P[v*3],P[v*3+2]-zN)>rN*1.35)};
  const trunk=v=>armP[v]<0&&legP[v]<0&&!hand[v]&&!foot[v]&&hw[v]<.5;
  const topMask=(sl)=>v=>!hand[v]&&under(v)&&((trunk(v)&&P[v*3+1]>hemY)||(armP[v]>=0&&armP[v]<=sl));
  const botMask=(lg)=>v=>!foot[v]&&P[v*3+1]<waistY+.02&&(trunk(v)||(legP[v]>=0&&legP[v]<=lg));
  // base-vertex normals
  const N=new Float32Array(NV*3);{const a=new THREE.Vector3(),b=new THREE.Vector3(),c2=new THREE.Vector3();for(let t=0;t<btri.length;t+=3){const i0=bmap[btri[t]],i1=bmap[btri[t+1]],i2=bmap[btri[t+2]];a.fromArray(P,i0*3);b.fromArray(P,i1*3).sub(a);c2.fromArray(P,i2*3).sub(a);b.cross(c2);for(const i of[i0,i1,i2]){N[i*3]+=b.x;N[i*3+1]+=b.y;N[i*3+2]+=b.z}}
    for(let i=0;i<NV;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l}}
  // ---------- 4. outfit definition ----------
  const O=c.outfit,TP=c.top,BT=c.bottom,EX=c.ex;const shells=[];let skirt=null,robe=false,shoe='#f2f2f2';
  const legOf=b=>b==='shorts'?.5:b==='skirt'?.38:2;
  if(O==='casual'){shells.push([topMask(.55),TP,.011]);shells.push([botMask(legOf(c.btm)),BT,.006]);if(c.btm==='skirt')skirt=[BT,.5]}
  else if(O==='outdoor'){shells.push([topMask(2),TP,.014]);shells.push([botMask(legOf(c.btm)),BT,.006]);if(c.btm==='skirt')skirt=[BT,.5];shoe='#6b4a30'}
  else if(O==='down'){shells.push([topMask(2),TP,.03]);shells.push([botMask(legOf(c.btm)),BT,.006]);if(c.btm==='skirt')skirt=[BT,.5];shoe='#6b4a30'}
  else if(O==='jersey'){shells.push([topMask(2),TP,.013]);shells.push([botMask(legOf(c.btm)),TP,.007]);if(c.btm==='skirt')skirt=[TP,.5];shoe='#fafafa'}
  else if(O==='yukata'){shells.push([topMask(1.75),'Y',.013]);shells.push([botMask(.4),'Y',.006]);robe=true;shoe='#c9a06a'}
  else if(O==='uniform'){if(m){shells.push([topMask(2),BT,.013]);shells.push([botMask(2),BT,.006]);shoe='#2a1d17'}else{shells.push([topMask(2),TP,.012]);shells.push([botMask(.35),BT,.006]);skirt=[BT,.42];shoe='#3a2a20'}}
  else if(O==='suit'){shells.push([topMask(2),TP,.014]);shells.push([botMask(2),BT,.006]);shoe='#1d1d1f'}
  else{shells.push([topMask(.45),TP,.011]);shells.push([botMask(.35),TP,.006]);skirt=[TP,.8];shoe='#c98a6a'}
  const gar=(GARM[m?'m':'f'][O]||null);if(gar&&!gar.every(k=>M_.proxies[k]))throw new Error('garment data');
  if(gar){shells.length=0;skirt=null;robe=false}
  const covered=new Uint8Array(NV);
  if(gar){for(const k of gar){if(M_.arr[k+'_del']){const d=arr(k+'_del');for(let v=0;v<NV;v++)if(d[v])covered[v]=1}}}
  else for(let v=0;v<NV;v++){if(foot[v])covered[v]=1;for(const s of shells)if(s[0](v)){covered[v]=1;break}}
  // ---------- 5. meshes ----------
  const skinned=[];const nR=bmap.length;
  const mkGeo=(sel,off,morph)=>{const pos=new Float32Array(nR*3),nor=new Float32Array(nR*3),si=new Uint16Array(nR*4),sw=new Float32Array(nR*4);
    for(let r=0;r<nR;r++){const v=bmap[r];for(let k=0;k<3;k++){pos[r*3+k]=P[v*3+k]+N[v*3+k]*off;nor[r*3+k]=N[v*3+k]}for(let k=0;k<4;k++){si[r*4+k]=SI[v*4+k];sw[r*4+k]=SW[v*4+k]}}
    const ix=[];for(let t=0;t<btri.length;t+=3){const a=bmap[btri[t]],b=bmap[btri[t+1]],c2=bmap[btri[t+2]];if(sel(a,b,c2))ix.push(btri[t],btri[t+1],btri[t+2])}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('normal',new THREE.BufferAttribute(nor,3));ge.setAttribute('uv',new THREE.BufferAttribute(buv,2));
    ge.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));ge.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));ge.setIndex(ix);
    if(morph){const mp=new Float32Array(nR*3);for(let r=0;r<nR;r++){const v=bmap[r];mp[r*3]=BL[v*3];mp[r*3+1]=BL[v*3+1];mp[r*3+2]=BL[v*3+2]}const mp2=new Float32Array(nR*3);for(let r=0;r<nR;r++){const v=bmap[r];mp2[r*3]=EXM[v*3];mp2[r*3+1]=EXM[v*3+1];mp2[r*3+2]=EXM[v*3+2]}const mp3=new Float32Array(nR*3);for(let r=0;r<nR;r++){const v=bmap[r];mp3[r*3]=GR[v*3];mp3[r*3+1]=GR[v*3+1];mp3[r*3+2]=GR[v*3+2]}ge.morphAttributes.position=[new THREE.BufferAttribute(mp,3),new THREE.BufferAttribute(mp2,3),new THREE.BufferAttribute(mp3,3)];ge.morphTargetsRelative=true}
    return ge};
  const addSkin=(ge,mat)=>{const k=new THREE.SkinnedMesh(ge,mat);k.castShadow=true;k.receiveShadow=true;k.frustumCulled=false;root.add(k);skinned.push(k);return k};
  const tone=new THREE.Color(c.skin),base=new THREE.Color('#fde6d6');const skinCol=new THREE.Color(clamp(tone.r/base.r,0,1.1),clamp(tone.g/base.g,0,1.1),clamp(tone.b/base.b,0,1.1)).multiplyScalar(.9);
  const skinAge=(c.age==='sen')?'old':(c.age==='mid')?'middleage':'young';
  const skinF=`skin_${skinAge}_${g}.jpg`;
  const skinMat=new THREE.MeshPhysicalMaterial({map:tex(skinF),color:skinCol,roughness:.72,sheen:.3,sheenRoughness:.7,sheenColor:new THREE.Color('#ffb8a0'),emissive:skinCol.clone().multiplyScalar(.2),emissiveMap:tex(skinF),envMapIntensity:.7});
  const body=addSkin(mkGeo((a,b,c2)=>!(covered[a]&&covered[b]&&covered[c2]),0,true),skinMat);
  const ytex=O==='yukata'&&opt.patternTex?opt.patternTex(TP,EX,0):null;if(ytex)ytex.repeat.set(10,10);
  for(const[mask,col,off]of shells){const mat=col==='Y'?new THREE.MeshStandardMaterial({map:ytex,roughness:.9,side:THREE.DoubleSide,normalMap:wrinkleTex(),normalScale:new THREE.Vector2(.8,.8)}):new THREE.MeshStandardMaterial({color:col,roughness:O==='down'?.6:.88,side:THREE.DoubleSide,normalMap:wrinkleTex(),normalScale:new THREE.Vector2(.8,.8)});
    addSkin(mkGeo((a,b,c2)=>mask(a)&&mask(b)&&mask(c2),off,false),mat).userData.wear=1}
  const inBody=new Uint8Array(NV);for(let k=0;k<bmap.length;k++)inBody[bmap[k]]=1;function covBody(v){return inBody[v]===1}
  // ---------- 6. head attachments: eyes, brows, lashes, hair ----------
  const hc=new THREE.Group();let top=-1e9,hx=0,hz0=1e9,hz1=-1e9;const eyeLvl=JP.head.y+(y1-y0)*K*0+0;
  let chin=1e9;for(let v=0;v<NV;v++)if(covBody(v)&&wOf(v,HED)>.9){const y=P[v*3+1];if(y>top)top=y;if(y<chin)chin=y}
  const rh=(top-chin)/2;for(let v=0;v<NV;v++)if(wOf(v,HED)>.9&&P[v*3+1]>top-rh){hx=Math.max(hx,Math.abs(P[v*3]));hz0=Math.min(hz0,P[v*3+2]);hz1=Math.max(hz1,P[v*3+2])}
  const hcW=new THREE.Vector3(0,top-rh,(hz0+hz1)/2);hc.position.copy(hcW).sub(JP.head);J.head.add(hc);J.hc=hc;
  // 顔の陰影をやわらげる：頭部の法線を「頭の中心から外向き」に少し寄せて、骨格の凹凸による影を抑える
  {const nn=body.geometry.attributes.normal,v3=new THREE.Vector3(),w3=new THREE.Vector3();for(let r=0;r<nR;r++){const v=bmap[r],k=hw[v]*.82;if(k<=0)continue;v3.set(P[v*3]-hcW.x,P[v*3+1]-hcW.y+rh*.2,P[v*3+2]-hcW.z).normalize();w3.fromBufferAttribute(nn,r).multiplyScalar(1-k).addScaledVector(v3,k).normalize();nn.setXYZ(r,w3.x,w3.y,w3.z)}nn.needsUpdate=true}
  const fit=(key,rel=hcW)=>{const e=M_.proxies[key],fi=arr(key+'_fi'),fw=arr(key+'_fw'),fo=arr(key+'_fo'),n=e.n;const pos=new Float32Array(n*3),mo=new Float32Array(n*3);
    const sc=ax=>{const s=e.scale[ax];if(!s)return .1*K;const k='xyz'.indexOf(ax);return Math.abs(P[s[0]*3+k]-P[s[1]*3+k])/s[2]};const sx=sc('x'),sy=sc('y'),sz=sc('z');
    for(let i=0;i<n;i++){for(let k=0;k<3;k++){let s=0,d=0;for(let j=0;j<3;j++){const v=fi[i*3+j],w=fw[i*3+j];s+=P[v*3+k]*w;d+=BL[v*3+k]*w}pos[i*3+k]=s+fo[i*3+k]*[sx,sy,sz][k]-rel.getComponent(k);mo[i*3+k]=d}}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('uv',new THREE.BufferAttribute(arr(key+'_uv'),2));ge.setIndex(new THREE.BufferAttribute(arr(key+'_tri'),1));ge.computeVertexNormals();return{ge,mo,fi,fw,n}};
  const ZERO=new THREE.Vector3(),garPts=[];
  const garment=(key)=>{const e=M_.proxies[key],f=fit(key,ZERO),n=f.n;garPts.push(f.ge.attributes.position.array);const si=new Uint16Array(n*4),sw=new Float32Array(n*4),acc=new Float32Array(BN.length);
    for(let i=0;i<n;i++){acc.fill(0);for(let j=0;j<3;j++){const v=f.fi[i*3+j],w=f.fw[i*3+j];for(let k=0;k<4;k++)acc[SI[v*4+k]]+=SW[v*4+k]*w}
      let tot=0;for(let k=0;k<4;k++){let b=0;for(let q2=1;q2<BN.length;q2++)if(acc[q2]>acc[b])b=q2;si[i*4+k]=b;sw[i*4+k]=Math.max(acc[b],0);tot+=sw[i*4+k];acc[b]=-9}for(let k=0;k<4;k++)sw[i*4+k]/=tot||1}
    f.ge.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));f.ge.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
    const TXO=O==='ref'?{c_fcas1:'c_ref_top.jpg',c_shoe5:'c_ref_shoe.jpg'}:{};const mat=new THREE.MeshStandardMaterial({map:e.tex?tex(TXO[key]||e.tex):null,roughness:key.startsWith('c_shoe')?.6:.88,side:THREE.DoubleSide});if(e.nor){mat.normalMap=tex(e.nor,true);mat.normalScale=new THREE.Vector2(1.2,1.2)}
    // 服のしわ：関節（肘・肩・膝・足の付け根・腰）の近くの頂点に「どの関節のしわか」と「関節の軸」を持たせ、
    // 関節の曲がり具合に応じて、軸を横切る向き（ひじの内側の輪じわ等）の折りじわを法線の凹凸として描く。伸びるとしわは消える
    {const ZJ=[null,['el','L','sh','wr',.085],['el','R','sh','wr',.085],['sh','L','sh','el',.1],['sh','R','sh','el',.1],['kn','L','th','an',.1],['kn','R','th','an',.1],['th','L','th','kn',.12],['th','R','th','kn',.12],['spine','','spine','',.13]];
      const pa=f.ge.attributes.position,wz=new Float32Array(n),ww=new Float32Array(n),ax=new Float32Array(n*3),q=new THREE.Vector3(),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
      for(let i=0;i<n;i++){q.fromBufferAttribute(pa,i);let best=0,bz=0,bax=null;for(let z=1;z<ZJ.length;z++){const[jn,S,a0,a1,R]=ZJ[z],jp=JP[jn+S];if(!jp)continue;const d=q.distanceTo(jp),w=1-ss(R*.45,R,d);if(w>best){best=w;bz=z;bax=a1?JP[a1+S].clone().sub(JP[a0+S]).normalize():new THREE.Vector3(0,1,0)}}
        wz[i]=bz;ww[i]=best;if(bax){ax[i*3]=bax.x;ax[i*3+1]=bax.y;ax[i*3+2]=bax.z}else ax[i*3+1]=1}
      f.ge.setAttribute('aWz',new THREE.BufferAttribute(wz,1));f.ge.setAttribute('aWw',new THREE.BufferAttribute(ww,1));f.ge.setAttribute('aWax',new THREE.BufferAttribute(ax,3));
      mat.onBeforeCompile=sh=>{sh.uniforms.wrkZ=WRZ;
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aWz;attribute float aWw;attribute vec3 aWax;uniform float wrkZ[10];varying float vWr;varying vec3 vBind;varying vec3 vAx;')
          .replace('#include <begin_vertex>','#include <begin_vertex>\nvWr=aWw*wrkZ[int(aWz+.5)];vBind=position;vAx=aWax;');
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWr;varying vec3 vBind;varying vec3 vAx;')
          .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 a=normalize(vAx),pp=normalize(cross(a,vec3(.31,.53,.79)));float u=dot(vBind,a),w=dot(vBind,pp),w2=dot(vBind,cross(a,pp));
 float f=.5+.5*sin(u*230.+2.4*sin(w*55.+u*35.)+1.6*sin(w2*47.));f=f*f;
 float base=.00016*sin(dot(vBind,vec3(97.,61.,143.))+2.*sin(dot(vBind,vec3(-13.,29.,17.))))*sin(dot(vBind,vec3(-53.,121.,37.))+1.7*sin(dot(vBind,vec3(19.,-23.,31.))));
 float h=vWr*.0032*f+base;vec3 spv=-vViewPosition,sx=dFdx(spv),sy=dFdy(spv);vec2 dh=vec2(dFdx(h),dFdy(h));vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
 normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2));}`)};mat.customProgramCacheKey=()=>'garwrk1'}
    const gm=addSkin(f.ge,mat);gm.userData.wear=1;return gm};
  if(gar)for(const k of gar)garment(k);
  /* 目の大きさのスライダー：まぶたのすき間だけでなく黒目も一緒に大きく／小さくする（白目ばかり増えて小さく見えないように） */
  const eyeK=clamp(1+.14*((c.eyeS==null?.5:c.eyeS)-.5),.86,1.12);
  const eyeG=[];{const f=fit('eyes'),p=f.ge.attributes.position,uvA=f.ge.attributes.uv,ix=f.ge.index.array,em=new THREE.MeshStandardMaterial({map:tex('eye_'+eyeFile(c.eye)+'.png'),roughness:.12,alphaTest:.5});if(false&&!m&&!kid){em.emissive=new THREE.Color(.13,.13,.13);em.emissiveMap=em.map}
    for(const s of[1,-1]){let cx=0,cy=0,cz=0,n=0;for(let i=0;i<p.count;i++)if(Math.sign(p.getX(i))===s){cx+=p.getX(i);cy+=p.getY(i);cz+=p.getZ(i);n++}if(!n)continue;cx/=n;cy/=n;cz/=n;
      const pos=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){pos[i*3]=p.getX(i)-cx;pos[i*3+1]=p.getY(i)-cy;pos[i*3+2]=p.getZ(i)-cz}
      const sub=[];for(let i=0;i<ix.length;i+=3)if(Math.sign(p.getX(ix[i]))===s)sub.push(ix[i],ix[i+1],ix[i+2]);
      const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('uv',uvA);ge.setIndex(sub);ge.computeVertexNormals();const g2=new THREE.Group();g2.position.set(cx,cy,cz);const em_=new THREE.Mesh(ge,em);em_.scale.set(eyeK*(1+Math.max(0,eyeWK-1)*.45),eyeK,1);g2.add(em_);hc.add(g2);eyeG.push(g2);
        // 目の光（キャッチライト）：瞳の左上に小さな白い点。目が生き生きとして、やさしい印象になる（まぶたを閉じると隠れる）
        {let r=0;for(let i=0;i<p.count;i++)if(Math.sign(p.getX(i))===s)r=Math.max(r,Math.abs(p.getZ(i)-cz));r*=eyeK;
          const cl=new THREE.Mesh(new THREE.CircleGeometry(r*.065,14),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.92,depthWrite:false}));
          const ox=.1*r,oy=.13*r;cl.position.set(cx+ox,cy+oy,cz+Math.sqrt(Math.max(0,r*r-ox*ox-oy*oy))+r*.03);cl.renderOrder=4;hc.add(cl);(hc.userData.catch||(hc.userData.catch=[])).push(cl)}}}
  if(M_.proxies.teeth&&c.exp==='grin'){const f=fit('teeth');
    // 歯並びをそろえる：表情や顔の調整で歯が1本ずつ歪まないよう、元の整った歯列の形のまま、上あご・下あごごとに位置と大きさだけを合わせる
    {const e=M_.proxies.teeth,V0=arr('V'),fi=f.fi,fw=f.fw,fo=arr('teeth_fo'),n=f.n,p=f.ge.attributes.position,N0=new Float32Array(n*3);
      const sc=ax=>{const q=e.scale[ax];if(!q)return .1;const k='xyz'.indexOf(ax);return Math.abs(V0[q[0]*3+k]-V0[q[1]*3+k])/q[2]},S3=[sc('x'),sc('y'),sc('z')];
      let y0=1e9,y1=-1e9;for(let i=0;i<n;i++){for(let k=0;k<3;k++){let v=0;for(let j=0;j<3;j++)v+=V0[fi[i*3+j]*3+k]*fw[i*3+j];N0[i*3+k]=v+fo[i*3+k]*S3[k]}y0=Math.min(y0,N0[i*3+1]);y1=Math.max(y1,N0[i*3+1])}
      // 歯は1本ずつ別の部品（歯ぐきは大きな1部品）。部品ごとに「上の歯／下の歯／歯ぐき」を判定する
      const A=p.array,par=new Int32Array(n).map((_,i)=>i),fd=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x},key=new Map();
      for(let i=0;i<n;i++){const k=Math.round(N0[i*3]/S3[0]*400)+','+Math.round(N0[i*3+1]/S3[1]*400)+','+Math.round(N0[i*3+2]/S3[2]*400);if(key.has(k))par[fd(i)]=fd(key.get(k));else key.set(k,i)}
      {const ti=f.ge.index.array;for(let t=0;t<ti.length;t+=3){const a=fd(ti[t]);par[fd(ti[t+1])]=a;par[fd(ti[t+2])]=a}}
      const CP={};for(let i=0;i<n;i++){const r=fd(i),q=CP[r]||(CP[r]={c:0,y:0,z:0,y0:1e9,y1:-1e9});q.c++;q.y+=A[i*3+1];q.z+=A[i*3+2];q.y0=Math.min(q.y0,A[i*3+1]);q.y1=Math.max(q.y1,A[i*3+1])}
      const TC=Object.values(CP).filter(q=>q.c<n*.2);let my=0,zMax=-1e9,zMin=1e9;const hs=[];for(const q of TC){q.y/=q.c;q.z/=q.c;my+=q.y/TC.length;zMax=Math.max(zMax,q.z);zMin=Math.min(zMin,q.z);hs.push(q.y1-q.y0)}hs.sort((a,b)=>a-b);
      const ts=hs[hs.length>>1]||.008,row=new Int8Array(n).fill(-1),frn=new Uint8Array(n);for(let i=0;i<n;i++){const q=CP[fd(i)];if(q.c<n*.2){row[i]=q.y>my?1:0;frn[i]=q.z>zMax-(zMax-zMin)*.5?1:0}}
      // 下の歯が上の歯のすき間から突き出て見えないよう、下の歯列を上の歯の下端より少し下・少し奥へ
      {let uMin=1e9,lMax=-1e9;for(let i=0;i<n;i++)if(frn[i]){if(row[i]===1)uMin=Math.min(uMin,A[i*3+1]);else lMax=Math.max(lMax,A[i*3+1])}
        const dy=Math.min(0,uMin-.12*ts-lMax),ymid=(uMin+lMax)/2;for(let i=0;i<n;i++)if(row[i]===0||(row[i]<0&&A[i*3+1]<ymid)){A[i*3+1]+=dy;A[i*3+2]-=.25*ts}}
      // 歯と歯の溝を埋める：歯列のすぐ裏に、歯と同じ色の帯を歯列のカーブに沿って入れる（先端のラインもなめらかにそろう）
      {const uvA=f.ge.attributes.uv.array,NB=32,rp=[],ru=[],ri=[];
        for(const up of[1]){let xr=0;for(let i=0;i<n;i++)if(row[i]===up&&frn[i])xr=Math.max(xr,Math.abs(A[i*3]));if(!xr)continue;
          const zf=new Float32Array(NB+1).fill(-1e9),ed=new Float32Array(NB+1).fill(up?1e9:-1e9),ot=new Float32Array(NB+1).fill(up?-1e9:1e9),bw=2*xr/NB;let iu=-1,zb=-1e9;
          for(let i=0;i<n;i++)if(row[i]===up&&frn[i]){const y=A[i*3+1],z=A[i*3+2],fx=(A[i*3]+xr)/bw;if(z>zb){zb=z;iu=i}
            for(let j=Math.max(0,Math.ceil(fx-1.2));j<=Math.min(NB,Math.floor(fx+1.2));j++){zf[j]=Math.max(zf[j],z);if(up){ed[j]=Math.min(ed[j],y);ot[j]=Math.max(ot[j],y)}else{ed[j]=Math.max(ed[j],y);ot[j]=Math.min(ot[j],y)}}}
          const smo=(a,it)=>{for(let q=0;q<it;q++){const c2=a.slice();for(let j=1;j<NB;j++)a[j]=(c2[j-1]+2*c2[j]+c2[j+1])/4}};smo(ed,5);smo(ot,3);smo(zf,2);
          const b0=rp.length/3,e=.04*ts;for(let j=0;j<=NB;j++){const x=-xr+j*bw,z=zf[j]-.16*ts;rp.push(x,ed[j]+(up?e:-e),z,x,ot[j],z);ru.push(uvA[iu*2],uvA[iu*2+1],uvA[iu*2],uvA[iu*2+1]);if(j<NB){const q=b0+j*2;ri.push(q,q+1,q+2,q+1,q+3,q+2)}}}
        if(rp.length){const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));sg.setIndex(ri);const nr=new Float32Array(rp.length);for(let q=2;q<nr.length;q+=3)nr[q]=1;sg.setAttribute('normal',new THREE.BufferAttribute(nr,3));
          hc.add(new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:'#e4dccb',roughness:.3,side:THREE.DoubleSide})))}}
      p.needsUpdate=true;f.ge.computeVertexNormals()}
    {const p=f.ge.attributes.position;let z0=1e9,z1=-1e9,xm=0;for(let i=0;i<p.count;i++){z0=Math.min(z0,p.getZ(i));z1=Math.max(z1,p.getZ(i));xm=Math.max(xm,Math.abs(p.getX(i)))}
      const col=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const d=(p.getZ(i)-z0)/(z1-z0||1),side=1-Math.abs(p.getX(i))/(xm||1);const u=clamp((d-.45)/.5,0,1),k=.55+.45*u*u*(3-2*u)*(.85+.15*side);col[i*3]=k;col[i*3+1]=k*.9;col[i*3+2]=k*.9}
      f.ge.setAttribute('color',new THREE.BufferAttribute(col,3));hc.add(new THREE.Mesh(f.ge,new THREE.MeshStandardMaterial({map:tex('teeth.png'),vertexColors:true,color:'#fff8ee',roughness:.22,side:THREE.DoubleSide})))}
    // 口の奥：桃色の玉（舌・上あごの色）で、開いた口の中を黒くしない
    if(c.exp==='grin'){const p=f.ge.attributes.position;let cx=0,cy=0,cz=0;for(let i=0;i<p.count;i++){cx+=p.getX(i);cy+=p.getY(i);cz+=p.getZ(i)}cx/=p.count;cy/=p.count;cz/=p.count;const bk=new THREE.Mesh(new THREE.SphereGeometry(.02,12,10),new THREE.MeshStandardMaterial({color:'#c8707a',emissive:'#4a1c22',roughness:.6}));bk.position.set(cx,cy,cz-.012);hc.add(bk)}}
  const hairDark=new THREE.Color(sen&&false?'#888':c.hairC).multiplyScalar(.55);
  // 眉の高さ：皮膚は動かさず、眉毛のパーツだけを額の曲面に沿って上下させる
  const browShift=ge=>{const bh=c.browH||0,ba=(c.browA||0)*.3;if(!bh&&!ba)return;const d=bh>0?bh*.017:bh*.007,cell=.006,fm=new Map();
    for(let v=0;v<NV;v++){if(!inBody[v]||hw[v]<.9||P[v*3+2]<hcW.z)continue;const k=Math.round(P[v*3]/cell)+','+Math.round(P[v*3+1]/cell),z=fm.get(k);if(z===undefined||P[v*3+2]>z)fm.set(k,P[v*3+2])}
    const front=(x,y)=>{let s=0,n=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const z=fm.get((Math.round(x/cell)+a)+','+(Math.round(y/cell)+b));if(z!==undefined){s+=z;n++}}return n?s/n:null};
    const p=ge.attributes.position,cen={};for(const s of[1,-1]){let sx=0,sy=0,n=0;for(let i=0;i<p.count;i++)if(Math.sign(p.getX(i))===s){sx+=p.getX(i);sy+=p.getY(i);n++}cen[s]=[sx/(n||1),sy/(n||1)]}
    for(let i=0;i<p.count;i++){const s=Math.sign(p.getX(i))||1,cx=cen[s][0],cy=cen[s][1],th=ba*s,dx=p.getX(i)-cx,dy=p.getY(i)-cy,nx=cx+dx*Math.cos(th)-dy*Math.sin(th),ny=cy+dx*Math.sin(th)+dy*Math.cos(th)+d;
      const z0=front(p.getX(i)+hcW.x,p.getY(i)+hcW.y),z1=front(nx+hcW.x,ny+hcW.y);p.setX(i,nx);p.setY(i,ny);if(z0!==null&&z1!==null)p.setZ(i,p.getZ(i)+(z1-z0))}
    p.needsUpdate=true;ge.computeVertexNormals()};
  {const f=fit(m?'brow2':'brow1');browShift(f.ge);hc.add(new THREE.Mesh(f.ge,new THREE.MeshStandardMaterial({map:tex((m?'brow2':'brow1')+'.png'),color:hairDark.clone().addScalar(.25),transparent:true,alphaTest:.12,roughness:.8,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})))}
  let lash=null;{const f=fit('lash');
    
f.ge.morphAttributes.position=[new THREE.BufferAttribute(f.mo,3)];f.ge.morphTargetsRelative=true;lash=new THREE.Mesh(f.ge,new THREE.MeshStandardMaterial({map:tex('lash.png'),transparent:true,alphaTest:.1,roughness:.8,side:THREE.DoubleSide,depthWrite:false}));lash.visible=!m||true;hc.add(lash)}
  const HATS={knit:'a_beanie',cap:'a_newsboy',straw:'a_cloche',fedora:'a_fedora'};
  const hatKey=HATS[c.acc]&&M_.proxies[HATS[c.acc]]?HATS[c.acc]:null;let hatF=null,hatS=null;
  if(hatKey){hatF=fit(hatKey);const NA=48,NE=24,hb=new Float32Array(NA*NE),hp=hatF.ge.attributes.position.array,T2=Math.PI*2;
    const put=(x,y,z)=>{const r=Math.hypot(x,y,z);if(r<1e-4)return;const a=Math.floor(((Math.atan2(x,z)/T2+1)%1)*NA)%NA,e=clamp(Math.floor((Math.asin(y/r)/Math.PI+.5)*NE),0,NE-1);if(!hb[e*NA+a]||r<hb[e*NA+a])hb[e*NA+a]=r};
    {const ix=hatF.ge.index.array,S=6;for(let k=0;k<ix.length;k+=3){const a=ix[k]*3,b=ix[k+1]*3,c2=ix[k+2]*3;for(let u=0;u<=S;u++)for(let v=0;v<=S-u;v++){const wa=u/S,wb=v/S,wc=1-wa-wb;put(hp[a]*wa+hp[b]*wb+hp[c2]*wc,hp[a+1]*wa+hp[b+1]*wb+hp[c2+1]*wc,hp[a+2]*wa+hp[b+2]*wb+hp[c2+2]*wc)}}}
    // fill small holes between sparse hat vertices
    for(let pass=0;pass<4;pass++){const c2=hb.slice();for(let e=0;e<NE;e++)for(let a=0;a<NA;a++){if(c2[e*NA+a])continue;let s=0,n=0;for(let de=-1;de<=1;de++)for(let da=-1;da<=1;da++){const ee=e+de;if(ee<0||ee>=NE)continue;const v=c2[ee*NA+(a+da+NA)%NA];if(v){s+=v;n++}}if(n>=(pass<2?3:4))hb[e*NA+a]=s/n}}
    // one more ring of safety around the covered area, using the smallest nearby hat radius
    {const c2=hb.slice();for(let e=0;e<NE;e++)for(let a=0;a<NA;a++){if(!c2[e*NA+a])continue;let mn=0;for(let de=-1;de<=1;de++)for(let da=-1;da<=1;da++){const ee=e+de;if(ee<0||ee>=NE)continue;const v=c2[ee*NA+(a+da+NA)%NA];if(v&&(!mn||v<mn))mn=v}hb[e*NA+a]=mn}}
    const sk=new Float32Array(NA*NE);for(let v=0;v<NV;v++){if(!inBody[v]||hw[v]<.9)continue;const dx=P[v*3]-hcW.x,dy=P[v*3+1]-hcW.y,dz=P[v*3+2]-hcW.z,r=Math.hypot(dx,dy,dz);if(r<1e-4)continue;const a=Math.floor(((Math.atan2(dx,dz)/T2+1)%1)*NA)%NA,e=clamp(Math.floor((Math.asin(dy/r)/Math.PI+.5)*NE),0,NE-1);if(r>sk[e*NA+a])sk[e*NA+a]=r}
    hatS=(x,y,z)=>{const r=Math.hypot(x,y,z);if(r<1e-4)return 0;const a=Math.floor(((Math.atan2(x,z)/T2+1)%1)*NA)%NA,e=clamp(Math.floor((Math.asin(y/r)/Math.PI+.5)*NE),0,NE-1),h=hb[e*NA+a];if(!h)return 0;const s=sk[e*NA+a];if(s&&h-s>.03)return 0;return s?Math.min(h-.007,s+.003):h-.007}}
  let hairPos=null;const mkHair=(hk,filt)=>{const e=M_.proxies[hk];const f=fit(hk);if(filt&&!filt(f.ge))return;const hairPos=f.ge.attributes.position.array;hairAll.push(hairPos);
    
    if(hatS){for(let i=0;i<hairPos.length;i+=3){const lim=hatS(hairPos[i],hairPos[i+1],hairPos[i+2]);if(lim){const r=Math.hypot(hairPos[i],hairPos[i+1],hairPos[i+2]),mx=lim;if(r>mx){const k=mx/r;hairPos[i]*=k;hairPos[i+1]*=k;hairPos[i+2]*=k}}}f.ge.computeVertexNormals()}
    // 頭の中心から外向きのなめらかな法線＋毛束の凹凸（法線マップ）で、板の塊ではなく髪の流れとして光らせる
    {const p=f.ge.attributes.position,nn=f.ge.attributes.normal,v=new THREE.Vector3(),w=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.y+=rh*.25;v.normalize();w.fromBufferAttribute(nn,i);if(w.dot(v)<0)w.negate();v.multiplyScalar(.7).addScaledVector(w,.3).normalize();nn.setXYZ(i,v.x,v.y,v.z)}}
    // 顔にかかる髪：顔との間にすき間があるところほど毛束を間引いて、透け感を出す
    {const NA=48,NE=24,sb=new Float32Array(NA*NE),T2=Math.PI*2;for(let v=0;v<NV;v++){if(!inBody[v]||hw[v]<.9)continue;const dx=P[v*3]-hcW.x,dy=P[v*3+1]-hcW.y,dz=P[v*3+2]-hcW.z,r=Math.hypot(dx,dy,dz);if(r<1e-4)continue;const a=Math.floor(((Math.atan2(dx,dz)/T2+1)%1)*NA)%NA,e=clamp(Math.floor((Math.asin(dy/r)/Math.PI+.5)*NE),0,NE-1);if(r>sb[e*NA+a])sb[e*NA+a]=r}
      const sm=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)},p=f.ge.attributes.position,col=new Float32Array(p.count*4);
      for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,y,z)||1,az=Math.atan2(x,z),el=Math.asin(y/r),aa=Math.abs(az);
        const a=Math.floor(((az/T2+1)%1)*NA)%NA,e=clamp(Math.floor((el/Math.PI+.5)*NE),0,NE-1),skin=sb[e*NA+a]||r;
        const line=aa<1.25?lerp(.5,-.05,sm(.45,1.25,aa)):-.05;const face=(1-sm(line-.1,line+.12,el))*(1-sm(1.15,1.5,aa))*sm(-1.2,-.9,el);
        const gap=r-skin,sh=.5+.5*sm(.002,.03,gap);col[i*4]=sh;col[i*4+1]=sh;col[i*4+2]=sh*1.04;col[i*4+3]=1-.55*face*sm(.004,.02,gap)}   // 根元・内側は濃い黒、外側はわずかに明るいチャコール
      f.ge.setAttribute('color',new THREE.BufferAttribute(col,4))}
    const hcol=new THREE.Color(c.hairC);
    const hm=new THREE.MeshPhysicalMaterial({map:tex(e.tex),alphaMap:e.alphaTex?tex(e.alphaTex,true):null,normalMap:e.nor?tex(e.nor,true):null,normalScale:new THREE.Vector2(.9,.9),color:hcol.clone().multiplyScalar(1.6),alphaTest:.45,vertexColors:true,alphaToCoverage:true,transparent:false,depthWrite:true,roughness:1,metalness:0,roughnessMap:hairRough(),anisotropy:.7,anisotropyRotation:0,side:THREE.DoubleSide,sheen:.35,sheenRoughness:.6,sheenColor:new THREE.Color(0x4a423e)});
    hm.normalScale.set(.5,.5);if(!hm.normalMap)hm.normalMap=hairStrandN();
    hm.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <alphatest_fragment>',`#ifdef USE_COLOR_ALPHA
float thin=clamp((1.-vColor.a)*1.8,0.,.8);
#ifdef USE_MAP
float sv=.5+.5*sin(vMapUv.x*2600.+sin(vMapUv.y*90.)*3.);
diffuseColor.a=diffuseColor.a/max(vColor.a,.001)*(1.-thin*(.5+.16*sv));
#endif
#endif
#include <alphatest_fragment>`).replace('#include <dithering_fragment>',`#include <dithering_fragment>
// 計算できない画素（毛の向きが決まらない所）で真っ白・真っ黒に飛ばないようにする
if(!(gl_FragColor.r==gl_FragColor.r&&gl_FragColor.g==gl_FragColor.g&&gl_FragColor.b==gl_FragColor.b))gl_FragColor.rgb=vec3(.02);gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(.62,.58,.55));   // 黒髪が白く飛ばない上限`)};hm.customProgramCacheKey=()=>'hairthin6';
    const h=new THREE.Mesh(f.ge,hm);h.castShadow=true;hc.add(h);
    // 2パス目：同じ形を半透明で重ね、芯の外側の薄い毛先をふわっと透けさせる（奥行きは書かないので並び順が破綻しない）
    const softHair=(op,key)=>{const m2=hm.clone();m2.transparent=true;m2.depthWrite=false;m2.opacity=op;m2.alphaTest=.02;m2.alphaToCoverage=false;m2.sheen=.5;m2.onBeforeCompile=hm.onBeforeCompile;m2.customProgramCacheKey=()=>key;return m2};
    const h2=new THREE.Mesh(f.ge,softHair(.75,'hairthin6s'));h2.renderOrder=2;hc.add(h2);
    // 外側の薄い毛のレイヤー：法線方向へ数mm浮かせ（頭頂ほど多く）、ヘルメットのような一枚感をなくす
    if(!hatKey){const g2=f.ge.clone(),p2=g2.attributes.position,n2=g2.attributes.normal;for(let i=0;i<p2.count;i++){const ny=n2.getY(i),o=.004+.004*Math.max(0,ny);p2.setXYZ(i,p2.getX(i)+n2.getX(i)*o,p2.getY(i)+n2.getY(i)*o,p2.getZ(i)+n2.getZ(i)*o)}
      const h3=new THREE.Mesh(g2,softHair(.3,'hairthin6o'));h3.renderOrder=3;hc.add(h3)}};
  const hairAll=[];{const HM=HAIRMAP[c.hair]||HAIRMAP.bob;const cut=!m&&HM[4]&&eyeG.length?HM[4]:0;mkHair('hair_'+HM[m?1:0],cut?ge=>{   // ミディアム：あごより下の毛先を縮めて、肩につく長さにする
      const p=ge.attributes.position,ht=Math.abs(eyeG[0].position.x),yC=eyeG[0].position.y-4.2*ht;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<yC){const d=yC-y;p.setY(i,yC-d*cut-d*d*.0)}}ge.computeVertexNormals();return true}:null);
    // 前髪：別の髪型の前髪部分だけを切り出して重ねる（額の前・眉の上〜目のあたり）
    if(HM[2]&&!m&&eyeG.length){const ht=Math.abs(eyeG[0].position.x),yE=eyeG[0].position.y,zF=eyeG[0].position.z;
      mkHair('hair_'+HM[2],ge=>{const p=ge.attributes.position,ix=ge.index.array,keep=[];const ok=i=>{const x=p.getX(i),y=p.getY(i),z=p.getZ(i);return z>zF-1.3*ht&&y>yE+(HM[3]??.15)*ht&&Math.abs(x)<2.3*ht};
        for(let t=0;t<ix.length;t+=3)if(ok(ix[t])&&ok(ix[t+1])&&ok(ix[t+2]))keep.push(ix[t],ix[t+1],ix[t+2]);if(!keep.length)return false;ge.setIndex(keep);ge.computeVertexNormals();return true})}
    hairPos=hairAll.length?(hairAll.length===1?hairAll[0]:Float32Array.from(hairAll.flatMap(a=>Array.from(a)))):null}
  // ---------- 7. procedural extras (shoes, skirt / robe, scarf, hats, glasses) ----------
  const std=(col,o={})=>new THREE.MeshStandardMaterial({color:col,roughness:.85,...o});
  const ring=(y,tol,pred)=>{let rx=0,rf=0,rb=0;for(let v=0;v<NV;v++)if(pred(v)&&Math.abs(P[v*3+1]-y)<tol){rx=Math.max(rx,Math.abs(P[v*3]));rf=Math.max(rf,P[v*3+2]);rb=Math.max(rb,-P[v*3+2])}return{rx,rz:(rf+rb)/2,zc:(rf-rb)/2,rf,rb}};
  const wst=ring(waistY,.02,v=>tor[v]),hip=ring(JP.thL.y,.03,v=>tor[v]||legP[v]>=0),nk=ring(JP.neck.y+.01,.02,v=>wOf(v,NEK)>.3||tor[v]&&Math.abs(P[v*3])<.08),chest=ring(lerp(waistY,JP.neck.y,.6),.03,v=>tor[v]);
  const ankleY=JP.anL.y;
  if(!gar)for(const S of['L','R']){const bx=new THREE.Box3();const an=bi('an'+S);for(let v=0;v<NV;v++)if(wOf(v,an)>.5){bx.expandByPoint(new THREE.Vector3(P[v*3],P[v*3+1],P[v*3+2]))}
    const sz=bx.getSize(new THREE.Vector3()),ce=bx.getCenter(new THREE.Vector3());const hgt=Math.min(sz.y,JP['an'+S].y+.03);
    const sh=new THREE.Mesh(new RoundedBoxGeometry(sz.x*1.12,hgt,sz.z*1.06,3,Math.min(sz.x,hgt)*.42),std(shoe,{roughness:.6}));sh.castShadow=true;
    sh.position.set(ce.x,hgt/2,ce.z).sub(JP['an'+S]);J['an'+S].add(sh);sh.userData.wear=1;
    const so=new THREE.Mesh(new RoundedBoxGeometry(sz.x*1.16,.02,sz.z*1.08,2,.008),std('#3a3a3a'));so.position.set(ce.x,.01,ce.z).sub(JP['an'+S]);J['an'+S].add(so);so.userData.wear=1}
  const ell=(r0x,r0z,r1x,r1z,L,mat)=>{const ge=new THREE.CylinderGeometry(1,1,L,28,6,true),p=ge.attributes.position;for(let k=0;k<p.count;k++){const t=.5-p.getY(k)/L;p.setX(k,p.getX(k)*lerp(r0x,r1x,t));p.setZ(k,p.getZ(k)*lerp(r0z,r1z,t))}ge.computeVertexNormals();const me=new THREE.Mesh(ge,mat);me.castShadow=true;return me};
  if(skirt||robe){const L=robe?(waistY-ankleY-.06):Math.max(.12,(waistY-JP.knL.y)*(skirt[1]*1.35));const sk=new THREE.Group();sk.position.set(0,waistY-JP.hips.y,wst.zc);J.hips.add(sk);
    const mat=robe?new THREE.MeshStandardMaterial({map:ytex,roughness:.9,side:THREE.DoubleSide}):std(skirt[0],{side:THREE.DoubleSide});
    const fl=robe?1.12:1.55+.25*(skirt?skirt[1]:0);const me=ell(wst.rx*1.06,wst.rz*1.08,hip.rx*fl,hip.rz*fl*1.05,L,mat);me.position.y=-L/2+.01;sk.add(me);J.skirt=sk;me.userData.wear=1;me.userData.fit=1}
  if(robe){const ob=ell(wst.rx*1.1,wst.rz*1.14,wst.rx*1.1,wst.rz*1.14,.13,std(BT,{roughness:.7}));ob.position.set(0,.06,wst.zc);J.spine.add(ob);ob.userData.wear=1;ob.userData.fit=1;
    if(!m){const bw=new THREE.Mesh(new RoundedBoxGeometry(wst.rx*1.5,.14,.07,2,.02),std(BT,{roughness:.7}));bw.position.set(0,.07,wst.zc-wst.rz*1.25);J.spine.add(bw);bw.userData.wear=1}
    for(const S of['L','R']){const sl=new THREE.Mesh(new RoundedBoxGeometry(.07,dims['sh'+S][0]*1.5,.2,2,.02),new THREE.MeshStandardMaterial({map:ytex,roughness:.9}));sl.position.set(0,-dims['sh'+S][0]*.95,-.03);sl.castShadow=true;J['sh'+S].add(sl);sl.userData.wear=1}}
  if(!gar){const cc=O==='suit'?'#f5f5f5':O==='yukata'?EX:(O==='uniform'&&m)?BT:TP;const cl=new THREE.Mesh(new THREE.TorusGeometry(1,.16,8,28),std(cc));cl.rotation.x=Math.PI/2-.3;cl.scale.set(nk.rx*1.42,nk.rz*1.5,nk.rx*.75);cl.position.set(0,collarY-JP.spine.y-.022,nk.zc+.004);J.spine.add(cl);cl.userData.collar=1}
  // ---- 小物：頭・髪・体・服の表面を測り、その外側に沿わせて作る（食い込み防止） ----
  const obs=[];for(let v=0;v<NV;v++)if(inBody[v]&&P[v*3+1]>JP.spine.y)obs.push(P[v*3],P[v*3+1],P[v*3+2]);
  for(const a of garPts)for(let i=0;i<a.length;i+=3)if(a[i+1]>JP.spine.y)obs.push(a[i],a[i+1],a[i+2]);
  if(hairPos)for(let i=0;i<hairPos.length;i+=3)obs.push(hairPos[i]+hcW.x,hairPos[i+1]+hcW.y,hairPos[i+2]+hcW.z);
  const fab=(col,kind,o={})=>new THREE.MeshStandardMaterial({color:col,roughness:.95,normalMap:fabricTex(kind),side:THREE.DoubleSide,...o});
  const TAU=Math.PI*2;
  const smooth=(b,NA,NE)=>{for(let pass=0;pass<2;pass++){const c2=b.slice();for(let e=0;e<NE;e++)for(let a=0;a<NA;a++){let mx=0,s=0,n=0;for(let de=-1;de<=1;de++)for(let da=-1;da<=1;da++){const ee=e+de;if(ee<0||ee>=NE)continue;const v=c2[ee*NA+(a+da+NA)%NA];if(v>mx)mx=v;s+=v;n++}b[e*NA+a]=Math.max(c2[e*NA+a],mx*.985,s/n)}}};
  const dirWrap=(C,NA=40,NE=20)=>{const b=new Float32Array(NA*NE);for(let i=0;i<obs.length;i+=3){const dx=obs[i]-C.x,dy=obs[i+1]-C.y,dz=obs[i+2]-C.z,r=Math.hypot(dx,dy,dz);if(r<1e-4||r>.28)continue;const a=Math.floor(((Math.atan2(dx,dz)/TAU+1)%1)*NA)%NA,e=clamp(Math.floor((Math.asin(dy/r)/Math.PI+.5)*NE),0,NE-1);if(r>b[e*NA+a])b[e*NA+a]=r}
    smooth(b,NA,NE);return(az,el)=>{const fa=((az/TAU+1)%1)*NA-.5,fe=(el/Math.PI+.5)*NE-.5,a0=Math.floor(fa),e0=clamp(Math.floor(fe),0,NE-2),ta=fa-a0,te=clamp(fe-e0,0,1),g2=(a,e)=>b[e*NA+((a%NA)+NA)%NA];return lerp(lerp(g2(a0,e0),g2(a0+1,e0),ta),lerp(g2(a0,e0+1),g2(a0+1,e0+1),ta),te)}};
  const ringWrap=(cx,cz,y0,y1,cap,NA=40)=>{const b=new Float32Array(NA);for(let i=0;i<obs.length;i+=3){const y=obs[i+1];if(y<y0||y>y1)continue;const dx=obs[i]-cx,dz=obs[i+2]-cz,r=Math.hypot(dx,dz);if(r>cap)continue;const a=Math.floor(((Math.atan2(dx,dz)/TAU+1)%1)*NA)%NA;if(r>b[a])b[a]=r}
    smooth(b,NA,1);return az=>{const fa=((az/TAU+1)%1)*NA-.5,a0=Math.floor(fa),ta=fa-a0,g2=a=>b[((a%NA)+NA)%NA];return lerp(g2(a0),g2(a0+1),ta)}};
  // rows(az) -> [x,y,z] grid surface
  const grid=(rows,NA=48,closed=true)=>{const pos=[],uv=[],ix=[],nr=rows.length;for(let r=0;r<nr;r++)for(let a=0;a<=NA;a++){const az=a/NA*TAU,p=rows[r](az);pos.push(p[0],p[1],p[2]);uv.push(a/NA,r/(nr-1))}
    for(let r=0;r<nr-1;r++)for(let a=0;a<NA;a++){const i=r*(NA+1)+a,k=i+NA+1;ix.push(i,i+1,k,i+1,k+1,k)}const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.setIndex(ix);ge.computeVertexNormals();
    const nm=ge.attributes.normal;for(let r=0;r<nr;r++){const a=r*(NA+1),b2=a+NA,x=nm.getX(a)+nm.getX(b2),y=nm.getY(a)+nm.getY(b2),z=nm.getZ(a)+nm.getZ(b2),l=Math.hypot(x,y,z)||1;nm.setXYZ(a,x/l,y/l,z/l);nm.setXYZ(b2,x/l,y/l,z/l)}return ge};
  const mesh=(ge,mat,par)=>{const k=new THREE.Mesh(ge,mat);k.castShadow=true;par.add(k);return k};
  // 口紅：肌の画像のうち「唇の赤み」がある画素だけに色をのせる（唇の輪郭どおりに塗り分け）
  const LIPON=c.lipC&&c.lipC!=='none',GLOSS=false;
  if((LIPON||GLOSS)&&M_.arr.S_lipfull_i){const ix=arr('S_lipfull_i'),d=arr('S_lipfull_d'),mag=new Float32Array(NV);let mx=0;for(let j=0;j<ix.length;j++){const g2=Math.hypot(d[j*3],d[j*3+1],d[j*3+2]);mag[ix[j]]=g2;if(g2>mx)mx=g2}
    let u0=1,v0=1,u1=0,v1=0;for(let r=0;r<nR;r++)if(mag[bmap[r]]>mx*.5){const u=buv[r*2],v=buv[r*2+1];if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v}
    const U={lipK:{value:LIPON?.88:0},lipT:{value:new THREE.Vector2(LIPON?.47:.6,LIPON?.55:.7)},lipR:{value:.3},lipC:{value:new THREE.Color(LIPON?c.lipC:'#000')},lipBox:{value:new THREE.Vector4(u0-.006,v0-.004,u1+.006,v1+.004)}};if(typeof window!=='undefined')window.__lipBox=[u0,v0,u1,v1];
    skinMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 lipC;uniform vec4 lipBox;uniform float lipK;uniform vec2 lipT;uniform float lipR;float lipM=0.;')
        .replace('#include <map_fragment>',`#include <map_fragment>
        {vec4 lt=texture2D(map,vMapUv);vec2 f=vec2(.006);float bx=smoothstep(lipBox.x,lipBox.x+f.x,vMapUv.x)*smoothstep(lipBox.z,lipBox.z-f.x,vMapUv.x)*smoothstep(lipBox.y,lipBox.y+f.y,vMapUv.y)*smoothstep(lipBox.w,lipBox.w-f.y,vMapUv.y);
         float gr=lt.g/max(lt.r,.001);lipM=bx*(1.-smoothstep(lipT.x,lipT.y,gr));float lum=dot(lt.rgb,vec3(.3,.59,.11));
         diffuseColor.rgb=mix(diffuseColor.rgb,lipC*(.45+1.9*lum),lipM*lipK);}`)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,lipR,lipM);')};
    skinMat.customProgramCacheKey=()=>'lipstick2'}
  // 口の中（肌テクスチャの「口の中」の区画）を桃色に：開いた口の奥が黒く沈まないよう、少し自分で光らせる
  {const prev=skinMat.onBeforeCompile,pk=skinMat.customProgramCacheKey();skinMat.onBeforeCompile=(sh,r)=>{prev.call(skinMat,sh,r);
    sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {float mb=smoothstep(.755,.762,vMapUv.x)*smoothstep(.927,.92,vMapUv.x)*smoothstep(.008,.014,vMapUv.y)*smoothstep(.14,.134,vMapUv.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.45,.5),mb*.9);totalEmissiveRadiance+=vec3(.28,.1,.12)*mb;}`)};skinMat.customProgramCacheKey=()=>pk+'|mouthpink'}
  // 頬のほんのりした赤みと、顔の肌のなめらかさ：頂点ごとに「赤み」「なめらかさ」の重みを持たせ、肌の色の計算で使う
  if(eyeG.length===2&&!m){const ht=Math.abs(eyeG[0].position.x),ey=hcW.y+eyeG[0].position.y,ez=hcW.z+eyeG[0].position.z,fx=new Float32Array(nR*3),bN=body.geometry.attributes.normal;
    for(let r=0;r<nR;r++){const v=bmap[r],y=P[v*3+1];
      // 首：首の骨につく所と、あごより下の頭の所。陰で茶色く沈まないよう、顔の肌色にそろえる重み
      {const wn=Math.min(1,wOf(v,NEK)+(y<ey-3.3*ht?hw[v]:0)),yb=JP.neck.y-.06,ny=bN.getY(r),uj=y<ey-2.3*ht?Math.min(1,hw[v])*Math.min(1,Math.max(0,(-ny-.1)/.4)):0;fx[r*3+2]=Math.max(uj,wn*Math.min(1,Math.max(0,(y-yb)/.04)))}
      if(hw[v]<.3)continue;const x=P[v*3],z=P[v*3+2];if(z<ez-3.2*ht)continue;
      const dx=Math.abs(x-hcW.x)-1.25*ht,dy=y-(ey-1.45*ht),dz=z-(ez-.4*ht);fx[r*3]=Math.exp(-(dx*dx+dy*dy*1.4+dz*dz*.6)/(ht*ht*.75))*(kid?1.2:1);
      fx[r*3+1]=Math.min(1,hw[v])*Math.min(1,Math.max(0,(z-(ez-3.2*ht))/(1.5*ht)))}
    const at=new THREE.BufferAttribute(fx,3);for(const k of skinned)if(k.material===skinMat&&k.geometry.attributes.position.count===nR)k.geometry.setAttribute('fx',at);
    const prev=skinMat.onBeforeCompile,pk=skinMat.customProgramCacheKey();skinMat.onBeforeCompile=(sh,r)=>{prev.call(skinMat,sh,r);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 fx;varying vec3 vFx;').replace('#include <uv_vertex>','#include <uv_vertex>\nvFx=fx;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFx;').replace('#include <map_fragment>',`#include <map_fragment>
      {vec4 sb=texture2D(map,vMapUv,2.2);diffuseColor.rgb*=mix(vec3(1.),sb.rgb/max(sampledDiffuseColor.rgb,vec3(.03)),clamp(.55*vFx.y+.85*vFx.z,0.,1.))*(1.+.12*vFx.z);totalEmissiveRadiance+=diffuseColor.rgb*.22*vFx.z;
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,.8,.82),.5*vFx.x);}`)};skinMat.customProgramCacheKey=()=>pk+'|cheek2'}
  const headR=dirWrap(hcW);
  if(hairPos){ // 生え際：髪に覆われた頭皮に髪色をにじませ、額に向かってなだらかに消す
    const NA=48,NE=24,hb=new Float32Array(NA*NE);for(let i=0;i<hairPos.length;i+=3){const dx=hairPos[i],dy=hairPos[i+1],dz=hairPos[i+2],r=Math.hypot(dx,dy,dz);if(r<1e-4||r>.3)continue;const a=Math.floor(((Math.atan2(dx,dz)/TAU+1)%1)*NA)%NA,e=clamp(Math.floor((Math.asin(dy/r)/Math.PI+.5)*NE),0,NE-1);if(r>hb[e*NA+a])hb[e*NA+a]=r}
    {const c2=hb.slice();for(let e=0;e<NE;e++)for(let a=0;a<NA;a++){let s=0,n=0;for(let de=-1;de<=1;de++)for(let da=-1;da<=1;da++){const ee=e+de;if(ee<0||ee>=NE)continue;s+=c2[ee*NA+(a+da+NA)%NA];n++}hb[e*NA+a]=s/n}}
    const hairR=(az,el)=>{const fa=((az/TAU+1)%1)*NA-.5,fe=(el/Math.PI+.5)*NE-.5,a0=Math.floor(fa),e0=clamp(Math.floor(fe),0,NE-2),ta=fa-a0,te=clamp(fe-e0,0,1),g2=(a,e)=>hb[e*NA+((a%NA)+NA)%NA];return lerp(lerp(g2(a0,e0),g2(a0+1,e0),ta),lerp(g2(a0,e0+1),g2(a0+1,e0+1),ta),te)};
    const sm=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
    // 髪の有無をぼかした「かぶり具合」：髪の端から額へ 1〜2cm ほどなだらかに薄くなる
    const cv=new Float32Array(NA*NE);for(let i=0;i<cv.length;i++)cv[i]=hb[i]>.04?1:0;
    for(let pass=0;pass<2;pass++){const c2=cv.slice();for(let e=0;e<NE;e++)for(let a=0;a<NA;a++){let s=0,n=0;for(let de=-1;de<=1;de++)for(let da=-1;da<=1;da++){const ee=e+de;if(ee<0||ee>=NE)continue;s+=c2[ee*NA+(a+da+NA)%NA];n++}cv[e*NA+a]=s/n}}
    const cov=(az,el)=>{const fa=((az/TAU+1)%1)*NA-.5,fe=(el/Math.PI+.5)*NE-.5,a0=Math.floor(fa),e0=clamp(Math.floor(fe),0,NE-2),ta=fa-a0,te=clamp(fe-e0,0,1),g2=(a,e)=>cv[e*NA+((a%NA)+NA)%NA];return lerp(lerp(g2(a0,e0),g2(a0+1,e0),ta),lerp(g2(a0,e0+1),g2(a0+1,e0+1),ta),te)};
    const alpha=new Float32Array(NV);let any=false;for(let v=0;v<NV;v++){if(!inBody[v]||hw[v]<.95)continue;const dx=P[v*3]-hcW.x,dy=P[v*3+1]-hcW.y,dz=P[v*3+2]-hcW.z,r=Math.hypot(dx,dy,dz);if(r<.03)continue;const az=Math.atan2(dx,dz),el=Math.asin(dy/r),aa=Math.abs(az);
      const line=aa<1.25?lerp(.5,-.05,sm(.45,1.25,aa)):lerp(-.05,-.75,sm(1.25,2.3,aa));const a=sm(line-.34,line-.06,el)*sm(.12,.8,cov(az,el));if(a>.01){alpha[v]=a;any=true}}
    if(any){const pos=new Float32Array(nR*3),col=new Float32Array(nR*4),hc3=new THREE.Color(c.hairC).multiplyScalar(.75);for(let r=0;r<nR;r++){const v=bmap[r];for(let k=0;k<3;k++)pos[r*3+k]=P[v*3+k]+N[v*3+k]*.0012-hcW.getComponent(k);col[r*4]=hc3.r;col[r*4+1]=hc3.g;col[r*4+2]=hc3.b;col[r*4+3]=alpha[v]*.82}
      const ix=[];for(let i=0;i<btri.length;i+=3){const a=bmap[btri[i]],b=bmap[btri[i+1]],c2=bmap[btri[i+2]];if(alpha[a]>0||alpha[b]>0||alpha[c2]>0)ix.push(btri[i],btri[i+1],btri[i+2])}
      const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('color',new THREE.BufferAttribute(col,4));ge.setIndex(ix);ge.computeVertexNormals();
      const sc=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2}));sc.renderOrder=1;hc.add(sc)}}
  const dome=(thMax,tilt,margin,rimW,rimT,NA=56,NT=22)=>{const ax=new THREE.Vector3(1,0,0),v=new THREE.Vector3(),rows=[];for(let k=0;k<=NT;k++){const th=Math.max(.001,k/NT*thMax);rows.push(az=>{v.set(Math.sin(th)*Math.sin(az),Math.cos(th),Math.sin(th)*Math.cos(az)).applyAxisAngle(ax,tilt);const r=headR(Math.atan2(v.x,v.z),Math.asin(clamp(v.y,-1,1)))+margin+(th>thMax-rimW?rimT:0);return[v.x*r,v.y*r,v.z*r]})}return{ge:grid(rows,NA),rim:rows[NT],top:rows[0]}};
  if(hatKey){const e=M_.proxies[hatKey],tint=hatKey==='a_fedora'?'#ffffff':EX;const hm=new THREE.MeshStandardMaterial({color:tint,map:e.tex?tex(e.tex):null,normalMap:e.nor&&hatKey!=='a_fedora'?tex(e.nor,true):fabricTex(hatKey==='a_beanie'?'knit':'cloth'),roughness:.92,side:THREE.DoubleSide});mesh(hatF.ge,hm,hc)}
  if(c.acc==='knit'&&!hatKey){const d=dome(1.52,-.3,.008,.26,.006);mesh(d.ge,fab(EX,'knit'),hc);const tp=d.top(0);const pg=new THREE.IcosahedronGeometry(.036,2),pp=pg.attributes.position;for(let i=0;i<pp.count;i++){const s=1+.22*Math.sin(pp.getX(i)*400)*Math.sin(pp.getY(i)*370+1)*Math.sin(pp.getZ(i)*430+2);pp.setXYZ(i,pp.getX(i)*s,pp.getY(i)*s,pp.getZ(i)*s)}pg.computeVertexNormals();
    const pm=mesh(pg,new THREE.MeshStandardMaterial({color:'#f4efe6',roughness:1}),hc);pm.position.set(tp[0],tp[1]+.026,tp[2])}
  if(c.acc==='cap'&&!hatKey){const d=dome(1.34,-.22,.006,.1,.002);mesh(d.ge,fab(EX,'cloth'),hc);const pos=[],ix=[],n=18;for(let k=0;k<=n;k++){const az=(k/n-.5)*1.9,p=d.rim(az),l=Math.cos((k/n-.5)*Math.PI);pos.push(p[0],p[1],p[2],p[0]*1.02,p[1]-.012-.01*l,p[2]+.012+.07*l)}
    for(let k=0;k<n;k++){const i=k*2;ix.push(i,i+1,i+2,i+1,i+3,i+2)}const vg=new THREE.BufferGeometry();vg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));vg.setIndex(ix);vg.computeVertexNormals();mesh(vg,fab(EX,'cloth'),hc);
    const tp=d.top(0);const bt=mesh(new THREE.SphereGeometry(.009,8,6),fab(EX,'cloth'),hc);bt.position.set(tp[0],tp[1]+.004,tp[2])}
  if(c.acc==='straw'&&!hatKey){const rimY=hcW.y+rh*.3;let topY=-1e9;for(let i=1;i<obs.length;i+=3)if(obs[i]>topY&&Math.hypot(obs[i-1]-hcW.x,obs[i+1]-hcW.z)<.2)topY=obs[i];topY+=.014;
    const Rh=ringWrap(hcW.x,hcW.z,rimY-.005,topY,.2);const L=(az,r,y)=>[Math.sin(az)*r,y-hcW.y,Math.cos(az)*r];const H=topY-rimY;
    const crown=grid([az=>L(az,Rh(az)+.007,rimY),az=>L(az,(Rh(az)+.007)*.985,rimY+H*.5),az=>L(az,(Rh(az)+.007)*.93,rimY+H*.92),az=>L(az,(Rh(az)+.007)*.8,rimY+H),az=>L(az,.001,rimY+H*1.01)]);mesh(crown,fab('#e6cd86','straw'),hc);
    const brim=grid([az=>L(az,Rh(az)+.005,rimY+.002),az=>L(az,Rh(az)+.05,rimY-.004+.003*Math.sin(az*3)),az=>L(az,Rh(az)+.1,rimY-.014+.006*Math.sin(az*3+1))]);mesh(brim,fab('#e6cd86','straw'),hc);
    const band=grid([az=>L(az,Rh(az)+.009,rimY+.004),az=>L(az,(Rh(az)+.009)*.992,rimY+H*.26)]);mesh(band,fab('#b0352c','cloth'),hc)}
  if(O==='down'&&M_.proxies.a_scarf){const k=garment('a_scarf');const p=k.geometry.attributes.position,nn=k.geometry.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+nn.getX(i)*.006,p.getY(i)+nn.getY(i)*.006,p.getZ(i)+nn.getZ(i)*.006);
    k.material.color.set(EX);k.material.normalMap=fabricTex('knit');k.material.roughness=.95}
  else if(O==='down'){const yb=JP.neck.y+.03,cap=rN*2.2,Rn=ringWrap(0,zN,yb-.025,yb+.028,cap),rt=.019,mat=fab(EX,'knit');
    const tube=(yc,grow,ph)=>{const rows=[];for(let k=0;k<=10;k++){const f=k/10*TAU;rows.push(az=>{const R=Rn(az)+rt*.8+grow+Math.cos(f)*rt,y=yc+Math.sin(f)*rt*1.2+.006*Math.sin(az*2+ph);return[Math.sin(az)*R,y,zN+Math.cos(az)*R]})}return grid(rows,44)};
    const sg=new THREE.Group();sg.position.copy(JP.spine).multiplyScalar(-1);J.spine.add(sg);mesh(tube(yb+.004,0,0),mat,sg);mesh(tube(yb-.022,.007,1.3),mat,sg);
    // hanging ends that follow the chest surface
    const cell=.02,fm=new Map();for(let i=0;i<obs.length;i+=3){if(obs[i+2]<0)continue;const k=Math.round(obs[i]/cell)+','+Math.round(obs[i+1]/cell);const z=fm.get(k);if(z===undefined||obs[i+2]>z)fm.set(k,obs[i+2])}
    const front=(x,y)=>{let z=-1;for(let a=-2;a<=2;a++)for(let b=-1;b<=1;b++){const v=fm.get((Math.round(x/cell)+a)+','+(Math.round(y/cell)+b));if(v!==undefined&&v>z)z=v}return z<0?zN+rN:z};
    for(const[x0,len,w]of[[.045,.27,.058],[-.012,.2,.054]]){const pos=[],uv=[],ix=[],n=12;for(let k=0;k<=n;k++){const y=yb-.02-len*k/n;for(const s of[-1,1]){const x=x0+s*w/2;pos.push(x,y,front(x,y)+.009+.003*k/n);uv.push(s>0?1:0,k/n*3)}}
      for(let k=0;k<n;k++){const i=k*2;ix.push(i,i+2,i+1,i+1,i+2,i+3)}const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));tg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));tg.setIndex(ix);tg.computeVertexNormals();mesh(tg,mat,sg)}}
  if(c.acc==='glasses'&&M_.proxies.a_glasses){const f=fit('a_glasses');mesh(f.ge,new THREE.MeshStandardMaterial({color:'#1c1a1c',roughness:.35,metalness:.3,side:THREE.DoubleSide}),hc)}
  else if(c.acc==='glasses'){const gm=new THREE.MeshStandardMaterial({color:'#231c1c',roughness:.35,metalness:.2});const eL=new THREE.Vector3(),eR=new THREE.Vector3();const ep=arr('eyes_fi');let nl=0,nr=0;
    for(let i=0;i<ep.length;i+=3){const v=ep[i];const x=P[v*3];if(x>0){eL.x+=x;eL.y+=P[v*3+1];eL.z+=P[v*3+2];nl++}else{eR.x+=x;eR.y+=P[v*3+1];eR.z+=P[v*3+2];nr++}}eL.multiplyScalar(1/nl);eR.multiplyScalar(1/nr);
    let zf=-1,earZ=0,earX=0;for(let v=0;v<NV;v++){if(!inBody[v])continue;const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(Math.abs(y-eL.y)<.012){if(Math.abs(x)<.06&&z>zf)zf=z;if(Math.abs(x)>earX&&z<eL.z-.05){earX=Math.abs(x);earZ=z}}}
    const gz=Math.max(zf+.006,eL.z+.02),R_=.024,gg=new THREE.Group();gg.position.copy(hcW).multiplyScalar(-1);hc.add(gg);
    const lens=new THREE.MeshPhysicalMaterial({color:'#ffffff',transparent:true,opacity:.12,roughness:.02,depthWrite:false});
    for(const[e,s]of[[eL,1],[eR,-1]]){const r=new THREE.Mesh(new THREE.TorusGeometry(R_,.0022,8,28),gm);r.position.set(e.x,e.y-.002,gz);gg.add(r);const l=new THREE.Mesh(new THREE.CircleGeometry(R_,24),lens);l.position.copy(r.position);gg.add(l);
      const a=new THREE.Vector3(e.x+s*R_,e.y,gz),b=new THREE.Vector3(s*(earX+.004),e.y+.002,earZ+.01),d=b.clone().sub(a),arm=new THREE.Mesh(new THREE.CylinderGeometry(.0016,.0016,d.length(),5),gm);arm.position.copy(a).addScaledVector(d,.5);arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());gg.add(arm)}
    const brd=new THREE.Mesh(new THREE.CylinderGeometry(.0018,.0018,Math.max(.004,eL.x-eR.x-R_*2),5),gm);brd.rotation.z=Math.PI/2;brd.position.set(0,eL.y+.004,gz);gg.add(brd)}
  // ---------- 8. bind, then return to the neutral (straight) pose ----------
  root.updateMatrixWorld(true);const skel=new THREE.Skeleton(bones);for(const k of skinned)k.bind(skel);
  for(const S of['L','R'])for(const n of['sh','el','wr','th','kn','an'])J[n+S].rotation.set(0,0,0);
  const thighL=dims.thL[0],shinL=dims.thL[1],hipY=ankleY+shinL+thighL-(JP.thL.y-JP.hips.y);J.hips.position.set(0,hipY,JP.hips.z);
  // head size from the 頭身 slider (natural proportion when the slider matches the model)
  const natural=Ht/(2*rh);J.head.scale.setScalar(clamp(natural/clamp(c.tou,3,9),.9,1.9));
  for(const S of['L','R'])for(const n of['fg','fq','tb','to']){J[n+S]=new THREE.Object3D()}
  J.tails=[];J.headM={material:{}};J.faceO=J.faceC=null;
  // まばたき＋視線：頭の向きに合わせて眼球が少し先行して動き、ときどき細かく視線が揺れる
  let bl=0,ey=0,ep=0,sy=0,sp=0,st_=1;const XR=false?[0,.45]:(c.exp==='smile'||c.exp==='grin')?[-.55,.7]:c.exp==='cool'?[-.2,.75]:[-.35,.9];/* 写真の女性：口をすぼめる向き（マイナス）は使わず、ほほえむ向きだけ */let gp=0,xs=0,xt=0,xT=1,sq=0,sqt=0,tl=0,tlt=0;
  const setBlink=function(closed,dt){bl+=((closed?1:0)-bl)*Math.min(1,dt*30);
    // 表情をゆっくり変化させる：口もとのほほえみの強さ、目の細め具合、首のわずかなかしげ
    xT-=dt;if(xT<0){xT=2.5+Math.random()*4.5;const r=Math.random();xt=r<.3?0:XR[0]+(XR[1]-XR[0])*Math.random();sqt=xt>.35?.1+Math.random()*.1:Math.random()<.25?.1:0;tlt=(Math.random()-.5)*.09}
    const kx=Math.min(1,dt*1.6);xs+=(xt-xs)*kx;sq+=(sqt-sq)*kx;tl+=(tlt-tl)*kx*.6;const bo=bl+(1-bl)*sq;if(body.morphTargetInfluences.length>1)body.morphTargetInfluences[1]=xs;J.head.rotation.z=tl;gp+=((this.grip||0)-gp)*Math.min(1,dt*6);if(body.morphTargetInfluences.length>2)body.morphTargetInfluences[2]=gp;
    body.morphTargetInfluences[0]=bo;if(lash.morphTargetInfluences)lash.morphTargetInfluences[0]=bo;
    st_-=dt;if(st_<0){st_=.6+Math.random()*2.2;sy=(Math.random()-.5)*.14;sp=(Math.random()-.5)*.07}
    const ty=clamp((this.look||0)*.75+sy,-.38,.38),tp=clamp(sp-(J.head.rotation.x||0)*.4,-.2,.2);ey+=(ty-ey)*Math.min(1,dt*14);ep+=(tp-ep)*Math.min(1,dt*14);for(const g2 of eyeG)g2.rotation.set(ep,ey,0)};
  if(typeof window!=='undefined'&&window.__mhDebug){const ef=fit('eyes',ZERO),T={};for(const n of['blink','mouthwide','nosewide','mopen','lipfull','chinhP','browup','eyebig','nosebig','jawP','chinwP','cheekboneP','facewP'])if(M_.arr['S_'+n+'_i'])T[n]={i:Array.from(arr('S_'+n+'_i')),d:Array.from(arr('S_'+n+'_d'))};
    window.__mhTri=(()=>{const t=[];for(let q=0;q<btri.length;q++)t.push(bmap[btri[q]]);return t})();window.__mh={P:Array.from(P),hw:Array.from(hw),inBody:Array.from(inBody),eye:Array.from(ef.ge.attributes.position.array),Ht,hcW:hcW.toArray(),T,qs:M_.qs};window.__mhObj={body,eyeG,lash,hc,hcW,skinMat}}
  return{wrz:WRZ,root,J,c,skel,setBlink,gripB:GRIP,col:{sy:JP.spine.y,hy:JP.hips.y,rings:[[JP.thL.y-.12,hip.rx,hip.rz,hip.zc],[JP.thL.y,hip.rx,hip.rz,hip.zc],[waistY,wst.rx,wst.rz,wst.zc],[lerp(waistY,JP.neck.y,.6),chest.rx,chest.rz,chest.zc],[JP.neck.y+.01,chest.rx*.8,nk.rz*1.3,nk.zc]]},p:{H:Ht,rh,hipY,legL:thighL+shinL+ankleY,thighL,rTh:hip.rx*.42,kid,sen,m,uaL:dims.shL[0]},ph:0,t:0,blink:2,closed:false,look:0,lookT:0,lookTarget:0,amp:0}};
