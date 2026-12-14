// ペット連れの旅 と ドライブ中のイベント
import * as THREE from 'three';import {CARS} from './car.js';
const G=window.G,PL=window.__plus,{S,IA,ANIM,Q}=PL,{CAR,W,POI,clamp,lerp,roadQ,groundY,toWorld}=G;
const rnd=Math.random,pick=a=>a[Math.floor(rnd()*a.length)];
const toast=s=>G.toast(s);

/* ================= ペット ================= */
const PETS={
  big:{n:'大型犬（ラブラドール）',def:'ラブ',h:.62,len:.95,col:'#d9b77a',col2:'#c9a469',ear:'drop',tail:.42,walk:6,emo:'🐕',voice:'ワン！'},
  mid:{n:'中型犬（柴犬）',def:'コロ',h:.42,len:.66,col:'#c98a4a',col2:'#f3e9d6',ear:'up',tail:.2,curl:1,walk:5,emo:'🐕',voice:'ワン！'},
  small:{n:'小型犬（チワワ）',def:'マメ',h:.24,len:.36,col:'#e9d9bd',col2:'#c9a878',ear:'big',tail:.14,walk:3.2,emo:'🐶',voice:'キャン！'},
  cat:{n:'猫',def:'モカ',h:.27,len:.46,col:'#3a3632',col2:'#e9e4da',ear:'cat',tail:.34,walk:0,emo:'🐈',voice:'ニャー'}};
const std=o=>new THREE.MeshStandardMaterial({roughness:.95,...o});
// 実データ（pet/pets.json と pet/*.txt）が無い場合に使う簡易モデル
function procPet(type){const T=PETS[type],g=new THREE.Group(),b=new THREE.Group();g.add(b);const m1=std({color:T.col}),m2=std({color:T.col2}),blk=std({color:'#1b1816',roughness:.5});
  const A=(geo,m,x,y,z,par=b)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
  const h=T.h,L=T.len,w=h*.42,bh=h*.46,leg=h*.56;
  const body=A(new THREE.CapsuleGeometry(w/2,L-w,6,12),m1,0,leg+bh*.45,0);body.rotation.x=Math.PI/2;
  A(new THREE.SphereGeometry(w*.5,10,8),m2,0,leg+bh*.3,L*.3).scale.set(.8,.7,.9);
  const hd=new THREE.Group();hd.position.set(0,leg+bh*.95,L*.5);b.add(hd);
  A(new THREE.SphereGeometry(w*.56,12,10),m1,0,w*.25,w*.1,hd);const mz=A(new THREE.CapsuleGeometry(w*(type==='cat'?.2:.24),w*(type==='cat'?.08:.4),4,8),type==='mid'||type==='cat'?m2:m1,0,w*.1,w*.55,hd);mz.rotation.x=Math.PI/2;
  A(new THREE.SphereGeometry(w*.09,8,6),blk,0,w*.16,w*(type==='cat'?.78:.98),hd);for(const s of[-1,1]){A(new THREE.SphereGeometry(w*.075,8,6),blk,s*w*.24,w*.38,w*.52,hd);
    const e=T.ear==='drop'?A(new THREE.CapsuleGeometry(w*.13,w*.4,3,6),std({color:T.col2}),s*w*.5,w*.2,w*.02,hd):A(new THREE.ConeGeometry(w*(T.ear==='big'?.3:.2),w*(T.ear==='big'?.6:.42),4),m1,s*w*.36,w*.82,0,hd);if(T.ear==='drop')e.rotation.z=s*.25;else e.rotation.z=-s*.25}
  const tl=new THREE.Group();tl.position.set(0,leg+bh*.8,-L*.5);b.add(tl);const tm=A(new THREE.CapsuleGeometry(w*.09,T.tail,3,6),m1,0,T.tail*.4,-T.tail*.25,tl);tm.rotation.x=T.curl?.4:-.9;
  const legs=[];for(const[x,z]of[[1,1],[-1,1],[1,-1],[-1,-1]]){const l=new THREE.Group();l.position.set(x*w*.3,leg,z*(L*.5-w*.3));b.add(l);A(new THREE.CapsuleGeometry(w*.11,leg-w*.22,3,6),m1,0,-leg/2,0,l);A(new THREE.SphereGeometry(w*.14,6,5),m2,0,-leg+w*.08,w*.05,l);legs.push(l)}
  return{g,b,hd,tl,legs,proc:true,leg}}
let PCFG=null;const PCACHE={};
async function loadCfg(){try{const r=await fetch('pet/pets.json');if(r.ok)PCFG=await r.json()}catch(e){}}
async function realPet(type){const c=PCFG&&PCFG[type];if(!c)return null;if(PCACHE[type])return PCACHE[type];
  if(c.pack){try{await CARS.load([c.pack])}catch(e){}if(!CARS.C[c.pack])return null;return PCACHE[type]={pack:c.pack}}
  try{const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const {clone}=await import('three/addons/utils/SkeletonUtils.js');const s=atob(await(await fetch('pet/'+c.file)).text());const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
    const gl=await new Promise((ok,ng)=>new GLTFLoader().parse(u.buffer,'',ok,ng));PCACHE[type]={gl,clone};return PCACHE[type]}catch(e){console.warn('pet model',e);return null}}
function wrapReal(type,R){const c=PCFG[type],T=PETS[type],g=new THREE.Group(),b=new THREE.Group();g.add(b);
  if(R.pack){const m=CARS.prop(c.name||R.pack,null,R.pack);b.add(m);const U=CARS.rigQuad(m,c.rig);return{g,b,U,proc:false,stat:true}}const sc=R.clone(R.gl.scene);b.add(sc);
  const bones=[];sc.traverse(o=>{if(o.isBone)bones.push(o);if(o.isSkinnedMesh){o.castShadow=true;o.frustumCulled=false}else if(o.isMesh)o.castShadow=true});const key=o=>o.name.toLowerCase().replace(/[^a-z0-9]/g,'');
  const mx=new THREE.AnimationMixer(sc),cl={};for(const k2 of['idle','walk','sit']){const nm=(c.clips||{})[k2],a=R.gl.animations.find(a=>nm!=null&&(a.name===nm||R.gl.animations.indexOf(a)===nm));if(a)cl[k2]=mx.clipAction(a)}
  // 立ち姿のポーズにしてから、向き（頭が前）と大きさをそろえる
  if(cl.idle){cl.idle.play();mx.update(0)}sc.updateMatrixWorld(true);const V=new THREE.Vector3(),hd=bones.find(o=>/head/.test(key(o))),tl=bones.find(o=>/tail/.test(key(o)))||bones.find(o=>/pelvis|hip|back/.test(key(o)));
  if(hd&&tl){const a=hd.getWorldPosition(new THREE.Vector3()),t2=tl.getWorldPosition(V);sc.rotation.y=-Math.atan2(a.x-t2.x,a.z-t2.z)}sc.updateMatrixWorld(true);
  const box=()=>{const bx=new THREE.Box3();sc.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=7){o.getVertexPosition(i,V);V.applyMatrix4(o.matrixWorld);bx.expandByPoint(V)}}});if(bx.isEmpty())bx.setFromObject(sc);return bx};
  let bb=box();const k=(c.height||T.h*1.25)/(bb.max.y-bb.min.y);sc.scale.multiplyScalar(k);sc.updateMatrixWorld(true);bb=box();const ce=bb.getCenter(new THREE.Vector3());sc.position.x-=ce.x;sc.position.z-=ce.z;sc.position.y-=bb.min.y;
  // 歩くアニメーションが無いデータ用：脚の骨（前後・左右）を見つけて、歩くときに前後へ振る
  const legs=[];if(c.bones){const f=(re)=>bones.filter(o=>new RegExp(re).test(key(o))).slice(0,2);const side=o=>{sc.updateMatrixWorld(true);return g.worldToLocal(o.getWorldPosition(new THREE.Vector3())).x>0?0:1};
    for(const[u,l,fr]of[[c.bones.fu,c.bones.fl,1],[c.bones.hu,c.bones.hl,0]]){const U=f(u),Lw=f(l);for(const ub of U){const sd=side(ub),lb=Lw.find(o=>side(o)===sd);legs.push({u:ub,l:lb,ru:ub.quaternion.clone(),rl:lb&&lb.quaternion.clone(),ph:(fr?0:Math.PI)+(sd?Math.PI:0),fr})}}}
  return{g,b,sc,mx,cl,cur:null,proc:false,legs,amp:0}}
const _ax=new THREE.Vector3(),_q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion();
function rotW(bone,ax,an){bone.parent.getWorldQuaternion(_q1);_q2.setFromAxisAngle(ax,an);_q3.copy(_q1).invert().multiply(_q2).multiply(_q1);bone.quaternion.premultiply(_q3)}
function boneWalk(m,ph,dt){for(const L of m.legs){L.u.quaternion.copy(L.ru);if(L.l)L.l.quaternion.copy(L.rl)}m.mx.update(dt);if(m.amp<.01||!m.legs.length)return;
  m.g.updateMatrixWorld(true);_ax.set(1,0,0).applyQuaternion(m.g.getWorldQuaternion(_q1));const ax=_ax.clone();
  for(const L of m.legs){const s=Math.sin(ph+L.ph),a=m.amp*s;rotW(L.u,ax,a*(L.fr?1:.85));if(L.l){L.u.updateMatrixWorld(true);rotW(L.l,ax,-m.amp*(.35+.55*Math.max(0,Math.cos(ph+L.ph)))*(L.fr?-1:1)*.6)}}}
let pet=null;   // {type,name,m:model,x,z,yaw,ph}
function petState(){if(!S.pet)S.pet={type:'none',name:'',bond:40,walk:80,food:80,comfort:100,treats:1};return S.pet}
async function spawnPet(){if(pet){pet.m.g.parent&&pet.m.g.parent.remove(pet.m.g);pet=null}const P=petState();if(!PETS[P.type])return;
  const R=await realPet(P.type);if(!R)return;   // 写実的な実データがある種類だけ表示する（簡易モデルは使わない）
  const m=wrapReal(P.type,R);pet={type:P.type,m,x:W.x-1,z:W.z-1,yaw:W.yaw,ph:0,st:'',dist:0,find:120+rnd()*120};G.scene.add(m.g)}
function setClip(k,v=0){const m=pet.m;if(m.stat){m.U.uPh.value=pet.ph;m.U.uAmp.value+=((k==='walk'?.5*Math.min(1,v/1.2):0)-m.U.uAmp.value)*.2;m.U.uTail.value=Math.sin(pet.ph*.22)*.035;return}if(m.legs){m.amp+=((k==='walk'?.42*Math.min(1,v/1.3):0)-m.amp)*.15;if(k==='walk')k='idle'}if(m.proc||m.cur===k)return;const a=m.cl[k]||m.cl.idle;if(!a)return;for(const q of Object.values(m.cl))if(q!==a)q.fadeOut(.25);a.reset().fadeIn(.25).play();m.cur=k}
function poseProc(m,mode,ph,v){const s=Math.sin(ph),sit=mode==='sit';m.b.rotation.x=sit?-.5:0;m.b.position.y=sit?-m.leg*.28:Math.abs(Math.sin(ph*2))*.01*v;
  m.legs.forEach((l,i)=>{const fr=i<2,a=(i===0||i===3)?s:-s;l.rotation.x=sit?(fr?.5:1.5):a*.55*Math.min(1,v/1.2)});m.tl.rotation.z=Math.sin(ph*(sit?1.5:2.5))*.35;m.hd.rotation.x=sit?.45:0;m.hd.rotation.y=sit?Math.sin(ph*.3)*.5:0}
function petUpdate(dt){if(!pet)return;const P=petState(),T=PETS[pet.type],m=pet.m,mode=G.mode,body=G.carParts.body,VS=G.VS;
  if(mode==='drive'||mode==='inside'){if(m.g.parent!==body)body.add(m.g);const inside=mode==='inside';
    if(inside)m.g.position.set(VS.inPos[0]-.75,VS.inPos[1]-.06,VS.inPos[2]-.15);else m.g.position.set(-VS.seat[0],VS.seat[1]+.02,VS.seat[2]+.02);m.g.rotation.set(0,inside?.9:0,0);
    pet.ph+=dt*2;if(m.proc)poseProc(m,'sit',pet.ph,0);else setClip('sit',0);pet.x=CAR.x;pet.z=CAR.z;pet.st='ride'}
  else if(mode==='walk'||mode==='creator'||mode==='title'){if(m.g.parent!==G.scene)G.scene.add(m.g);if(pet.st==='ride'){const p=G.doorPoint();pet.x=p[0]+.6;pet.z=p[1]+.6}pet.st='walk';
    const o=toWorld(.75,-.55,W.yaw),tx=W.x+o[0],tz=W.z+o[1],dx=tx-pet.x,dz=tz-pet.z,d=Math.hypot(dx,dz);let v=0;
    if(d>6){pet.x=tx;pet.z=tz}else if(d>.25){v=Math.min(d*2.4,pet.type==='cat'||pet.type==='small'?3.6:5.5);pet.x+=dx/d*v*dt;pet.z+=dz/d*v*dt;let dy=Math.atan2(dx,dz)-pet.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));pet.yaw+=dy*Math.min(1,dt*8)}
    else{let dy=W.yaw-pet.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));pet.yaw+=dy*Math.min(1,dt*2)}
    m.g.position.set(pet.x,groundY(pet.x,pet.z),pet.z);m.g.rotation.set(0,pet.yaw,0);pet.ph+=dt*(4+v*3.2/Math.max(.3,T.h*2));
    if(m.proc)poseProc(m,v>.15?'walk':'idle',pet.ph,v);else setClip(v>.15?'walk':'idle',v);
    if(mode==='walk'&&v>.3){const st=v*dt;S.petWalk=(S.petWalk||0)+st;P.walk=Math.min(100,P.walk+st*(T.walk?.9:.3));pet.find-=st;
      if(pet.find<=0){pet.find=140+rnd()*160;const r=rnd();if(r<.45){const y=100+Math.floor(rnd()*4)*50;S.money+=y;toast(`${T.emo} ${P.name}が草むらで ¥${y} を見つけた！`);PL.sfx.coin()}else if(r<.8){PL.addXp(15);toast(`${T.emo} ${P.name}がきれいな石をくわえてきた（旅の経験値 +15）`)}else{P.bond=Math.min(100,P.bond+5);toast(`${T.emo} ${P.name}はごきげん。しっぽをふっている`)}PL.statDraw()}}}
  if(m.mx)boneWalk(m,pet.ph*.55,dt)}
let warnT=0,barkT=0;
function petNeeds(dt){const P=petState();if(!PETS[P.type]||!pet)return;const T=PETS[P.type],drv=G.mode==='drive',sp=Math.abs(CAR.vx);
  P.food=Math.max(0,P.food-dt*2.1/60);if(drv&&sp>2)P.walk=Math.max(0,P.walk-dt*T.walk/60);
  if(drv){const rough=sp>24?1:0+(Math.abs(CAR.steer||0)*sp>7?1:0);P.comfort=clamp(P.comfort+(rough?-dt*5:dt*1.2),0,100)}else P.comfort=Math.min(100,P.comfort+dt*4);
  const low=Math.min(P.food,T.walk?P.walk:100,P.comfort);P.bond=clamp(P.bond+(low<20?-dt*.5:low>50?dt*.06:0),0,100);
  warnT-=dt;if(warnT<=0&&low<22){warnT=50;toast(P.comfort<22?`${T.emo} ${P.name}がふらふらしています。ゆっくり走ってあげよう`:P.food<22?`${T.emo} ${P.name}がおなかをすかせています（「ペット」→ おやつ）`:`${T.emo} ${P.name}がそわそわ。車を止めていっしょに歩こう`)}
  // 犬は近くの野生動物に気づいて知らせてくれる
  barkT-=dt;if(drv&&P.type!=='cat'&&barkT<=0&&sp>4){for(const a of DEER){const dx=a.x-CAR.x,dz=a.z-CAR.z,d=Math.hypot(dx,dz);if(d<55&&(dx*Math.sin(CAR.yaw)+dz*Math.cos(CAR.yaw))>8){barkT=40;toast(`${T.emo} ${T.voice} ${P.name}が前方の動物に気づいた。スピードを落とそう`);PL.sfx.ui();break}}}}
function petMenu(){const P=petState(),near=Math.hypot((G.mode==='drive'?CAR.x:W.x)-G.P_DV.x,(G.mode==='drive'?CAR.z:W.z)-G.P_DV.z)<70,re=()=>{PL.statDraw();hud();petMenu()};
  const AV=Object.keys(PETS).filter(k=>PCFG&&PCFG[k]);if(!AV.length){PL.menu({title:'ペット',ds:'写実的なペットの3Dデータを準備中です。\nデータが入ると、大型犬・中型犬・小型犬・猫から相棒を選べるようになります。',items:[]});return}
  if(!PETS[P.type]||!AV.includes(P.type)){PL.menu({title:'ペットを連れていく',ds:'いっしょに旅をする相棒をえらびましょう。\n犬はさんぽが大好き、猫はゆっくり静かなドライブが好きです。',items:AV.map(k=>({t:PETS[k].emo+' '+PETS[k].n,sub:k==='cat'?'さんぽは不要。急ハンドル・スピードの出しすぎが苦手':'ドライブが長いとさんぽに行きたがる',fn:()=>{Object.assign(P,{type:k,name:PETS[k].def,bond:40,walk:80,food:80,comfort:100,treats:2});spawnPet();PL.closeMenu();PL.banner(PETS[k].emo+' '+P.name+' が仲間になった',"上の「ペット」ボタンでお世話ができます");hud();G.save()}}))});return}
  const T=PETS[P.type];PL.menu({title:T.emo+' '+P.name+'（'+T.n+'）',ds:`なかよし度 ${Math.round(P.bond)}　おなか ${Math.round(P.food)}`+(T.walk?`　さんぽ ${Math.round(P.walk)}`:'')+`　のりごこち ${Math.round(P.comfort)}\nおやつ のこり ${P.treats}個　・　いっしょに歩いた距離 ${Math.round(S.petWalk||0)}m`,items:[
    {t:'なでる',sub:'なかよし度が少し上がる',off:(P.petT||0)>S.time+S.day*24-0.5,fn:()=>{P.petT=S.time+S.day*24;P.bond=Math.min(100,P.bond+6);P.comfort=Math.min(100,P.comfort+15);toast(`${T.emo} ${P.name}はうれしそう`);PL.sfx.ok();re()}},
    {t:'おやつをあげる',sub:'おなかが回復',off:P.treats<1,fn:()=>{P.treats--;P.food=Math.min(100,P.food+40);P.bond=Math.min(100,P.bond+3);toast(`${T.emo} ${P.name}はおやつをぺろり`);PL.sfx.ok();re()}},
    {t:'おやつを買う（3個）　¥300',sub:near?'道の駅のペットコーナー':'道の駅の近くで買えます',off:!near,fn:()=>{if(PL.pay(300)){P.treats+=3;re()}}},
    {t:'名前を変える',sub:'いまの名前：'+P.name,fn:()=>{const L=['ラブ','コロ','マメ','ミケ','ハナ','ソラ','モカ','チョコ','ムギ','クロ'];P.name=L[(L.indexOf(P.name)+1)%L.length];re()}},
    {t:'ほかの子に代わってもらう',sub:'なかよし度は最初からになります',fn:()=>{P.type='none';if(pet){pet.m.g.parent&&pet.m.g.parent.remove(pet.m.g);pet=null}petMenu()}}]})}

/* ================= HUD ================= */
const st=document.createElement('style');st.textContent=`#xPet{position:fixed;left:10px;top:176px;z-index:6;font-size:11px;min-width:168px;display:none;background:rgba(18,22,30,.78);color:#fff;border-radius:10px;padding:7px 10px;line-height:1.5}
#xPet .b{height:5px;background:rgba(255,255,255,.18);border-radius:3px;overflow:hidden;margin:1px 0 3px}#xPet .b i{display:block;height:100%;border-radius:3px}#xPet .ev{margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,.2);color:#ffd27a}
@media(max-width:720px){#xPet{top:150px;min-width:140px;font-size:10px}}`;document.head.appendChild(st);
const xPet=document.createElement('div');xPet.id='xPet';document.body.appendChild(xPet);
{const bd=document.getElementById('bDress');if(bd){const b=document.createElement('button');b.id='bPet';b.textContent='ペット';bd.parentNode.insertBefore(b,bd);b.onclick=()=>{if(['walk','drive','inside'].includes(G.mode))petMenu()};const r=document.createElement('button');r.id='bRadio';r.textContent='ラジオ';bd.parentNode.insertBefore(r,bd);r.onclick=()=>{if(['drive','inside'].includes(G.mode))radioMenu();else if(G.mode==='walk')G.toast('ラジオは車の中で聴けます')}}}
let hudT=0;function hud(){const P=petState(),T=pet?PETS[P.type]:null,show=['walk','drive','inside'].includes(G.mode)&&(T||job);{const e=document.getElementById('xEv');if(e)e.style.display=evLine&&['walk','drive','inside'].includes(G.mode)?'block':'none'}xPet.style.display=show?'block':'none';if(!show)return;
  const bar=(l,v,c)=>`<span class="pn">${l} <b style="color:${v<22?'#ff6b5a':c}">${Math.round(v)}</b></span>`;   // グラフではなく数字で
  xPet.innerHTML=(T?`<b>${T.emo} ${P.name}</b>`+bar('なかよし',P.bond,'#ff9ecb')+bar('おなか',P.food,'#ffc061')+(T.walk?bar('さんぽ',P.walk,'#8fd97a'):'')+bar('のりごこち',P.comfort,'#7ac7ff'):'')+(job?`<div class="ev">📦 ${job.name}へ配達中（${job.free?'期限なし':'きょうの夜まで'}）</div>`:'')}

/* ================= ドライブ中のイベント ================= */
const now=()=>S.day*24+S.time;let evT=35,evLine='',evLineT=0,job=null,offer=null,stand=null,zone=null,photoBonus=0,xrAcc={},lastP=null;
const line=(s,t=14)=>{evLine=s;evLineT=t;hud();const e=document.getElementById('xEv');if(e){e.textContent=s;e.style.display=s?'block':'none'}};
function ahead(n){const q=roadQ(CAR.x,CAR.z);if(q.i<0||q.d>8)return null;const RP=G.RP,RN=G.RN,p=RP[q.i],fw=(p.tx*Math.sin(CAR.yaw)+p.tz*Math.cos(CAR.yaw))>=0?1:-1,i=((q.i+fw*n)%RN+RN)%RN,a=RP[i],yaw=Math.atan2(a.tx,a.tz)+(fw<0?Math.PI:0);return{i,a,yaw,fw}}
function mkStand(){const A=ahead(45);if(!A)return false;const o=toWorld(A.a.hw+4.2,0,A.yaw),x=A.a.x+o[0],z=A.a.z+o[1];for(const p of POI)if(Math.hypot(x-p.x,z-p.z)<p.r+12)return false;
  const g=G.grp(x,z,A.yaw-Math.PI/2),W_=G.MAT.wood,WD=G.MAT.woodD,bx=(w,h,dd,m,px,py,pz,c=true)=>G.box(w,h,dd,m,px,py,pz,g,c);
  // 木の小屋：柱4本に片流れのトタン屋根、台の上に野菜の木箱、のぼり、料金箱
  for(const sx of[-1.45,1.45]){G.cyl(.05,.06,2.5,WD,sx,1.25,.75,g,6);G.cyl(.05,.06,2.1,WD,sx,1.05,-.75,g,6);const r=bx(.07,.07,1.75,WD,sx,2.32,0);r.rotation.x=.26}
  for(const pz of[.78,-.78])bx(3.1,.07,.07,WD,0,pz>0?2.52:2.1,pz);
  {const rf=bx(3.5,.05,2.15,G.MAT.iron,0,2.4,0);rf.rotation.x=.26;const fr=bx(3.5,.2,.04,std({color:'#e8553d',roughness:.8}),0,2.58,1.02);fr.rotation.x=.26}
  bx(2.7,.06,1.0,W_,0,.86,.1);for(const sx of[-1.25,1.25])for(const sz of[-.3,.5])bx(.07,.86,.07,WD,sx,.43,sz);bx(2.6,.05,.3,WD,0,.3,.1);bx(2.7,.5,.04,W_,0,.6,.59);
  bx(2.7,.05,.4,W_,0,1.5,-.62);bx(2.7,.9,.03,W_,0,1.3,-.82);
  const crate=std({color:'#b48a55',roughness:.95}),veg=(col,rgh=.6)=>std({color:col,roughness:rgh});
  const KINDS=[['#b98f5a',.055,1,.8],['#d9432b',.05,1,1],['#e9b949',.045,2.2,.6],['#e28a2a',.085,.75,1],['#7fb34a',.06,1,1]];
  KINDS.forEach(([col,r,sy,sz],k)=>{const cx=-1.05+k*.525;bx(.46,.04,.4,crate,cx,.9,.12);for(const s2 of[-1,1]){bx(.46,.16,.03,crate,cx,.98,.12+s2*.2);bx(.03,.16,.4,crate,cx+s2*.23,.98,.12)}
    const n=k===3?5:13,im=new THREE.InstancedMesh(new THREE.SphereGeometry(r,8,6),veg(col),n),M=new THREE.Matrix4(),Qq=new THREE.Quaternion(),V=new THREE.Vector3(),Sc=new THREE.Vector3();
    for(let i=0;i<n;i++){Qq.setFromEuler(new THREE.Euler(rnd()*3,rnd()*3,rnd()*3));M.compose(V.set(cx+(rnd()-.5)*.3,.96+r*.6+(i>n*.6?r*1.2:0),.12+(rnd()-.5)*.26),Qq,Sc.set(1,sy,sz));im.setMatrixAt(i,M)}im.castShadow=true;g.add(im);
    const tg=G.board(G.textTex(['¥'+[300,200,200,400,150][k]],{w:96,h:56,bg:'#fffbe8',fg:'#b0281f',size:40,border:false}),.2,.11);tg.position.set(cx,.99,.345);g.add(tg)});
  for(let k=0;k<4;k++){const j=G.cyl(.045,.045,.12,std({color:['#c9862b','#7a2f3a','#c9862b','#d8c24a'][k],roughness:.3,transparent:true,opacity:.92}),-.9+k*.2,1.585,-.6,g,10);G.cyl(.047,.047,.02,std({color:'#d8d8d8',metalness:.7,roughness:.3}),-.9+k*.2,1.655,-.6,g,10)}
  bx(.22,.2,.16,std({color:'#2f6f5e',roughness:.6}),1.05,.99,.38);{const t=G.board(G.textTex(['料金箱'],{w:128,h:48,bg:'#fffbe8',fg:'#333',size:30,border:false}),.2,.075);t.position.set(1.05,1.0,.462);g.add(t)}
  {G.cyl(.02,.02,2.6,std({color:'#d8d8d8',metalness:.6,roughness:.4}),1.95,1.3,.9,g,6);bx(.5,.02,.02,std({color:'#d8d8d8'}),1.72,2.55,.9,false);const nb=G.board(G.textTex(['直','売','所'],{w:128,h:420,bg:'#e8553d',fg:'#fff',border:false,sizes:[96,96,96]}),.45,1.5);nb.material.side=THREE.DoubleSide;nb.position.set(1.72,1.78,.9);g.add(nb)}
  {const bm=new THREE.MeshStandardMaterial({color:'#fff3d6',emissive:'#ffd596',emissiveIntensity:0,roughness:.4});bm.userData.night=5;(G.NIGHT_M||[]).push(bm);G.cyl(.004,.004,.35,G.MAT.dark,0,2.2,.2,g,4);const bl=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),bm);bl.position.set(0,2.0,.2);g.add(bl)}
  const b=G.board(G.textTex(['とれたて直売所','じゃがバター・とうきび'],{w:640,h:256}),2.2,.8);b.position.set(0,2.0,-.8);g.add(b);
  stand={g,x,z,until:now()+.9};line('🥔 この先の道ばたに「直売所」が出ています',20);return true}
function standMenu(){const it=(t,pr,sub,fn)=>({t:`${t}　¥${pr}`,sub,fn:()=>{if(PL.pay(pr)){fn();PL.statDraw();standMenu()}}}),P=petState();
  PL.menu({title:'道ばたの直売所',ds:`朝どれの野菜がならんでいます。所持金 ¥${S.money.toLocaleString()}`,items:[it('じゃがバター',300,'満腹 +30',()=>{S.food=Math.min(100,S.food+30)}),it('ゆでとうきび',200,'満腹 +18',()=>{S.food=Math.min(100,S.food+18)}),it('しぼりたて牛乳',150,'元気 +12',()=>{S.energy=Math.min(100,S.energy+12)}),it('食材セット',350,'車内のキッチンで料理できる',()=>{S.ingr=(S.ingr||0)+1}),
    ...(PETS[P.type]?[it('ペットのおやつ（2個）',250,'無添加ジャーキー',()=>{P.treats+=2})]:[])]})}
function mkZone(){const A=ahead(38);if(!A)return false;const o=toWorld(A.a.hw+1.6,0,A.yaw),g=G.grp(A.a.x+o[0],A.a.z+o[1],A.yaw+Math.PI);G.cyl(.04,.04,2.2,std({color:'#ccc',metalness:.6,roughness:.4}),0,1.1,0,g,6);
  const b=G.board(G.textTex(['動物注意','30km/h 以下で'],{w:512,h:512}),.9,.9);b.material.color.set('#ffd23a');b.position.set(0,2.1,.05);g.add(b);
  const an=DEER.length?DEER[Math.floor(rnd()*DEER.length)]:null;if(an){const o2=toWorld(-(A.a.hw+7),10,A.yaw);an.x=an.hx=an.tx=A.a.x+o2[0];an.z=an.hz=an.tz=A.a.z+o2[1]}
  zone={g,x:A.a.x,z:A.a.z,st:0,until:now()+.6};line('🦌 この先「動物注意」。30km/h以下で通ると安全運転ボーナス',18);return true}
function mkOffer(){const px=CAR.x,pz=CAR.z,c=POI.filter(p=>Math.hypot(p.x-px,p.z-pz)>260);if(!c.length||job)return false;const p=pick(c),d=Math.hypot(p.x-px,p.z-pz),goods=pick(['牛乳','とれたて野菜','焼きたてパン','薪のたば','郵便物','はちみつ']);
  offer={p,goods,pay:Math.round((500+d*1.6)/50)*50,mins:Math.round(d/9+6),until:now()+.5};line(`📦 無線：「${goods}を ${p.name} まで運んでくれませんか？」（E で引き受ける）`,26);return true}
const RADIO=['📻 ラジオ：丘のまちは今日もおだやか。安全運転で行きましょう','📻 ラジオ：道ばたの直売所は、見かけたらすぐ立ち寄るのがコツだそうです','📻 ラジオ：細い道では、すれちがいに気をつけて','📻 ラジオ：夕方の丘は写真がきれいに撮れる時間帯です','📻 ラジオ：ペット連れの方は、こまめな休憩を忘れずに'];
function radio(){const un=POI.filter(p=>!G.SV.stamps.includes(p.id));if(un.length&&rnd()<.5){const p=un.reduce((a,b)=>Math.hypot(a.x-CAR.x,a.z-CAR.z)<Math.hypot(b.x-CAR.x,b.z-CAR.z)?a:b),d=Math.hypot(p.x-CAR.x,p.z-CAR.z),a=Math.atan2(p.x-CAR.x,p.z-CAR.z),dir=['北','北東','東','南東','南','南西','西','北西'][Math.round(((Math.PI-a)/(Math.PI/4))+8)%8];line(`📻 ラジオ：まだ行っていない「${p.name}」は ${dir} へ約${Math.round(d/10)*10}m`,16)}
  else if(PL.WX&&PL.WX.type!=='clear'&&rnd()<.5)line('📻 ラジオ：天気がくずれています。ライトをつけて、ゆっくり走りましょう',14);else line(pick(RADIO),14);return true}
function petTalk(){const P=petState(),T=PETS[P.type];if(!T||!pet)return false;line(pick([`${T.emo} ${P.name}が窓の外をじっと見ている`,`${T.emo} ${P.name}があくびをした`,`${T.emo} ${P.name}が風のにおいをかいでいる`,`${T.emo} ${P.name}がこちらを見てしっぽをふった`]),10);P.bond=Math.min(100,P.bond+1);return true}
function golden(){if(photoBonus>now())return false;const h=S.time;if(!((h>16&&h<18.6)||(h>5.2&&h<7.2)))return false;photoBonus=now()+.5;line('🌅 いまは光がきれい。次の写真は経験値ボーナス（Pキー）',20);return true}
function clr(o){if(o&&o.g){G.scene.remove(o.g)}}
function evUpdate(dt){const drv=G.mode==='drive',sp=Math.abs(CAR.vx),t=now();
  if(evLineT>0){evLineT-=dt;if(evLineT<=0){evLine='';hud()}}
  if(drv&&sp>3){evT-=dt;if(evT<=0){evT=38+rnd()*40;const c=[];if(!stand)c.push(mkStand,mkStand);if(!zone)c.push(mkZone,mkZone);if(!job&&!offer)c.push(mkOffer,mkOffer);c.push(golden);/* ラジオのひとことやペットのつぶやきは外し、行き先に関わる出来事だけ残した */for(let k=0;k<4&&!pick(c)();k++);}}
  if(stand&&(t>stand.until||Math.hypot(stand.x-CAR.x,stand.z-CAR.z)>420)&&G.mode==='drive'){clr(stand);stand=null}
  if(zone){const d=Math.hypot(zone.x-CAR.x,zone.z-CAR.z);if(drv&&d<16&&!zone.st){zone.st=1;if(sp*3.6<=32){S.safe=(S.safe||0)+1;S.money+=200;PL.addXp(20);toast('🦌 安全運転ボーナス！　＋¥200');PL.sfx.ok();const P=petState();if(PETS[P.type])P.comfort=Math.min(100,P.comfort+10)}else toast('スピードが出すぎていました…次はゆっくり通ろう');PL.statDraw();PL.qCheck()}
    if(t>zone.until||(zone.st&&d>160)){clr(zone);zone=null}}
  if(offer&&t>offer.until){offer=null}
  if(job){const d=Math.hypot(job.p.x-(drv?CAR.x:W.x),job.p.z-(drv?CAR.z:W.z));if(d<job.p.r+10){S.jobs=(S.jobs||0)+1;S.money+=job.pay;PL.addXp(45);PL.dlog&&PL.dlog(`📦 ${job.goods}を「${job.name}」へ届けた`);PL.banner('配達かんりょう！',`${job.goods}を届けました　＋¥${job.pay}`);PL.sfx.jingle&&PL.sfx.jingle();job=null;PL.statDraw();PL.qCheck();G.save()}else if(!job.free&&S.day>job.day){toast('📦 配達は きのうのうちに届けられませんでした…');job=null}}
  // 枝道の走破
  if(drv){const q=roadQ(CAR.x,CAR.z);if(q.r&&q.d<q.hw+.5&&lastP){const n=q.r.name;xrAcc[n]=(xrAcc[n]||0)+Math.hypot(CAR.x-lastP[0],CAR.z-lastP[1]);S.xr=S.xr||[];if(xrAcc[n]>q.r.len*.7&&!S.xr.includes(n)){S.xr.push(n);PL.addXp(40);PL.banner('道を走破！','「'+n+'」を走りきった');PL.qCheck();G.save()}}lastP=[CAR.x,CAR.z]}}
IA.push({x:0,z:0,r:1e9,m:'drive',low:true,t:'配達を引き受ける',c:()=>!!offer,fn:()=>{const first=!(S.jobs>0);job={p:offer.p,name:offer.p.name,goods:offer.goods,pay:offer.pay,day:S.day,free:first,until:1e9};offer=null;PL.banner('配達を引き受けた',`${job.goods}を「${job.name}」へ（${first?'はじめての配達：いそがなくて大丈夫':'きょうの夜までに'}）`);hud()}});
IA.push({pos:()=>stand?[stand.x,stand.z]:[1e9,1e9],r:9,m:'drive',t:'直売所で買い物する',c:()=>!!stand&&Math.abs(CAR.vx)<1,fn:standMenu});
IA.push({pos:()=>stand?[stand.x,stand.z]:[1e9,1e9],r:4,m:'walk',t:'直売所で買い物する',c:()=>!!stand,fn:standMenu});
G.hooks.photo=spot=>{const P=petState(),T=pet?PETS[P.type]:null;if(photoBonus>now()){photoBonus=0;PL.addXp(40);toast('🌅 光のきれいな写真が撮れた！（経験値 +40）')}
  if(T&&spot){S.petSpots=S.petSpots||[];if(!S.petSpots.includes(spot.id)){S.petSpots.push(spot.id);P.bond=Math.min(100,P.bond+8);PL.addXp(20);toast(`${T.emo} ${P.name}といっしょに記念写真！（なかよし度アップ）`)}}};
Q.push({id:'pet1',t:'ペットといっしょに500m歩く',p:()=>[Math.floor(S.petWalk||0),500],r:[80,600]},{id:'pet2',t:'ペットと名所で記念写真を3枚撮る',p:()=>[(S.petSpots||[]).length,3],r:[120,1000]},
  {id:'job3',t:'配達を3回やりとげる',p:()=>[S.jobs||0,3],r:[150,1500]},{id:'safe5',t:'安全運転ボーナスを5回もらう',p:()=>[S.safe||0,5],r:[100,800]},{id:'xroad',t:'抜け道・細道・峠道をぜんぶ走る',p:()=>[(S.xr||[]).length,3],r:[120,1000]});
/* ================= 車内ですごす（移動・料理・寝転がる・くつろぐ） ================= */
function spots(){const V=G.VS,l=V.liv,L=(x,y,z)=>[x*l[0],y+l[2],z*l[1]+l[3]],floor=V.glb==='shvan'?.56:V.glb==='lct'?1.01:V.Y0-.16,H=G.ch?G.ch.p.H:1.6,canStand=V.ceil-floor>H+.06;
  const kz=L(0,0,.3)[2],bedY=L(0,1.15,0)[1],eye=Math.min(V.ceil-.18,floor+1.15);
  // ソファのある車（バン以外）：座面と背もたれの位置に合わせて、ソファに横向き（車の中央向き）で座る
  const hasSofa=G.carParts&&G.carParts.type!=='van',sofa=hasSofa?{p:[-.68*l[0]+.115*H/1.6+.02,L(0,1.0,0)[1],L(0,0,.1)[2]],yaw:Math.PI/2,pose:'sit',name:'ソファに座った',cam:[.42*l[0],Math.min(V.ceil-.2,L(0,1.0,0)[1]+.75),L(0,0,.1)[2]+.55],look:1.05,pitch:-.12}:null;
  const bedEdge={p:[-.42*l[0],bedY-.03,L(0,0,-.5)[2]],yaw:0,pose:'sit',name:'ベッドのふちに座った',cam:[.12*l[0],Math.min(V.ceil-.15,bedY+.8),L(0,0,-.5)[2]+1.05],look:.52,pitch:-.12};
  return{sit:{p:V.inPos,yaw:0,pose:'sit',name:'ベッドに腰かけた'},sofa,tea:sofa?{...sofa,name:'ソファでひと息'}:bedEdge,
    lie:(()=>{const BL=1.84*l[1],BW=1.52*l[0],need=H+.1,cz=L(0,0,-1.33)[2];let th=0,cx=-.14*l[0];if(need>BL){th=Math.min(Math.acos(BL/need),Math.atan(BW*.85/BL));cx=0}   // ベッドに収まらないときは斜めに寝る
      return{p:[cx-Math.sin(th)*H/2,bedY,cz+.05-Math.cos(th)*H/2],yaw:th,diag:th,pose:'lie',name:th?'ベッドに斜めに寝転がった':'ベッドに寝転がった',...(th?{cam:[.38*l[0],Math.min(V.ceil-.2,bedY+.7),L(0,0,-1.95)[2]],look:Math.PI-.5,pitch:-.3}:{cam:[.45*l[0],Math.min(V.ceil-.15,bedY+.75),L(0,0,-.5)[2]],look:.35,pitch:-.35})}})(),
    cook:canStand?{p:[.14*l[0],floor,kz],yaw:Math.PI/2,pose:'stand',work:1,name:'キッチンに立った',cam:[-.3*l[0],eye,kz-1.25],look:Math.PI+.5,pitch:.16}
      :{p:[-.06*l[0],floor+.34,kz],yaw:Math.PI/2,pose:'sit',work:1,name:'キッチンの前に座った',cam:[-.3*l[0],eye,kz-1.25],look:Math.PI+.5,pitch:.16}}}
const tick=h=>{S.time+=h;if(S.time>=24){S.time-=24;S.day++}};
function act(text,h,fn){PL.closeMenu();PL.fade(text,()=>{tick(h);fn();PL.statDraw();PL.qCheck();G.save()},1500)}
// 動作つきの行動：料理（かきまぜる＋湯気）、お茶（カップを口へ運ぶ）、寝転がる（ゆっくり倒れる）
let acting=0,actEnd=null,actKind='',cup=null,spoon=null,steamG=null;const steam=[];
function actProps(kind){const J=G.ch&&G.ch.J;if(!J||!J.wrR)return;if(!cup){cup=new THREE.Mesh(new THREE.CylinderGeometry(.036,.03,.075,14),std({color:'#f3efe6',roughness:.35}));const h=new THREE.Mesh(new THREE.TorusGeometry(.026,.0065,8,16),cup.material);h.position.set(.042,0,0);cup.add(h);
    spoon=new THREE.Mesh(new THREE.CylinderGeometry(.008,.01,.26,6),std({color:'#b98d5a',roughness:.8}));const bw=new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),spoon.material);bw.scale.set(1,.35,1.3);bw.position.y=-.14;spoon.add(bw);
    const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),gr=q.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);const tx=new THREE.CanvasTexture(c);
    steamG=new THREE.Group();for(let i=0;i<7;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,opacity:0,depthWrite:false}));sp.userData.o=i/7;steamG.add(sp);steam.push(sp)}}
  if(handInfo&&handInfo.base&&G.ch&&G.ch.J.wrR)G.ch.J.wrR.quaternion.copy(handInfo.base);cup.parent&&cup.parent.remove(cup);spoon.parent&&spoon.parent.remove(spoon);steamG.parent&&steamG.parent.remove(steamG);
  if(kind==='tea'){G.carParts.body.add(cup);handInfo=null;cup.rotation.set(0,0,0);cup.scale.setScalar(Math.min(1.15,Math.max(.7,G.ch.p.H/1.6)));   /* 体の大きさに合わせたカップ */steamG.visible=true;cup.add(steamG);steamG.position.set(0,.06,0);steamG.scale.setScalar(.45)}
  if(kind==='cook'){J.wrR.add(spoon);spoon.position.set(0,-.2,.05);spoon.rotation.set(.35,0,0);const V=G.VS,l=V.liv;G.carParts.body.add(steamG);steamG.position.set(.6*l[0],1.26+l[2],.12*l[1]+l[3]);steamG.scale.setScalar(1)}}
function animAct(kind,key,secs,text,h,fn){if(acting>0)return;PL.closeMenu();const sp={...spots()[key],act:kind};curK=key;G.setInSpot(sp);actProps(kind);acting=secs;actKind=kind;line(text,secs+.5);
  actEnd=()=>{actProps('');tick(h);fn();G.setInSpot({...spots()[key]});PL.envUpdate&&PL.envUpdate();PL.statDraw();PL.qCheck();G.save()}}
let actT0=0;const _cq1=new THREE.Quaternion(),_cq2=new THREE.Quaternion(),_cax=new THREE.Vector3(1,0,0),_cv1=new THREE.Vector3(),_cv2=new THREE.Vector3(),_cv3=new THREE.Vector3(),_cv4=new THREE.Vector3(),_cv5=new THREE.Vector3(),_cv6=new THREE.Vector3(),_cv7=new THREE.Vector3(),_cv8=new THREE.Vector3(),_m4=new THREE.Matrix4();let handInfo=null;
// 右手の形を調べる：手の頂点の中心、指先の向き、手のひらの向き（手首の座標で）
function handGeom(w){let sm=null;G.ch.root.traverse(o=>{if(o.isSkinnedMesh&&!sm&&o.skeleton.bones.includes(w))sm=o});if(!sm)return null;
  // 人物モデルが「握る形」の基準点を持っていれば、それを手首の座標に直して使う
  const gb=G.ch.gripB;if(gb){const bi=sm.skeleton.bones.indexOf(w),M=new THREE.Matrix4().multiplyMatrices(sm.skeleton.boneInverses[bi],sm.bindMatrix),R=new THREE.Matrix3().setFromMatrix4(M);
    return{c:gb.p.clone().applyMatrix4(M),f:gb.f.clone().applyMatrix3(R).normalize(),n:gb.n.clone().applyMatrix3(R).normalize(),g:gb.g.clone().applyMatrix3(R).normalize(),u:gb.u.clone().applyMatrix3(R).normalize(),k:0,grip:true,base:w.quaternion.clone()}}const bi=sm.skeleton.bones.indexOf(w),si=sm.geometry.attributes.skinIndex,sw=sm.geometry.attributes.skinWeight,V=new THREE.Vector3(),P=[];
  sm.updateMatrixWorld(true);for(let i=0;i<si.count;i++)for(let k=0;k<4;k++)if(si.getComponent(i,k)===bi&&sw.getComponent(i,k)>.6){sm.getVertexPosition(i,V);V.applyMatrix4(sm.matrixWorld);P.push(w.worldToLocal(V.clone()));break}
  if(P.length<20)return null;const c=new THREE.Vector3();for(const p of P)c.add(p);c.divideScalar(P.length);const C=[0,0,0,0,0,0,0,0,0];for(const p of P){const d=[p.x-c.x,p.y-c.y,p.z-c.z];for(let a=0;a<3;a++)for(let b=0;b<3;b++)C[a*3+b]+=d[a]*d[b]}
  const mul=v=>new THREE.Vector3(C[0]*v.x+C[1]*v.y+C[2]*v.z,C[3]*v.x+C[4]*v.y+C[5]*v.z,C[6]*v.x+C[7]*v.y+C[8]*v.z);let f=new THREE.Vector3(.1,1,.2);for(let i=0;i<40;i++)f=mul(f).normalize();if(f.dot(c)<0)f.negate();
  let g=new THREE.Vector3(1,.1,.3);for(let i=0;i<40;i++){g=mul(g);g.addScaledVector(f,-g.dot(f)).normalize()}const n=new THREE.Vector3().crossVectors(f,g).normalize();return{c,f,n,k:G.ch.p.H/1.6}}
function actUpdate(rdt){if(acting<=0){actT0=0;return}const t=performance.now()/1000;acting-=actT0?Math.min(.25,t-actT0):0;actT0=t;for(const sp of steam){const u=(t*.35+sp.userData.o)%1;sp.position.set(Math.sin((u+sp.userData.o)*9)*.03,u*.32,Math.cos(u*7+sp.userData.o*5)*.03);sp.scale.setScalar(.06+u*.16);sp.material.opacity=Math.sin(u*Math.PI)*.5}
  // カップは手の向きに関係なく立てて持つ。口もとに運んだときだけ、自分の方へ少し傾ける
  // カップは持ち手に指を通して持つ：持ち手を手のひら側の指の位置に合わせ、本体は手のひらの外側に。カップは立てたまま、口もとでだけ傾ける
  if(cup&&cup.parent&&actKind==='tea'&&G.ch){const J=G.ch.J,w=J.wrR;if(!handInfo)handInfo=handGeom(w)||{c:new THREE.Vector3(0,-.1,0),f:new THREE.Vector3(0,-1,0),n:new THREE.Vector3(1,0,0),k:1};
    // 手首をひねって、指が縦にそろって持ち手を包む向きにする（写真のように、指を上下に重ねて持つ）
    if(handInfo.g){w.quaternion.copy(handInfo.base);w.parent.updateWorldMatrix(true,false);w.parent.getWorldQuaternion(_cq1);_cq1.multiply(handInfo.base);const fW=_cv3.copy(handInfo.f).applyQuaternion(_cq1),gW=_cv4.copy(handInfo.g).applyQuaternion(_cq1);
      G.carParts.body.getWorldQuaternion(_cq2);const upW=_cv5.set(0,1,0).applyQuaternion(_cq2);gW.addScaledVector(fW,-gW.dot(fW)).normalize();upW.addScaledVector(fW,-upW.dot(fW)).normalize();
      let a=Math.atan2(_cv6.crossVectors(gW,upW).dot(fW),gW.dot(upW));if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;a=Math.max(-1.3,Math.min(1.3,a));_cq2.setFromAxisAngle(handInfo.f,a);w.quaternion.multiply(_cq2);w.updateMatrixWorld(true)}
    w.getWorldQuaternion(_cq2);const Hc=w.localToWorld(_cv1.copy(handInfo.c)),fing=_cv3.copy(handInfo.f).applyQuaternion(_cq2).normalize(),n=_cv4.copy(handInfo.n).applyQuaternion(_cq2).normalize();
    G.ch.root.getWorldQuaternion(_cq1);if(!handInfo.grip){const med=_cv5.set(1,0,0).applyQuaternion(_cq1);if(n.dot(med)<0)n.negate()}   // 右手の手のひらは体の内側を向く
    J.head.getWorldPosition(_cv2);const d=Hc.distanceTo(_cv2)/(G.ch.p.H/1.6),u=Math.min(1,Math.max(0,(.36-d)/.16)),e=u*u*(3-2*u);
    _cq2.setFromAxisAngle(_cax,-.75*e);_cq1.multiply(_cq2);const up=_cv6.set(0,1,0).applyQuaternion(_cq1);
    const hd=handInfo.grip?_cv7.copy(handInfo.u).applyQuaternion(w.getWorldQuaternion(_cq2)).negate():_cv7.copy(n).negate();hd.addScaledVector(up,-hd.dot(up)).normalize();   // 持ち手の向き（カップから手のほうへ）
    const zz=_cv8.crossVectors(hd,up).normalize();_m4.makeBasis(hd,up,zz);_cq1.setFromRotationMatrix(_m4);
    const grip=_cv2.copy(Hc).addScaledVector(fing,.035*handInfo.k).addScaledVector(n,.012*handInfo.k);const pos=grip.addScaledVector(hd,(handInfo.grip?-.046:-.04)*cup.scale.x);   // 指が持ち手の穴を通り、本体は指の外側に
    const B=G.carParts.body;B.worldToLocal(pos);cup.position.copy(pos);B.getWorldQuaternion(_cq2);cup.quaternion.copy(_cq2.invert().multiply(_cq1));steamG.visible=e<.3}
  if(acting<=0){const f=actEnd;actEnd=null;f&&f()}}
let curK=null,lieSp=null,rollT=0;
// 寝ているあいだ、ときどき寝返りをうつ（あお向け・右向き・左向き）
function lieUpdate(rdt){if(curK!=='lie'||!lieSp||(lieSp.e||0)<1)return;const nw=performance.now()/1000;if(nw<rollT)return;rollT=nw+9+rnd()*9;const cur=lieSp.roll||0,op=[0,Math.PI/2,-Math.PI/2].filter(v=>Math.abs(v-cur)>.1&&Math.abs(v-cur)<2);lieSp.roll=pick(cur?[0,0,...op]:op)}
function go(k){if(acting>0)return;const sp=k==='lie'?{...spots()[k],e:0,act:'lie',roll:pick([0,0,Math.PI/2,-Math.PI/2]),rc:0}:spots()[k];lieSp=k==='lie'?sp:null;rollT=performance.now()/1000+8+rnd()*6;curK=k;G.setInSpot(sp);toast(sp.name);PL.sfx.ui()}
function cookMenu(){const n=S.ingr||0,P=petState(),hasPet=!!pet;PL.menu({title:'車内キッチン',ds:`食材セット ${n}個　・　釣った魚 ${S.fish}匹\n食材は道の駅の売店や、道ばたの直売所で買えます。`,items:[
  {t:'あったか野菜スープを作る',sub:'食材セット1個　満腹+50 元気+10（30分）',off:n<1,fn:()=>PL.useSlot('料理')&&animAct('cook','cook',5.5,'🍲 コトコト… スープを煮込んでいます',.5,()=>{S.ingr--;S.food=Math.min(100,S.food+50);S.energy=Math.min(100,S.energy+10);S.cooked=(S.cooked||0)+1;toast('🍲 あったかいスープができた。体があたたまる')})},
  {t:'魚の塩焼きを作る',sub:'釣った魚1匹　満腹+40 元気+15（30分）',off:S.fish<1,fn:()=>PL.useSlot('料理')&&animAct('cook','cook',5.5,'🐟 じゅうじゅう… 魚を焼いています',.5,()=>{S.fish--;S.food=Math.min(100,S.food+40);S.energy=Math.min(100,S.energy+15);S.cooked=(S.cooked||0)+1;if(hasPet){P.food=Math.min(100,P.food+25);P.bond=Math.min(100,P.bond+4)}toast('🐟 皮はパリッ、身はふっくら！'+(hasPet?'　'+P.name+'にもおすそわけ':''))})},
  {t:'やかんでお茶をいれる',sub:'元気+8（10分）',fn:()=>animAct('tea','tea',7,'🍵 いれたてのお茶を飲んでいます',.17,()=>{S.energy=Math.min(100,S.energy+8);toast('🍵 ほっとひと息')})},
  {t:'もどる',fn:insideMenu}]})}
// 車内ラジオ：radiko の公式サイトを別のタブで開く（このページの中では、外部の音声を直接再生できないため）
let radioOn=false,volKeep=null;
function radioMenu(){const quiet=volKeep!=null;PL.menu({title:'📻 車内ラジオ（radiko）',ds:'radiko の公式サイトを別のタブで開きます。聴きたい放送局をえらんで再生したら、このタブに戻って旅を続けてください。ラジオは流れたままになります。',
  html:'<div style="margin:10px 0 12px;text-align:center"><a id="rdkA" href="https://radiko.jp/" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#00a7e9;color:#fff;font-weight:700;text-decoration:none;font-size:16px">radiko を開いて聴く ↗</a><div style="font-size:11px;opacity:.7;margin-top:8px">開けないときは、ブラウザで radiko.jp を開いてください</div></div>',
  items:[{t:quiet?'ゲームの音量をもとに戻す':'ゲームの音量を小さくする',sub:'ラジオが聴きやすいように、エンジン音などを下げます',fn:()=>{if(quiet){S.vol=volKeep;volKeep=null}else{volKeep=S.vol;S.vol=Math.min(S.vol,.15)}PL.setVol&&PL.setVol();radioMenu()}},
    {t:'もどる',fn:()=>G.mode==='inside'?insideMenu():PL.closeMenu()}]});
  const a=document.getElementById('rdkA');if(a)a.addEventListener('click',()=>{radioOn=true;line('📻 ラジオをつけました（radiko は別のタブで再生されます）',10)})}
function insideMenu(){if(acting>0)return;const cur=curK,is=k=>curK===k,P=petState();PL.menu({title:'車内ですごす',ds:'車の中を移動して、料理したり、休んだりできます。',items:[
  {t:'ラジオをつける（radiko）',sub:'公式サイトを別のタブで開いて聴く',fn:radioMenu},
  ...(cur?[{t:'立ち上がって歩く',sub:'スティック／WASD で車内を歩く',fn:()=>{PL.closeMenu();const r=G.ch.root.position;G.inFreeStart([r.x,r.z,G.ch.root.rotation.y]);G.hooks.inFree()}}]:[]),
  {t:'キッチンへ行く',sub:'料理をする・お茶をいれる',fn:()=>{go('cook');cookMenu()}},
  ...(spots().sofa?[{t:'ソファに座る',sub:'テーブルの前でくつろぐ',off:is('sofa'),fn:()=>{go('sofa');PL.closeMenu()}}]:[]),
  {t:'ベッドに寝転がる',sub:'横になって休む',off:is('lie'),fn:()=>{go('lie');PL.closeMenu()}},
  {t:'ベッドに腰かける',sub:'クッションのそばに座る',off:!cur||is('sit'),fn:()=>{go('sit');PL.closeMenu()}},
  {t:'ひと休みする（1手）',sub:is('lie')?'寝転がって昼寝　元気+28':'座ってのんびり　元気+14',fn:()=>{const lie=is('lie');if(!PL.useSlot(lie?'車内で昼寝':'車内でひと休み',null,{rest:true}))return;act(lie?'すやすや…<br><small>ひと眠りしています</small>':'のんびり…<br><small>窓の外をながめています</small>',1,()=>{S.energy=Math.min(100,S.energy+(lie?28:14));if(pet){P.bond=Math.min(100,P.bond+3);P.comfort=100}toast(lie?'😴 すっきり目がさめた':'☕ ゆっくりくつろいだ')})}},
  {t:'車中泊する（朝まで眠る）',sub:'夜や、つかれたときに',fn:()=>{PL.closeMenu();PL.sleepCar()}},
  {t:'外に出る',fn:()=>{PL.closeMenu();G.exitInside()}}]})}
IA.unshift({x:0,z:0,r:1e9,m:'inside',t:'車内ですごす（移動・料理・休む）',fn:insideMenu});
// 車内を歩いているとき：家具に近づくと、その家具を使うボタンが出る
{const free=()=>!!(G.inSpot&&G.inSpot.free)&&acting<=0,at=k=>()=>{const L=G.inLayout(),a=L.at[k];if(!a)return[1e9,1e9];const v=new THREE.Vector3(a[0],L.floor,a[1]);G.carParts.body.localToWorld(v);return[v.x,v.z]};
  const bedMenu=()=>PL.menu({title:'ベッド',ds:'ベッドでできること',items:[{t:'腰かける',fn:()=>{go('sit');PL.closeMenu()}},{t:'寝転がる',sub:'横になって休む',fn:()=>{go('lie');PL.closeMenu()}},{t:'車中泊する（朝まで眠る）',sub:'夜や、つかれたときに',fn:()=>{PL.closeMenu();PL.sleepCar()}},{t:'やめる',fn:()=>PL.closeMenu()}]});
  IA.unshift({pos:at('bed'),r:.62,m:'inside',t:'ベッドを使う（座る・寝る）',fn:bedMenu,c:free},{pos:at('kitchen'),r:.6,m:'inside',t:'キッチンを使う（料理・お茶）',fn:()=>{go('cook');cookMenu()},c:free},
    {pos:at('sofa'),r:.6,m:'inside',t:'ソファに座る',fn:()=>go('sofa'),c:free},{pos:at('cab'),r:.5,m:'inside',t:'運転席へ移る',fn:()=>{G.enterCar()},c:free},{pos:at('door'),r:.55,m:'inside',t:'外に出る',fn:()=>G.exitInside(),c:free});
  G.hooks.inBusy=()=>acting>0;G.hooks.inFree=()=>{curK=null;lieSp=null}}
Q.push({id:'cook3',t:'車内のキッチンで3回料理する',p:()=>[S.cooked||0,3],r:[100,800]});
const old=G.hooks.update;let lastType='',qT=0;
G.hooks.update=(dt,rdt,nw)=>{old&&old(dt,rdt,nw);if(!['walk','drive','inside'].includes(G.mode)){xPet.style.display='none';if(pet)pet.m.g.visible=false;return}
  if(G.mode!=='inside'){curK=null;if(acting>0){acting=0;actEnd=null;actProps('')}}actUpdate(rdt||dt);lieUpdate(rdt||dt);const P=petState();if(P.type!==lastType){lastType=P.type;spawnPet().catch(e=>console.error('pet spawn',e))}if(pet)pet.m.g.visible=true;
  petUpdate(dt);if(dt>0){petNeeds(dt);evUpdate(dt);wildUpdate(dt)}hudT-=rdt||dt;if(hudT<=0){hudT=.5;hud()}qT-=dt;if(qT<=0){qT=5;PL.qCheck()}};
// 野生動物：写実的な実データ（シカ）だけを表示する。簡易モデルの動物（キツネなど）は出さない
let WILD=false;const DEER=[];
(async()=>{await loadCfg();lastType='';try{await CARS.load(['deer'])}catch(e){}
  for(const a of ANIM){const m=a.deer?CARS.prop('deer',null,'deer'):null;if(m){a.b.visible=false;const sc=.82+rnd()*.3;m.scale.setScalar(sc);a.g.add(m);a.g.visible=true;a.real=m;a.U=CARS.rigQuad(m,{legY:.82,blend:.3,zMid:-.05,xMid:.1,zF:.36,zR:-.5});DEER.push(a);WILD=true}else{a.g.visible=false;a.x=a.hx=a.tx=1e5;a.z=a.hz=a.tz=1e5}}})();
function wildUpdate(dt){for(const a of DEER){const v=Math.abs(a.v||0),m=a.real;a.hp=(a.hp||0)+dt*(3+v*1.1);const k=Math.min(1,v/3);m.position.y=Math.abs(Math.sin(a.hp))*.1*k;m.rotation.x=Math.sin(a.hp*2)*.03*k;a.U.uPh.value=a.hp*1.6;a.U.uAmp.value=.55*k}}
/* ================= ナビ（いま進めるとよい目的地を、光の柱・地面の輪・画面上の矢印・ミニマップで案内） ================= */
const nst=document.createElement('style');nst.textContent=`#xNav{position:fixed;left:50%;bottom:108px;transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:9px;background:rgba(18,22,30,.82);color:#fff;border-radius:14px;padding:6px 14px 6px 8px;font-size:13px;line-height:1.35;box-shadow:0 2px 10px rgba(0,0,0,.3);border:2px solid var(--nc,#ffb43a);max-width:min(560px,92vw);cursor:pointer;user-select:none}
#xNav .ar{width:34px;height:34px;flex:none;border-radius:50%;background:var(--nc,#ffb43a);display:flex;align-items:center;justify-content:center;transition:background .3s}
#xNav .ar svg{width:22px;height:22px}#xNav b{color:var(--nc,#ffb43a)}#xNav small{display:block;opacity:.85;font-size:11.5px}#xNav .d{font-weight:bold;font-size:15px;white-space:nowrap;margin-left:4px}
#xNav.near{animation:navP 1s ease-in-out infinite}@keyframes navP{50%{box-shadow:0 0 18px var(--nc)}}#xNav.off{opacity:.55;padding:4px 10px}#xNav.off .ar,#xNav.off .d,#xNav.off small{display:none}#xNav .x{margin-left:4px;width:22px;height:22px;line-height:20px;text-align:center;border-radius:50%;background:rgba(255,255,255,.14);font-size:14px;flex:none}#xNav.off .x{display:none}#xNav:active{transform:translateX(-50%) scale(.97)}
@media(max-width:720px){#xNav{bottom:auto;top:238px;font-size:11.5px;padding:3px 10px 3px 4px;gap:6px;border-radius:20px}#xNav .ar{width:26px;height:26px}#xNav .ar svg{width:17px;height:17px}#xNav small{display:none}#xNav.near small{display:block}#xNav .d{font-size:12.5px}}`;document.head.appendChild(nst);
const xNav=document.createElement('div');xNav.id='xNav';xNav.innerHTML='<div class="ar"><svg viewBox="0 0 24 24"><path d="M12 2 L20 21 L12 16.5 L4 21 Z" fill="#fff"/></svg></div><div class="tx"></div><div class="d"></div>';document.body.appendChild(xNav);
// 案内を押すと、そこに書いてあることをその場で実行する（乗車・引き受け・話す・買う・写真など）。右はしの × でナビをオフ
{const x=document.createElement('span');x.className='x';x.textContent='×';x.title='ナビをオフ';xNav.appendChild(x);x.onclick=e=>{e.stopPropagation();S.navOff=true;navT=0;G.toast('ナビをオフにしました（押すとオン）')}}
function navDo(){const T=navCur,m=G.mode;if(!T)return false;const[mx,mz]=meXZ(),d=Math.hypot(T.x-mx,T.z-mz);
  if(offer&&m==='drive'){const a=IA.find(o=>o.t==='配達を引き受ける');if(a){a.fn();return true}}
  if(T.ic==='🚗'&&m==='walk'){if(d<5.5){G.ride();return true}G.toast('車のそばまで行くと乗れます（あと '+Math.round(d)+'m）');return true}
  if(PL.cur&&(d<T.r+3||T.ic==='🥔')){PL.interact();return true}
  if(/写真/.test(T.arrive||'')&&d<T.r){PL.photo();return true}
  if(PL.cur&&!PL.cur.low){PL.interact();return true}
  G.toast(d<T.r?(T.arrive||T.h):`「${T.t}」まで あと ${Math.round(d/5)*5}m。矢印の方向へ進もう`);return true}
xNav.onclick=()=>{if(S.navOff){S.navOff=false;navT=0;G.toast('ナビをオンにしました');return}PL.sfx.ui&&PL.sfx.ui();navDo()};
// 3Dの目印：遠くからも見える光の柱・上下にゆれる矢印・地面の輪。近づくと色が変わる
const NAVC={far:new THREE.Color('#ffb43a'),near:new THREE.Color('#3ee07c')};
const bTex=(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.55,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,.95)');g.fillStyle=gr;g.fillRect(0,0,4,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const navG=new THREE.Group();navG.visible=false;G.scene.add(navG);
const beamM=new THREE.MeshBasicMaterial({map:bTex,color:NAVC.far,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false});
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,20,1,true),beamM);beam.position.y=.5;beam.renderOrder=5;const beamG=new THREE.Group();beamG.add(beam);navG.add(beamG);
const arM=new THREE.MeshBasicMaterial({color:NAVC.far,fog:false,toneMapped:false}),arr=new THREE.Mesh(new THREE.ConeGeometry(.55,1.1,4),arM);arr.rotation.x=Math.PI;navG.add(arr);
const arO=new THREE.Mesh(new THREE.ConeGeometry(.68,1.32,4),new THREE.MeshBasicMaterial({color:'#2a1a05',side:THREE.BackSide,fog:false}));arr.add(arO);
const rgM=new THREE.MeshBasicMaterial({color:NAVC.far,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4});
const ring=new THREE.Mesh(new THREE.RingGeometry(.86,1,48),rgM);ring.rotation.x=-Math.PI/2;navG.add(ring);
const ring2=new THREE.Mesh(new THREE.RingGeometry(.9,1,48),rgM.clone());ring2.rotation.x=-Math.PI/2;navG.add(ring2);
const iaPos=t=>{const a=IA.find(o=>o.t===t);return a?(a.pos?a.pos():[a.x,a.z]):null};
const poiBy=id=>POI.find(p=>p.id===id);
const meXZ=()=>G.mode==='drive'||G.mode==='inside'?[CAR.x,CAR.z]:[W.x,W.z];
const nearest=(list)=>{const[mx,mz]=meXZ();let b=null,bd=1e9;for(const p of list){const d=Math.hypot(p.x-mx,p.z-mz);if(d<bd){bd=d;b=p}}return b};
// いま進めるとよいこと（優先度順）：配達 → 配達の依頼 → 直売所 → 動物注意 → 旅のしおり
// 名所ごとの寄り道：[種類, ボタンの文字, 絵, 案内の見出し, 着いたときの説明]
const LOCAL={dv:[['ia','道の駅に入る','🏪','売店をのぞく','E で店に入る（ソフトクリームや地元の品）'],['photo','','📷','記念写真を撮る','P で写真を撮る']],
  lake:[['ia','釣りをする（1手）','🎣','池で釣りをする','E で釣り（1手）'],['ia','ボートに乗る（1手）','🚣','ボートに乗ってみる','E で乗る（1手）'],['photo','','📷','池の写真を撮る','P で写真を撮る']],
  camp:[['ia','焚き火にあたる（1手）','🔥','焚き火にあたる','E で焚き火（1手）'],['photo','','📷','キャンプ場の写真を撮る','P で写真を撮る']],
  lav:[['ia','ラベンダーソフトを買う（¥350）','🍦','ラベンダーソフトを買う','E で買う'],['photo','','📷','ラベンダー畑の写真を撮る','P で写真を撮る']],
  flw:[['photo','','📷','花畑の写真を撮る','P で写真を撮る']],obs:[['photo','','📷','展望台から写真を撮る','デッキに上がって P で写真']],
  tree:[['photo','','📷','一本木の写真を撮る','P で写真を撮る']],pop:[['photo','','📷','ポプラ並木の写真を撮る','P で写真を撮る']],pass:[['photo','','📷','峠からの景色を撮る','P で写真を撮る']]};
function localTarget(){const[mx,mz]=meXZ();if(G.mode==='drive'&&Math.abs(CAR.vx)>3)return null;let P=null;for(const p of POI)if(Math.hypot(mx-p.x,mz-p.z)<p.r+8){P=p;break}if(!P)return null;const did=S.did||{};
  for(const[k,t,ic,tt,ar]of LOCAL[P.id]||[]){if(k==='photo'){if(S.spots.includes(P.id)||did['photo:'+P.id]===S.day)continue;return{x:P.x,z:P.z,r:P.r+20,ic,t:tt,h:G.mode==='drive'?'止まったまま P でも撮れます':ar,arrive:ar,local:1}}
    if(did[t]===S.day)continue;const a=IA.find(o=>o.t===t);if(!a||(a.c&&!a.c()&&a.m===G.mode))continue;const pp=a.pos?a.pos():[a.x,a.z];return{x:pp[0],z:pp[1],r:a.r,ic,t:tt,h:G.mode==='drive'?`車を降りて寄り道しよう（${TOUCH()?'「降りる」':'F'}）`:ar,arrive:G.mode==='drive'?`車を降りて ${ar}`:ar,local:1}}
  return null}
// 夜：あすの予報に合う寝場所の候補（いちばん近いもの）
function nightTarget(){const w=PL.forecast?PL.forecast():'clear',ids=w==='clear'?['obs','tree','pass','dv','camp']:w==='fog'?['lake','dv','camp']:w==='cloudy'?['dv','camp','lav','flw']:['dv','camp'],[mx,mz]=meXZ();
  const why={dv:'無料で安全。ぐっすり眠れる',camp:'¥800・焚き火ごはん・いちばんよく眠れる',obs:'晴れれば朝焼け（予報は7割）',tree:'晴れれば朝焼け（予報は7割）',pass:'晴れれば朝焼け・ハイリスク',lake:'霧の朝は よく釣れる',lav:'花の香りで よく眠れる',flw:'花の香りで よく眠れる'};
  let b=null,bd=1e9;for(const id of ids){const p=POI.find(q=>q.id===id);if(!p)continue;const d=Math.hypot(p.x-mx,p.z-mz)*(id===ids[0]?.8:1);if(d<bd){bd=d;b=p}}if(!b)return null;
  return{x:b.x,z:b.z,r:b.r+6,ic:'🌙',t:`今夜の寝場所の候補：${b.name}`,h:why[b.id]||'',arrive:G.mode==='drive'?`止まって ${TOUCH()?'「調べる」':'E'} で車中泊`:'車にもどって、車中泊しよう'}}
function navTarget(){
  if(job)return{x:job.p.x,z:job.p.z,r:job.p.r+10,ic:'📦',t:`配達先「${job.name}」`,h:`${job.goods}を届けよう（${job.free?'期限なし':'きょうの夜まで'}）`,arrive:'到着するとお届け完了'};
  if(offer)return{x:offer.p.x,z:offer.p.z,r:offer.p.r+10,ic:'📦',t:`配達の依頼：${offer.p.name}`,h:`${TOUCH()?'「Eボタン」':'E キー'}で引き受ける　報酬 ¥${offer.pay}`,arrive:''};
  if(stand)return{x:stand.x,z:stand.z,r:9,ic:'🥔',t:'道ばたの直売所',h:G.mode==='drive'?'近くで止まると買い物できます':'近づいて E で買い物',arrive:'止まって E で買い物'};
  if(zone&&!zone.st)return{x:zone.x,z:zone.z,r:16,ic:'🦌',t:'動物注意ゾーン',h:'30km/h 以下で通りぬけよう',arrive:'ゆっくり通過中…'};
  const walk=G.mode==='walk',inCar=G.mode==='drive'||G.mode==='inside';
  // 夜は「今夜の寝場所」へ。昼間は、着いた名所での寄り道にさそう（売店・写真・釣りなど）
  if((S.slot||0)>=3){const t=nightTarget();if(t)return t}else{const t=localTarget();if(t)return t}
  // 旅人のものがたりのつづきが読めるときは、その人のいる場所を案内する
  if(S.q.go&&window.__extra&&__extra.storyTarget){const t=__extra.storyTarget();if(t)return t}
  for(const q of Q){if(S.q[q.id])continue;let p=null,h='',ar='';
    if(q.id==='go'){if(walk)return{x:CAR.x,z:CAR.z,r:4,ic:'🚗',t:'車に乗ろう',h:q.t,arrive:TOUCH()?'右上の「乗る」で乗車':'F キーで乗車'};continue}
    if(q.id==='st3'||q.id==='all'){const P=nearest(POI.filter(o=>!G.SV.stamps.includes(o.id)));if(!P)continue;p={x:P.x,z:P.z,r:P.r+4,n:P.name};h=q.t;ar='着くとスタンプがもらえます'}
    else if(q.id==='ph5'){const P=nearest(POI.filter(o=>!S.spots.includes(o.id)));if(!P)continue;p={x:P.x,z:P.z,r:P.r+20,n:P.name};h=q.t;ar=(TOUCH()?'カメラボタン':'P キー')+'で写真を撮ろう'}
    else if(q.id==='photo'){const P=poiBy('obs');if(!P)continue;p={x:P.x,z:P.z,r:P.r+20,n:P.name};h=q.t;ar=(TOUCH()?'カメラボタン':'P キー')+'で写真を撮ろう'}
    else if(q.id==='soft'){const a=inCar?null:iaPos('売店に入る'),P=poiBy('dv');p=a?{x:a[0],z:a[1],r:3.2,n:'道の駅の売店'}:{x:P.x,z:P.z,r:P.r,n:P.name};h=q.t;ar=a?'E で売店に入り、ソフトクリームを':'車を止めて、歩いて売店へ'}
    else if(q.id==='fish'){const a=iaPos('釣りをする（1手）'),P=G.P_LAKE;p={x:a?a[0]:P.x,z:a?a[1]:P.z,r:P.r+6,n:P.name};h=q.t;ar=inCar?'車を止めて、歩いて池のほとりへ':'E で釣りをする'}
    else if(q.id==='fire'){const a=iaPos('焚き火にあたる（1手）'),P=G.P_CAMP;p={x:a?a[0]:P.x,z:a?a[1]:P.z,r:inCar?P.r:3.4,n:'白樺キャンプ場の焚き火'};h=q.t;ar=inCar?'車を止めて、歩いて焚き火へ':'E で焚き火にあたる'}
    else continue;
    return{x:p.x,z:p.z,r:p.r,ic:'🧭',t:p.n,h:'旅のしおり：'+h,arrive:ar}}
  return null}
const TOUCH=()=>!!G.TOUCH;
let navT=0,navCur=null,navNear=false;
function navUpdate(dt){const on=['walk','drive'].includes(G.mode)&&!G.inRoom&&!(G.mode==='drive'&&G.dView==='cabin');navT-=dt;if(navT<=0){navT=.25;navCur=on&&!S.navOff?navTarget():null}
  const T=navCur;if(!on){xNav.style.display='none';navG.visible=false;return}
  if(S.navOff){xNav.style.display='flex';xNav.className='off';xNav.querySelector('.tx').innerHTML='🧭 ナビ：オフ（押すとオン）';navG.visible=false;return}
  if(!T){xNav.style.display='none';navG.visible=false;return}
  const[mx,mz]=meXZ(),d=Math.max(0,Math.hypot(T.x-mx,T.z-mz)-T.r*.5),near=Math.hypot(T.x-mx,T.z-mz)<T.r,c=near?NAVC.near:NAVC.far;navNear=near;
  // 画面の矢印：カメラの向きに対して、目的地がどちらにあるか
  const cd=G.cam.getWorldDirection(new THREE.Vector3()),cy=G.mode==='drive'?CAR.yaw:Math.atan2(cd.x,cd.z),by=Math.atan2(T.x-mx,T.z-mz);/* 運転中は、視点ではなく車の向きを基準にする（どの視点でも、上＝前） */let rel=by-cy;rel=Math.atan2(Math.sin(rel),Math.cos(rel));
  xNav.style.display='flex';xNav.className=near?'near':'';xNav.style.setProperty('--nc',near?'#3ee07c':'#ffb43a');
  xNav.querySelector('.ar').style.transform=`rotate(${(-rel*180/Math.PI).toFixed(1)}deg)`;
  const tx=`<b>${T.ic} ${T.t}</b><small>${near&&T.arrive?'✨ '+T.arrive:T.h}</small>`;const q=xNav.querySelector('.tx');if(q.innerHTML!==tx)q.innerHTML=tx;
  xNav.querySelector('.d').textContent=near?'到着':(d>=1000?(d/1000).toFixed(1)+'km':Math.round(d/5)*5+'m');
  // 3Dの目印
  navG.visible=!document.body.classList.contains('cine');beamG.visible=arr.visible=!near;   // 着いたら光の柱と矢印は消して、地面の輪だけ残す（建物をかくさない）
  const gy=G.groundY(T.x,T.z),tt=performance.now()/1000,dist=Math.hypot(T.x-mx,T.z-mz);
  navG.position.set(T.x,gy,T.z);const br=clamp(T.r*.08,.5,2.2)*(1+dist/400);beamG.scale.set(br,clamp(40+dist*.15,40,120),br);
  beamM.color.copy(c);beamM.opacity=near?.4:.75;arM.color.copy(c);rgM.color.copy(c);ring2.material.color.copy(c);
  const rr=clamp(T.r*.5,1.4,14);ring.scale.setScalar(rr);ring.position.y=.25;const k=(tt*.6)%1;ring2.scale.setScalar(rr*(1+k*.6));ring2.position.y=.25;ring2.material.opacity=.7*(1-k);
  const ah=(G.mode==='drive'?5.5:3.2)+Math.sin(tt*3)*.35,as=G.mode==='drive'?1.6:1;arr.position.set(0,ah,0);arr.scale.setScalar(as*(1+dist/300));arr.rotation.y=tt*1.6}
// ミニマップ（と車のナビ画面）：目的地を光る輪で示し、いまの場所から点線でつなぐ
G.hooks.mini=(g,X)=>{const T=navCur;if(!T||S.navOff)return;const[mx,mz]=meXZ(),tt=performance.now()/1000,col=navNear?'#3ee07c':'#ffb43a';
  // 道順：いまの場所 → いちばん近い道 → 道に沿って → 目的地の横 → 目的地（道なりの線で見せる）
  const RP=G.RP,RN=G.RN,a=nearMain(mx,mz),b=(hudTg&&hudTg.x===T.x&&hudTg.z===T.z)?hudTg.q:nearMain(T.x,T.z),fw=(b.i-a.i+RN)%RN,dir=fw<=RN/2?1:-1,n=dir>0?fw:RN-fw;
  g.save();g.lineJoin=g.lineCap='round';g.beginPath();g.moveTo(X(mx),X(mz));for(let k=0;k<=n;k+=2){const p=RP[((a.i+dir*k)%RN+RN)%RN];g.lineTo(X(p.x),X(p.z))}g.lineTo(X(RP[b.i].x),X(RP[b.i].z));g.lineTo(X(T.x),X(T.z));
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=5;g.stroke();g.setLineDash([6,4]);g.lineDashOffset=-tt*14;g.strokeStyle=col;g.lineWidth=3;g.stroke();g.setLineDash([]);
  const pr=7+3*Math.sin(tt*4);g.fillStyle=col;g.strokeStyle='#222';g.lineWidth=1.5;g.beginPath();g.arc(X(T.x),X(T.z),5.5,0,7);g.fill();g.stroke();
  g.strokeStyle=col;g.lineWidth=2;g.globalAlpha=.8;g.beginPath();g.arc(X(T.x),X(T.z),pr,0,7);g.stroke();g.restore()};
/* ================= カーナビHUD：運転中、前方に大きな矢印と案内がすけて浮かぶ。道路の上には進む方向の矢印がならぶ ================= */
const hst=document.createElement('style');hst.textContent=`#xHud{position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:5;display:none;align-items:center;gap:14px;pointer-events:none;color:#bff6ff;text-shadow:0 0 10px rgba(0,180,255,.9),0 1px 3px rgba(0,0,0,.8);font-weight:bold;white-space:nowrap}
#xHud svg{width:84px;height:84px;filter:drop-shadow(0 0 8px rgba(0,190,255,.9)) drop-shadow(0 2px 3px rgba(0,0,0,.6));transition:transform .25s}
#xHud .big{font-size:34px;line-height:1.05;letter-spacing:.02em}#xHud .big small{font-size:18px;margin-left:3px}#xHud .sub{font-size:15px;opacity:.95;margin-top:3px}#xHud .rest{font-size:12px;opacity:.8;margin-top:2px;font-weight:normal}
#xHud.arr{color:#c9ffd6;text-shadow:0 0 10px rgba(60,230,120,.9),0 1px 3px rgba(0,0,0,.8)}#xHud.arr svg{filter:drop-shadow(0 0 8px rgba(60,230,120,.9))}
#xHud.warn{color:#ffe0b0;text-shadow:0 0 10px rgba(255,150,40,.9),0 1px 3px rgba(0,0,0,.8)}#xHud.warn svg{filter:drop-shadow(0 0 8px rgba(255,150,40,.9))}
@media(max-width:760px){#xHud{top:150px;gap:8px}#xHud svg{width:60px;height:60px}#xHud .big{font-size:24px}#xHud .sub{font-size:12.5px}}@media(max-height:520px){#xHud{top:84px}#xHud svg{width:56px;height:56px}#xHud .big{font-size:22px}#xHud .sub{font-size:12px}}`;document.head.appendChild(hst);
const xHud=document.createElement('div');xHud.id='xHud';xHud.innerHTML='<svg viewBox="0 0 100 100"></svg><div><div class="big"></div><div class="sub"></div><div class="rest"></div></div>';document.body.appendChild(xHud);
const HICON={up:'<path d="M50 8 L82 46 H62 V92 H38 V46 H18 Z" fill="currentColor" fill-opacity=".85" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  right:'<path d="M30 92 V52 Q30 34 48 34 H62 V16 L92 44 L62 72 V54 H52 Q50 54 50 56 V92 Z" fill="currentColor" fill-opacity=".85" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  uturn:'<path d="M26 92 V44 Q26 14 52 14 Q78 14 78 44 V52 H92 L68 82 L44 52 H58 V44 Q58 34 52 34 Q46 34 46 44 V92 Z" fill="currentColor" fill-opacity=".85" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>',
  flag:'<path d="M28 92 V10 H34 V16 H80 L68 34 L80 52 H34 V92 Z" fill="currentColor" fill-opacity=".85" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>'};
// 道路の上にならべる矢印（山形）
const CHN=16,chevG=(()=>{const s=new THREE.Shape();s.moveTo(0,1.1);s.lineTo(1.15,-.35);s.lineTo(1.15,-1.0);s.lineTo(0,.45);s.lineTo(-1.15,-1.0);s.lineTo(-1.15,-.35);s.closePath();const g=new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);g.rotateY(Math.PI);return g})();
const chevs=[];for(let k=0;k<CHN;k++){const m=new THREE.Mesh(chevG,new THREE.MeshBasicMaterial({color:'#39d8ff',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,side:THREE.DoubleSide}));m.visible=false;m.renderOrder=6;G.scene.add(m);chevs.push(m)}
let hudK='',hudTg=null;
xHud.onclick=()=>{PL.sfx.ui&&PL.sfx.ui();navDo()};   /* 運転中は、前方の案内を押すと実行（下の案内パネルは出さない） */
// 本線（1周の道）で、いちばん近い場所をさがす
function nearMain(x,z){const RP=G.RP,RN=G.RN;let b=-1,bd=1e18;for(let i=0;i<RN;i++){const p=RP[i],dd=(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z);if(dd<bd){bd=dd;b=i}}return{i:b,d:Math.sqrt(bd),hw:(RP[b].hw||G.HW)}}
function hudUpdate(dt){const T=navCur,show=G.mode==='drive'&&G.dView!=='cabin'&&T&&!S.navOff&&!G.inRoom;   /* 車内リビングを見ているときは、道路の案内を出さない */if(!show){xHud.style.display='none';for(const c of chevs)c.visible=false;return}
  const RP=G.RP,RN=G.RN,RLn=G.RL,tot=RLn[RN],tt=performance.now()/1000,c=CAR,qc=nearMain(c.x,c.z),qt=(hudTg&&hudTg.x===T.x&&hudTg.z===T.z)?hudTg.q:(hudTg={x:T.x,z:T.z,q:nearMain(T.x,T.z)}).q,dT=Math.hypot(T.x-c.x,T.z-c.z),fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
  let icon='up',rot=0,big='',sub='',cls='',pts=[];
  const rel=(()=>{let r=Math.atan2(T.x-c.x,T.z-c.z)-c.yaw;return Math.atan2(Math.sin(r),Math.cos(r))})();
  if(dT<T.r){icon='flag';cls='arr';big='到着';sub=T.t;}
  else if(T.local||dT<70){   // 着いた場所での寄り道や、すぐ近くの目的地：道ではなく、その場所を直接さす
    icon=Math.abs(rel)>2.1?'uturn':'up';rot=icon==='up'?clamp(-rel*180/Math.PI,-110,110):0;big=fmtD(dT);sub=T.h||T.t;cls='arr';for(let k=1;k<=CHN;k++){const u=Math.min(1,k*4/Math.max(4,dT));pts.push([c.x+(T.x-c.x)*u,c.z+(T.z-c.z)*u,Math.atan2(T.x-c.x,T.z-c.z)])}}
  else if(qc.i<0||qc.d>qc.hw+14||qt.i<0){   // 道から外れているとき：目的地ではなく、まず「いちばん近い道」へ案内する。うしろにあるときは下向き矢印ではなく Uターンの印
    const rp=G.RP[Math.max(0,qc.i)],toR=qt.i<0||qc.i<0?null:rp,gx=toR?rp.x:T.x,gz=toR?rp.z:T.z,gd=Math.hypot(gx-c.x,gz-c.z);let r2=Math.atan2(gx-c.x,gz-c.z)-c.yaw;r2=Math.atan2(Math.sin(r2),Math.cos(r2));
    cls='warn';big=fmtD(gd);if(Math.abs(r2)>2.1){icon='uturn';sub=toR?'道は うしろです。向きを変えよう':'目的地は うしろです'}else{icon='up';rot=clamp(-r2*180/Math.PI,-110,110);sub=toR?'まず 道にもどろう':'目的地の方向へ'}
    for(let k=1;k<=CHN;k++){const u=Math.min(1,k*6/Math.max(6,gd));pts.push([c.x+(gx-c.x)*u,c.z+(gz-c.z)*u,Math.atan2(gx-c.x,gz-c.z)])}}
  else{const fwd=(qt.i-qc.i+RN)%RN,dir=fwd<=RN/2?1:-1,steps=dir>0?fwd:RN-fwd,along=dir>0?((RLn[qt.i]-RLn[qc.i]+tot)%tot):((RLn[qc.i]-RLn[qt.i]+tot)%tot),p=RP[qc.i],hd=(p.tx*fx+p.tz*fz)*dir;
    // 目的地は道のどちらがわか（進む向きから見て）
    const pt=RP[qt.i],sideT=((pt.tz*dir)*(T.x-pt.x)-(pt.tx*dir)*(T.z-pt.z))>0?'左':'右',offT=Math.hypot(T.x-pt.x,T.z-pt.z);
    if(hd<-.25&&along>18){icon='uturn';cls='warn';big='Uターン';sub='目的地は うしろの方向です'}
    else if(along<70){icon=offT>qt.hw+3?'right':'up';if(sideT==='左'&&icon==='right')rot='flip';big=fmtD(Math.max(0,along));sub=offT>qt.hw+3?`まもなく ${sideT}がわ・目的地`:'まもなく 目的地';cls='arr'}
    else{   // 道なり：少し先のカーブの向きを読む
      const ia=((qc.i+dir*Math.round(RN*38/tot))%RN+RN)%RN,pa=RP[ia];let turn=Math.atan2(pa.tx*dir,pa.tz*dir)-Math.atan2(p.tx*dir,p.tz*dir);turn=Math.atan2(Math.sin(turn),Math.cos(turn));
      icon='up';rot=clamp(-turn*180/Math.PI*.8,-50,50);big=fmtD(along);sub=Math.abs(turn)>.5?(turn>0?'この先 左カーブ':'この先 右カーブ'):'道なりに進む'}
    // 道路の上の矢印：車の少し先から、進む向きにならべる。目的地が近いときは、道から目的地へ曲げる
    const per=tot/RN,lat=(()=>{const[lx]=G.toLocal(c.x-p.x,c.z-p.z,Math.atan2(p.tx,p.tz));return clamp(lx,-qc.hw+1.2,qc.hw-1.2)})();
    for(let k=1;k<=CHN;k++){const dist=5+k*7.5;   // 車の前 約120m ぶんの矢印if(dist>along+2){const u=clamp((dist-along)/Math.max(6,offT),0,1),ex=pt.x+(T.x-pt.x)*u,ez=pt.z+(T.z-pt.z)*u;if(u<1)pts.push([ex,ez,Math.atan2(T.x-pt.x,T.z-pt.z)]);continue}
      const n=Math.round(dist/per),i=((qc.i+dir*n)%RN+RN)%RN,q=RP[i],yw=Math.atan2(q.tx*dir,q.tz*dir),o=G.toWorld(lat,0,Math.atan2(q.tx,q.tz));pts.push([q.x+o[0],q.z+o[1],yw,q.h])}}
  // 画面の表示（変わったときだけ書きかえる）
  const key=icon+'|'+big+'|'+sub+'|'+cls+'|'+T.t;if(key!==hudK){hudK=key;xHud.className=cls;xHud.querySelector('svg').innerHTML=HICON[icon];xHud.querySelector('.big').innerHTML=big;xHud.querySelector('.sub').textContent=sub;xHud.querySelector('.rest').textContent=T.ic+' '+T.t}
  xHud.querySelector('svg').style.transform=rot==='flip'?'scaleX(-1)':`rotate(${(+rot||0).toFixed(0)}deg)`;xHud.style.display='flex';
  const col=cls==='arr'?0x4dff9a:cls==='warn'?0xffb040:0x39d8ff;
  chevs.forEach((m,k)=>{const P=pts[k];if(!P){m.visible=false;return}m.visible=true;const y=(P[3]!=null?P[3]:groundY(P[0],P[1]))+.09;m.position.set(P[0],y,P[1]);m.rotation.y=P[2];m.material.color.setHex(col);const w=(tt*1.6-k*.34)%1;m.material.opacity=(.42+.5*Math.pow(Math.max(0,Math.sin((tt*2.4-k*.7))),2))*clamp(1-k/(CHN+3),.2,1);m.scale.setScalar(1+.0*w)})}
// 道から外れた・木などに引っかかって動けないとき、「道路にもどる」を画面に出す（押すと、いちばん近い道へもどす）
{const st=document.createElement('style');st.textContent='#xRec{position:fixed;left:50%;bottom:168px;transform:translateX(-50%);z-index:8;display:none;background:#ffb43a;color:#2a1a00;font-weight:bold;font-size:15px;border:0;border-radius:22px;padding:10px 20px;box-shadow:0 3px 12px rgba(0,0,0,.35);cursor:pointer}#xRec small{display:block;font-weight:normal;font-size:11px;opacity:.8}@media(max-width:760px){#xRec{bottom:auto;top:284px;font-size:13.5px}}';document.head.appendChild(st)}
const xRec=document.createElement('button');xRec.id='xRec';xRec.innerHTML='↩ 道路にもどる<small>R キーでも もどれます</small>';document.body.appendChild(xRec);
let recOff=0,recStuck=0,recHits=0,recHitT=0;
xRec.onclick=()=>{if(G.mode!=='drive')return;G.resetCar();if(G.ped&&G.ped.setGas)G.ped.setGas(0);recOff=recStuck=recHits=0;xRec.style.display='none';
  // もどったあとは、目的地へ向かう向きで、左がわの車線に置く
  const T=navCur,RP=G.RP,RN=G.RN,a=nearMain(CAR.x,CAR.z),p=RP[a.i];let dir=1;if(T){const b=nearMain(T.x,T.z),fw=(b.i-a.i+RN)%RN;dir=fw<=RN/2?1:-1}
  const yw=Math.atan2(p.tx*dir,p.tz*dir),o=G.toWorld(-1.8,0,yw);CAR.x=p.x+o[0];CAR.z=p.z+o[1];CAR.yaw=yw;CAR.vx=CAR.vy=CAR.r=0};
let recLast=0;
function recUpdate(dt0){const nw=performance.now(),dt=Math.min(.5,(nw-(recLast||nw))/1000);recLast=nw;   /* 実時間で数える（動作の遅い端末でも、同じ秒数で出るように） */
  if(G.mode!=='drive'||G.inRoom||dt0<=0){xRec.style.display='none';recOff=recStuck=0;return}const c=CAR,q=roadQ(c.x,c.z),off=q.d>q.hw+7,want=Math.abs(c.thr||0)>.2||(G.ped&&G.ped.slide&&Math.abs(G.ped.tv)>.5);
  const inPoi=POI.some(p=>Math.hypot(c.x-p.x,c.z-p.z)<p.r+10);recOff=off&&!inPoi?recOff+dt:0;recStuck=want&&Math.abs(c.vx)<1.2?recStuck+dt:Math.max(0,recStuck-dt*2);
  if(c.hit>.3&&recHitT<=0){recHits++;recHitT=.6}recHitT-=dt;if(!off)recHits=Math.max(0,recHits-dt*.25);
  const show=recOff>6||recStuck>2.2||recHits>=3;if(show&&xRec.style.display!=='block'){xRec.style.display='block';if(recStuck>2.2||recHits>=3)toast('動けないときは「道路にもどる」を押してください')}else if(!show&&recOff===0&&recStuck===0)xRec.style.display='none'}
const fmtD=d=>d>=1000?(d/1000).toFixed(1)+'<small>km</small>':Math.max(0,Math.round(d/10)*10)+'<small>m</small>';
{const o2=G.hooks.update;G.hooks.update=(dt,rdt,nw)=>{o2&&o2(dt,rdt,nw);navUpdate(rdt||dt||0);try{hudUpdate(rdt||dt||0);recUpdate(dt||0)}catch(e){if(!window.__hudErr){window.__hudErr=1;console.error('hud',e)}}}}
window.__drive={radioMenu,get lieSp(){return lieSp},PETS,petMenu,insideMenu,cookMenu,go,spots,animAct,get acting(){return acting},get curK(){return curK},get pet(){return pet},petState,ev:{mkStand,mkZone,mkOffer,radio,golden},get st(){return{stand,zone,offer,job,evLine}},nav:{get cur(){return navCur},navTarget,set job(v){job=v},set offer(v){offer=v}}};
import('./extra.js').catch(e=>console.warn('extra',e));
import('./real.js').catch(e=>console.warn('real',e));
import('./extra.js').then(()=>import('./rooms.js')).catch(e=>console.warn('rooms',e));
