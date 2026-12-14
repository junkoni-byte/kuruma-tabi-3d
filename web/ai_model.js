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
  geo=mesh.geometry;const mat=mesh.material;mat.side=THREE.DoubleSide;mat.shadowSide=THREE.BackSide;   /* 自分の影で髪がギザギザに黒くならないように */
  // きせかえ・色変えに使う地図（テクスチャの1画素ごとに、体のどの部分か・何の色か・体のどこにあるか）
  const img=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(u);const bm=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});return px(bm)};
  const px=bm=>{const cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);return g.getImageData(0,0,cv.width,cv.height)};
  try{const[rg,ps]=await Promise.all([img('mh/hi3d_reg.png'),img('mh/hi3d_pos.png')]);this.reg=rg;this.pos=ps;if(mat.map&&mat.map.image)this.base=px(mat.map.image)}catch(e){console.warn('hi3d maps',e)}
  this.geo=geo;this.mat=mat;this.rig=rig;this.ready=true})();return this._p};

// ---- きせかえと色 ----
// 元のテクスチャの各色のおよその平均（この色を基準に、明るさのむらを残したまま色を置きかえる）
const MEAN={skin:[209,169,154],hair:[50,26,17],top:[17,9,9],shorts:[23,33,45],lip:[187,128,118]};
// 画面に見えるおよその色（色見本のいちばん左）。選んだ色がこの見え方の色になるよう、明るさをそろえる
const DISP={hair:[184,98,42],skin:[240,214,200],lip:[224,150,140]};
export const AI_DEF={aiTop:'orig',aiTopC:'#1d1d22',aiTopP:'plain',aiBtm:'orig',aiBtmC:'#24365e',aiBtmP:'plain',aiShoe:'none',aiShoeC:'#f3efe6',aiHairC:'#b8622a',aiSkin:'#f0d6c8',aiIris:'#5a7bd0',aiLip:'#e0968c',aiEye:0,aiFaceW:0,aiChin:0,aiHead:0};
const hex=h=>{const n=parseInt((h||'#000').slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const hue=([r,g,b])=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;if(!d)return[0,0,M/255];let h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[(h/6+1)%1,d/M,M/255]};
const hsv2=(h,s,v)=>{const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);const[r,g,b]=[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];return[r*255,g*255,b*255]};
AIM.texFor=function(c){if(!this.base||!this.reg)return this.mat;const keys=Object.keys(AI_DEF).filter(k=>!/^ai(Eye|FaceW|Chin|Head)$/.test(k)),v=keys.map(k=>c[k]??AI_DEF[k]),key=v.join('|');
  this._mc=this._mc||new Map();if(this._mc.has(key))return this._mc.get(key);
  const o=Object.fromEntries(keys.map((k,i)=>[k,v[i]])),same=k=>o[k]===AI_DEF[k];
  if(keys.every(same)){this._mc.set(key,this.mat);return this.mat}
  const B=this.base.data,R=this.reg.data,P=this.pos.data,N=this.base.width*this.base.height,out=new ImageData(this.base.width,this.base.height),O=out.data,JT=this.rig.joints;
  const tc=hex(o.aiTopC),bc=hex(o.aiBtmC),sc=hex(o.aiShoeC),hc=hex(o.aiHairC),sk=hex(o.aiSkin),lc=hex(o.aiLip),ih=hue(hex(o.aiIris))[0];
  const LUM=a=>.3*a[0]+.59*a[1]+.11*a[2],Lr={1:LUM(MEAN.skin),2:LUM(MEAN.hair),3:LUM(MEAN.top),4:LUM(MEAN.shorts),5:60,6:LUM(MEAN.lip),0:LUM(MEAN.skin)};
  // 体の軸のまわりの位置（柄を体に巻き付けるため）。腕・脚は骨の線、胴体は体の中心線のまわり
  const AX={};const SEG={shL:['shL','elL',.03],elL:['elL','wrL',.025],shR:['shR','elR',.03],elR:['elR','wrR',.025],thL:['thL','knL',.055],knL:['knL','anL',.04],thR:['thR','knR',.055],knR:['knR','anR',.04],anL:['anL','toeL',.03],anR:['anR','toeR',.03]};
  const BN=this.rig.bones;BN.forEach((n,i)=>{if(SEG[n]){const[a,b,r]=SEG[n];AX[i]=[JT[a],JT[b],r]}});
  const pat=(kind,u,y,col)=>{if(kind==='border'){return Math.floor(y/.024)%2?col:col.map(x=>x+(255-x)*.8)}
    if(kind==='check'){const a=Math.floor(y/.02)%2,b=Math.floor(u/.02)%2;return a&&b?col.map(x=>x*.55):a||b?col.map(x=>x*.8+30):col.map(x=>x+(255-x)*.15)}
    if(kind==='dot'){const cu=u/.03,cy=y/.03,du=cu-Math.round(cu),dy=cy-Math.round(cy);return du*du+dy*dy<.07?col.map(x=>x+(255-x)*.85):col}return col};
  for(let i=0;i<N;i++){const j=i*4,cl=R[j]>>5,bo=R[j]&31,t=R[j+1]/255,y=R[j+2]/255,x=P[j]/255*.6-.3,z=P[j+1]/255*.6-.3;
    let r=B[j],g=B[j+1],b=B[j+2];const L=.3*r+.59*g+.11*b;
    // 1. もとの部分の色を変える
    if(cl===1||cl===0){if(!same('aiSkin')){r*=sk[0]/DISP.skin[0];g*=sk[1]/DISP.skin[1];b*=sk[2]/DISP.skin[2]}}
    else if(cl===2){if(!same('aiHairC')){const k=Math.min(1.6,L/Lr[2])*Lr[2]/LUM(DISP.hair)*1.8;r=hc[0]*k;g=hc[1]*k;b=hc[2]*k}}
    else if(cl===3){if(o.aiTop==='orig'&&!same('aiTopC')){const k=Math.min(2.2,.35+L/Lr[3]*.65);r=tc[0]*k;g=tc[1]*k;b=tc[2]*k}}
    else if(cl===4){if(o.aiBtm==='orig'&&!same('aiBtmC')){const k=Math.min(2,L/Lr[4]);r=bc[0]*k;g=bc[1]*k;b=bc[2]*k}}
    else if(cl===5){if(!same('aiIris')){const[h0,s0,v0]=hue([r,g,b]);if(s0>.15)[r,g,b]=hsv2(ih,s0,v0)}}
    else if(cl===6){if(!same('aiLip')){r*=lc[0]/DISP.lip[0];g*=lc[1]/DISP.lip[1];b*=lc[2]/DISP.lip[2]}}
    // 2. 服を重ねて描く（髪・瞳・唇の上には描かない）
    const chest=cl===2&&(bo===1||bo===4||bo===8)&&Math.abs(x+.012)<.09&&z>0&&y>.69&&y<.81;   // 胸の前の暗い所（髪と見分けにくいモデルの服）も服で隠す
    if((cl!==2||chest)&&cl!==5&&cl!==6){let col=null,kind='plain';
      const front=z>.015&&Math.abs(x+.012)<.05;
      const isTop=()=>{const k=o.aiTop;if(k==='orig')return false;if(cl===3&&(bo<2||bo===4||bo===8))return true;
        if(bo===1)return y<(k==='tank'?(front?.755:.79):(front?.775:.80));if(bo===0)return y>.555;if(bo===4||bo===8)return k!=='tank'||t<.35;
        if(bo===5||bo===9)return k==='long'||(k==='tee'&&t<.42);if(bo===6||bo===10)return k==='long'&&t<.93;return false};
      const isBtm=()=>{const k=o.aiBtm;if(k==='orig')return false;if(cl===4)return true;if(bo===0)return y<.6;if(bo===12||bo===15)return true;if(bo===13||bo===16)return t<(k==='long'?.93:.12);return false};
      const isShoe=()=>{const k=o.aiShoe;if(k==='none')return false;if(bo===14||bo===17)return true;if(bo===13||bo===16)return t>(k==='boots'?.5:.9);return false};
      if(isShoe()){col=sc}else if(isTop()){col=tc;kind=o.aiTopP}else if(isBtm()){col=bc;kind=o.aiBtmP}
      if(col){let u;const ax=AX[bo];if(ax){const[a,bb,rad]=ax,cx=a[0]+(bb[0]-a[0])*t,cz=a[2]+(bb[2]-a[2])*t;u=Math.atan2(x-cx,z-cz)*rad}else u=Math.atan2(x+.012,z)*.1;
        const cc=pat(kind,u,y,col),k=chest?.82:Math.max(.62,Math.min(1.05,.82+(cl===3||cl===4?.1:.3)*(L/Lr[cl]-1)));   /* 下の服や肌の濃淡は少しだけ残し、ほぼ平らな布の色にする */r=cc[0]*k;g=cc[1]*k;b=cc[2]*k}}
    O[j]=r>255?255:r;O[j+1]=g>255?255:g;O[j+2]=b>255?255:b;O[j+3]=255}
  const cv=document.createElement('canvas');cv.width=out.width;cv.height=out.height;cv.getContext('2d').putImageData(out,0,0);
  const tx=new THREE.CanvasTexture(cv),m0=this.mat.map;tx.flipY=m0.flipY;tx.colorSpace=m0.colorSpace;tx.wrapS=m0.wrapS;tx.wrapT=m0.wrapT;tx.anisotropy=m0.anisotropy||4;
  const m=this.mat.clone();m.map=tx;if(this._mc.size>6){const[k0,m1]=this._mc.entries().next().value;if(m1!==this.mat){m1.map&&m1.map.dispose();m1.dispose()}this._mc.delete(k0)}this._mc.set(key,m);return m};

// ---- 顔の形（目の大きさ・顔の幅・あごの長さ）：骨に結び付ける前の形を少し動かす ----
const EYE=[[.0089,.8886,.0744],[-.0369,.8789,.0745]],FCX=-.012;
AIM.shape=function(ge,c){const e=c.aiEye||0,fw=c.aiFaceW||0,cn=c.aiChin||0;if(!e&&!fw&&!cn)return;const A=ge.attributes.position,U=ge.attributes.uv,R=this.reg,W=R?R.width:0,H=R?R.height:0;
  // 同じ位置に重なった頂点（テクスチャの継ぎ目）は同じだけ動かすよう、位置ごとに「髪か」「頭か」をまとめておく
  const K=i=>Math.round(A.getX(i)*1e5)+','+Math.round(A.getY(i)*1e5)+','+Math.round(A.getZ(i)*1e5),info=new Map();
  for(let i=0;i<A.count;i++){if(A.getY(i)<.76)continue;let cl=1,bo=3;if(R){const px=Math.min(W-1,Math.max(0,Math.floor(U.getX(i)*W))),py=Math.min(H-1,Math.max(0,Math.floor(U.getY(i)*H))),v=R.data[(py*W+px)*4];cl=v>>5;bo=v&31}
    const k=K(i),f=info.get(k)||{hair:false,head:false};if(cl===2)f.hair=true;if(bo===3||bo===2)f.head=true;info.set(k,f)}
  for(let i=0;i<A.count;i++){let x=A.getX(i),y=A.getY(i),z=A.getZ(i);if(y<.76)continue;const f=info.get(K(i)),cl=f.hair?2:1,bo=f.head?3:1;
    if(e&&cl!==2)for(const q of EYE){const dx=x-q[0],dy=y-q[1],dz=z-q[2],d=Math.hypot(dx,dy,dz*.6);if(d<.03&&z>q[2]-.03){const f=(1-d/.03)**2*e*.28;x+=dx*f;y+=dy*f;z+=dz*f*.3}}
    if(fw&&(bo===3||bo===2)&&y>.795&&y<.93){const g=Math.max(0,1-Math.abs(y-.855)/.07)*(z>-.01?1:.6);x=FCX+(x-FCX)*(1+fw*.1*g)}
    if(cn&&(bo===3||bo===2)&&cl!==2&&z>.005&&y<.88&&y>.79){const ax=Math.abs(x-FCX);if(ax<.06){const w=Math.min(1,(.88-y)/.035)*(1-(ax/.06)**2);y-=cn*.014*w;z+=cn*.004*w}}
    A.setXYZ(i,x,y,z)}A.needsUpdate=true};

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
  const ge=this.geo.clone();this.shape(ge,c);ge.scale(s,s,s);ge.computeBoundingSphere();
  const sm=new THREE.SkinnedMesh(ge,this.texFor(c));sm.castShadow=true;sm.receiveShadow=true;sm.frustumCulled=false;
  // 元の人物の見た目は隠す（骨と手の持ち方の情報はそのまま使う）
  ch.root.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints)o.visible=false});
  ch.root.add(sm);sm.bind(new THREE.Skeleton(bones));
  for(const S of['L','R'])for(const n of['sh','el','wr','th','kn','an'])J[n+S].rotation.set(0,0,0);
  // 3. 歩き方・座り方の計算に使う寸法を、このモデルに合わせる
  const ankleY=W('anL').y,[thighL,shinL]=len.thL,hipY=ankleY+shinL+thighL-(W('thL').y-W('hips').y);
  J.hips.position.y=hipY;
  Object.assign(ch.p,{hipY,legL:thighL+shinL+ankleY,thighL,uaL:len.shL[0],rh:.075*s});
  // 腕が体をよける判定（体の太さの輪）も、このモデルの体型に合わせる
  if(this.rig.col)ch.col={sy:W('spine').y,hy:W('hips').y,rings:this.rig.col.map(q=>q.map(x=>x*s))};
  ch.hhS=1+(c.aiHead||0)*.12;ch.ai=sm;ch.root.updateMatrixWorld(true);return ch};
