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
  this.geo=geo;this.mat=mat;this.rig=rig;this.ready=true})();return this._p};

// MH.build で作った人物（骨・動きの仕組み）を土台に、見た目だけ取り込んだモデルに入れ替える
AIM.apply=function(ch){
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
  const ge=this.geo.clone();ge.scale(s,s,s);ge.computeBoundingSphere();
  const sm=new THREE.SkinnedMesh(ge,this.mat);sm.castShadow=true;sm.receiveShadow=true;sm.frustumCulled=false;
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
  ch.ai=sm;ch.root.updateMatrixWorld(true);return ch};
