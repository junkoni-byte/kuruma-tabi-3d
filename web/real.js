// 見た目の仕上げ：水面（空の映りこみ・波・深さ）、夜景（窓あかり・街灯・月明かり）、建物のガラス、テント、水辺のヨシや野の花
import * as THREE from 'three';
const G=window.G,PL=window.__plus,{S}=PL,{CAR,W,POI,clamp,lerp,toWorld}=G,scene=G.scene;
const rnd=(()=>{let s=20240611;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)})();
const C=h=>new THREE.Color(h);
const env=()=>PL.env||{day:1,night:0,lights:false};
let T=0;

/* ================= 水面 ================= */
const wU={time:{value:0},sunD:{value:new THREE.Vector3(0,1,0)},sunC:{value:C('#fff4e5')},skyH:{value:C('#bcd6ea')},skyZ:{value:C('#3a78c8')},deep:{value:C('#0a3a4a')},shal:{value:C('#4fb0b6')},lit:{value:1},sunV:{value:1},wind:{value:1},fogColor:{value:C('#c9d8e6')},fogNear:{value:300},fogFar:{value:3800}};
if(G.water){const P=G.P_LAKE;
  G.water.material=new THREE.ShaderMaterial({uniforms:wU,transparent:true,depthWrite:false,
    vertexShader:'varying vec3 vW;varying vec2 vUv;varying float vFd;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vFd=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader:`uniform float time,lit,sunV,wind,fogNear,fogFar;uniform vec3 sunD,sunC,skyH,skyZ,deep,shal,fogColor;varying vec3 vW;varying vec2 vUv;varying float vFd;
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 k=vec2(127.1,311.7);float a=fract(sin(dot(i,k))*43758.5453),b=fract(sin(dot(i+vec2(1.,0.),k))*43758.5453),c=fract(sin(dot(i+vec2(0.,1.),k))*43758.5453),e=fract(sin(dot(i+vec2(1.,1.),k))*43758.5453);return mix(mix(a,b,f.x),mix(c,e,f.x),f.y);}
    float hgt(vec2 p){float t=time;return n2(p*.45+vec2(t*.16,t*.1))*.55+n2(p*1.3-vec2(t*.22,t*.15))*.3+n2(p*3.4+vec2(t*.4,-t*.33))*.12;}
    void main(){float r=length(vUv-.5)*2.;vec2 p=vW.xz;
      // 波の傾き：ゆったりしたうねり＋細かいさざ波（遠くほどなだらかに）
      float e=.2+vFd*.006;float h0=hgt(p),hx=hgt(p+vec2(e,0.)),hz=hgt(p+vec2(0.,e));
      vec2 g=vec2(hx-h0,hz-h0)/e*(.11+.09*wind)/(1.+vFd*.01);
      g+=vec2(cos(dot(p,vec2(.8,.6))*.55+time*.7),cos(dot(p,vec2(-.5,.86))*.42+time*.55))*.018;
      vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(cameraPosition-vW);
      float fr=.025+.975*pow(1.-max(dot(N,V),0.),5.);
      vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;R=normalize(R);
      vec3 sky=mix(skyH,skyZ,pow(clamp(R.y,0.,1.),.55));
      float sd=max(dot(R,sunD),0.);vec3 glint=sunC*(pow(sd,420.)*6.+pow(sd,60.)*.35)*sunV;
      // 岸に近いほど浅く明るく、まん中ほど深い色に
      float dp=smoothstep(.82,.38,r);vec3 body=mix(shal,deep,dp)*(.25+.75*lit);
      body+=shal*.12*lit*max(dot(N,sunD),0.);
      vec3 col=mix(body,sky,fr)+glint;
      float a=mix(.3,.96,smoothstep(.88,.68,r))*smoothstep(1.,.97,r)+fr*.35;
      float ff=smoothstep(fogNear,fogFar,vFd);col=mix(col,fogColor,ff);
      gl_FragColor=vec4(col,clamp(a,0.,1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  G.water.renderOrder=1}

/* ================= 建物のガラス：昼は空を映し、夜は室内のあかりがもれる ================= */
const glass=G.MAT&&G.MAT.glass;
if(glass){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');
  const gr=x.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#8a6a3a');gr.addColorStop(.25,'#ffd9a0');gr.addColorStop(.7,'#f2b872');gr.addColorStop(1,'#6b4a2a');x.fillStyle=gr;x.fillRect(0,0,128,128);
  x.fillStyle='rgba(60,36,18,.55)';x.fillRect(0,78,128,6);for(const[a,b,w,h]of[[12,54,14,24],[34,60,22,18],[70,50,10,28],[90,58,24,20]])x.fillRect(a,b,w,h);   // 棚や商品の影
  x.fillStyle='rgba(255,236,200,.9)';x.fillRect(20,6,30,5);x.fillRect(78,6,30,5);                                                                                  // 天井の照明
  x.fillStyle='rgba(90,60,40,.5)';x.fillRect(0,0,10,128);x.fillRect(118,0,10,128);                                                                              // カーテン
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;glass.emissiveMap=t;glass.emissive=C('#ffffff');glass.emissiveIntensity=0;
  glass.color=C('#8fa9bb');glass.metalness=.92;glass.roughness=.06;glass.envMapIntensity=1.5;glass.needsUpdate=true}

/* ================= あかり：街灯（光のにじみ・地面の光だまり）、近くの2つだけ本物の光 ================= */
const haloT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,240,210,1)');g.addColorStop(.12,'rgba(255,214,150,.75)');g.addColorStop(.4,'rgba(255,180,90,.18)');g.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const haloM=new THREE.SpriteMaterial({map:haloT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false,toneMapped:false});
const poolM=new THREE.MeshBasicMaterial({map:haloT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,polygonOffset:true,polygonOffsetFactor:-3,color:'#ffcf90'});
const bulbM=new THREE.MeshStandardMaterial({color:'#fff3d6',emissive:'#ffd596',emissiveIntensity:0,roughness:.4});
const postM=new THREE.MeshStandardMaterial({color:'#34383d',roughness:.55,metalness:.5});
const LAMPS=[];
function halo(parent,x,y,z,s){const sp=new THREE.Sprite(haloM);sp.position.set(x,y,z);sp.scale.setScalar(s);parent.add(sp);return sp}
function lampPost(x,z,yaw){const y=G.groundY(x,z),g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;scene.add(g);
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.075,4.2,8),postM);p.position.y=2.1;p.castShadow=true;g.add(p);
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.8,6),postM);arm.rotation.z=Math.PI/2;arm.position.set(.36,4.15,0);g.add(arm);
  const hd=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,.12,10),postM);hd.position.set(.74,4.12,0);g.add(hd);
  const b=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),bulbM);b.position.set(.74,4.03,0);g.add(b);halo(g,.74,4.0,0,2.6);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(5.5,24),poolM);pool.rotation.x=-Math.PI/2;pool.position.set(.74,.06,0);g.add(pool);
  const[a,c]=toWorld(.74,0,yaw);LAMPS.push({x:x+a,y:y+3.9,z:z+c});G.addCol({x,z,r:.16})}
for(const P of POI){const n=P.r>20?3:2;for(let i=0;i<n;i++){let done=false;for(let k=0;k<12&&!done;k++){const a=(P.yaw||0)+1.1+i*2.1+k*.5,rr=P.id==='lake'?P.r+5:clamp(P.r*.62,5.5,15),x=P.x+Math.sin(a)*rr,z=P.z+Math.cos(a)*rr,q=G.roadQ(x,z);if(q.d<q.hw+1.2)continue;let hit=false;for(const c of G.nearCols(x,z))if(G.circleHit(x,z,1.1,c)){hit=true;break}if(hit)continue;lampPost(x,z,Math.atan2(P.x-x,P.z-z)-Math.PI/2);done=true}}}
// もとからある駐車場の街灯にも、光のにじみを足す
scene.traverse(o=>{if(o.isPointLight&&o.distance===34&&o.parent){halo(o.parent,o.position.x,o.position.y+.25,o.position.z,4.2)}});
const RL=[0,1].map(()=>{const l=new THREE.PointLight('#ffcf8f',0,22,1.7);scene.add(l);return l});

const TENTS=[];
/* ================= テント：布の張り・入口・張り綱。夜はランタンのあかりが布ごしに見える ================= */
{const tents=[];scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='ConeGeometry'&&o.geometry.parameters.radialSegments===4&&Math.abs(o.geometry.parameters.radius-2)<.01)tents.push(o)});
  const fab=new THREE.TextureLoader().load('tex/waffle_pique_cotton_nor.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5)});
  tents.forEach((t,i)=>{const col=t.material.color.clone(),w=1.45,L=1.7,h=1.55,y0=-1.05;
    // 屋根（2枚の斜面）と前後の三角。前の三角には入口をあける
    const v=[],uv=[],ix=[],quad=(a,b,c,d)=>{const n=v.length/3;for(const p of[a,b,c,d])v.push(...p);uv.push(0,0,1,0,1,1,0,1);ix.push(n,n+1,n+2,n,n+2,n+3)},tri=(a,b,c)=>{const n=v.length/3;for(const p of[a,b,c])v.push(...p);uv.push(0,0,1,0,.5,1);ix.push(n,n+1,n+2)};
    const sag=.06;for(const s of[-1,1]){const steps=6;for(let k=0;k<steps;k++){const z0=-L+2*L*k/steps,z1=-L+2*L*(k+1)/steps,sg=z=>-sag*(1-Math.pow(z/L,2));quad([s*w,y0,z0],[s*w,y0,z1],[0,y0+h+sg(z1),z1],[0,y0+h+sg(z0),z0])}}
    tri([-w,y0,-L],[w,y0,-L],[0,y0+h,-L]);
    // 前面：左右の布（まん中があいている）
    tri([-w,y0,L],[-.28,y0,L],[0,y0+h,L]);tri([.28,y0,L],[w,y0,L],[0,y0+h,L]);
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.setIndex(ix);ge.computeVertexNormals();
    t.geometry=ge;t.rotation.y=i*1.3+.4;t.updateMatrix();   /* 町の固定物は位置の計算を止めてあるので、向きを変えたら計算し直す */t.material=new THREE.MeshStandardMaterial({color:col,roughness:.85,side:THREE.DoubleSide,normalMap:fab,normalScale:new THREE.Vector2(.5,.5),emissive:col.clone().lerp(C('#ffb060'),.55),emissiveIntensity:0});t.userData.tent=i<2;
    const dark=new THREE.MeshStandardMaterial({color:'#14110e',roughness:1,side:THREE.DoubleSide});const inn=new THREE.Mesh(new THREE.PlaneGeometry(.56,h*.82),dark);inn.position.set(0,y0+h*.41,L-.25);t.add(inn);t.userData.inn=dark;
    const gs=new THREE.Mesh(new THREE.BoxGeometry(w*2.05,.03,L*2.05),new THREE.MeshStandardMaterial({color:'#4a4f55',roughness:.9}));gs.position.y=y0+.02;t.add(gs);
    const rope=new THREE.MeshStandardMaterial({color:'#d8d2c0',roughness:.9}),peg=new THREE.MeshStandardMaterial({color:'#9aa0a6',metalness:.6,roughness:.4});
    for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1],[0,-1.25],[0,1.25]]){const a=new THREE.Vector3(sx*w*.98,y0+(sx?0.02:h),sz*L*(sx?1:.8)),b=new THREE.Vector3(sx*(w+.55),y0,sz*L*(sx?1.1:1.55)),d=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,d.length(),4),rope);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());t.add(m);const pg=new THREE.Mesh(new THREE.CylinderGeometry(.012,.006,.22,5),peg);pg.position.copy(b).setY(y0+.06);pg.rotation.z=sx*.4;t.add(pg)}
    const pole=new THREE.MeshStandardMaterial({color:'#b9bcc0',metalness:.7,roughness:.35});for(const sz of[-1,1]){const pm=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,h,6),pole);pm.position.set(0,y0+h/2,sz*(L-.01));t.add(pm)}
    TENTS.push(t)})}

/* ================= 草木：池のほとりのヨシ、道ばたや名所まわりの野の花と低い木 ================= */
{const P=G.P_LAKE,wy=G.water?G.water.position.y:P.h-2.1;
  // ヨシ：先が細い葉を3枚組にしたもの。風でゆれる
  const blade=()=>{const g=new THREE.PlaneGeometry(.09,1,1,4).translate(0,.5,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(1-y*.85));p.setZ(i,y*y*.16)}return g};
  const parts=[];for(let k=0;k<3;k++){const b=blade();b.rotateY(k*2.1);b.translate(Math.sin(k*2.1)*.03,0,Math.cos(k*2.1)*.03);parts.push(b)}
  const pos=[],uvs=[],idx=[];let off=0;for(const b of parts){pos.push(...b.attributes.position.array);uvs.push(...b.attributes.uv.array);for(const i of b.index.array)idx.push(i+off);off+=b.attributes.position.count}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));rg.setIndex(idx);rg.computeVertexNormals();{const nm=rg.attributes.normal;for(let i=0;i<nm.count;i++)nm.setXYZ(i,0,1,0)}
  const rm=new THREE.MeshStandardMaterial({color:'#5d6b2c',roughness:.95,side:THREE.DoubleSide});
  rm.userData.vtx=1;rm.onBeforeCompile=sh=>{sh.uniforms.uT=wU.time;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.9;transformed.x+=sin(uT*1.6+ph)*.07*position.y*position.y;transformed.z+=cos(uT*1.3+ph)*.05*position.y*position.y;\n#endif')
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.55,1.1,vUvY);').replace('void main() {','varying float vUvY;\nvoid main() {');sh.vertexShader=sh.vertexShader.replace('void main() {','varying float vUvY;\nvoid main() {\nvUvY=uv.y;')};
  const N=650,im=new THREE.InstancedMesh(rg,rm,N),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),Sc=new THREE.Vector3(),col=new THREE.Color();let n=0;
  for(let k=0;k<N*4&&n<N;k++){const a=rnd()*6.283,cl=Math.sin(a*5.+1.3)+Math.sin(a*11.)*.6;if(cl<-.2)continue;const r=P.r-2.5+rnd()*7,x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r,gy=G.groundY(x,z);if(gy>wy+.9||gy<wy-.75)continue;const h=1.1+rnd()*1.1;
    Q.setFromAxisAngle(V.set(0,1,0),rnd()*6.28);M.compose(V.set(x,Math.max(gy,wy-.5)-.05,z),Q,Sc.set(1+rnd()*.5,h,1+rnd()*.5));im.setMatrixAt(n,M);n++}
  im.count=n;im.castShadow=false;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;scene.add(im);
  // 野の花：名所のまわりと道ばたに、まばらに
  if(G.flGeo&&G.flMats){const keys=['wht','yel','vio','pink','org'],L={};for(const k of keys)L[k]=[];
    const okAt=(x,z)=>{const q=G.roadQ(x,z);if(q.d<q.hw+1.6)return false;if(Math.hypot(x-P.x,z-P.z)<P.r+3)return false;if(G.surfAt(x,z,q)!=='grass')return false;for(const c of G.nearCols(x,z))if(G.circleHit(x,z,.8,c))return false;return true};
    for(const p of POI){if(p.id==='lav'||p.id==='flw')continue;for(let k=0;k<70;k++){const a=rnd()*6.283,r=p.r*.5+rnd()*(p.r*.9+22),cx=p.x+Math.cos(a)*r,cz=p.z+Math.sin(a)*r,key=keys[(rnd()*keys.length)|0];for(let j=0;j<4;j++){const x=cx+(rnd()-.5)*3,z=cz+(rnd()-.5)*3;if(okAt(x,z))L[key].push([x,z,.7+rnd()*.5])}}}
    for(let i=0;i<G.RN;i+=3){const rp=G.RP[i];for(const sd of[-1,1]){if(rnd()>.34)continue;const o=toWorld(sd*((rp.hw||G.HW||3.5)+2.2+rnd()*3.5),0,Math.atan2(rp.tx,rp.tz)),x=rp.x+o[0],z=rp.z+o[1],key=keys[(rnd()*3)|0];for(let j=0;j<3;j++){const xx=x+(rnd()-.5)*2.4,zz=z+(rnd()-.5)*2.4;if(okAt(xx,zz))L[key].push([xx,zz,.6+rnd()*.5])}}}
    for(const k of keys){const a=L[k];if(!a.length||!G.flMats[k])continue;const m=new THREE.InstancedMesh(G.flGeo,G.flMats[k],a.length);a.forEach(([x,z,s],i)=>{Q.setFromAxisAngle(V.set(0,1,0),rnd()*6.28);M.compose(V.set(x,G.groundY(x,z),z),Q,Sc.set(s*1.5,s*1.25,s*1.5));m.setMatrixAt(i,M)});m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;m.receiveShadow=true;scene.add(m)}}
  // 低い木（しげみ）：名所のまわりに。木の写真の板を小さく使う
  if(G.impGeo&&G.impMat&&G.impMat[4]){const a=[];for(const p of POI)for(let k=0;k<16;k++){const an=rnd()*6.283,r=p.r+4+rnd()*26,x=p.x+Math.cos(an)*r,z=p.z+Math.sin(an)*r,q=G.roadQ(x,z);if(q.d<q.hw+3.5||G.surfAt(x,z,q)!=='grass'||Math.hypot(x-P.x,z-P.z)<P.r+4)continue;let hit=false;for(const c of G.nearCols(x,z))if(G.circleHit(x,z,1.6,c)){hit=true;break}if(!hit)a.push([x,z,.9+rnd()*.8])}
    const m=new THREE.InstancedMesh(G.impGeo,G.impMat[4],a.length);a.forEach(([x,z,s],i)=>{Q.setFromAxisAngle(V.set(0,1,0),rnd()*6.28);M.compose(V.set(x,G.groundY(x,z)-.12*s,z),Q,Sc.set(4.33*.5*s,3.41*.25*s,4.33*.5*s));m.setMatrixAt(i,M)});m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;m.castShadow=true;scene.add(m)}}

/* ================= 立体の木：近くの木は、幹・枝・葉のかたまりで作った本物の立体に切りかえる（遠くは写真の板のまま） ================= */
const TR3={ready:false,t:0,near:new Set()};
if(G.TREES){const{T:TT,chosen,ims,slots,hts}=G.TREES,V3=THREE.Vector3,M4=THREE.Matrix4,Qn=THREE.Quaternion;
  const cv=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
  // 葉のかたまりの絵（2×2の4種類）：小さな葉をたくさん重ねて描く
  const leafTex=(hue,sat,lit,lw,ll)=>cv(512,512,x=>{for(let cy=0;cy<2;cy++)for(let cx=0;cx<2;cx++){const ox=cx*256+128,oy=cy*256+128;for(let k=0;k<210;k++){const a=rnd()*6.283,r=Math.pow(rnd(),.6)*104,px=ox+Math.cos(a)*r*(.85+.3*rnd()),py=oy+Math.sin(a)*r*.9,dk=rnd();
        x.save();x.translate(px,py);x.rotate(rnd()*6.283);x.fillStyle=`hsl(${hue+rnd()*16-8},${sat+rnd()*14-7}%,${lit*(.55+.75*dk)}%)`;x.beginPath();x.ellipse(0,0,ll*(.7+.6*rnd()),lw*(.7+.6*rnd()),0,0,6.283);x.fill();x.strokeStyle='rgba(20,35,10,.35)';x.lineWidth=.8;x.beginPath();x.moveTo(-ll*.8,0);x.lineTo(ll*.8,0);x.stroke();x.restore()}}});
  // 針葉樹の枝の絵：軸から左右に小枝と針葉がのびる
  const firTex=cv(256,512,x=>{x.strokeStyle='#33271a';x.lineWidth=4;x.beginPath();x.moveTo(128,512);x.lineTo(128,26);x.stroke();for(let y=504;y>22;y-=11){const w=(26+(y/512)*92)*(.7+.5*rnd());for(const sd of[-1,1]){const ex=128+sd*w,ey=y-20-rnd()*18;x.strokeStyle='#2c2417';x.lineWidth=2.2;x.beginPath();x.moveTo(128,y);x.lineTo(ex,ey);x.stroke();
        for(let k=0;k<16;k++){const u=(k+rnd())/16,bx=128+(ex-128)*u,by=y+(ey-y)*u,nl=7+rnd()*7;x.lineWidth=1.3+rnd()*1.2;x.strokeStyle=`hsl(${104+rnd()*22},${24+rnd()*16}%,${8+rnd()*15}%)`;x.beginPath();x.moveTo(bx,by);x.lineTo(bx+sd*(2+rnd()*5),by-nl);x.moveTo(bx,by);x.lineTo(bx+sd*(1+rnd()*4),by+nl*.8);x.moveTo(bx,by);x.lineTo(bx+sd*nl*.6,by-nl*.3);x.stroke()}}}});
  const barkTex=(base,mark)=>cv(128,256,x=>{x.fillStyle=base;x.fillRect(0,0,128,256);for(let k=0;k<(mark?70:260);k++){if(mark){x.fillStyle=`rgba(25,22,20,${.5+rnd()*.4})`;const w=8+rnd()*34;x.fillRect(rnd()*128,rnd()*256,w,1.5+rnd()*3.5)}else{x.strokeStyle=`rgba(${20+rnd()*30|0},${14+rnd()*20|0},10,${.25+rnd()*.4})`;x.lineWidth=1+rnd()*2.5;const px=rnd()*128;x.beginPath();x.moveTo(px,rnd()*256);x.lineTo(px+rnd()*6-3,rnd()*256);x.stroke()}}});
  const sway=(m,amt)=>{m.userData.vtx=1;m.onBeforeCompile=sh=>{sh.uniforms.uT=wU.time;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
{float ph=instanceMatrix[3][0]*.31+instanceMatrix[3][2]*.27,hh=max(position.y,0.);transformed.x+=(sin(uT*1.1+ph)+.4*sin(uT*2.7+ph*1.7+position.z*9.))*${amt}*hh*hh;transformed.z+=(cos(uT*.9+ph*1.3)+.4*sin(uT*3.1+position.x*9.))*${amt}*.7*hh*hh;}
#endif`)};return m};
  const leafM=(t)=>sway(new THREE.MeshStandardMaterial({map:t,alphaTest:.45,side:THREE.DoubleSide,roughness:.85}),'.02');
  const MB=new THREE.MeshStandardMaterial({map:barkTex('#5a4632',0),roughness:1}),MBW=new THREE.MeshStandardMaterial({map:barkTex('#e9e6dc',1),roughness:.9});
  const ML1=leafM(leafTex(88,42,30,5,10)),ML2=leafM(leafTex(98,40,27,6,11)),MLB=leafM(leafTex(80,50,38,4,7)),MF=sway(new THREE.MeshStandardMaterial({map:firTex,alphaTest:.3,side:THREE.DoubleSide,roughness:.95,color:'#c9d2bd'}),'.012');
  // 部品をまとめる入れ物
  const acc=()=>({p:[],n:[],u:[],i:[]});
  const add=(A,geo,m,nfn)=>{geo.applyMatrix4(m);const P=geo.attributes.position,N=geo.attributes.normal,U=geo.attributes.uv,o=A.p.length/3;for(let k=0;k<P.count;k++){A.p.push(P.getX(k),P.getY(k),P.getZ(k));if(nfn){const v=nfn(P.getX(k),P.getY(k),P.getZ(k));A.n.push(v.x,v.y,v.z)}else A.n.push(N.getX(k),N.getY(k),N.getZ(k));A.u.push(U.getX(k),U.getY(k))}for(const ix of geo.index.array)A.i.push(ix+o)};
  const fin=A=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));g.setIndex(A.i);return g};
  const limb=(A,a,b,r0,r1,seg=7)=>{const d=b.clone().sub(a),L=d.length(),g=new THREE.CylinderGeometry(r1,r0,L,seg,1,true);g.translate(0,L/2,0);const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setY(k,uv.getY(k)*L*3);add(A,g,new M4().compose(a,new Qn().setFromUnitVectors(new V3(0,1,0),d.clone().normalize()),new V3(1,1,1)))};
  const card=(A,pos,size,q,cell,nfn)=>{const g=new THREE.PlaneGeometry(size,size),uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)+(cell&1))*.5,(uv.getY(k)+(cell>>1))*.5);add(A,g,new M4().compose(pos,q,new V3(1,1,1)),nfn)};
  // 広葉樹（高さ1に作る）：幹→大枝→葉のかたまり
  const broad=(birch)=>{const W=acc(),L=acc(),th=birch?.5:.36,tr=birch?.022:.04,top=new V3((rnd()-.5)*.05,th,(rnd()-.5)*.05);limb(W,new V3(0,-.03,0),top,tr*1.25,tr*.72,9);
    const cc=new V3(0,birch?.68:.64,0),rad=birch?new V3(.2,.3,.2):new V3(.4,.3,.4),ends=[];const nb=birch?4:6;
    for(let k=0;k<nb;k++){const a=k/nb*6.283+rnd()*.6,up=birch?.34:.22+rnd()*.14,out=(birch?.1:.2)+rnd()*.1,e=new V3(Math.cos(a)*out,th+up,Math.sin(a)*out),st=top.clone().lerp(new V3(0,th*.75,0),rnd()*.5);limb(W,st,e,tr*.55,tr*.22,6);ends.push(e);
      const e2=e.clone().add(new V3(Math.cos(a+.6)*out*.7,up*.45,Math.sin(a+.6)*out*.7));limb(W,e,e2,tr*.22,tr*.08,5);ends.push(e2)}
    limb(W,top,new V3(0,birch?.9:.78,0),tr*.6,tr*.12,6);
    const nfn=(x,y,z)=>new V3(x-cc.x,(y-cc.y)*1.1+.12,z-cc.z).normalize(),q=new Qn(),n=birch?70:96;
    for(let k=0;k<n;k++){let p;if(k<ends.length)p=ends[k].clone();else{const u=rnd()*2-1,a=rnd()*6.283,rr=.55+.45*Math.pow(rnd(),.5),s=Math.sqrt(1-u*u);p=new V3(cc.x+Math.cos(a)*s*rad.x*rr,cc.y+u*rad.y*rr,cc.z+Math.sin(a)*s*rad.z*rr)}
      if(birch)p.y-=Math.hypot(p.x,p.z)*.35*rnd();q.setFromEuler(new THREE.Euler((rnd()-.5)*1.6,rnd()*6.283,(rnd()-.5)*1.6));card(L,p,(birch?.17:.25)*(.8+.5*rnd()),q,(rnd()*4)|0,nfn)}
    return[fin(W),fin(L)]};
  // 針葉樹（高さ1）：まっすぐな幹に、段ごとの枝を放射状に
  const fir=()=>{const W=acc(),L=acc();limb(W,new V3(0,-.03,0),new V3(0,.97,0),.022,.003,8);const tiers=16,q=new Qn(),q2=new Qn(),nfn=(x,y,z)=>new V3(x*2.2,.55+y*.2,z*2.2).normalize();
    for(let k=0;k<tiers;k++){const f=k/(tiers-1),y=.13+.82*f,R=(.26*(1-f*.9)+.02)*(.9+.2*rnd()),nb=f>.8?6:9,dr=.38+.2*(1-f)+rnd()*.1;
      for(let j=0;j<nb;j++){const a=j/nb*6.283+k*.9+rnd()*.3,g=new THREE.PlaneGeometry(R*.62,R,1,2);g.translate(0,R/2,0);   // 枝は +y 方向にのびる板
        {const P=g.attributes.position;for(let i2=0;i2<P.count;i2++){const t=P.getY(i2)/R;P.setZ(i2,-t*t*R*.18)}}
        q.setFromEuler(new THREE.Euler(Math.PI/2+dr*.35-.25,0,0));q2.setFromAxisAngle(new V3(0,1,0),a);const m=new M4().compose(new V3(0,y,0),q2.clone().multiply(q),new V3(1,1,1));add(L,g,m,nfn);
        const g2=new THREE.PlaneGeometry(R*.5,R*.92,1,1);g2.translate(0,R*.46,0);g2.rotateY(Math.PI/2);add(L,g2,m,nfn)}}
    for(let j=0;j<3;j++){const g=new THREE.PlaneGeometry(.07,.16);g.translate(0,.08,0);add(L,g,new M4().compose(new V3(0,.9,0),new Qn().setFromAxisAngle(new V3(0,1,0),j*2.09),new V3(1,1,1)),nfn)}
    return[fin(W),fin(L)]};
  const CAP=150,VAR=[[...fir(),MB,MF],[...fir(),MB,MF],[...broad(false),MB,ML1],[...broad(false),MB,ML2],[...broad(true),MBW,MLB]].map(([gw,gl,mw,ml])=>{const a=new THREE.InstancedMesh(gw,mw,CAP),b=new THREE.InstancedMesh(gl,ml,CAP);for(const m of[a,b]){m.count=0;m.visible=false;m.castShadow=true;m.receiveShadow=true;scene.add(m)}return{a,b,n:0}});
  // 木ごとの情報：板のときの行列（もどす用）、立体のときの行列と色、どの形か
  const N=TT.length,impM=new Float32Array(N*16),m=new M4(),q=new Qn(),col=new THREE.Color(),INFO=[];
  for(let n=0;n<N;n++){ims[chosen[n]].getMatrixAt(slots[n],m);m.toArray(impM,n*16);const[x,z,kind]=TT[n],h=hts[n],y=m.elements[13]+.15,vi=kind===0?(n%2):kind===1?2+(n%2):4;
    q.setFromAxisAngle(new THREE.Vector3(0,1,0),(n*2.399)%6.283);const sx=h*(kind===0?1:.92+((n*7)%10)*.016);const M=new M4().compose(new THREE.Vector3(x,y-.05,z),q,new THREE.Vector3(sx,h,sx));
    const hv=((n*37)%100)/100;INFO.push({x,z,vi,M,c:new THREE.Color().setHSL(0,0,.82+.3*hv).multiply(kind===0?new THREE.Color(1,1,1):new THREE.Color(1-.12*hv,1,.92-.1*hv))})}
  const ZERO=new M4().makeScale(0,0,0),tmp=new M4();
  // 風で葉が動く分も含めた境界を使い、カメラと影の視野で別々に除外する。
  function treeBounds(mesh){
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=2;
  }
  TR3.update=()=>{
    const cp=G.cam.position,RIN=105,ROUT=122,want=[];
    for(let n=0;n<N;n++){
      const I=INFO[n],d2=(I.x-cp.x)**2+(I.z-cp.z)**2;
      if(d2<(TR3.near.has(n)?ROUT: RIN)**2)want.push([d2,n]);
    }
    want.sort((a,b)=>a[0]-b[0]);
    const cnt=VAR.map(()=>0),now=new Set();
    for(const [,n] of want){
      const vi=INFO[n].vi;
      if(cnt[vi]>=CAP)continue;
      cnt[vi]++;now.add(n);
    }
    // 木の集合が変わらなければ、距離順が入れ替わっても再転送は不要。
    if(now.size===TR3.near.size&&[...now].every(n=>TR3.near.has(n)))return;
    cnt.fill(0);
    for(const n of now){
      const I=INFO[n],V=VAR[I.vi],k=cnt[I.vi]++;
      V.a.setMatrixAt(k,I.M);V.b.setMatrixAt(k,I.M);V.b.setColorAt(k,I.c);
    }
    VAR.forEach((V,i)=>{
      for(const mesh of [V.a,V.b]){
        mesh.count=cnt[i];mesh.visible=mesh.count>0;
        if(!mesh.visible)continue;
        treeBounds(mesh);
        mesh.instanceMatrix.needsUpdate=true;
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      }
    });
    const touched=new Set();for(const n of now)if(!TR3.near.has(n)){ims[chosen[n]].setMatrixAt(slots[n],ZERO);touched.add(chosen[n])}
    for(const n of TR3.near)if(!now.has(n)){tmp.fromArray(impM,n*16);ims[chosen[n]].setMatrixAt(slots[n],tmp);touched.add(chosen[n])}
    for(const c of touched)ims[c].instanceMatrix.needsUpdate=true;TR3.near=now};
  // 丘の一本木とポプラ並木も、立体の木に置きかえる
  {const P=G.P_TREE;let old=null;scene.traverse(o=>{if(o.isMesh&&Math.abs(o.position.x-P.x)<.01&&Math.abs(o.position.z-P.z)<.01&&o.scale.x>10)old=o});if(old){old.visible=false;const[gw,gl]=broad(false),H=13.5;for(const[ge,ma]of[[gw,MB],[gl,ML1]]){const im=new THREE.InstancedMesh(ge,ma,1);im.setMatrixAt(0,new M4().compose(new V3(P.x,old.position.y+.1,P.z),new Qn(),new V3(H*1.25,H,H*1.25)));im.castShadow=true;im.receiveShadow=true;treeBounds(im);scene.add(im)}}}
  {const cones=[];scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='ConeGeometry'&&o.geometry.parameters.radialSegments===8&&o.geometry.parameters.height>=9&&o.parent&&Math.abs(o.parent.position.x-G.P_POP.x)<.01)cones.push(o)});
    if(cones.length){// ポプラ：細長い樹形。幹に沿って上向きの枝と葉のかたまり
      const W=acc(),L=acc();limb(W,new V3(0,-.03,0),new V3(0,.96,0),.028,.004,8);const cc=new V3(0,.56,0),nfn=(x,y,z)=>new V3(x*3,(y-cc.y)*.5+.15,z*3).normalize(),qq=new Qn();
      for(let k=0;k<14;k++){const y=.16+.055*k,a=k*2.4,o=.07*(1-k/20);limb(W,new V3(0,y,0),new V3(Math.cos(a)*o,y+.17,Math.sin(a)*o),.009,.003,5)}
      for(let k=0;k<120;k++){const t=rnd(),y=.14+.84*t,rr=(.115*Math.sin(Math.PI*Math.pow(t,.7))+.015)*Math.sqrt(rnd()),a=rnd()*6.283;qq.setFromEuler(new THREE.Euler((rnd()-.5)*1.2,rnd()*6.283,(rnd()-.5)*1.2));card(L,new V3(Math.cos(a)*rr,y,Math.sin(a)*rr),.11*(.8+.5*rnd()),qq,(rnd()*4)|0,nfn)}
      const gw=fin(W),gl=fin(L),a=new THREE.InstancedMesh(gw,MB,cones.length),b=new THREE.InstancedMesh(gl,ML2,cones.length),wp=new V3();
      cones.forEach((c,i)=>{c.visible=false;c.parent.updateWorldMatrix(true,false);wp.set(c.position.x,0,c.position.z).applyMatrix4(c.parent.matrixWorld);const H=c.geometry.parameters.height*1.25+1.5,mm=new M4().compose(new V3(wp.x,G.groundY(wp.x,wp.z)-.05,wp.z),new Qn().setFromAxisAngle(new V3(0,1,0),i*1.7),new V3(H,H,H));a.setMatrixAt(i,mm);b.setMatrixAt(i,mm)});
      for(const m2 of[a,b]){m2.castShadow=true;m2.receiveShadow=true;treeBounds(m2);scene.add(m2)}
      // もとの短い幹もかくす
      const pg=cones[0].parent;for(const o of pg.children)if(o.isMesh&&o.geometry.type==='CylinderGeometry'&&Math.abs(o.geometry.parameters.height-2.2)<.01)o.visible=false}}
  TR3.ready=true;TR3.VAR=VAR}

/* ================= 毎フレーム：時間や天気に合わせて色とあかりを変える ================= */
const cDay=C('#3a78c8'),cDusk=C('#3b4f8f'),cNight=C('#060b18'),cT=new THREE.Color(),moonC=C('#9fb4ff');
let lk=0;
function update(dt){T+=dt;for(const s of (G.SPIN||[]))s.o.rotation[s.ax]+=s.v*dt*((PL.WX&&PL.WX.type&&PL.WX.type!=='clear')?1.8:1);for(const b of (G.BOB||[])){b.o.position.y=b.y+Math.sin(T*1.1)*b.a;b.o.rotation.z=Math.sin(T*.8+1)*b.r;b.o.rotation.x=Math.sin(T*.6)*b.r*.5}
  if(TR3.ready){TR3.t-=dt;if(TR3.t<=0){TR3.t=.35;TR3.update()}}
  for(const m of (G.NIGHT_M||[]))m.emissiveIntensity=lk*(m.userData.night||3);
  const e=env(),day=e.day==null?1:e.day,night=e.night||0,fog=scene.fog;
  // 水面
  wU.time.value=T;wU.sunD.value.copy(G.sunDir);wU.sunC.value.copy(G.sun.color);if(night>.5)wU.sunC.value.copy(moonC).multiplyScalar(.6);
  wU.skyH.value.copy(fog.color);wU.skyZ.value.copy(cDusk).lerp(cNight,night).lerp(cDay,day);wU.lit.value=lerp(.12,1,clamp(day+.25*(1-night),0,1));
  const wxT=(PL.WX&&PL.WX.type)||'clear',ov=wxT==='clear'?0:1;wU.sunV.value=(1-ov*.85)*(night>.5?.5:1);wU.wind.value=ov?2:1;if(ov){wU.skyZ.value.lerp(fog.color,.75)}
  wU.fogColor.value.copy(fog.color);wU.fogNear.value=fog.near;wU.fogFar.value=fog.far;
  // あかり：暗くなったら、ふわっとつく
  const want=e.lights?1:0;lk+=(want-lk)*Math.min(1,dt*1.2);
  if(glass){glass.emissiveIntensity=lk*1.35;glass.envMapIntensity=lerp(1.5,.5,lk)}
  haloM.opacity=lk*.9;poolM.opacity=lk*.3;bulbM.emissiveIntensity=lk*5;
  for(const t of TENTS){if(t.userData.tent)t.material.emissiveIntensity=lk*(.2+.02*Math.sin(T*7+t.id))}
  // 本物の光は、いちばん近い街灯2つにだけ置く（軽くするため）
  if(lk>.02&&LAMPS.length){const mx=G.mode==='drive'||G.mode==='inside'?CAR.x:W.x,mz=G.mode==='drive'||G.mode==='inside'?CAR.z:W.z;let a=null,b=null,da=1e9,db=1e9;for(const l of LAMPS){const d=Math.hypot(l.x-mx,l.z-mz);if(d<da){b=a;db=da;a=l;da=d}else if(d<db){b=l;db=d}}
    [[a,da],[b,db]].forEach(([l,d],i)=>{const L=RL[i];if(l&&d<70){L.position.set(l.x,l.y,l.z);L.intensity=lk*34}else L.intensity=0})}else for(const L of RL)L.intensity=0}
{const o=G.hooks.update;G.hooks.update=(dt,rdt,nw)=>{o&&o(dt,rdt,nw);try{update(rdt||dt||0)}catch(e){if(!window.__realErr){window.__realErr=1;console.error('real',e)}}}}
window.__real={wU,LAMPS,TENTS,TR3};
