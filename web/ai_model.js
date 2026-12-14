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
  const geo=mesh.geometry,n=geo.attributes.position.count;if(n!==rig.n)throw new Error('hi3d vertex count');
  const sb=atob(rig.skin),b=new Uint8Array(sb.length);for(let i=0;i<sb.length;i++)b[i]=sb.charCodeAt(i);
  const si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n*4;i++){si[i]=b[i];sw[i]=b[n*4+i]/255}
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  // 腕と体・脚が触れ合ってくっついている所の三角形（動くと引き伸ばされる）は描かない
  if(rig.drop){const db=atob(rig.drop),dv=new DataView(new Uint8Array([...db].map(c=>c.charCodeAt(0))).buffer),skip=new Set();for(let i=0;i<db.length;i+=4)skip.add(dv.getUint32(i,true));
    const ix=geo.index.array,out=[];for(let t=0;t<ix.length/3;t++)if(!skip.has(t))out.push(ix[t*3],ix[t*3+1],ix[t*3+2]);geo.setIndex(out)}
  const mat=mesh.material;mat.side=THREE.DoubleSide;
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
  const DOWN=new V(0,-1,0);
  for(const S of['L','R'])for(const[a,b,c]of[['sh','el','wr'],['th','kn','an']]){
    const d1=W(b+S).sub(W(a+S)).normalize(),d2=W(c+S).sub(W(b+S)).normalize(),q1=new THREE.Quaternion().setFromUnitVectors(DOWN,d1),qd=new THREE.Quaternion().setFromUnitVectors(d1,d2);
    J[a+S].quaternion.copy(q1);J[b+S].quaternion.copy(q1.clone().invert().multiply(qd).multiply(q1));if(a==='th')J[c+S].quaternion.copy(qd.clone().multiply(q1).invert())}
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
