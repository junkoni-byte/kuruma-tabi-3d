// 実データの車モデル読み込み（Sketchfab CC BY 4.0 のモデルを変換したもの。出典は car/*.json の credit を参照）
import * as THREE from 'three';
const C={};
// 形の情報（小さいjson）と、形のデータ本体（大きい）を分けて読む。車は、いま使う1台ぶんのデータだけを読む（起動を軽く）
async function loadMeta(n){if(C[n])return;C[n]=await(await fetch('car/'+n+'.json')).json()}
const DL={};function loadData(n){return DL[n]||(DL[n]=(async()=>{await loadMeta(n);const s=atob(await(await fetch('car/'+n+'_data.txt')).text());const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);C[n].buf=u.buffer})())}
async function loadOne(n){await loadData(n)}
const TL=new THREE.TextureLoader(),TX={};
const tx=(f,srgb)=>{if(!TX[f]){const t=TL.load('car/'+f);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;TX[f]=t}return TX[f]};
let _gt;function glowTex(){if(_gt)return _gt;const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64);_gt=new THREE.CanvasTexture(c);return _gt}
function geo(j,p){const g=new THREE.BufferGeometry(),n=p.nv;let o=p.off;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(j.buf,o,n*3),3));o+=n*12;g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(j.buf,o,n*3),3));o+=n*12;
  g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(j.buf,o,n*2),2));o+=n*8;g.setIndex(new THREE.BufferAttribute(p.i32?new Uint32Array(j.buf,o,p.ni):new Uint16Array(j.buf,o,p.ni),1));return g}
function mats(j,paint){const D=THREE.DoubleSide,S=(o)=>new THREE.MeshStandardMaterial({side:D,...o});const t=j.tex;
  if(t.paintN){paint.normalMap=tx(t.paintN);paint.normalScale=new THREE.Vector2(1,1)}if(t.paintAO){paint.aoMap=tx(t.paintAO);paint.aoMapIntensity=.9}paint.needsUpdate=true;
  const m={paint};
  if(t.bottom)m.bottom=S({map:tx(t.bottom,1),roughnessMap:tx(t.bottomMR),metalnessMap:tx(t.bottomMR),metalness:.6,roughness:1});
  if(t.inter)m.inter=S({map:tx(t.inter,1),roughnessMap:tx(t.interMR),metalness:0,roughness:1,color:t.interC||'#d0d0d0'});
  if(t.lights){m.lights=S({map:tx(t.lights,1),roughness:.08,metalness:.1,emissiveMap:tx(t.lights,1),emissive:'#ffffff',emissiveIntensity:.12});
    m.brake=S({map:tx(t.lights,1),roughness:.1,metalness:.1,emissiveMap:tx(t.lights,1),emissive:'#ff2414',emissiveIntensity:.08});m.rev=S({map:tx(t.lights,1),roughness:.1,metalness:.1,emissiveMap:tx(t.lights,1),emissive:'#ffffff',emissiveIntensity:.05});m.rev.emissive.multiplyScalar(3);m.head=S({map:tx(t.lights,1),roughness:.08,metalness:.1,emissiveMap:tx(t.lights,1),emissive:'#fff0c4',emissiveIntensity:.15});
    m.glass=new THREE.MeshPhysicalMaterial({map:tx(t.lights,1),transparent:true,opacity:.5,roughness:.03,metalness:.1,side:D,depthWrite:false,envMapIntensity:1.6})}
  if(t.tire)m.tire=S({map:tx(t.tire,1),roughnessMap:tx(t.tireMR),metalnessMap:tx(t.tireMR),metalness:.85,roughness:1});
  for(const k in j.matx||{}){const o={...j.matx[k]},g=o.gain;delete o.gain;if(o.map)o.map=tx(o.map,1);if(o.normalMap)o.normalMap=tx(o.normalMap);if(o.rm){o.roughnessMap=o.metalnessMap=tx(o.rm);delete o.rm}m[k]=S(o);if(g)m[k].emissive.multiplyScalar(g)}
  if(t.lights){m.brake.emissive.multiplyScalar(4);m.head.emissive.multiplyScalar(2.2)}return m}
function build(n,paint){const j=C[n];if(!j||!j.buf)return null;const M=mats(j,paint),root=new THREE.Group(),grp={},out={g:root,doors:{},meta:j,mats:M};
  for(const p of j.parts){const gl=p.mat==='glass'||p.mat==='vglass',me=new THREE.Mesh(geo(j,p),M[p.mat]||M.bottom||M.paint);me.castShadow=!gl;me.receiveShadow=!gl;if(gl)me.renderOrder=3;
    if(p.name==='wheel'||p.name==='wheelR'){(out[p.name]||(out[p.name]=new THREE.Group())).add(me);continue}
    if(p.name==='steer'){const g=new THREE.Group();g.position.fromArray(p.pos);const r=p.rot;g.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(r[0][0],r[0][1],r[0][2],0,r[1][0],r[1][1],r[1][2],0,r[2][0],r[2][1],r[2][2],0,0,0,0,1));g.add(me);root.add(g);out.steer={g,s:me,rim:p.rim};continue}
    let par=root;if(p.name!=='body'){if(!grp[p.name]){const g=new THREE.Group();g.name=p.name;const h=(j.hinge||{})[p.name];if(h)g.position.fromArray(h);g.userData.h=h||[0,0,0];root.add(g);grp[p.name]=g;out.doors[p.name]=g}par=grp[p.name];me.position.fromArray(par.userData.h).multiplyScalar(-1)}
    par.add(me)}
  if(j.box)buildBox(j.box,M,root,out);
  // ランプの光のにじみ（ブレーキ時・夜間点灯時に表示）
  out.glowB=[];out.glowH=[];const spr=(q,col,arr)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,blending:THREE.AdditiveBlending,transparent:true,opacity:0,depthWrite:false}));sp.position.set(q[0],q[1],q[2]);sp.scale.setScalar(q[3]||.5);sp.renderOrder=5;root.add(sp);arr.push(sp)};
  for(const q of j.brakePos||[]){spr(q,'#ff2a14',out.glowB);out.glowB[out.glowB.length-1].material.color.setRGB(5,.5,.28)}for(const q of j.headPos||[])spr(q,'#fff1cc',out.glowH);out.glowR=[];for(const q of j.revPos||[]){spr(q,'#ffffff',out.glowR);out.glowR[out.glowR.length-1].material.color.setRGB(1.5,1.5,1.45)}
  return out}
// トラックの荷台をキャンピングシェル（居住部分）として作る：窓・入口ドア（開閉）・バンクベッド・床
function buildBox(b,M,root,out){const W=M.boxw,X=b.x,TH=.04,D=THREE.DoubleSide;
  const glass=new THREE.MeshPhysicalMaterial({color:'#141c22',transparent:true,opacity:.6,roughness:.03,metalness:.2,side:D,depthWrite:false,envMapIntensity:1.6}),trim=new THREE.MeshStandardMaterial({color:'#1c1d20',roughness:.55}),inner=new THREE.MeshStandardMaterial({color:'#ece4d4',roughness:.9});
  const rr=(a,b2,c,d,r=.06)=>{const h=new THREE.Path();h.moveTo(a+r,c);h.lineTo(b2-r,c);h.quadraticCurveTo(b2,c,b2,c+r);h.lineTo(b2,d-r);h.quadraticCurveTo(b2,d,b2-r,d);h.lineTo(a+r,d);h.quadraticCurveTo(a,d,a,d-r);h.lineTo(a,c+r);h.quadraticCurveTo(a,c,a+r,c);return h};
  const add=(g,m,x,y,z,par=root)=>{const me=new THREE.Mesh(g,m);me.position.set(x,y,z);me.castShadow=m!==glass;me.receiveShadow=m!==glass;if(m===glass)me.renderOrder=3;par.add(me);return me};
  for(const s of[-1,1]){const sh=new THREE.Shape();sh.moveTo(b.z0,b.y0);sh.lineTo(b.z1,b.y0);sh.lineTo(b.z1,b.y1);sh.lineTo(b.z0,b.y1);sh.closePath();const wins=s>0?b.winP:b.winD;
    for(const w of wins)sh.holes.push(rr(...w));if(s>0){const d=b.door;const h=new THREE.Path();h.moveTo(d[0],d[2]);h.lineTo(d[1],d[2]);h.lineTo(d[1],d[3]);h.lineTo(d[0],d[3]);h.closePath();sh.holes.push(h)}
    const g=new THREE.ExtrudeGeometry(sh,{depth:TH,bevelEnabled:false,curveSegments:8});g.rotateY(-Math.PI/2);add(g,W,s>0?X:-X+TH,0,0);
    for(const[a,b2,c,d]of wins){const gp=add(new THREE.PlaneGeometry(b2-a,d-c),glass,s*(X-TH/2),(c+d)/2,(a+b2)/2);gp.rotation.y=Math.PI/2;
      const fs=new THREE.Shape();fs.moveTo(a-.03,c-.03);fs.lineTo(b2+.03,c-.03);fs.lineTo(b2+.03,d+.03);fs.lineTo(a-.03,d+.03);fs.closePath();fs.holes.push(rr(a,b2,c,d));const fg=new THREE.ExtrudeGeometry(fs,{depth:.012,bevelEnabled:false,curveSegments:8});fg.rotateY(-Math.PI/2);add(fg,trim,s>0?X+.008:-X+.004,0,0)}
    for(const[y,h,l]of[[1.3,.1,2.2],[1.45,.035,1.8]])add(new THREE.BoxGeometry(.006,h,l),M.paint,s*(X+.003),y,b.z0+.25+l/2)}
  // floor, inner lining of roof
  add(new THREE.BoxGeometry(X*2-.02,.04,b.z1-b.z0),new THREE.MeshStandardMaterial({color:'#8a6f55',roughness:.8}),0,b.y0+.02,(b.z0+b.z1)/2);
  add(new THREE.BoxGeometry(X*2-.1,.02,b.z1-b.z0-.1),inner,0,b.y1-.04,(b.z0+b.z1)/2);
  // entry door (hinged at the front edge, opens outward) + step
  {const d=b.door,w=d[1]-d[0],h=d[3]-d[2],g=new THREE.Group();g.position.set(X-TH/2,0,d[1]);root.add(g);out.doors.entry=g;
    add(new THREE.BoxGeometry(TH,h-.012,w-.012),W,0,d[2]+h/2,-w/2,g);const wy=d[2]+h*.68,wh=h*.34,ww=w*.62;
    for(const sx of[-1,1]){const gp=add(new THREE.PlaneGeometry(ww,wh),glass,sx*(TH/2+.003),wy,-w/2,g);gp.rotation.y=Math.PI/2}
    add(new THREE.BoxGeometry(.012,wh+.05,ww+.05),trim,TH/2+.001,wy,-w/2,g);add(new THREE.BoxGeometry(.03,.14,.045),trim,TH/2+.015,d[2]+h*.42,-w+.08,g);add(new THREE.BoxGeometry(.03,.1,.04),trim,-TH/2-.015,d[2]+h*.42,-w+.08,g);
    for(const z of[d[0],d[1]])add(new THREE.BoxGeometry(.01,h,.014),trim,X+.001,d[2]+h/2,z);add(new THREE.BoxGeometry(.01,.014,w),trim,X+.001,d[3],(d[0]+d[1])/2);
    add(new THREE.BoxGeometry(.3,.035,w*.9),trim,X+.13,b.y0-.32,(d[0]+d[1])/2);for(const z of[d[0]+.06,d[1]-.06])add(new THREE.BoxGeometry(.03,.3,.03),trim,X+.02,b.y0-.17,z)}
  // bunk over the cab, roof vent, awning
  if(b.bunk){const[z0,z1,y0,y1]=b.bunk,sh=new THREE.Shape();sh.moveTo(z0,y0);sh.lineTo(z1-.25,y0);sh.quadraticCurveTo(z1,y0+.05,z1,y0+.3);sh.lineTo(z1-.12,y1-.1);sh.quadraticCurveTo(z1-.2,y1,z1-.4,y1);sh.lineTo(z0,y1);sh.closePath();
    const g=new THREE.ExtrudeGeometry(sh,{depth:X*2,bevelEnabled:false,curveSegments:10});g.rotateY(-Math.PI/2);add(g,W,X,0,0);
    for(const s of[-1,1]){const gp=add(new THREE.PlaneGeometry(z1-z0-.6,(y1-y0)*.42),glass,s*(X+.004),(y0+y1)/2+.03,(z0+z1)/2-.08);gp.rotation.y=Math.PI/2}}
  add(new THREE.BoxGeometry(.5,.07,.5),new THREE.MeshStandardMaterial({color:'#e2e2e2',roughness:.5}),0,b.y1+.04,(b.z0+b.z1)/2-.3);
  for(const sx of[-1,1])add(new THREE.BoxGeometry(.16,.05,.02),M.brake,sx*.82,b.y1-.045,b.z0-.115);
  const aw=add(new THREE.CylinderGeometry(.06,.06,(b.z1-b.z0)*.7,12),new THREE.MeshStandardMaterial({color:'#8a8d93',roughness:.4,metalness:.4}),X+.07,b.y1-.12,(b.z0+b.z1)/2-.2);aw.rotation.x=Math.PI/2}
// 内装の小物（Poly Haven CC0 の実データ）。底面中心が原点。fit=[幅,高さ,奥行] を渡すとその大きさに合わせる
const _pmm={};function prop(name,fit,pack='props'){const j=C[pack];if(!j)return null;const _pm=_pmm[pack]||(_pmm[pack]=mats(j,new THREE.MeshStandardMaterial()));const g=new THREE.Group();for(const p of j.parts)if(p.name===name){const me=new THREE.Mesh(geo(j,p),_pm[p.mat]);me.castShadow=true;me.receiveShadow=true;g.add(me)}
  if(!g.children.length)return null;const sz=j.size[name];if(fit)g.scale.set(fit[0]/sz[0],fit[1]/sz[1],fit[2]/sz[2]);g.userData.size=sz;return g}
// 骨組みのない四足動物のデータを歩かせる簡易リグ：脚の付け根（legY）より下の頂点だけを、前後の脚ごとに付け根を軸に振る。尾は左右にゆらす
function rigQuad(g,o){const U={uPh:{value:0},uAmp:{value:0},uTail:{value:0}},LY=o.legY.toFixed(4);
  g.traverse(me=>{if(!me.isMesh)return;const p=me.geometry.attributes.position,n=p.count,a=new Float32Array(n*3),t=new Float32Array(n);
    for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),fr=z>o.zMid,w=Math.min(1,Math.max(0,(o.legY-y)/o.blend));a[i*3]=w*w*(3-2*w);a[i*3+1]=(fr?0:Math.PI)+(x>(o.xMid||0)?0:Math.PI);a[i*3+2]=fr?o.zF:o.zR;if(o.tailZ!=null&&z<o.tailZ&&y>o.legY)t[i]=Math.min(1,(o.tailZ-z)/o.tailLen)}
    me.geometry.setAttribute('aRig',new THREE.BufferAttribute(a,3));me.geometry.setAttribute('aTl',new THREE.BufferAttribute(t,1));me.material=me.material.clone();
    me.material.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sh.vertexShader='attribute vec3 aRig;attribute float aTl;uniform float uPh,uAmp,uTail;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {float an=uAmp*sin(uPh+aRig.y)*aRig.x,c=cos(an),s=sin(an);vec2 q=vec2(transformed.y-${LY},transformed.z-aRig.z);transformed.y=${LY}+q.x*c-q.y*s;transformed.z=aRig.z+q.x*s+q.y*c;transformed.x+=uTail*aTl*aTl;}`)};
    me.material.customProgramCacheKey=()=>'rigq'+LY});return U}
// 道を走る車（Generic civil service vehicles pack を変換したもの）。key: sedan/van/truck/bus、texFile で色違い
function traffic(key,texFile){const j=C.traffic;if(!j)return null;const M=_pmm.traffic||(_pmm.traffic=mats(j,new THREE.MeshStandardMaterial()));let body=M['tr_'+key];if(texFile){body=body.clone();body.map=tx(texFile,1)}
  const opt=M.tr_optics.clone(),g=new THREE.Group(),wh=[];
  for(const p of j.parts){const[k,kind]=p.name.split(':');if(k!==key)continue;const m=kind==='glass'?M.tr_glass:kind==='optics'?opt:body,me=new THREE.Mesh(geo(j,p),m);me.castShadow=kind!=='glass';me.receiveShadow=kind!=='glass';if(kind==='glass')me.renderOrder=3;
    if(kind==='wheel'){const pv=new THREE.Group();pv.position.fromArray(p.pos);pv.add(me);g.add(pv);wh.push({pv,r:p.r})}else g.add(me)}
  return{g,wh,opt,size:j.info[key].size}}
export const CARS={ready:false,C,prop,rigQuad,traffic,async load(names=['shvan']){try{await Promise.all(names.map(loadOne));CARS.ready=true}catch(e){console.warn('car data',e)}},async meta(names){await Promise.all(names.map(loadMeta))},loadData,has:n=>!!(C[n]&&C[n].buf),build};
