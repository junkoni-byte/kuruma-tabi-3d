// ラベンダーソフトの購入・ボートに乗る・建物の中に入る（部屋とイベント）
import * as THREE from 'three';
const G=window.G,PL=window.__plus,{S,IA,Q}=PL,{CAR,W,POI,clamp,lerp,toWorld,toLocal}=G,scene=G.scene,MAT=G.MAT;
const rnd=Math.random,pick=a=>a[Math.floor(rnd()*a.length)];
const std=o=>new THREE.MeshStandardMaterial({roughness:.8,...o});
const sxOf=P=>{const q=G.roadQ(P.x,P.z),rp=G.RP[Math.max(0,q.i)];return toLocal(rp.x-P.x,rp.z-P.z,P.yaw)[0]>=0?1:-1};
const EV=()=>S.ev||(S.ev={});const today=k=>EV()[k]===S.day,mark=k=>{EV()[k]=S.day};
const gain=o=>{if(o.money)S.money+=o.money;if(o.food)S.food=Math.min(100,S.food+o.food);if(o.energy)S.energy=Math.min(100,S.energy+o.energy);if(o.ingr)S.ingr=(S.ingr||0)+o.ingr;if(o.xp)PL.addXp(o.xp);PL.statDraw();PL.qCheck();G.save()};
const say=(title,ds,items)=>PL.menu({title,ds,items:items||[{t:'とじる',fn:()=>PL.closeMenu()}]});

/* ================= ラベンダーソフト ================= */
{const P=G.P_LAV,sx=sxOf(P),k=toWorld(sx*29.5,13,P.yaw),f=toWorld(0,2.3,P.yaw-sx*Math.PI/2),x=P.x+k[0]+f[0],z=P.z+k[1]+f[1];
  IA.push({x,z,r:2.4,m:'walk',t:'ラベンダーソフトを買う（¥350）',fn:()=>{if(!PL.pay(350))return;S.soft=(S.soft||0)+1;S.lavSoft=(S.lavSoft||0)+1;gain({food:14,energy:8,xp:15});PL.sfx.coin&&PL.sfx.coin();
    const pr=S.props||(S.props={hand:'none',cam:false,pack:false});pr.hand='cone';if(window.__extra){__extra.propDetach();__extra.propAttach()}
    G.toast('🍦 ラベンダーソフトを買った！ ほんのり花の香り（満腹 +14・元気 +8）')}});
  Q.push({id:'lavsoft',t:'ラベンダー畑でラベンダーソフトを食べる',g:()=>(S.lavSoft||0)>0,r:[60,300]})}

/* ================= ボート ================= */
{const L=G.P_LAKE,bob=(G.BOB||[])[0],pier=G.PLAT.find(p=>Math.abs(p.hd-11)<.01);
  if(bob&&pier&&G.water){const bt=bob.o,wy=G.water.position.y,home={p:new THREE.Vector3(),q:new THREE.Quaternion()};scene.attach(bt);bt.getWorldPosition(home.p);bt.getWorldQuaternion(home.q);bob.y=home.p.y;
    const e=new THREE.Euler().setFromQuaternion(home.q,'YXZ'),homeYaw=e.y;let B=null,t=0;
    const board=()=>{const i=G.BOB.indexOf(bob);if(i>=0)G.BOB.splice(i,1);B={x:home.p.x,z:home.p.z,yaw:homeYaw,v:0,row:0};G.boat=B;PL.sfx.door&&PL.sfx.door();G.toast('🚣 ボートに乗りました。前後でこぐ・左右で向きを変える');S.boatN=(S.boatN||0)+1};
    const leave=()=>{bt.position.copy(home.p);bt.quaternion.copy(home.q);G.BOB.push(bob);G.boat=null;B=null;const a=toWorld(0,pier.hd-5,pier.rot);W.x=pier.x+a[0];W.z=pier.z+a[1];W.y=G.groundY(W.x,W.z);G.toast('桟橋にもどりました');PL.qCheck();G.save()};
    IA.push({x:home.p.x,z:home.p.z,r:3.2,m:'walk',t:'ボートに乗る（1手）',c:()=>!G.boat&&!G.inRoom,fn:()=>{if(PL.useSlot('ボート'))board()}});
    // 乗っているあいだは、E でボートのメニュー（釣り・おりる）
    IA.push({pos:()=>[W.x,W.z],r:1e9,m:'walk',t:'ボートのメニュー（釣り・おりる）',c:()=>!!G.boat,fn:()=>PL.menu({title:'🚣 ボート',ds:'池のまん中でも釣りができます。',items:[{t:'ここで釣りをする（1手）',fn:()=>{PL.closeMenu();if(PL.useSlot('ボートで釣り'))PL.fishStart(true)}},{t:'桟橋にもどって、おりる',fn:()=>{PL.closeMenu();leave()}},{t:'こぎつづける',fn:()=>PL.closeMenu()}]})});
    Q.push({id:'boat',t:'そらいろの池でボートを200mこぐ',p:()=>[Math.floor(S.boatD||0),200],r:[100,700]});
    const o=G.hooks.update;G.hooks.update=(dt,rdt,nw)=>{o&&o(dt,rdt,nw);if(!B||dt<=0)return;if(G.mode!=='walk'){leave();return}t+=dt;const K=G.K,J=G.joy;
      const f=G.lock?0:((K.KeyW||K.ArrowUp)?1:0)-((K.KeyS||K.ArrowDown)?1:0)-J.y,tn=G.lock?0:((K.KeyA||K.ArrowLeft)?1:0)-((K.KeyD||K.ArrowRight)?1:0)-J.x;
      B.v+=(clamp(f,-.5,1)*2.3-B.v)*Math.min(1,dt*.9);B.yaw+=clamp(tn,-1,1)*dt*(.5+.5*Math.min(1,Math.abs(B.v)));
      let nx=B.x+Math.sin(B.yaw)*B.v*dt,nz=B.z+Math.cos(B.yaw)*B.v*dt;
      // 池のふちと桟橋には当たって止まる
      const d=Math.hypot(nx-L.x,nz-L.z),lim=L.r-2.2;if(d>lim){nx=L.x+(nx-L.x)/d*lim;nz=L.z+(nz-L.z)/d*lim;B.v*=.9}
      const[lx,lz]=toLocal(nx-pier.x,nz-pier.z,pier.rot);if(Math.abs(lx)<2.0&&lz>-pier.hd&&lz<pier.hd+1.6){const s=lx>=0?1:-1,a=toWorld(s*2.0,lz,pier.rot);nx=pier.x+a[0];nz=pier.z+a[1];B.v*=.92}
      S.boatD=(S.boatD||0)+Math.hypot(nx-B.x,nz-B.z);B.x=nx;B.z=nz;B.row+=dt*(1.2+Math.abs(B.v)*2.2)*(Math.abs(f)>.1||Math.abs(B.v)>.25?1:0);
      const by=home.p.y+Math.sin(t*1.3)*.03;bt.position.set(B.x,by,B.z);bt.rotation.set(Math.sin(t*.9)*.02+B.v*-.01,B.yaw,Math.sin(t*1.1)*.03-clamp(tn,-1,1)*.04*Math.abs(B.v));
      const ch=G.ch,a=toWorld(0,-.35,B.yaw);W.x=B.x+a[0];W.z=B.z+a[1];W.yaw=B.yaw;W.y=by+.26+(ch?ch.p.rTh*.8-ch.p.hipY:-.8)}}}

/* ================= 建物の中：空の上に部屋を作っておき、ドアから入るとそこへ移る ================= */
const ROOMS={};let slot=0,cur=null,back=null;
const wallP=(g,w,h,x,y,z,ry,mat)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;g.add(m);return m};
function mkRoom(id,name,w,d,h,wallM,floorM,fill){const cx=462,cz=-462+slot*26,Y=G.terrH(cx,cz)+140;slot++;const g=new THREE.Group();g.position.set(cx,Y,cz);g.visible=false;scene.add(g);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(w,d),floorM);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;g.add(fl);const ce=new THREE.Mesh(new THREE.PlaneGeometry(w,d),std({color:'#e9e4d8'}));ce.rotation.x=Math.PI/2;ce.position.y=h;g.add(ce);
  wallP(g,w,h,0,h/2,-d/2,0,wallM);wallP(g,w,h,0,h/2,d/2,Math.PI,wallM);wallP(g,d,h,-w/2,h/2,0,Math.PI/2,wallM);wallP(g,d,h,w/2,h/2,0,-Math.PI/2,wallM);
  G.PLAT.push({x:cx,z:cz,hw:w/2+1,hd:d/2+1,rot:0,y:0,by:Y,rr:Math.hypot(w,d),room:id});
  for(const[ox,oz,hw,hd]of[[0,-d/2-.3,w/2,.3],[0,d/2+.3,w/2,.3],[-w/2-.3,0,.3,d/2],[w/2+.3,0,.3,d/2]])G.addCol({x:cx+ox,z:cz+oz,hw,hd,rot:0,room:id});
  // 出口のドア（手前の壁）と室内のあかり
  wallP(g,1.1,2.1,0,1.05,d/2-.02,Math.PI,MAT.woodD);wallP(g,.08,.16,-.4,1.05,d/2-.04,Math.PI,std({color:'#c9b27a',metalness:.7,roughness:.3}));   // 出口のドアは内がわだけの面（うしろのカメラからは透けて見える）
  const mt=G.board(G.textTex(['出口'],{w:128,h:56,bg:'#2c6e49',fg:'#fff',size:34,border:false}),.5,.22);mt.position.set(0,2.32,d/2-.05);mt.rotation.y=Math.PI;g.add(mt);
  const lt=new THREE.PointLight('#ffe9c4',0,Math.max(w,d)*1.6,1.4);lt.position.set(0,h-.5,0);g.add(lt);const lm=G.box(.7,.06,.7,new THREE.MeshStandardMaterial({color:'#fff6dd',emissive:'#ffe9b8',emissiveIntensity:1.4}),0,h-.04,0,g,false);
  const R={id,name,g,cx,cz,Y,w,d,h,lt,ia:[],upd:[],npc:[]};ROOMS[id]=R;
  R.col=(lx,lz,hw,hd)=>G.addCol({x:cx+lx,z:cz+lz,hw,hd,rot:0,room:id});
  R.act=(lx,lz,r,t,fn,c)=>IA.push({x:cx+lx,z:cz+lz,r,m:'walk',t,c:()=>cur===R&&(!c||c()),fn});
  R.act(0,d/2-.9,1.5,'そとに出る',()=>leaveRoom());fill(R,g);return R}
function enterRoom(id){const R=ROOMS[id];if(!R||cur)return;PL.sfx.door&&PL.sfx.door();back={x:W.x,z:W.z,yaw:W.yaw};PL.fade(`<b>${R.name}</b>`,()=>{cur=R;G.inRoom=id;R.g.visible=true;R.lt.intensity=26;W.x=R.cx;W.z=R.cz+R.d/2-1.9;W.y=R.Y;W.yaw=Math.PI;W.camYaw=Math.PI;if(R.onEnter)R.onEnter()},600)}
function leaveRoom(){const R=cur;if(!R)return;PL.sfx.door&&PL.sfx.door();PL.fade('',()=>{R.g.visible=false;R.lt.intensity=0;cur=null;G.inRoom=null;W.x=back.x;W.z=back.z;W.yaw=back.yaw+Math.PI;W.camYaw=W.yaw;W.y=G.groundY(W.x,W.z)},500)}
// 外のドア：近づくと開く。入口の前で「中に入る」
const DOORS=[];
function door(x,z,yaw,id,label,kind='hinge',w=.9,h=2){const y=G.groundY(x,z),g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;scene.add(g);const d={x,z,o:0,parts:[]};
  if(kind==='slide'){const gm=new THREE.MeshStandardMaterial({color:'#bcd3e0',roughness:.08,metalness:.6,transparent:true,opacity:.55}),fm=std({color:'#e9e9e4',roughness:.5});
    for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.42,0,.06);g.add(p);G.box(.8,2.4,.03,gm,0,1.25,0,p,false);for(const e of[-.4,.4])G.box(.05,2.5,.05,fm,e,1.25,0,p,false);G.box(.85,.06,.05,fm,0,2.5,0,p,false);G.box(.85,.06,.05,fm,0,.05,0,p,false);d.parts.push([p,'x',s*.42,s*1.2])}}
  else{const p=new THREE.Group();p.position.set(-w/2,0,.05);g.add(p);G.box(w,h,.06,MAT.wood,w/2,h/2,0,p);for(const yy of[.25,h/2,h-.25])G.box(w,.1,.02,MAT.woodD,w/2,yy,.04,p,false);G.box(.05,.14,.06,std({color:'#2a2b2e',metalness:.6,roughness:.4}),w-.12,h/2,.07,p,false);
    for(const e of[-.06,w+.06])G.box(.1,h+.1,.14,MAT.woodD,e,h/2+.02,-.03,p.parent,false).position.x+=-w/2;G.box(w+.3,.1,.14,MAT.woodD,0,h+.07,.02,g,false);d.parts.push([p,'ry',0,-1.45])}
  const[fx,fz]=toWorld(0,1.3,yaw);IA.push({x:x+fx,z:z+fz,r:1.9,m:'walk',t:label,c:()=>!cur&&!G.boat,fn:()=>enterRoom(id)});DOORS.push(d);return d}
// 室内の人（店員さんなど）
const BASE={faceRef:false,earP:.7,hgt:0,eyeT:'round',faceT:'std',lipC:'#d0707c',eyeA:0,cheekB:0,cheekV:0,jawW:0,chinW:0,chinH:0,faceW:0,eyeS:.5,eyeW:0,faceR:.15,noseS:-.2,noseW:-.2,lipV:.2,mouthW:0,browA:-.2,browH:0,style:'mh',carT:'van',gender:'f',age:'a20',body:'std',tou:7.2,hair:'bob',hairC:'#3b2a20',skin:'#fde6d6',eye:'#3a2a22',exp:'smile',outfit:'uniform',btm:'pants',top:'#f7f7f7',bottom:'#1f2b4a',ex:'#2c6e49',acc:'none',carC:'#e9e4d8'};
function person(R,lx,lz,yaw,cfg){R.npc.push({lx,lz,yaw,cfg,ch:null})}
// 手書き風の値札（ポップ）：クラフト紙に、品名と赤い値段
function popCard(par,x,y,z,ry,name,price,w=.34){const c=document.createElement('canvas');c.width=256;c.height=150;const q=c.getContext('2d');q.fillStyle='#f3e6c8';q.fillRect(0,0,256,150);q.strokeStyle='#b08850';q.lineWidth=6;q.strokeRect(4,4,248,142);
  q.save();q.translate(128,58);q.rotate(-.04);q.fillStyle='#3a2a1c';q.textAlign='center';q.font='bold '+Math.min(38,Math.floor(232/name.length))+'px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif';q.fillText(name,0,0);q.restore();
  q.save();q.translate(140,118);q.rotate(.03);q.fillStyle='#c62f24';q.textAlign='center';q.font='bold 44px serif';q.fillText(price,0,0);q.restore();q.fillStyle='rgba(120,90,50,.18)';for(let i=0;i<60;i++)q.fillRect(Math.random()*256,Math.random()*150,2,2);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*150/256),new THREE.MeshStandardMaterial({map:t,roughness:.9}));m.position.set(x,y,z);m.rotation.y=ry;par.add(m);return m}
function shelf(g,x,z,ry,cols,items){const s=new THREE.Group();s.position.set(x,0,z);s.rotation.y=ry;g.add(s);G.box(2.4,1.7,.45,MAT.woodD,0,.85,0,s);for(let r=0;r<3;r++){G.box(2.3,.04,.5,MAT.wood,0,.45+r*.5,.02,s,false);for(let k=0;k<7;k++)G.box(.22,.26+.1*((k*r)%3),.2,std({color:cols[(k+r*2)%cols.length],roughness:.6}),-.95+k*.32,.6+r*.5,.14,s,false)}if(items)items.forEach((row,ri)=>row.forEach(([n,pr],i)=>popCard(s,i?.55:-.55,.45+ri*.5-.1,.28,0,n,pr)))}
function cow(g,x,z,ry,col='#1c1c1c'){const c=new THREE.Group();c.position.set(x,0,z);c.rotation.y=ry;g.add(c);const wh=std({color:'#f2efe8',roughness:.9}),bk=std({color:col,roughness:.9}),pk=std({color:'#e8a9a0',roughness:.8}),RB=G.RoundedBoxGeometry;
  const b=new THREE.Mesh(new RB(.72,.72,1.6,3,.22),wh);b.position.y=1.0;b.castShadow=true;c.add(b);for(const[px,py,pz,s]of[[.3,1.15,.3,.34],[-.28,1.05,-.35,.4],[.1,1.3,-.1,.3]]){const sp=new THREE.Mesh(new THREE.SphereGeometry(s,8,6),bk);sp.position.set(px,py,pz);sp.scale.set(.5,.7,1);c.add(sp)}
  const hd=new THREE.Group();hd.position.set(0,1.25,.95);c.add(hd);const h=new THREE.Mesh(new RB(.36,.4,.56,3,.14),wh);h.castShadow=true;hd.add(h);G.box(.3,.2,.16,pk,0,-.08,.3,hd,false);for(const s of[-1,1]){G.box(.16,.1,.05,bk,s*.24,.12,-.12,hd,false);G.cyl(.02,.035,.14,std({color:'#e9e2cf'}),s*.13,.26,-.1,hd,5);const ey=new THREE.Mesh(new THREE.SphereGeometry(.03,6,5),std({color:'#111'}));ey.position.set(s*.16,.06,.16);hd.add(ey)}
  for(const[lx,lz]of[[.24,.6],[-.24,.6],[.24,-.6],[-.24,-.6]])G.cyl(.075,.065,.7,wh,lx,.35,lz,c,7);G.cyl(.02,.02,.7,wh,0,.95,-.85,c,5).rotation.x=.25;const ud=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),pk);ud.position.set(0,.62,-.35);c.add(ud);return{c,hd}}
function hen(g,x,z,ry){const c=new THREE.Group();c.position.set(x,0,z);c.rotation.y=ry;g.add(c);const wh=std({color:'#f6f1e6',roughness:.9});const b=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),wh);b.position.y=.22;b.scale.set(.85,.9,1.2);b.castShadow=true;c.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.08,8,6),wh);h.position.set(0,.4,.14);c.add(h);G.box(.03,.07,.08,std({color:'#d8342c'}),0,.49,.14,c,false);const bk=new THREE.Mesh(new THREE.ConeGeometry(.025,.07,5),std({color:'#e9a72b'}));bk.rotation.x=Math.PI/2;bk.position.set(0,.39,.24);c.add(bk);for(const s of[-1,1])G.cyl(.01,.01,.12,std({color:'#e9a72b'}),s*.05,.06,0,c,4);return c}
function hay(g,x,z,n=1){const m=std({map:G.tex('leafy_grass',2,1),color:'#e2c878',roughness:1});for(let k=0;k<n;k++)G.box(1.0,.5,.6,m,x+(k%2)*.1,.25+k*.5,z,g)}

// ---- 道の駅の中：売り場・店員さん・ガラポン抽選・スタンプ台
{const a=IA.find(o=>o.t==='売店に入る'),P=G.P_DV;
  if(a){const yawB=P.yaw+Math.PI/2,o=toWorld(0,-16,yawB),bx=P.x+o[0],bz=P.z+o[1],ux=(bx-a.x)/Math.hypot(bx-a.x,bz-a.z),uz=(bz-a.z)/Math.hypot(bx-a.x,bz-a.z);
    const fl=std({map:G.tex('white_planks_clean',6,4),color:'#d9cdb8',roughness:.7}),wl=std({color:'#f2ecdf',roughness:.9});
    mkRoom('hall','道の駅 丘のまち',14,9,3.2,wl,fl,(R,g)=>{const C=['#d9432b','#e9b949','#7fb34a','#3d6fa8','#f2a7b5','#8a6fc0','#c98a4a'];
      shelf(g,-5.2,-3.9,0,C,[[['ハスカップジャム','¥650'],['手づくりチーズ','¥720']],[['牛乳プリン','¥280'],['そば茶','¥380']],[['とうきび茶','¥350'],['じゃがバターせんべい','¥420']]]);shelf(g,-2.4,-3.9,0,C,[[['ラベンダー石けん','¥500'],['はちみつ','¥980']],[['メロンゼリー','¥450'],['ポテトチップス','¥230']],[['ジンギスカンのたれ','¥480'],['丘のまち絵はがき','¥150']]]);shelf(g,-6.6,0,Math.PI/2,C,[[['ゆでとうきび','¥200'],['牛乳 1L','¥260']],[['のむヨーグルト','¥190'],['いももち','¥300']],[['木彫りの小物','¥1200'],['手ぬぐい','¥700']]]);/* 地元の品の棚と、天井からの横断幕 */{const c=document.createElement('canvas');c.width=1024;c.height=160;const q=c.getContext('2d');q.fillStyle='#2c6e49';q.fillRect(0,0,1024,160);q.fillStyle='#fff8e6';q.font='bold 86px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif';q.textAlign='center';q.fillText('丘のまち　地元の味',512,112);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const bn=new THREE.Mesh(new THREE.PlaneGeometry(4.2,.66),new THREE.MeshStandardMaterial({map:t,roughness:.8}));bn.position.set(-3.8,2.75,-4.38);g.add(bn)}R.col(-3.8,-3.95,2.7,.4);R.col(-6.65,0,.4,1.3);
      for(const[x,z]of[[-3,0],[0,0]]){G.box(1.6,.8,.9,MAT.wood,x,.4,z,g);{const ps=x<-1?[['男爵いも（袋）','¥300'],['アスパラ','¥400']]:[['とうきび 3本','¥500'],['玉ねぎ（袋）','¥250']];ps.forEach(([n,pr],i)=>{const pc=popCard(g,x-.4+i*.8,.98,z+.47,0,n,pr,.36);pc.rotation.x=-.35})}for(let k=0;k<8;k++){const v=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),std({color:C[k%4],roughness:.6}));v.position.set(x-.55+(k%4)*.36,.88,z-.2+(k>3?.4:0));g.add(v)}R.col(x,z,.85,.5)}
      // レジカウンターと店員さん
      G.box(3.4,1.0,.7,MAT.woodD,4.2,.5,-2.6,g);G.box(3.5,.05,.8,MAT.wood,4.2,1.02,-2.6,g,false);G.box(.4,.3,.35,std({color:'#2a2b2e',roughness:.4}),5.2,1.2,-2.6,g,false);R.col(4.2,-2.6,1.75,.4);
      person(R,4.2,-3.5,0,{hair:'pony',top:'#2c6e49',outfit:'uniform'});
      R.act(4.2,-1.7,1.7,'店員さんから買い物をする',()=>PL.shop());
      // （ガラポン抽選とスタンプ台は、要素をしぼるために外した）
      });
    door(a.x+ux*1.95,a.z+uz*1.95,Math.atan2(-ux,-uz),'hall','道の駅に入る','slide');a.c=()=>false}}

// ---- 納屋の中（3けん）：牛の乳しぼり／にわとりの卵あつめ／わら山と昼寝
{const BARN=[[.13,-1,48],[.58,1,52],[.75,1,60]],wl=std({map:G.tex('white_planks_clean',4,2),color:'#a8765a',roughness:.9}),fl=std({map:G.tex('dirt',4,5),color:'#c9b08a',roughness:1});
  BARN.slice(0,1).forEach(([f,side,off],i)=>{   // 入れる納屋は、牛のいる1けんだけにしぼった
    const q=G.roadAt(f,side,off),rot=q.yaw+.3,id='barn'+i,[dx,dz]=toWorld(-3.6,8.12,rot);
    mkRoom(id,['牛のいる納屋','にわとり小屋のある納屋','わら置き場の納屋'][i],10,13,4,wl,fl,(R,g)=>{
      for(const z of[-5.5,-2,1.5])for(const s of[-1,1]){G.box(.12,1.2,.12,MAT.woodD,s*2.2,.6,z+1.7,g);G.box(2.7,.08,.08,MAT.wood,s*3.55,1.1,z+1.7,g,false);G.box(2.7,.08,.08,MAT.wood,s*3.55,.6,z+1.7,g,false)}
      hay(g,-4.2,5.2,3);hay(g,-3.1,5.4,2);R.col(-3.7,5.3,1.2,.5);G.box(.5,.5,.5,std({color:'#8a9aa6',metalness:.7,roughness:.35}),4.3,.25,5.3,g);
      if(i===0){const cs=[cow(g,-3.6,-4.4,Math.PI/2),cow(g,3.6,-4.4,-Math.PI/2,'#5a3a22'),cow(g,-3.6,-.9,Math.PI/2,'#5a3a22'),cow(g,3.6,-.9,-Math.PI/2)];for(const[x,z]of[[-3.6,-4.4],[3.6,-4.4],[-3.6,-.9],[3.6,-.9]])R.col(x,z,1.0,.6);
        person(R,1.2,-2.6,-1.2,{gender:'m',age:'mid',hair:'short',outfit:'outdoor',top:'#5a6b4a',bottom:'#4a4035',body:'stur'});
        R.upd.push((dt,t)=>cs.forEach((c,k)=>{c.hd.rotation.x=.25+.2*Math.sin(t*.7+k*2);c.hd.rotation.y=.2*Math.sin(t*.4+k)}));
        R.act(1.9,-2.6,1.8,'乳しぼりを手伝う（1手）',()=>{if(today(id))return say('🐄 牧場のおじさん','「きょうはもう十分だよ、ありがとう。また明日おいで」');if(!PL.useSlot('乳しぼり'))return;mark(id);PL.fade('🐄 しぼりたての牛乳…<br><small>あたたかくて、あまい香り</small>',()=>{S.time+=.5;gain({energy:18,food:8,money:400,xp:35})},1600);setTimeout(()=>G.toast('🥛 お礼に牛乳と ¥400 をもらった（元気 +18）'),2800)});
        R.act(-1.6,-4.4,1.6,'牛をなでる',()=>{PL.sfx.ok&&PL.sfx.ok();G.toast(pick(['🐄 モ〜。気持ちよさそうに目を細めた','🐄 大きな舌でぺろりとなめられた','🐄 しっぽをぱたぱたふっている']))})}
      else if(i===1){for(const[x,z,r]of[[-3,-4,1],[-2.2,-3.2,2.5],[2.6,-4.2,4],[3.4,-2.6,.5],[1,-5,3],[-3.6,-1.2,5]])hen(g,x,z,r);for(let k=0;k<4;k++){G.box(.7,.5,.6,MAT.wood,-4.2+k*.8,1.05,-6.1,g);const st=new THREE.Mesh(new THREE.SphereGeometry(.2,8,5),std({color:'#e2c878',roughness:1}));st.scale.y=.4;st.position.set(-4.2+k*.8,1.12,-6.0);g.add(st)}G.box(3.4,.8,.7,MAT.woodD,-3,.4,-6.1,g);R.col(-3,-6.1,1.7,.4);
        R.act(-3,-5.0,1.8,'卵をあつめる',()=>{if(today(id))return G.toast('🥚 きょうの卵は、もうあつめました');mark(id);const n=2+(rnd()*4|0);gain({ingr:1,xp:25,money:n*60});PL.sfx.ok&&PL.sfx.ok();say('🥚 卵あつめ',`巣箱をのぞくと、うみたての卵が <b>${n}個</b>！<br><br>🎁 食材セット ＋1・おこづかい ＋¥${n*60}`)});
        R.act(2.5,-3.4,1.8,'にわとりにえさをやる',()=>G.toast(pick(['🐔 コッコッコ… いっせいに集まってきた','🐔 手のひらをつつかれて、くすぐったい'])))}
      else{hay(g,2.5,-5.2,3);hay(g,3.6,-5.0,3);hay(g,3,-4,2);hay(g,-2,-5.3,2);R.col(3,-4.8,1.4,1);R.col(-2,-5.3,.6,.4);const cat=new THREE.Group();cat.position.set(3,1.5,-5.1);g.add(cat);const cm=std({color:'#d98a3a',roughness:.9});const cb=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),cm);cb.scale.set(1.3,.7,.9);cat.add(cb);const chd=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),cm);chd.position.set(.2,.02,.05);cat.add(chd);for(const s of[-1,1]){const er=new THREE.Mesh(new THREE.ConeGeometry(.03,.06,4),cm);er.position.set(.2,.11,.05+s*.05);cat.add(er)}
        R.upd.push((dt,t)=>{cb.scale.y=.7+.03*Math.sin(t*1.6)});
        R.act(2.2,-3.2,2,'わら山の猫をなでる',()=>G.toast(pick(['🐈 ゴロゴロ… のどを鳴らしている','🐈 うすく目をあけて、またねむった','🐈 しっぽの先だけ、ぱたりと動いた'])));
        R.act(-2,-4.3,1.8,'わらの上で昼寝する（1時間）',()=>PL.fade('😴 わらのにおい…<br><small>ひなたぼっこのような、あたたかさ</small>',()=>{S.time+=1;gain({energy:26,xp:10})},1800));
        R.act(-4,5.3,1.8,'わらの山をさぐる',()=>{if(today(id))return G.toast('もう何も見つからない');mark(id);const r=rnd();if(r<.5){const m=100+(rnd()*5|0)*100;gain({money:m,xp:10});PL.sfx.coin&&PL.sfx.coin();G.toast(`🪙 わらの中から、古い小銭入れが！（＋¥${m}）`)}else{gain({xp:20});G.toast('🧸 なつかしい木のおもちゃを見つけた（経験値 +20）')}})}});
    door(q.x+dx,q.z+dz,rot,id,'納屋に入る')})}

// （風車小屋の中と「建物のイベントを3つ」のしおりは、要素をしぼるために外した。風車は外から見る景色として残る）

/* ================= 毎フレーム ================= */
let T=0;
{const o=G.hooks.update;G.hooks.update=(dt,rdt,nw)=>{o&&o(dt,rdt,nw);const d=rdt||dt||0;T+=d;try{
    // 外のドア：近づくと開く
    if(G.mode==='walk'&&!cur)for(const D of DOORS){const near=Math.hypot(D.x-W.x,D.z-W.z)<3.6?1:0;if(near!==D.t&&PL.sfx.door&&D.o<.05&&near)PL.sfx.door();D.t=near;D.o+=(near-D.o)*Math.min(1,d*4);for(const[p,k,a,b]of D.parts){const v=a+(b-a)*D.o;if(k==='x')p.position.x=v;else p.rotation.y=v}}
    if(cur){const R=cur;for(const f of R.upd)f(d,T);
      for(const n of R.npc){if(!n.ch){try{n.ch=G.buildChar({...BASE,...n.cfg});R.g.add(n.ch.root);n.ch.root.position.set(n.lx,0,n.lz)}catch(e){n.ch={bad:1};continue}}if(n.ch.bad)continue;
        const dx=W.x-(R.cx+n.lx),dz=W.z-(R.cz+n.lz);let rel=Math.atan2(dx,dz)-n.yaw;rel=Math.atan2(Math.sin(rel),Math.cos(rel));n.ch.root.rotation.y=n.yaw+clamp(rel,-.6,.6)*.5;G.animChar(n.ch,d,{mode:'walk',v:0,auto:true,lookAt:clamp(rel,-.7,.7)})}
      if(G.mode!=='walk'){R.g.visible=false;R.lt.intensity=0;cur=null;G.inRoom=null}}}catch(e){if(!window.__roomErr){window.__roomErr=1;console.error('rooms',e)}}}}
// しおりは「旅の芯」に関わるものだけ残す：走り出す・スタンプ・朝焼け・寝場所・釣り・旅人のものがたり
for(const id of['soft','lap','ph5','all','cook3','pet1','pet2','boat','lavsoft','photo','safe5','xroad']){const i=Q.findIndex(q=>q.id===id);if(i>=0)Q.splice(i,1)}
window.__rooms={ROOMS,DOORS,enterRoom,leaveRoom,get cur(){return cur}};
