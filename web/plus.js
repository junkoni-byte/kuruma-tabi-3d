// くるま旅日和 3D — 拡張モジュール：映像表現（空・光・草・風・粒子）と、旅のゲームシステム
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const G=window.G,THREE=G.THREE;
const {scene,cam,R,CAR,W,SV,POI,RP,RN,HW,WS,clamp,lerp,sstep,toWorld,toLocal,terrH,groundY,roadQ,sun,hemi,sunDir,MAT,std,TOUCH,K}=G;
const $=s=>document.querySelector(s);
const RB=(w,h,d,r)=>new G.RoundedBoxGeometry(w,h,d,2,r);
const rnd=Math.random;

/* ================= save state ================= */
const DEF={wx:{type:'clear',left:2.5,auto:true},cover:0,money:1800,fuel:100,food:80,energy:90,time:9,day:1,xp:0,q:{},photos:[],spots:[],fish:0,fishN:0,dist:0,lap:0,hits:0,fire:0,soft:0,slept:0,started:false,ended:false,car:null,vol:.8,quality:TOUCH?'mid':'high'};
const S=SV.g=Object.assign(JSON.parse(JSON.stringify(DEF)),SV.g||{});
const U={time:{value:0}},snowU={value:0};

/* ================= style / DOM ================= */
const css=document.createElement('style');css.textContent=`
#xStat{position:fixed;left:10px;top:74px;z-index:6;font-size:12px;min-width:168px;display:none}
body.play #xStat,body.play #xQ{display:block}
#xQ{pointer-events:none}@media(max-height:520px){#xQ{right:92px!important;max-width:34vw!important}}
#xStat .r{display:flex;align-items:center;gap:6px;margin:3px 0}#xStat .r span{width:34px;opacity:.85}
#xStat .b{flex:1;height:7px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden}#xStat .b i{display:block;height:100%;border-radius:4px;transition:width .4s}
#xStat .m{font-size:14px;font-weight:bold;margin-bottom:2px;display:flex;justify-content:space-between}
#xQ{position:fixed;right:10px;top:100px;z-index:6;font-size:12.5px;max-width:250px;display:none;line-height:1.5}
#xQ h4{margin:0 0 3px;font-size:12px;color:#ffcf7a;letter-spacing:.1em}#xQ div{margin:2px 0;padding-left:1.1em;text-indent:-1.1em}#xQ small{opacity:.75}
#xP{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:7;font-size:15px;display:none;white-space:nowrap;border:1px solid rgba(255,207,122,.7)}
#xP kbd{background:#ffb347;color:#2a1a00;border-radius:5px;padding:0 6px;margin-right:6px;font-family:inherit;font-weight:bold}
#xB{position:fixed;left:50%;top:26%;transform:translate(-50%,-20px);z-index:30;opacity:0;transition:all .5s;pointer-events:none;text-align:center;padding:14px 28px;border:1px solid #ffcf7a;background:rgba(24,20,10,.82)}
#xB.show{opacity:1;transform:translate(-50%,0)}#xB b{display:block;font-size:20px;color:#ffcf7a}#xB span{font-size:13px}
#xFade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:35;transition:opacity .9s;display:flex;align-items:center;justify-content:center;font-size:22px;text-align:center;line-height:1.8}
#xFlash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:36}

#xM .it[hidden]{display:none}
#xM{position:fixed;inset:0;z-index:38;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}
#xM .bx{width:min(440px,92vw);max-height:88vh;overflow:auto;background:rgba(22,26,34,.94);border-radius:16px;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.5);touch-action:pan-y}
#xM h3{margin:0 0 4px;font-size:20px}#xM .ds{font-size:13px;opacity:.85;margin-bottom:10px;line-height:1.6;white-space:pre-line}
#xM .it{display:flex;width:100%;justify-content:space-between;align-items:center;margin:6px 0;padding:10px 12px;text-align:left;font-size:15px}
#xM .it small{opacity:.75;font-size:12px;margin-left:8px;text-align:right}#xM .it:disabled{opacity:.4}
#xM .al{display:grid;grid-template-columns:1fr 1fr;gap:8px}#xM .al img{width:100%;border-radius:8px;display:block}#xM .al div{font-size:11px;opacity:.8}
#xT{position:fixed;inset:0;z-index:25;display:none;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:9vh;background:linear-gradient(rgba(0,0,0,.1),rgba(0,0,0,0) 40%,rgba(0,0,0,.55))}
#xT h1{margin:0;font-size:min(11vw,64px);letter-spacing:.08em;text-shadow:0 3px 18px rgba(0,0,0,.6)}#xT h1 small{font-size:.45em;color:#ffcf7a;margin-left:.3em}
#xT p{margin:6px 0 22px;font-size:15px;text-shadow:0 2px 8px #000}
#xT .bt{display:flex;flex-direction:column;gap:9px;width:min(300px,80vw)}#xT button{padding:12px;font-size:17px;background:rgba(20,24,32,.72)}#xT button.pri{background:#ffb347;color:#2a1a00;font-weight:bold;border-color:#ffb347}
#xT .cp{position:absolute;bottom:8px;font-size:11px;opacity:.7}
@media(max-height:360px){
  #xT{padding-bottom:26px}#xT h1{font-size:min(8vw,12vh)}
  #xT p{margin:3px 0 10px;font-size:12px}#xT .bt{gap:5px}
  #xT button{padding:7px;font-size:15px}
}
#view{left:190px!important;top:auto!important;bottom:10px;transform:none!important;font-size:11px!important;opacity:.85}#tr{max-width:70vw!important}@media(max-width:760px){#view{display:none}#tr{max-width:52vw!important;gap:4px!important}#tr small{display:none}#tr button{padding:5px 8px;font-size:12px!important}#bHelp,#bSnd,#bDress,#bTime{display:none}#tl{font-size:12px!important;max-width:44vw}#tl b{font-size:13px!important}#xStat{top:62px;min-width:140px;font-size:11px}#xQ{top:86px;max-width:50vw;font-size:10.5px}#toast{top:190px!important;font-size:13px!important;max-width:86vw}#xB{top:34%;width:80vw}#mini{width:112px!important;height:112px!important}#xP{bottom:auto;top:56%;font-size:13px;white-space:normal;text-align:center;max-width:80vw}#joy{bottom:140px!important}}
`;document.head.appendChild(css);
const el=(tag,id,cls,html)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(html)e.innerHTML=html;document.body.appendChild(e);return e};
const xStat=el('div','xStat','pnl');const xQ=el('div','xQ','pnl');const xP=el('div','xP','pnl');const xB=el('div','xB','pnl');
const xFade=el('div','xFade');const xFlash=el('div','xFlash');const xM=el('div','xM','', '<div class="bx"></div>');
const xT=el('div','xT','',`<h1>くるま旅日和<small>3D</small></h1><p>北海道・丘のまち ― 車中泊でめぐる、小さな旅</p><div class="bt"></div><div class="cp">写真素材：Poly Haven（CC0）／風景・施設は架空です</div>`);
{const tr=$('#tr');const mk=(id,t)=>{const b=document.createElement('button');b.id=id;b.innerHTML=t;tr.insertBefore(b,tr.firstChild);return b};
  mk('bPhoto','写真 <small>P</small>').onclick=()=>photo();mk('bAct','調べる <small>E</small>').onclick=()=>interact();mk('bMenu','メニュー').onclick=()=>pauseMenu()}

/* ================= audio ================= */
const SND=G.SND;
function ac(){G.audioInit();return SND.ctx}
function setVol(){if(SND.g)SND.g.gain.value=SND.on?S.vol:0;$('#bSnd').textContent=SND.on?'音 ON':'音 OFF'}
$('#bSnd').onclick=()=>{ac();SND.on=!SND.on;setVol()};
function tone(f,t0=0,d=.15,type='sine',v=.07,f2){const A=SND.ctx;if(!A||!SND.on)return;const t=A.currentTime+t0,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(SND.g);o.start(t);o.stop(t+d+.05)}
function noise(d=.1,fq=800,v=.2,q=1,type='bandpass',t0=0){const A=SND.ctx;if(!A||!SND.on)return;const b=A.createBuffer(1,Math.max(1,A.sampleRate*d|0),A.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(rnd()*2-1)*Math.pow(1-i/a.length,2);
  const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=b;f.type=type;f.frequency.value=fq;f.Q.value=q;g.gain.value=v;s.connect(f);f.connect(g);g.connect(SND.g);s.start(A.currentTime+t0)}
const sfx={ui:()=>tone(880,0,.07,'triangle',.05),ok:()=>{tone(660,0,.1,'triangle',.06);tone(990,.08,.14,'triangle',.06)},ng:()=>tone(180,0,.18,'square',.04),coin:()=>{tone(1320,0,.08,'square',.035);tone(1760,.07,.2,'square',.035)},
  jingle:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.11,.5,'triangle',.07)),shutter:()=>{noise(.05,3000,.35,2);noise(.07,1800,.3,2,'bandpass',.09)},door:()=>noise(.16,180,.9,1,'lowpass'),
  splash:()=>noise(.5,1200,.3,.6),gulp:()=>{noise(.12,300,.5,1,'lowpass');tone(140,.02,.12,'sine',.1,70)},eat:()=>{for(let i=0;i<3;i++)noise(.06,900,.25,2,'bandpass',i*.14)},sleep:()=>[392,330,262].forEach((f,i)=>tone(f,i*.35,.9,'sine',.06))};
let amb=null;
function ambInit(){const A=SND.ctx;if(!A||amb)return;const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),a=b.getChannelData(0);let l=0;for(let i=0;i<a.length;i++){l=l*.98+(rnd()*2-1)*.02;a[i]=l*6}
  const s=A.createBufferSource();s.buffer=b;s.loop=true;const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const g=A.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(SND.g);s.start();
  const co=A.createOscillator();co.frequency.value=4300;const cg=A.createGain();cg.gain.value=0;const lfo=A.createOscillator();lfo.type='square';lfo.frequency.value=28;const lg=A.createGain();lg.gain.value=0;lfo.connect(lg);lg.connect(cg.gain);co.connect(cg);cg.connect(SND.g);co.start();lfo.start();
  const rs=A.createBufferSource();rs.buffer=b;rs.loop=true;rs.playbackRate.value=1.7;const rf=A.createBiquadFilter();rf.type='highpass';rf.frequency.value=1100;const rg=A.createGain();rg.gain.value=0;rs.connect(rf);rf.connect(rg);rg.connect(SND.g);rs.start();
  amb={wf:f,wg:g,lg,rg,birdT:2}}
function ambUpdate(dt,dark){if(!amb)return;const A=SND.ctx,t=A.currentTime;const sp=G.mode==='drive'?Math.abs(CAR.vx):0;
  amb.wg.gain.setTargetAtTime(.05+Math.min(.3,sp*.012),t,.3);amb.wf.frequency.setTargetAtTime(350+sp*40,t,.3);
  amb.lg.gain.setTargetAtTime(dark&&sp<8&&WX.dim<.3?.006:0,t,1);amb.rg.gain.setTargetAtTime(WX.rain*(G.mode==='drive'?.5:.8),t,.6);
  amb.birdT-=dt;if(amb.birdT<0&&!dark&&WX.dim<.3){amb.birdT=1.5+rnd()*6;const f=2200+rnd()*1800;const n=2+(rnd()*3|0);for(let i=0;i<n;i++)tone(f*(1+rnd()*.15),i*.12,.09,'sine',.018,f*1.25)}}

/* ================= quality / post ================= */
let composer=null,bloom=null,grade=null;
const Grade={uniforms:{tDiffuse:{value:null},sat:{value:1.1},vig:{value:.3},tint:{value:new THREE.Vector3(1,1,1)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,vig;uniform vec3 tint;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));vec3 k=clamp(mix(vec3(l),c.rgb,sat),0.,1.);k=mix(k,k*k*(3.-2.*k),.3)*tint;vec2 d=vUv-.5;k*=1.-vig*smoothstep(.2,.9,dot(d,d)*2.2);gl_FragColor=vec4(k,c.a);}'};
function mkComposer(){try{const rt=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:S.quality==='high'?4:2});composer=new EffectComposer(R,rt);composer.addPass(new RenderPass(scene,cam));
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.22,.45,1.0);   // ブルームはひかえめにして、白飛びを防ぐ
  composer.addPass(bloom);composer.addPass(new OutputPass());grade=new ShaderPass(Grade);composer.addPass(grade)}catch(e){console.warn(e);composer=null}}
const QN={low:'軽い',mid:'標準',high:'きれい'};
let grass=null;
function applyQuality(){const q=S.quality;const pr=q==='low'?1:Math.min(devicePixelRatio,q==='mid'?1.5:2);R.setPixelRatio(pr);R.setSize(innerWidth,innerHeight);
  const sm=q==='high'?2048:1024;if(sun.shadow.mapSize.x!==sm){sun.shadow.mapSize.set(sm,sm);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
  if(composer){
    for(const pass of composer.passes)pass.dispose?.();
    composer.dispose();composer=null;
  }
  if(q!=='low'){mkComposer();if(composer){composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight)}}
}
addEventListener('resize',()=>{if(composer)composer.setSize(innerWidth,innerHeight)});
// 画質の自動調整：重くて1秒に28コマを下回る状態が3秒続いたら画質を1段下げる。軽くなって55コマ以上が10秒続いたら、
// 自分で選んだ画質までもどす（変えるのは10秒以上あけて）。メニューで選んだ画質より上げることはない
// はじめての旅のチュートリアル：実際に動かして覚える。いちどに1つだけ出して、できたら次へ（右の×でいつでもやめられる）
const xTut=document.createElement('div');xTut.style.cssText='position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:9;display:none;align-items:center;gap:10px;background:rgba(18,22,30,.9);color:#fff;border:2px solid #ffb43a;border-radius:14px;padding:8px 10px 8px 14px;font-size:14px;max-width:min(560px,92vw);box-shadow:0 3px 14px rgba(0,0,0,.35)';
xTut.innerHTML='<span id="tutN" style="font-size:11px;opacity:.7;white-space:nowrap"></span><span id="tutT"></span><button id="tutX" style="margin-left:6px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer;padding:4px 6px">×</button>';document.body.appendChild(xTut);
xTut.querySelector('#tutX').onclick=()=>{S.tut2=1;xTut.style.display='none';G.save();G.toast('チュートリアルを終わりにしました')};
const TUT=[
 {t:()=>TOUCH?'🚐 左のスティックを上へ倒して、走り出してみよう':'🚐 W キー（↑）で走り出してみよう',ok:()=>G.mode==='drive'&&Math.abs(G.CAR.vx)>3},
 {t:()=>TOUCH?'↔ 左のスティックを左右に倒して、曲がってみよう':'↔ A / D キー（← →）で、曲がってみよう',ok:()=>{const nw=performance.now()/1000;if(Math.abs(G.CAR.steer)>.12)tutA+=Math.min(.25,nw-(tutS||nw));tutS=nw;return tutA>1}},
 {t:()=>TOUCH?'🛑 スティックを下へ倒して、止まってみよう':'🛑 W を離して S キー（↓）で、止まってみよう',ok:()=>Math.abs(G.CAR.vx)<.6},
 {t:()=>TOUCH?'🚪 右上の「降りる」で、車を降りてみよう':'🚪 F キー（右上の「降りる」）で、車を降りてみよう',ok:()=>G.mode==='walk'},
 {t:()=>'🛋 車の横のスライドドアに近づいて、'+(TOUCH?'ボタンで':'E キーで')+'ドアを開け、車内に入ってみよう',ok:()=>G.mode==='inside'},
 {t:()=>'🛏 車内を歩いて、ベッドやキッチンに近づき、'+(TOUCH?'ボタン':'E キー')+'で使ってみよう',ok:()=>G.mode==='inside'&&G.inSpot&&!G.inSpot.free}];
let tutI=0,tutA=0,tutWait=0,tutP=0,tutS=0;
function tutUpdate(rdt,playing){if(S.tut2||!playing||!rdt){if(xTut.style.display!=='none'&&(S.tut2||!playing))xTut.style.display='none';return}
  if(menuOpen||busy){xTut.style.display='none';return}const nw=performance.now()/1000;tutWait+=tutP?Math.min(nw-tutP,1):0;tutP=nw;if(tutWait<4)return;
  if(tutI>=TUT.length){S.tut2=1;xTut.style.display='none';G.save();G.toast('🎉 これで基本の操作はばっちり！ 丘のまちの旅を楽しんでね');return}
  const T=TUT[tutI];xTut.style.display='flex';xTut.querySelector('#tutN').textContent=(tutI+1)+' / '+TUT.length;const tx=T.t();if(xTut.querySelector('#tutT').textContent!==tx)xTut.querySelector('#tutT').textContent=tx;
  if(T.ok(rdt)){tutI++;tutA=0;tutWait=3.2;sfx.ui&&sfx.ui();if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}}}
let aqT=0,aqLow=0,aqHi=0,aqF=0,aqN=0;const QL=['low','mid','high'];
let aqP=0;
function autoQ(rdt,playing){const nw=performance.now()/1000,rd=aqP?Math.min(nw-aqP,2):0;aqP=nw;if(!playing||!rd||document.hidden)return;aqT+=rd;aqF+=rd;aqN++;if(aqF<1)return;const fps=aqN/aqF;aqF=0;aqN=0;   // 時間は実際の時計で測る（1コマの時間に上限をつけた値では、重いときの速さがわからない）
  if(S.qAuto===false)return;
  const want=S.qUser||S.quality,ci=QL.indexOf(S.quality),wi=QL.indexOf(want);aqLow=fps<28?aqLow+1:0;aqHi=fps>55?aqHi+1:0;
  if(aqT<10)return;
  if(aqLow>=3&&ci>0){S.quality=QL[ci-1];applyQuality();aqT=0;aqLow=0;G.toast('動きが重いので、画質を「'+QN[S.quality]+'」に下げました')}
  else if(aqHi>=10&&ci<wi){S.quality=QL[ci+1];applyQuality();aqT=0;aqHi=0}}

/* ================= sky dome + day cycle ================= */
const skyU={map:{value:null},sunD:{value:new THREE.Vector3(0,1,0)},rot:{value:0},day:{value:1},night:{value:0},hor:{value:new THREE.Color()},zen:{value:new THREE.Color()},cloudC:{value:new THREE.Color()},sunC:{value:new THREE.Color()},fogC:{value:new THREE.Color()},time:U.time,has:{value:0},ov:{value:0},greyC:{value:new THREE.Color(.6,.64,.68)}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(5200,48,24),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D map;uniform vec3 sunD,hor,zen,cloudC,sunC,fogC;uniform float rot,day,night,time,has,ov;uniform vec3 greyC;varying vec3 vD;
  float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 k=vec2(127.1,311.7);float a=fract(sin(dot(i,k))*43758.5453),b=fract(sin(dot(i+vec2(1.,0.),k))*43758.5453),c=fract(sin(dot(i+vec2(0.,1.),k))*43758.5453),e=fract(sin(dot(i+vec2(1.,1.),k))*43758.5453);return mix(mix(a,b,f.x),mix(c,e,f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec3 d=normalize(vD);float u=atan(d.z,d.x)/6.2831853+.5+rot+time*.0006;float v=asin(clamp(d.y,-1.,1.))/3.14159265+.5;
   vec3 tex=has>.5?texture2D(map,vec2(u,max(v,.503))).rgb:vec3(.45,.62,.9);
   float mx=max(tex.r,max(tex.g,tex.b)),mn=min(tex.r,min(tex.g,tex.b));float lum=dot(tex,vec3(.3,.5,.2));
   float cloud=(1.-smoothstep(.12,.42,(mx-mn)/max(mx,.01)))*smoothstep(.3,.62,lum);
   vec3 grad=mix(hor,zen,pow(clamp(d.y,0.,1.),.45));
   float sd=max(dot(d,sunD),0.);
   vec3 cl=mix(cloudC*.55,cloudC*1.25,pow(sd,3.))*(.4+.6*lum);
   vec3 nd=mix(grad,cl,cloud*.9);
   // 夜空：明るい星と細かい星、天の川の帯、月（もようとかさ）
   float hh=h3(floor(d*260.)),mw=exp(-pow(dot(d,normalize(vec3(.35,.5,-.79)))*3.2,2.)),nv=night*(1.-cloud)*smoothstep(.02,.25,d.y)*(1.-ov);
   float st=step(.9962-.006*mw,hh)*smoothstep(.42,.08,length(fract(d*260.)-.5))*1.5,st2=step(.9905-.008*mw,h3(floor(d*520.)+3.))*smoothstep(.45,.1,length(fract(d*520.)-.5));
   vec3 stc=mix(vec3(1.,.86,.7),vec3(.75,.86,1.),fract(hh*91.7));
   nd+=(stc*st*(.55+.45*sin(time*3.+hh*40.))+vec3(.8,.86,1.)*st2*.3+vec3(.3,.36,.52)*mw*(.35+.9*fb(d.xz*7.+d.y*5.))*.45)*nv;
   vec3 moonD=normalize(vec3(-.45,.62,.5));float md=max(dot(d,moonD),0.),disc=smoothstep(.99962,.99978,md);
   nd+=(vec3(1.,.98,.9)*disc*(.75+.35*fb(d.xy*70.))*1.5+vec3(.55,.65,.9)*(pow(md,500.)*.35+pow(md,45.)*.1))*night*(1.-ov)*(1.-cloud*.6);
   vec3 col=mix(nd,tex*.96,day);
   // 高い空のうすい雲（ゆっくり流れる巻雲）：夕方は日の色に染まる
   {vec2 cp=d.xz/(d.y+.35);float ci=smoothstep(.5,.86,fb(cp*1.4+vec2(time*.004,time*.0015)))*smoothstep(.03,.35,d.y)*(1.-cloud);
    vec3 cic=mix(cloudC*.9,vec3(1.),day)+sunC*pow(sd,5.)*.6*(1.-night);col=mix(col,cic*(1.-.88*night),ci*.3*(1.-.5*night)*(1.-ov));}
   col=mix(col,greyC*(.78+.3*pow(clamp(d.y,0.,1.),.5))*(.9+.25*lum*day),ov);float up=step(-.04,sunD.y)*(1.-ov);col+=sunC*(pow(sd,900.)*9.+pow(sd,14.)*.35*(1.-day)+pow(sd,90.)*.5)*up;
   col=mix(fogC,col,smoothstep(-.03,.09,d.y));
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
const C=(h)=>new THREE.Color(h);
const KC={dayFog:C('#c9d8e6'),duskHor:C('#ff9d5c'),duskZen:C('#3b4f8f'),nightHor:C('#0d1830'),nightZen:C('#02050d'),duskCloud:C('#ffb48c'),nightCloud:C('#1a2030'),sunLow:C('#ff8a45'),sunHi:C('#fff4e5'),moon:C('#8fa8ff'),hemiD:C('#cfe3ff'),hemiN:C('#27345c'),nightFog:C('#0b1322'),mornFog:C('#d6d0e2'),eveFog:C('#e8b98c'),hemiMorn:C('#a7b0e6')};
const tmpC=new THREE.Color(),tmpC2=new THREE.Color();
const env={e:50,dark:false,day:1,night:0};
const lamps=[];
function sunElev(h){h=(h%24+24)%24;if(h>=4.8&&h<=19.2)return 62*Math.sin(Math.PI*(h-4.8)/14.4);const x=h>19.2?h-19.2:h+4.8;return -32*Math.sin(Math.PI*x/9.6)}
let clockKey;
function envUpdate(){
  const h=S.time,e=sunElev(h);env.e=e;const day=sstep(1,13,e),night=1-sstep(-11,-2,e);env.day=day;env.night=night;env.dark=e<2.5;
  const az=Math.PI+(h-12)/24*Math.PI*2,er=Math.max(e,-3)*Math.PI/180;
  const sd=skyU.sunD.value.set(Math.cos(er)*Math.sin(az),Math.sin(er),Math.cos(er)*Math.cos(az)).normalize();
  if(e>-3.5){sunDir.set(sd.x,Math.max(sd.y,.06),sd.z).normalize();sun.intensity=3.1*sstep(-3.5,16,e);sun.color.copy(KC.sunLow).lerp(KC.sunHi,sstep(5,38,e))}   // 朝夕の低い太陽は、はっきりした金色に
  else{sunDir.set(-.45,.62,.5).normalize();sun.intensity=1.15*sstep(-3.5,-10,e);sun.color.copy(KC.moon)}
  skyU.sunC.value.copy(KC.sunLow).lerp(KC.sunHi,sstep(4,30,e));skyU.day.value=day;skyU.night.value=night;
  skyU.hor.value.copy(KC.duskHor).lerp(KC.nightHor,night);skyU.zen.value.copy(KC.duskZen).lerp(KC.nightZen,night);skyU.cloudC.value.copy(KC.duskCloud).lerp(KC.nightCloud,night);
  skyU.rot.value=.593-(Math.atan2(sd.z,sd.x)/6.2831853+.5);
    // 空気の厚み：遠くの丘ほど青白くかすむ（昼でも少し）。朝は淡いもや、夕方は金色のかすみ
  const low=sstep(30,6,e)*sstep(-4,1,e),morn=h<12?1:0,mist=low*morn;
  tmpC.copy(KC.duskHor).multiplyScalar(.75).lerp(KC.nightFog,night).lerp(KC.dayFog,day);tmpC.lerp(morn?KC.mornFog:KC.eveFog,low*.6);scene.fog.color.copy(tmpC);skyU.fogC.value.copy(tmpC);
  scene.fog.near=lerp(lerp(120,90,day),35,mist);scene.fog.far=lerp(lerp(1800,2500,day),1100,mist*.8);
  hemi.intensity=lerp(.46,1,sstep(-8,12,e));hemi.color.copy(KC.hemiN).lerp(KC.hemiD,sstep(-8,10,e)).lerp(KC.hemiMorn,mist*.55);   // 朝の影は青紫に
  scene.environmentIntensity=lerp(.05,.95,sstep(-8,14,e));R.toneMappingExposure=lerp(.82,1,day)+.22*night;
  if(grade){const gold=low*(1-morn);grade.uniforms.tint.value.set(lerp(1.06,1,day)*(1-.06*night)+.11*gold+.015*mist,1-.03*night+.02*gold-.01*mist,lerp(.94,1,day)+.08*night-.17*gold+.04*mist);grade.uniforms.sat.value=lerp(1.02,1.12,day)*(S.energy<15?.6:1);grade.uniforms.vig.value=lerp(.42,.28,day)+(S.energy<15?.25:0)}
  wxEnv(e,day);
  const dk=env.dark||WX.dim>.5;env.lights=dk;SV.tod=dk?2:(h<9?0:1);
  G.carParts.hl.intensity=dk?90:0;G.carParts.lanL.intensity=dk?3:0;G.carParts.headMat.emissiveIntensity=dk?4:.15;for(const g of G.carParts.glowH||[])g.material.opacity=dk?.85:0;G.VEND.forEach(m=>m.emissiveIntensity=dk?1.6:.35);
  for(const l of lamps){l.l.intensity=dk?55:0;l.m.emissiveIntensity=dk?5:0}
  sky.position.copy(cam.position);
  if(!skyU.map.value&&scene.background&&scene.background.isTexture){const t=scene.background;const t2=t.clone();t2.mapping=THREE.UVMapping;t2.wrapS=THREE.RepeatWrapping;t2.needsUpdate=true;skyU.map.value=t2;skyU.has.value=1;scene.background=null}
  else if(scene.background&&scene.background.isColor)scene.background=null;
  const key=[S.day,S.tripEnd,S.slot,S.wx.type].join('|');
  if(key===clockKey)return;
  clockKey=key;
  $('#clock').innerHTML=S.day+(S.tripEnd||S.day>TRIP_DAYS?'':'/'+TRIP_DAYS)+'日目 <b class="sl">'+SLOT_N[S.slot||0]+'</b> '+[0,1,2,3].map(i=>i<(S.slot||0)?'◇':i===(S.slot||0)?'◆':'◈').join('')+' '+WXN[S.wx.type][0]}


/* ================= weather ================= */
const WXT={clear:{},cloudy:{ov:.8},rain:{ov:1,rain:1},fog:{ov:.55,fog:1},snow:{ov:.92,snow:1}};
const WXN={clear:['☀ 晴れ','晴れてきた'],cloudy:['☁ くもり','雲が広がってきた'],rain:['☔ 雨','雨が降ってきた。路面がすべりやすくなります'],fog:['🌫 霧','霧が出てきた。ライトをつけて、ゆっくり走ろう'],snow:['❄ 雪','雪が降ってきた！ とてもすべりやすいので注意']};
const WX={ov:0,rain:0,fog:0,snow:0,dim:0,flash:0,wet:0,thT:20,wip:0,wa:1.42};
if(!S.wx||!WXT[S.wx.type])S.wx={type:'clear',left:2.5,auto:true};
function setWx(type,quiet){S.wx.type=type;S.wx.left=1.5+rnd()*3;if(!quiet)G.toast(WXN[type][1])}
function snowMat(m,k){if(!m)return;const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{prev&&prev.call(m,sh,r);sh.uniforms.uSnow=snowU;sh.fragmentShader='uniform float uSnow;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.9,.95),uSnow*${k.toFixed(2)});`)};m.customProgramCacheKey=()=>'snow'+k;m.needsUpdate=true}
snowMat(G.grassMat,1);snowMat(G.roadMat,.7);for(const k of['lot','gravel','forest','dirt'])snowMat(MAT[k],.85);snowMat(MAT.roofG,.8);snowMat(MAT.roofR,.8);
const mkPrecip=(N,lines,vs,fs)=>{const st=lines?2:1,p=new Float32Array(N*3*st),e=new Float32Array(N*st);for(let i=0;i<N;i++){const x=rnd()*36,y=rnd()*22,z=rnd()*36;for(let k=0;k<st;k++){p.set([x,y,z],(i*st+k)*3);e[i*st+k]=k}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('en',new THREE.BufferAttribute(e,1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{camP:{value:new THREE.Vector3()},time:U.time,al:{value:0},inside:{value:0},br:{value:1},sc:{value:600}},vertexShader:vs,fragmentShader:fs});
  const m=lines?new THREE.LineSegments(g,mat):new THREE.Points(g,mat);m.frustumCulled=false;m.renderOrder=6;m.visible=false;scene.add(m);return m};
const rainM=mkPrecip(5000,true,`attribute float en;uniform vec3 camP;uniform float time,inside;varying float vA;void main(){vec3 B=vec3(36.,22.,36.);vec3 v=vec3(1.6,-19.,.9);vec3 p=mod(position+v*time-camP,B)-B*.5+camP;p-=normalize(v)*en*.65;float d=length(p.xz-camP.xz);vA=(1.-en*.8)*smoothstep(18.,11.,d);if(inside>.5&&d<2.7)vA=0.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `uniform float al,br;varying float vA;void main(){gl_FragColor=vec4(vec3(.72,.78,.86)*br,vA*al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`);
const snowM=mkPrecip(4200,false,`uniform vec3 camP;uniform float time,inside,sc;varying float vA;void main(){vec3 B=vec3(36.,22.,36.);vec3 p=position+vec3(sin(time*.8+position.y*2.)*.5+.5*time,-1.35*time,cos(time*.6+position.x*1.7)*.5);p=mod(p-camP,B)-B*.5+camP;float d=length(p.xz-camP.xz);vA=smoothstep(18.,11.,d);if(inside>.5&&d<2.7)vA=0.;vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=.075*sc/max(-mv.z,.2);gl_Position=projectionMatrix*mv;}`,
  `uniform float al,br;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,d)*vA*al;if(a<.01)discard;gl_FragColor=vec4(vec3(.95,.97,1.)*br,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`);
function wxEnv(e,day){const w=WX,ovv=Math.max(w.ov,w.fog*.95),br=lerp(.07,1,sstep(-8,10,e));
  tmpC2.setRGB(.6*br,.64*br,.69*br);skyU.greyC.value.copy(tmpC2);skyU.ov.value=ovv;
  scene.fog.color.lerp(tmpC2,Math.max(ovv,w.snow));skyU.fogC.value.copy(scene.fog.color);
  let far=scene.fog.far,near=scene.fog.near;far=lerp(far,900,w.rain);far=lerp(far,320,w.snow);far=lerp(far,95,w.fog);near=lerp(near,3,Math.max(w.fog,w.snow*.8,w.rain*.5));scene.fog.far=far;scene.fog.near=near;
  sun.intensity*=1-.82*ovv;hemi.intensity=hemi.intensity*(1-.2*ovv)+w.flash*4;scene.environmentIntensity*=1-.45*ovv;
  if(grade)grade.uniforms.sat.value*=1-.28*ovv;
  w.dim=Math.max(w.rain,w.fog,w.snow)}
function wxUpdate(dt,rdt,playing){const t=WXT[S.wx.type]||WXT.clear,k=Math.min(1,rdt*.14);for(const q of['ov','rain','fog','snow'])WX[q]+=clamp((t[q]||0)-WX[q],-k,k);
  if(playing&&dt>0){S.wx.left-=dt/60;if(S.wx.auto&&S.wx.left<=0){const r=rnd(),cold=S.time<8||S.time>18;let n=r<.42?'clear':r<.62?'cloudy':r<.8?'rain':r<.92?'fog':'snow';if(n==='fog'&&!cold&&rnd()<.5)n='cloudy';if(n===S.wx.type)n=n==='clear'?'cloudy':'clear';setWx(n)}}
  WX.wet=clamp(WX.wet+(WX.rain>.3?rdt/8:-rdt/45),0,1);S.cover=clamp((S.cover||0)+(WX.snow>.5?rdt/35:-rdt/70),0,1);snowU.value=S.cover;
  G.grip=1-.22*Math.max(WX.rain,WX.wet*.7)-.45*Math.max(WX.snow*.5,S.cover);
  if(G.roadMat){G.roadMat.roughness=lerp(.88,.28,WX.wet);G.roadMat.color.setScalar(lerp(1,.55,WX.wet));G.roadMat.envMapIntensity=lerp(1,2.4,WX.wet)}
  MAT.lot.roughness=lerp(.9,.3,WX.wet);MAT.lot.color.set('#c9c9c9').multiplyScalar(lerp(1,.6,WX.wet));
  WX.flash=Math.max(0,WX.flash-rdt*5);if(WX.rain>.8){WX.thT-=rdt;if(WX.thT<0){WX.thT=25+rnd()*50;WX.flash=1;noise(2.6,80,1.4,.6,'lowpass',.5+rnd())}}
  const inside=G.mode==='drive'&&G.dView!=='chase'?1:0,br=lerp(.2,1,env.day);
  for(const[m,a]of[[rainM,WX.rain*.5],[snowM,WX.snow*.95]]){m.visible=a>.01;if(m.visible){const u=m.material.uniforms;u.camP.value.copy(cam.position);u.al.value=a;u.inside.value=inside;u.br.value=br;u.sc.value=innerHeight*.9}}
  const wp=G.carParts&&G.carParts.wipers;if(wp){const on=Math.max(WX.rain,WX.snow)>.3&&G.mode==='drive';WX.wip=on?WX.wip+rdt*(WX.rain>.7?6:4):0;const tg=on?1.42-1.75*(.5-.5*Math.cos(WX.wip)):1.42;WX.wa+=(tg-WX.wa)*Math.min(1,rdt*10);for(const w of wp)w.rotation.z=WX.wa}}
/* ================= grass ================= */
// 草はカメラを中心に84mごとに繰り返す。元の乱数順を各区画内で保ち、
// 画質を変えても同じ位置の草を使う。描画は全区画合わせて1回。
function grassVisibility(geometry,offsets,size){
  const side=12,unit=size/side,half=size/2,radius=size*.48;
  const cells=Array.from({length:side*side},()=>({low:0,mid:0,count:0,seen:0,shown:false}));
  const index=i=>Math.min(side-1,Math.floor(offsets[i]/unit));
  const cellAt=i=>cells[index(i)+side*index(i+1)];
  for(let i=0;i<offsets.length;i+=3){
    const c=cellAt(i);
    if(i<14000*3)c.low++;
    if(i<40000*3)c.mid++;
    c.count+=3;
  }
  for(const c of cells){
    c.data=new Float32Array(c.count);c.count=0;
  }
  for(let i=0;i<offsets.length;i+=3){
    const c=cellAt(i);
    c.data[c.count++]=offsets[i];c.data[c.count++]=offsets[i+1];c.data[c.count++]=offsets[i+2];
  }
  // 高さテクスチャの線形補間が参照する範囲と、風でなびく穂先を含む。
  const boxes=new Map(),stride=G.TN+1;
  const texel=v=>clamp(Math.floor((v/WS+.5)*stride-.5),0,G.TN);
  function bounds(i,j){
    const key=i+','+j;
    if(boxes.has(key))return boxes.get(key);
    const x=i*unit-half,z=j*unit-half;
    let lo=Infinity,hi=-Infinity;
    const endX=Math.min(G.TN,texel(x+unit)+1),endZ=Math.min(G.TN,texel(z+unit)+1);
    for(let b=texel(z);b<=endZ;b++)for(let a=texel(x);a<=endX;a++){
      const h=G.TH[b*stride+a];lo=Math.min(lo,h);hi=Math.max(hi,h);
    }
    const box=new THREE.Box3(new THREE.Vector3(x-1,lo-1,z-1),new THREE.Vector3(x+unit+1,hi+2,z+unit+1));
    boxes.set(key,box);return box;
  }
  const wrap=i=>(i%side+side)%side;
  const vp=new THREE.Matrix4(),view=new THREE.Frustum(),attr=geometry.attributes.off;
  attr.setUsage(THREE.DynamicDrawUsage);
  let frame=0,quality=null;
  return ()=>{
    cam.updateMatrixWorld();
    view.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const {x,z}=cam.position;
    const start=v=>Math.floor((v+half-radius)/unit),end=v=>Math.floor((v+half+radius)/unit);
    frame++;
    for(let j=start(z);j<=end(z);j++)for(let i=start(x);i<=end(x);i++){
      const dx=Math.max(0,Math.abs((i+.5)*unit-half-x)-unit*.5);
      const dz=Math.max(0,Math.abs((j+.5)*unit-half-z)-unit*.5);
      if(dx*dx+dz*dz<=radius*radius&&view.intersectsBox(bounds(i,j))){
        cells[wrap(i)+side*wrap(j)].seen=frame;
      }
    }
    if(quality===S.quality&&!cells.some(c=>c.shown!==(c.seen===frame)))return;
    quality=S.quality;
    let n=0;
    for(const c of cells){
      c.shown=c.seen===frame;
      if(!c.shown)continue;
      const len=quality==='low'?c.low*3:quality==='mid'?c.mid*3:c.count;
      offsets.set(c.data.subarray(0,len),n);n+=len;
    }
    geometry.instanceCount=n/3;
    attr.clearUpdateRanges();
    if(n){attr.addUpdateRange(0,n);attr.needsUpdate=true}
  };
}

{const N=80000,SZ=84;const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,-.8,.4,0,.8,.4,0,-.5,.75,0,.5,.75,0,0,1,0],3));g.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]);
  const off=new Float32Array(N*3);for(let i=0;i<N;i++){off[i*3]=rnd()*SZ;off[i*3+1]=rnd()*SZ;off[i*3+2]=rnd()}
  g.setAttribute('off',new THREE.InstancedBufferAttribute(off,3));g.instanceCount=N;
  const n1=G.TN+1,hd=new Uint16Array(n1*n1),cd=new Uint8Array(n1*n1*4);for(let i=0;i<n1*n1;i++){hd[i]=THREE.DataUtils.toHalfFloat(G.TH[i]);cd[i*4]=clamp(G.tcol[i*3]/1.6,0,1)*255;cd[i*4+1]=clamp(G.tcol[i*3+1]/1.6,0,1)*255;cd[i*4+2]=clamp(G.tcol[i*3+2]/1.6,0,1)*255;cd[i*4+3]=255}
  const hT=new THREE.DataTexture(hd,n1,n1,THREE.RedFormat,THREE.HalfFloatType);hT.magFilter=hT.minFilter=THREE.LinearFilter;hT.needsUpdate=true;
  const cT=new THREE.DataTexture(cd,n1,n1,THREE.RGBAFormat);cT.magFilter=cT.minFilter=THREE.LinearFilter;cT.needsUpdate=true;
  const fd=new Uint8Array(n1*n1*4);for(let i=0;i<n1*n1*4;i++)fd[i]=clamp(G.tfld[i],0,1)*255;const fT=new THREE.DataTexture(fd,n1,n1,THREE.RGBAFormat);fT.magFilter=fT.minFilter=THREE.LinearFilter;fT.needsUpdate=true;   // 畑の種類（麦・土・野菜・刈った牧草）
  const mc=document.createElement('canvas');mc.width=mc.height=1024;const m=mc.getContext('2d');const k=1024/WS,X=v=>(v+WS/2)*k;m.fillStyle='#000';m.fillRect(0,0,1024,1024);m.fillStyle=m.strokeStyle='#fff';
  m.lineWidth=(HW*2+1.8)*k;m.lineJoin='round';m.beginPath();RP.forEach((p,i)=>i?m.lineTo(X(p.x),X(p.z)):m.moveTo(X(p.x),X(p.z)));m.closePath();m.stroke();for(const r of G.XR||[]){m.lineWidth=(r.hw*2+1.6)*k;m.beginPath();r.pts.forEach((q,i)=>i?m.lineTo(X(q.x),X(q.z)):m.moveTo(X(q.x),X(q.z)));m.stroke()}
  const rect=(x,z,hw,hd_,rot)=>{m.save();m.translate(X(x),X(z));m.rotate(-rot);m.fillRect(-hw*k,-hd_*k,hw*2*k,hd_*2*k);m.restore()};
  for(const r of G.GRAVEL)rect(r.x,r.z,r.hw+.5,r.hd+.5,r.rot);
  {const P=G.P_DV,yaw=P.yaw+Math.PI/2,[ox,oz]=toWorld(0,-16,yaw);rect(P.x+ox,P.z+oz,15,9,yaw)}
  rect(G.P_LAV.x,G.P_LAV.z,24.5,23.5,G.P_LAV.yaw);rect(G.P_FLW.x,G.P_FLW.z,16.5,27.5,G.P_FLW.yaw+.5);rect(G.P_OBS.x,G.P_OBS.z,4.3,4.3,G.P_OBS.yaw);
  m.beginPath();m.arc(X(G.P_LAKE.x),X(G.P_LAKE.z),(G.P_LAKE.r+3)*k,0,7);m.fill();
  const mT=new THREE.CanvasTexture(mc);mT.minFilter=mT.magFilter=THREE.LinearFilter;mT.generateMipmaps=false;
  const gu={camP:{value:new THREE.Vector3()},S:{value:SZ},WSz:{value:WS},time:U.time,hT:{value:hT},cT:{value:cT},mT:{value:mT},fT:{value:fT},lightC:{value:new THREE.Color(1,1,1)},fogC:{value:scene.fog.color},fogN:{value:300},fogF:{value:3800},snow:snowU};
  const mat=new THREE.ShaderMaterial({uniforms:gu,side:THREE.DoubleSide,
    vertexShader:`uniform vec3 camP;uniform float S,WSz,time;uniform sampler2D hT,cT,mT,fT;attribute vec3 off;varying vec3 vCol;varying float vY,vF;
    void main(){
     vec2 xz=mod(off.xy-camP.xz,S)-S*.5+camP.xz;
     float dist=length(xz-camP.xz);
     gl_Position=vec4(2.,2.,2.,1.);
     if(dist>=S*.48)return;
     vec2 uv=(xz+WSz*.5)/WSz;
     float h=texture2D(hT,uv).r;
     if(texture2D(mT,vec2(uv.x,1.-uv.y)).r>.45)return;
     float fade=1.-smoothstep(S*.34,S*.48,dist);
     vec4 fl=texture2D(fT,uv);float wheat=fl.x,plow=max(fl.y,fl.z),mown=fl.w;
     float sc=fade*(.55+off.z*.9)*mix(.34,.95,wheat)*(1.-plow)*(1.-mown*.6);
     if(sc<=0.)return;
     vec3 tint=texture2D(cT,uv).rgb*1.6;
     float a=off.z*61.;vec2 dr=vec2(cos(a),sin(a));float y=position.y;
     float wind=sin(time*1.7+xz.x*.23+xz.y*.17)+.5*sin(time*2.9+xz.x*.61-xz.y*.43);
     vec3 wp=vec3(xz.x+dr.x*position.x*.035,h-.03+y*sc,xz.y+dr.y*position.x*.035);wp.xz+=(vec2(.14,.08)*wind+dr.yx*.1)*y*y*sc;
     vCol=tint/vec3(.88,1.18,.56);float r1=fract(off.z*37.13),r2=fract(off.z*91.71);vCol*=.86+.28*r1;vCol=mix(vCol,vCol*vec3(1.35,1.15,.6),step(.86,r2)*.7);   /* 草1本ごとに明るさを±14%ばらつかせ、ところどころ枯れ色をまぜる */
     vCol=mix(vCol,vec3(2.3,1.75,.75),wheat*.75);vY=y;vec4 mv=viewMatrix*vec4(wp,1.);vF=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 lightC,fogC;uniform float fogN,fogF,snow;varying vec3 vCol;varying float vY,vF;
    void main(){vec3 c=mix(vec3(.035,.055,.012),vec3(.15,.2,.045),vY*vY*.6+vY*.4)*vCol*lightC;c=mix(c,vec3(.42,.44,.47)*lightC,snow*(.3+.7*vY));c=mix(c,fogC,smoothstep(fogN,fogF,vF));gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  grass=new THREE.Mesh(g,mat);grass.frustumCulled=false;scene.add(grass);grass.userData.u=gu;grass.userData.cull=grassVisibility(g,off,SZ)}
function grassUpdate(){const u=grass.userData.u;
  const dl=clamp(sunDir.y*1.6,0,1);tmpC2.copy(sun.color).multiplyScalar(sun.intensity*(.2+.8*dl)*.55);u.lightC.value.copy(hemi.color).multiplyScalar(hemi.intensity*.75).add(tmpC2);u.fogN.value=scene.fog.near;u.fogF.value=scene.fog.far}

/* ================= wind on trees / flowers ================= */
for(const[m,amp,type] of G.SWAY){m.userData.vtx=1;m.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;const k=type===0?'(position.y+.5)':type===1?'position.y':'(position.y+1.)*.5';
  sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
float wph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23;float wk=${k};
transformed.x+=(sin(uTime*1.4+wph)+.4*sin(uTime*3.1+wph*2.))*${amp.toFixed(3)}*wk;transformed.z+=cos(uTime*1.1+wph*1.3)*${(amp*.6).toFixed(3)}*wk;
#endif`);sh.uniforms.uSnow=snowU;sh.fragmentShader='uniform float uSnow;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.9,.95),uSnow*.75);')};m.customProgramCacheKey=()=>'sway'+type+amp;m.needsUpdate=true}

/* ================= particles ================= */
class PS{constructor(n,add){this.n=n;this.i=0;this.active=0;this.p=new Float32Array(n*3);this.c=new Float32Array(n*4);this.s=new Float32Array(n);this.v=new Float32Array(n*3);this.life=new Float32Array(n);this.max=new Float32Array(n);this.o=new Array(n);
    const g=this.g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('col',new THREE.BufferAttribute(this.c,4));g.setAttribute('size',new THREE.BufferAttribute(this.s,1));
    this.m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{sc:{value:600}},
      vertexShader:'attribute vec4 col;attribute float size;uniform float sc;varying vec4 vC;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*sc/max(-mv.z,.1);gl_Position=projectionMatrix*mv;}',
      fragmentShader:`varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,${add?'.0':'.3'},d)*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));this.m.visible=false;this.m.frustumCulled=false;this.m.renderOrder=5;scene.add(this.m)}
  emit(x,y,z,vx,vy,vz,r,g,b,a,size,life,o){const i=this.i=(this.i+1)%this.n;if(this.life[i]<=0)this.active++;this.p.set([x,y,z],i*3);this.v.set([vx,vy,vz],i*3);this.c.set([r,g,b,a],i*4);this.s[i]=size;this.life[i]=this.max[i]=life;this.o[i]=o||{}}
  update(dt){if(!this.active)return;const{p,v,c,s,life,max,o,n}=this;for(let i=0;i<n;i++){if(life[i]<=0){if(c[i*4+3]!==0)c[i*4+3]=0;continue}life[i]-=dt;if(life[i]<=0)this.active--;const q=o[i],t=life[i]/max[i];
      v[i*3+1]+=(q.g||0)*dt;const dr=Math.exp(-(q.d||0)*dt);v[i*3]*=dr;v[i*3+2]*=dr;p[i*3]+=v[i*3]*dt;p[i*3+1]+=v[i*3+1]*dt;p[i*3+2]+=v[i*3+2]*dt;s[i]+=(q.gr||0)*dt;
      c[i*4+3]=(q.a||1)*(q.blink?(.5+.5*Math.sin(life[i]*q.blink))*Math.min(1,t*4)*Math.min(1,(1-t)*4):Math.min(1,t*1.6))*(life[i]>0?1:0)}
    this.m.visible=this.active>0;
    this.g.attributes.position.needsUpdate=this.g.attributes.col.needsUpdate=this.g.attributes.size.needsUpdate=true;this.m.material.uniforms.sc.value=innerHeight*.9}}
const dust=new PS(500,false),glow=new PS(260,true);
function fxUpdate(dt){
  const c=CAR,sp=Math.abs(c.vx);
  if(dt>0&&G.mode==='drive'){const slide=Math.abs(c.vy)>2.2;const soft=c.surf==='grass'||c.surf==='gravel'||c.surf==='field'||c.surf==='crop';
    if((soft&&sp>3)||slide){const n=Math.min(3,1+sp*.1|0);for(let k=0;k<n;k++){const side=rnd()<.5?.8:-.8;const[ox,oz]=toWorld(side,-1.3,c.yaw);const col=slide&&!soft?[.9,.9,.9]:c.surf==='grass'?[.42,.4,.26]:[.62,.56,.48];
        dust.emit(c.x+ox,c.y+.15,c.z+oz,(rnd()-.5)*1.5,.6+rnd()*1.2,(rnd()-.5)*1.5,col[0],col[1],col[2],1,.5+rnd()*.4,1.1+rnd()*.8,{gr:1.6,d:1.5,a:.34})}}}
  // campfire
  const P=G.P_CAMP,dc=Math.hypot(cam.position.x-P.x,cam.position.z-P.z);
  if(dt>0&&dc<140){if(rnd()<dt*26)glow.emit(P.x+(rnd()-.5)*.3,P.h+.5,P.z+(rnd()-.5)*.3,(rnd()-.5)*.6,1.2+rnd()*1.6,(rnd()-.5)*.6,3,1.2+rnd(),.3,1,.07+rnd()*.06,.9+rnd()*1.1,{g:.4,d:.5});
    if(rnd()<dt*7)dust.emit(P.x,P.h+1,P.z,(rnd()-.5)*.3,.9,(rnd()-.5)*.3,.55,.55,.56,1,.5,3.5,{gr:.5,a:.16})}
  // fireflies at night
  if(dt>0&&env.night>.5&&rnd()<dt*9){const L=G.P_LAKE,near=Math.hypot(cam.position.x-L.x,cam.position.z-L.z)<160;const bx=near&&rnd()<.6?L.x+(rnd()-.5)*90:cam.position.x+(rnd()-.5)*50,bz=near&&rnd()<.6?L.z+(rnd()-.5)*90:cam.position.z+(rnd()-.5)*50;
    glow.emit(bx,terrH(bx,bz)+.4+rnd()*1.8,bz,(rnd()-.5)*.5,(rnd()-.5)*.2,(rnd()-.5)*.5,1.6,2.6,.5,1,.09,5+rnd()*4,{blink:3+rnd()*2})}
  // pollen / petals by day near the fields
  if(dt>0&&env.day>.5&&rnd()<dt*5){const x=cam.position.x+(rnd()-.5)*40,z=cam.position.z+(rnd()-.5)*40;glow.emit(x,terrH(x,z)+.5+rnd()*3,z,.6+rnd()*.5,(rnd()-.3)*.2,.3,1.2,1.15,.9,1,.035,6,{blink:1.2,a:.5})}
  dust.update(dt);glow.update(dt)}

/* ================= props: lamps, fuel pump, arrow signs ================= */
const PUMP={x:0,z:0};
{const P=G.P_DV,PC=G.PCK;
  for(const[lx,lz]of[[-13,-20],[-13,20]]){const[a,b]=toWorld(lx,lz,P.yaw);const g=G.grp(PC.x+a,PC.z+b,P.yaw,P.h);G.cyl(.07,.1,6,MAT.dark,0,3,0,g,8);G.box(1.4,.08,.08,MAT.dark,.6,5.95,0,g);
    const m=new THREE.MeshStandardMaterial({color:'#fff6dd',emissive:'#ffe2a8',emissiveIntensity:0});G.box(.5,.1,.25,m,1.2,5.88,0,g,false);const l=new THREE.PointLight('#ffdca0',0,34,1.6);l.position.set(1.2,5.6,0);g.add(l);lamps.push({l,m});G.addCol({x:g.position.x,z:g.position.z,r:.2})}
  const[a,b]=toWorld(11,-19,P.yaw);PUMP.x=PC.x+a;PUMP.z=PC.z+b;const g=G.grp(PUMP.x,PUMP.z,P.yaw,P.h);
  G.box(1.3,.16,3.2,std({color:'#b9b9b9',roughness:.8}),0,.08,0,g);const red=std({color:'#d8342c',roughness:.4}),wh=std({color:'#f4f4f4',roughness:.4});
  for(const z of[-.8,.8]){G.box(.7,1.5,.5,wh,0,.9,z,g);G.box(.72,.4,.52,red,0,1.5,z,g);G.box(.5,.25,.02,MAT.glass,.36,1.25,z,g)}
  G.cyl(.09,.09,4,wh,0,2,-1.5,g,8);G.cyl(.09,.09,4,wh,0,2,1.5,g,8);G.box(4.2,.22,4.6,wh,0,4.1,0,g);G.box(4.24,.14,4.64,red,0,4.1,0,g);
  const sg=G.board(G.textTex(['給油所'],{w:256,h:96,bg:'#d8342c',size:56,border:false}),1.8,.6);sg.position.set(2.13,4.1,0);sg.rotation.y=Math.PI/2;g.add(sg);const sg2=sg.clone();sg2.position.x=-2.13;sg2.rotation.y=-Math.PI/2;g.add(sg2);
  // 給油所の細部：ホースとノズル、表示窓、柱のガード、屋根うらの照明、価格の看板
  {const hose=std({color:'#1c1d20',roughness:.7}),mt=std({color:'#c9cdd0',metalness:.8,roughness:.3}),yl=std({color:'#f2c230',roughness:.6});
    for(const z of[-.8,.8]){for(const sx of[-1,1]){const pts=[new THREE.Vector3(sx*.36,1.25,z+.12),new THREE.Vector3(sx*.62,.55,z+.2),new THREE.Vector3(sx*.6,.5,z-.1),new THREE.Vector3(sx*.38,1.0,z-.14)];const t=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,.018,5),hose);g.add(t);G.box(.05,.16,.06,mt,sx*.385,1.06,z-.14,g,false);const nz=G.box(.03,.03,.16,mt,sx*.4,1.14,z-.2,g,false);nz.rotation.x=.5}
      G.box(.56,.2,.53,std({color:'#20242a',roughness:.3}),0,1.2,z,g,false);G.box(.74,.05,.54,mt,0,1.72,z,g,false)}
    for(const z of[-1.5,1.5]){G.box(.34,.5,.34,yl,0,.4,z,g);for(const sz of[-1,1]){const u=G.cyl(.04,.04,.7,yl,0,.5,z+sz*.42,g,8)}}
    const lm=new THREE.MeshStandardMaterial({color:'#f4f6f8',emissive:'#eaf2ff',emissiveIntensity:0,roughness:.4});lm.userData.night=4.5;(G.NIGHT_M||(G.NIGHT_M=[])).push(lm);for(const z of[-1.2,1.2])for(const x of[-1,1])G.box(.9,.04,.28,lm,x,3.98,z,g,false);
    G.box(4.28,.5,.06,wh,0,4.1,2.33,g);G.box(4.28,.5,.06,wh,0,4.1,-2.33,g);G.box(4.3,.12,.07,red,0,4.0,2.34,g);G.box(4.3,.12,.07,red,0,4.0,-2.34,g);
    G.cyl(.08,.1,4.2,wh,3.4,2.1,-2.6,g,8);const ps=G.board(G.textTex(['レギュラー','168'],{w:256,h:256,bg:'#1c2a44',fg:'#fff',sizes:[40,110]}),1.3,1.3);ps.material.side=THREE.DoubleSide;ps.position.set(3.4,3.5,-2.6);ps.rotation.y=Math.PI/2;g.add(ps);G.box(.1,1.42,1.42,red,3.4,3.5,-2.6,g);ps.position.x=3.46;const ps2=ps.clone();ps2.position.x=3.34;g.add(ps2);
    G.addCol({x:PUMP.x+toWorld(3.4,-2.6,P.yaw)[0],z:PUMP.z+toWorld(3.4,-2.6,P.yaw)[1],r:.2})}
  G.addCol({x:PUMP.x,z:PUMP.z,hw:.5,hd:1.7,rot:P.yaw})}
{// 矢羽根（北海道の路肩を示す矢印）
  const list=[];for(let i=4;i<RN;i+=22){const p=RP[i],yaw=Math.atan2(p.tx,p.tz);const[lx,lz]=toWorld(HW+1.9,0,yaw);const x=p.x+lx,z=p.z+lz;let skip=false;for(const o of POI)if(Math.hypot(x-o.x,z-o.z)<o.r+6)skip=true;if(!skip)list.push([x,terrH(x,z),z,yaw])}
  const pg=new THREE.CylinderGeometry(.045,.045,5.2,6).translate(0,2.6,0),ag=new THREE.BoxGeometry(1.9,.05,.05).translate(-.9,5.15,0);
  const cv=document.createElement('canvas');cv.width=64;cv.height=128;const q=cv.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,64,128);q.fillStyle='#d8342c';for(let k=0;k<4;k++){q.beginPath();q.moveTo(0,k*36-10);q.lineTo(32,k*36+12);q.lineTo(64,k*36-10);q.lineTo(64,k*36+6);q.lineTo(32,k*36+28);q.lineTo(0,k*36+6);q.fill()}
  const at=new THREE.CanvasTexture(cv);at.colorSpace=THREE.SRGBColorSpace;const sh=new THREE.Shape();sh.moveTo(-.18,0);sh.lineTo(.18,0);sh.lineTo(.18,-.7);sh.lineTo(0,-.95);sh.lineTo(-.18,-.7);sh.closePath();const sgm=new THREE.ShapeGeometry(sh);
  {const uv=sgm.attributes.uv,ps=sgm.attributes.position;for(let k=0;k<uv.count;k++)uv.setXY(k,(ps.getX(k)+.18)/.36,1+ps.getY(k)/.95)}sgm.translate(-1.75,5.1,0);
  const pm=new THREE.InstancedMesh(pg,std({color:'#b8bcc2',metalness:.6,roughness:.4}),list.length),am=new THREE.InstancedMesh(ag,std({color:'#b8bcc2',metalness:.6,roughness:.4}),list.length),sm=new THREE.InstancedMesh(sgm,new THREE.MeshStandardMaterial({map:at,side:THREE.DoubleSide,roughness:.6}),list.length);
  const m4=new THREE.Matrix4(),qq=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1),p=new THREE.Vector3();list.forEach((v,k)=>{qq.setFromEuler(new THREE.Euler(0,v[3],0));p.set(v[0],v[1],v[2]);m4.compose(p,qq,one);pm.setMatrixAt(k,m4);am.setMatrixAt(k,m4);sm.setMatrixAt(k,m4);G.addCol({x:v[0],z:v[2],r:.15})});
  pm.castShadow=true;scene.add(pm,am,sm)}
{// 釣り場の看板
  const L=G.P_LAKE,q=roadQ(L.x,L.z);const rp=G.roadAt(.5,1,0);const dx=rp.x-L.x,dz=rp.z-L.z,d=Math.hypot(dx,dz);const x=L.x+dx/d*(L.r+5),z=L.z+dz/d*(L.r+5);
  const g=G.grp(x,z,Math.atan2(dx,dz));G.cyl(.06,.06,1.6,MAT.woodD,0,.8,0,g,6);const b=G.board(G.textTex(['釣り場','そらいろの池'],{w:384,h:192,bg:'#5b3a1e',sizes:[64,40]}),1.4,.7);b.position.set(0,1.5,.07);g.add(b)}

/* ================= traffic ================= */
const NPC=[];
{const glassM=std({color:'#1c2630',roughness:.1,metalness:.5});const tire=std({color:'#1b1b1b',roughness:.9});
  const mk=(col,truck)=>{const g=new THREE.Group();const pm=new THREE.MeshPhysicalMaterial({color:col,metalness:.3,roughness:.35,clearcoat:.9,clearcoatRoughness:.1});
    const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
    if(truck){add(RB(1.46,.42,3.3,.06),pm,0,.6,0);add(RB(1.44,.95,1.15,.14),pm,0,1.2,1.02);add(RB(1.3,.42,.06,.02),glassM,0,1.38,1.58);add(new THREE.BoxGeometry(1.46,.32,.06),pm,0,.95,-1.62);for(const s of[-1,1])add(new THREE.BoxGeometry(.06,.32,2.1),pm,s*.7,.95,-.6);add(new THREE.BoxGeometry(1.1,.5,1.2),std({map:G.tex('wood_planks',1,1),roughness:.8}),0,1.05,-.7)}
    else{add(RB(1.7,.6,4.1,.2),pm,0,.68,0);add(RB(1.52,.56,2.2,.24),glassM,0,1.22,-.15);add(RB(1.46,.06,1.6,.03),pm,0,1.52,-.15)}
    const hm=new THREE.MeshStandardMaterial({color:'#fffbe8',emissive:'#fff2c0',emissiveIntensity:.1}),tm=new THREE.MeshStandardMaterial({color:'#c51d1d',emissive:'#ff1a1a',emissiveIntensity:.1});const zf=truck?1.62:2.03;
    for(const s of[-1,1]){add(new THREE.BoxGeometry(.3,.14,.06),hm,s*.55,.72,zf);add(new THREE.BoxGeometry(.3,.12,.06),tm,s*.55,.74,-zf-(truck?.04:0))}
    const wh=[];for(const[x,z]of[[.72,1.2],[-.72,1.2],[.72,-1.2],[-.72,-1.2]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.2,16),tire);w.rotation.z=Math.PI/2;const pv=new THREE.Group();pv.position.set(x,.3,z);pv.add(w);g.add(pv);wh.push(pv)}
    scene.add(g);return{g,wh,hm,tm}};
  const defs=[['#c8463d',0,.18,1],['#f1f1f1',1,.42,1],['#3d6fa8',0,.66,-1],['#e8c44d',0,.3,-1],['#7fae7a',1,.84,-1],['#2b2f36',0,.92,1]];
  const total=G.RL[RN];for(const[col,tr,f,dir] of defs){const o=mk(col,tr);NPC.push({...o,s:f*total,dir,v:11,tv:10+rnd()*4,hw:.86,hd:tr?1.7:2.05,col:{x:0,z:0,hw:.9,hd:tr?1.75:2.1,rot:0},honk:0,stuck:0,x:0,z:0,yaw:0});G.dyn.push(NPC[NPC.length-1].col)}}
function sample(s){const total=G.RL[RN];s=((s%total)+total)%total;const f=s/total*RN,i=Math.floor(f)%RN,t=f-Math.floor(f),A=RP[i],B=RP[(i+1)%RN];return{x:lerp(A.x,B.x,t),z:lerp(A.z,B.z,t),h:lerp(A.h,B.h,t),tx:lerp(A.tx,B.tx,t),tz:lerp(A.tz,B.tz,t)}}
// 実データの車がそろったら、対向車の見た目を差し替える（車種と色は NPC ごとに決める）
let realTraffic=false;const TMODEL=[['sedan','tr_sedan_red.jpg'],['van'],['sedan','tr_sedan_silver.jpg'],['truck'],['sedan','tr_sedan_navy.jpg'],['bus']];
function swapTraffic(){const CARS=G.CARS;if(realTraffic||!CARS||!CARS.C.traffic)return;realTraffic=true;
  NPC.forEach((n,i)=>{const[key,tf]=TMODEL[i%TMODEL.length],R=CARS.traffic(key,tf);if(!R)return;for(const c of[...n.g.children])n.g.remove(c);n.g.add(R.g);n.wh=R.wh.map(w=>w.pv);n.wr=R.wh.map(w=>w.r);n.opt=R.opt;
    const L=R.size[2],Wd=R.size[0];n.hd=L/2;n.hw=Wd/2;n.col.hd=L/2+.05;n.col.hw=Wd/2+.02;if(key==='bus')n.tv=Math.min(n.tv,10)})}
function trafficUpdate(dt){if(dt<=0)return;const total=G.RL[RN];swapTraffic();
  const px=G.mode==='drive'?CAR.x:W.x,pz=G.mode==='drive'?CAR.z:W.z;
  for(const n of NPC){let tv=n.tv;
    const[lx,lz]=toLocal(px-n.x,pz-n.z,n.yaw);if(lz>0&&lz<26&&Math.abs(lx)<2.3)tv=lz<9?0:Math.min(tv,(lz-9)*.7);
    for(const m of NPC){if(m===n||m.dir!==n.dir)continue;let gap=((m.s-n.s)*n.dir%total+total)%total;if(gap<24)tv=Math.min(tv,gap<10?0:m.v*.9)}
    n.v+=clamp(tv-n.v,-9*dt,3*dt);if(n.v<.3&&tv===0){n.stuck+=dt;if(n.stuck>3&&n.honk<=0){n.honk=7;const d=Math.hypot(px-n.x,pz-n.z);if(d<40){tone(392,0,.35,'square',.05);tone(494,0,.35,'square',.05)}}}else n.stuck=0;n.honk-=dt;
    n.s+=n.v*n.dir*dt;const p=sample(n.s),p2=sample(n.s+n.dir*2.4);const yaw=Math.atan2(p.tx,p.tz)+(n.dir<0?Math.PI:0);const[ox,oz]=toWorld(1.85,0,yaw);
    n.x=p.x+ox;n.z=p.z+oz;n.yaw=yaw;n.g.position.set(n.x,p.h,n.z);n.g.rotation.set(-Math.atan2(p2.h-p.h,2.4),yaw,0,'YXZ');
    n.col.x=n.x;n.col.z=n.z;n.col.rot=yaw;n.wh.forEach((w,k)=>{w.rotation.x+=n.v*dt/((n.wr&&n.wr[k])||.3)});
    if(n.opt)n.opt.emissiveIntensity=env.lights?1.6:(tv<n.v-.5?1.2:.05);else{n.hm.emissiveIntensity=env.lights?5:.1;n.tm.emissiveIntensity=tv<n.v-.5?4:(env.lights?1.2:.1)}}}

/* ================= wildlife ================= */
const ANIM=[];
{const fur=std({color:'#9b6f45',roughness:1}),furD=std({color:'#6e4c30',roughness:1}),wht=std({color:'#f1ece2',roughness:1}),fox=std({color:'#d9822b',roughness:1}),blk=std({color:'#1d1a18',roughness:1});
  const mk=(type)=>{const g=new THREE.Group(),b=new THREE.Group();g.add(b);const A=(geo,m,x,y,z,par=b)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};const legs=[];
    if(type==='deer'){A(RB(.42,.5,1.15,.18),fur,0,1.0,0);A(RB(.3,.3,.12,.05),wht,0,1.05,-.56);const nk=new THREE.Group();nk.position.set(0,1.15,.5);b.add(nk);A(RB(.2,.6,.22,.08),fur,0,.25,.08,nk).rotation.x=.5;const hd=new THREE.Group();hd.position.set(0,.55,.26);nk.add(hd);A(RB(.2,.2,.38,.07),fur,0,0,.1,hd);A(RB(.1,.08,.1,.03),blk,0,-.03,.3,hd);
      for(const s of[-1,1]){A(RB(.05,.16,.1,.02),furD,s*.12,.16,-.02,hd).rotation.z=-s*.5;if(rnd()<.5){const an=A(new THREE.CylinderGeometry(.012,.02,.45,5),wht,s*.08,.32,-.02,hd);an.rotation.z=-s*.35;A(new THREE.CylinderGeometry(.01,.014,.2,5),wht,s*.17,.42,.05,hd).rotation.x=.9}}
      for(const[x,z]of[[.13,.42],[-.13,.42],[.13,-.42],[-.13,-.42]]){const l=new THREE.Group();l.position.set(x,.8,z);b.add(l);A(new THREE.CylinderGeometry(.055,.035,.8,6),furD,0,-.4,0,l);legs.push(l)}return{g,b,legs,nk,sp:7.5,r:16}}
    A(RB(.2,.22,.55,.09),fox,0,.36,0);const hd=new THREE.Group();hd.position.set(0,.46,.3);b.add(hd);A(RB(.2,.18,.2,.07),fox,0,0,.04,hd);A(RB(.09,.08,.14,.03),wht,0,-.04,.18,hd);for(const s of[-1,1])A(new THREE.ConeGeometry(.05,.12,4),blk,s*.07,.14,.02,hd);
    const tl=A(RB(.14,.14,.45,.06),fox,0,.38,-.48);tl.rotation.x=-.4;A(RB(.12,.12,.14,.05),wht,0,.3,-.7);
    for(const[x,z]of[[.07,.2],[-.07,.2],[.07,-.2],[-.07,-.2]]){const l=new THREE.Group();l.position.set(x,.28,z);b.add(l);A(new THREE.CylinderGeometry(.03,.025,.28,5),blk,0,-.14,0,l);legs.push(l)}return{g,b,legs,nk:hd,sp:6,r:11}};
  let n=0,tries=0;while(n<9&&tries++<400){const x=(rnd()-.5)*820,z=(rnd()-.5)*820;if(roadQ(x,z).d<25)continue;let bad=false;for(const p of POI)if(Math.hypot(x-p.x,z-p.z)<p.r+15)bad=true;if(bad)continue;
    const base=mk(n<6?'deer':'fox');const herd=n<6&&n%2===1?ANIM[n-1]:null;const a={...base,x:herd?herd.x+4:x,z:herd?herd.z+3:z,hx:x,hz:z,yaw:rnd()*6,v:0,st:'idle',t:rnd()*4,tx:x,tz:z,ph:0,deer:n<6};scene.add(a.g);ANIM.push(a);n++}}
function animalUpdate(dt){if(dt<=0)return;const px=G.mode==='drive'?CAR.x:W.x,pz=G.mode==='drive'?CAR.z:W.z,danger=G.mode==='drive'?1.5:1;
  for(const a of ANIM){const d=Math.hypot(px-a.x,pz-a.z);if(d>260){a.g.visible=false;continue}a.g.visible=true;a.t-=dt;
    if(d<a.r*danger&&a.st!=='flee'){a.st='flee';a.t=3+rnd()*2;const ang=Math.atan2(a.x-px,a.z-pz)+(rnd()-.5)*.8;a.tx=a.x+Math.sin(ang)*60;a.tz=a.z+Math.cos(ang)*60}
    else if(a.t<0){if(a.st==='idle'){a.st='walk';a.t=4+rnd()*6;const ang=rnd()*6.28,r=10+rnd()*30;a.tx=a.hx+Math.sin(ang)*r;a.tz=a.hz+Math.cos(ang)*r}else{a.st='idle';a.t=3+rnd()*8;a.graze=rnd()<.6}}
    const tv=a.st==='flee'?a.sp:a.st==='walk'?1.1:0;a.v+=clamp(tv-a.v,-6*dt,8*dt);
    if(a.v>.05){let dy=Math.atan2(a.tx-a.x,a.tz-a.z)-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.yaw+=clamp(dy,-3*dt,3*dt);const nx=a.x+Math.sin(a.yaw)*a.v*dt,nz=a.z+Math.cos(a.yaw)*a.v*dt;
      if(roadQ(nx,nz).d<7&&a.st!=='flee'){a.st='idle';a.t=2}else if(Math.abs(nx)<480&&Math.abs(nz)<480){a.x=nx;a.z=nz}if(Math.hypot(a.tx-a.x,a.tz-a.z)<2){a.st='idle';a.t=3+rnd()*6}}
    a.ph+=a.v*dt*(a.deer?3.2:7);const run=a.st==='flee',am=clamp(a.v/(run?4:1.4),0,1)*(run?.75:.45);
    a.legs[0].rotation.x=Math.sin(a.ph)*am;a.legs[1].rotation.x=Math.sin(a.ph+(run?.5:Math.PI))*am;a.legs[2].rotation.x=Math.sin(a.ph+(run?Math.PI:Math.PI))*am;a.legs[3].rotation.x=Math.sin(a.ph+(run?Math.PI+.5:0))*am;
    a.b.position.y=run?Math.abs(Math.sin(a.ph))*.18:0;a.b.rotation.x=run?Math.cos(a.ph)*.07:0;
    const look=a.st==='idle'&&a.graze&&a.deer?1.25:a.st==='idle'&&d<40?-.15:0;a.nk.rotation.x+=(look-a.nk.rotation.x)*Math.min(1,dt*3);
    a.g.position.set(a.x,terrH(a.x,a.z),a.z);a.g.rotation.y=a.yaw}}
// birds circling the lake
const BIRDS=[];{const bm=new THREE.MeshBasicMaterial({color:'#20242c',side:THREE.DoubleSide});const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.12,0,0,.12,.7,0,0],3));
  for(let i=0;i<9;i++){const g=new THREE.Group();const l=new THREE.Mesh(wg,bm),r=new THREE.Mesh(wg,bm);r.scale.x=-1;g.add(l,r);scene.add(g);BIRDS.push({g,l,r,a:rnd()*6.28,rad:40+rnd()*70,h:35+rnd()*30,sp:.12+rnd()*.08,cx:i<5?G.P_LAKE.x:G.P_TREE.x,cz:i<5?G.P_LAKE.z:G.P_TREE.z,ph:rnd()*6})}}
function birdUpdate(dt,t){for(const b of BIRDS){b.a+=b.sp*dt;const x=b.cx+Math.cos(b.a)*b.rad,z=b.cz+Math.sin(b.a)*b.rad;b.g.position.set(x,terrH(b.cx,b.cz)+b.h+Math.sin(t*.4+b.ph)*4,z);b.g.rotation.y=-b.a;const f=Math.sin(t*7+b.ph)*.6;b.l.rotation.z=f;b.r.rotation.z=-f;b.g.visible=env.night<.5}}

/* ================= HUD: status & quests ================= */
const bar=(v,c)=>`<div class="b"><i style="width:${clamp(v,0,100)}%;background:${v<20?'#ff5a4d':c}"></i></div>`;
const TITLES=['旅のはじまり','ドライブ好き','丘の案内人','車中泊の達人','丘のまちマスター'];
const lv=()=>1+Math.floor(Math.sqrt(S.xp/120));
let previousStats;
function statDraw(){const g=(ic,tt,v,c)=>`<span class="g n" title="${tt}">${ic}<em style="color:${v<20?'#ff7a6b':'inherit'}">${Math.round(clamp(v,0,100))}</em></span>`;   // グラフではなく数字で
  const stats=`<div class="row"><b>¥${S.money.toLocaleString()}</b><span class="lv" title="${TITLES[Math.min(lv()-1,4)]}">Lv.${lv()}</span>${g('⛽','燃料',S.fuel,'#ffb347')}${g('🍙','満腹',S.food,'#8fd17f')}${g('⚡','元気',S.energy,'#6ec3ff')}</div>`;
  if(stats!==previousStats){xStat.innerHTML=stats;previousStats=stats}}
const Q=[
  {id:'go',t:'車に乗って走り出そう',g:()=>S.dist>60||!!S.firstArr,r:[50,300]},
  {id:'st3',t:'名所のスタンプを3つ集める',p:()=>[SV.stamps.length,3],r:[100,800]},
  {id:'soft',t:'道の駅でソフトクリームを食べる',g:()=>S.soft>0,r:[60,300]},
  {id:'photo',t:'展望台で写真を撮る',g:()=>S.spots.includes('obs'),r:[80,500]},
  {id:'fish',t:'そらいろの池で魚を釣る',g:()=>S.fishN>0,r:[100,600]},
  {id:'fire',t:'キャンプ場で焚き火にあたる',g:()=>S.fire>0,r:[60,300]},
  {id:'sleep',t:'車中泊をして朝を迎える',g:()=>S.slept>0,r:[120,1000]},
  {id:'sunrise',t:'晴れの予報の日に、丘で朝焼けを見る',g:()=>(S.sunrise||0)>0,r:[150,800]},
  {id:'nights4',t:'4つのちがう場所で車中泊する',p:()=>[(S.nights||[]).length,4],r:[250,1500]},
  {id:'lap',t:'丘の道をぐるっと1周する',g:()=>S.lap>0,r:[150,1000]},
  {id:'ph5',t:'5か所の名所で写真を撮る',p:()=>[S.spots.length,5],r:[200,1500]},
  {id:'all',t:'スタンプを全部集める',p:()=>[SV.stamps.length,POI.length],r:[300,3000]}];
function qDraw(){const act=Q.filter(q=>!S.q[q.id]).slice(0,4),ln=q=>{const pr=q.p&&q.p();return`◻ ${q.t}${pr?` <small>${Math.min(pr[0],pr[1])}/${pr[1]}</small>`:''}`};
  const ng=((S.slot||0)>=2)?`<div class="q1 ng">🌙 今夜の寝場所を決めよう（あす ${WXI[S.wxTom&&S.wxTomDay===S.day?S.wxTom:forecast()]}）</div>`:'';if(ng){xQ.innerHTML=ng+`<div class="more">${act.map(q=>`<div>${ln(q)}</div>`).join('')}</div>`;return}
  xQ.innerHTML=act.length?`<div class="q1">${ln(act[0])}<span class="tg">▾</span></div><div class="more">${act.slice(1).map(q=>`<div>${ln(q)}</div>`).join('')}</div>`:'<div class="q1">しおりは すべて達成！</div>'}
let bT=0;const bQ=[];
function banner(t,s){bQ.push([t,s])}
function addXp(n){const b=lv();S.xp+=n;if(lv()>b){banner('旅レベル '+lv(),TITLES[Math.min(lv()-1,4)]+' になりました');sfx.jingle()}}
function qCheck(){for(const q of Q){if(S.q[q.id])continue;const p=q.p&&q.p();if(q.g?q.g():p[0]>=p[1]){S.q[q.id]=1;const rw=Math.max(50,Math.round(q.r[1]*.3/50)*50);S.money+=rw;addXp(q.r[0]);banner('しおり達成！',q.t+'　＋¥'+rw);   // お金はきびしめ：しおりの賞金はひかえめにして、寝場所や配達でかせぐ
    sfx.jingle();G.save()}}
  if(!S.ended&&Q.every(q=>S.q[q.id])){S.ended=true;setTimeout(()=>menu({title:'🎉 旅の達成、おめでとう！',ds:`丘のまちの「旅のしおり」をすべて達成しました。\n\n旅した日数：${S.day}日\n走った距離：${(S.dist/1000).toFixed(1)} km\n撮った写真：${S.spots.length}か所\n釣った魚：${S.fishN}匹\nぶつけた回数：${S.hits}回\n\nこのあとも、朝焼けや星空の丘を自由にドライブできます。`,items:[{t:'旅をつづける',fn:closeMenu}]}),4200)}
  qDraw()}

/* ================= menus ================= */
let menuOpen=false,menuClose=null;
function menu({title,ds,items,html,onClose,noClose}){const bx=xM.firstChild;bx.innerHTML=`<h3>${title}</h3>${ds?`<div class="ds">${ds}</div>`:''}${html||''}`;
  for(const it of items||[]){const b=document.createElement('button');b.className='it';b.innerHTML=`<span>${it.t}</span>${it.sub?`<small>${it.sub}</small>`:''}`;b.disabled=!!it.off;b.onclick=()=>{sfx.ui();it.fn()};bx.appendChild(b)}
  if(!noClose&&!(items||[]).some(i=>i.fn===closeMenu)){const b=document.createElement('button');b.className='it';b.innerHTML='<span>とじる</span>';b.onclick=()=>{sfx.ui();closeMenu()};bx.appendChild(b)}
  xM.style.display='flex';menuOpen=true;G.lock=true;menuClose=onClose||null;for(const k in K)K[k]=false}
function closeMenu(){xM.style.display='none';menuOpen=false;G.lock=!!fishing;G.paused=false;const f=menuClose;menuClose=null;f&&f()}
const pay=(n)=>{if(S.money<n){sfx.ng();G.toast('お金が足りません…');return false}S.money-=n;sfx.coin();return true};
function shop(){const it=(t,price,sub,fn)=>({t:`${t}　¥${price}`,sub,fn:()=>{if(pay(price)){fn();statDraw();qCheck();shop()}}});
  menu({title:'道の駅 丘のまち・売店',ds:`いらっしゃいませ！　所持金 ¥${S.money.toLocaleString()}`,items:[
    it('ソフトクリーム',400,'満腹+15 元気+12',()=>{S.food=Math.min(100,S.food+15);S.energy=Math.min(100,S.energy+12);S.soft++;sfx.eat();G.toast('濃厚なミルクの味… しあわせ！')}),
    it('じゃがバター',500,'満腹+35',()=>{S.food=Math.min(100,S.food+35);sfx.eat();G.toast('ほくほくで、あつあつ！')}),
    it('丘のまち弁当',850,'満腹+65 元気+5',()=>{S.food=Math.min(100,S.food+65);S.energy=Math.min(100,S.energy+5);sfx.eat();G.toast('地元野菜たっぷりのお弁当！')}),
    it('ホットコーヒー',300,'元気+22',()=>{S.energy=Math.min(100,S.energy+22);sfx.gulp();G.toast('目がさえてきた')}),
    it('食材セット',400,'車内のキッチンで料理できます',()=>{S.ingr=(S.ingr||0)+1;G.toast('食材を買いました（車内のキッチンで料理できます）')}),
    (()=>{const bag=fishSync(),sum=bag.reduce((a,x)=>a+x.v,0);return{t:`釣った魚を売る（${bag.length}匹）`,sub:bag.length?`ぜんぶで ¥${sum}（${bag.map(x=>x.n+' '+x.cm+'cm').slice(0,3).join('・')}${bag.length>3?'…':''}）`:'大きい魚ほど高く売れます',off:bag.length<1,fn:()=>{S.money+=sum;S.fish=0;S.fishBag=[];sfx.coin();G.toast(`🐟 魚を売った（＋¥${sum}）`);statDraw();shop()}}})()]})}
function vend(){if(pay(150)){S.energy=Math.min(100,S.energy+8);S.food=Math.min(100,S.food+3);sfx.door();setTimeout(sfx.gulp,500);G.toast('ガコン！ つめたい飲みものを買った（元気+8）');statDraw()}}
function refuel(){const need=100-S.fuel,cost=Math.round(need*22);if(need<3){G.toast('燃料は満タンです');return}
  menu({title:'給油所',ds:`燃料 ${Math.round(S.fuel)}%　→　満タンまで ¥${cost.toLocaleString()}\n所持金 ¥${S.money.toLocaleString()}`,items:[{t:'満タンにする',sub:'¥'+cost,off:S.money<cost,fn:()=>{S.money-=cost;S.fuel=100;sfx.coin();G.toast('満タンになりました！');statDraw();closeMenu()}},
    {t:'¥1,000 分だけ入れる',off:S.money<1000||need<10,fn:()=>{S.money-=1000;S.fuel=Math.min(100,S.fuel+1000/22);sfx.coin();statDraw();closeMenu()}}]})}
function campfire(){menu({title:'焚き火',ds:'ぱちぱちと薪がはぜる音。火を見ていると心が落ち着きます。',items:[
  {t:'火にあたって休む（1手）',sub:'元気+15',fn:()=>{if(!useSlot('焚き火'))return;S.energy=Math.min(100,S.energy+15);S.fire++;G.toast('あたたかい… ほっとひと息');statDraw();qCheck();closeMenu()}},
  {t:`釣った魚を焼いて食べる（${S.fish}匹・1手）`,sub:'満腹+45',off:S.fish<1,fn:()=>{if(!useSlot('焚き火ごはん'))return;S.fish--;S.food=Math.min(100,S.food+45);S.fire++;sfx.eat();G.toast('皮はパリッ、身はふっくら。最高！');statDraw();qCheck();closeMenu()}}]})}
/* ===== 釣り：投げる（ちょうどよい力で）→ 待つ（ウキが沈んだ瞬間にあわせる）→ 巻く（糸の張りを見ながら） ===== */
let fishing=null,fishHold=false,fishCnt=0,fishCast=0;
// 池の魚：[名前, 最小cm, 最大cm, 出やすさ, 引きの強さ, 1cmあたりの値段, 条件]
const FISHES=[{n:'ウグイ',a:14,b:30,w:30,str:.35,pr:5,col:'#9aa6a0'},{n:'フナ',a:16,b:34,w:24,str:.45,pr:6,col:'#8a7d52'},{n:'ヤマメ',a:16,b:30,w:11,str:.5,pr:14,col:'#a7b6c4',tw:1},
  {n:'ニジマス',a:24,b:56,w:15,str:.65,pr:12,col:'#b89ca8'},{n:'イワナ',a:20,b:42,w:8,str:.6,pr:15,col:'#7d8a6e',tw:1},{n:'アメマス',a:34,b:66,w:4.5,str:.82,pr:16,col:'#8c99a3',far:1},{n:'幻のイトウ',a:62,b:112,w:1.1,str:1,pr:28,col:'#a5674e',far:1,fog:1}];
const FIX=FISHES.reduce((o,f)=>(o[f.n]=f,o),{});
function fishPick(dist){const tw=(S.slot===0||S.slot===2)?1:0,fog=WX.type==='fog';let sum=0;const ws=FISHES.map(f=>{let w=f.w;if(f.tw&&tw)w*=2.2;if(f.far)w*=.3+dist*2.6;if(f.fog&&fog)w*=3;if(!f.far&&dist>.75)w*=.8;sum+=w;return w});
  let r=rnd()*sum,f=FISHES[0];for(let i=0;i<ws.length;i++){if(r<ws[i]){f=FISHES[i];break}r-=ws[i]}const cm=Math.round(f.a+(f.b-f.a)*Math.pow(rnd(),1.5-dist*.7));return{f,cm}}
function fishSync(){const b=S.fishBag||(S.fishBag=[]);while(b.length>S.fish){let k=0;for(let i=1;i<b.length;i++)if(b[i].v<b[k].v)k=i;b.splice(k,1)}while(b.length<S.fish)b.push({n:'ウグイ',cm:20,v:100});return b}
/* ===== 魚の絵：種類ごとの体形・色・模様を、横から見た姿で描く（3Dの魚と、旅日記の記念写真に使う） ===== */
const FSTY={
  'ウグイ':{h:.21,wd:.42,back:'#3a443d',side:'#aab5b1',belly:'#f1eee6',fin:'#8f8574',band:'rgba(214,108,58,.42)',scl:.18},
  'フナ':{h:.36,wd:.3,back:'#463f22',side:'#b0975a',belly:'#e6d9ac',fin:'#655b38',scl:.34,longD:1},
  'ヤマメ':{h:.23,wd:.42,back:'#56614a',side:'#c6cabe',belly:'#f4f1ea',fin:'#a29780',sal:1,parr:1,dots:38,pinkB:.2,scl:.1},
  'ニジマス':{h:.25,wd:.44,back:'#46573f',side:'#c2c7bb',belly:'#f3efe8',fin:'#8a8970',sal:1,dots:130,finDots:1,pinkB:.6,scl:.1},
  'イワナ':{h:.21,wd:.44,back:'#3b4333',side:'#878b70',belly:'#ead3ad',fin:'#776e55',sal:1,white:80,orange:16,edge:1,scl:.06},
  'アメマス':{h:.21,wd:.44,back:'#33404a',side:'#97a3a8',belly:'#f1f0ec',fin:'#69727a',sal:1,white:46,wR:1.8,edge:1,scl:.08},
  '幻のイトウ':{h:.19,wd:.46,back:'#47432f',side:'#988a68',belly:'#e8dfcc',fin:'#8a5840',sal:1,dots:110,red:1,big:1,scl:.08}};
function srnd(s){let x=7;for(const c of String(s))x=(x*31+c.charCodeAt(0))>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}}
function fShape(t){if(t<0)return .27;if(t<.6)return .27+.73*Math.pow(Math.sin(t/.6*Math.PI/2),1.2);const u=(t-.6)/.4;return Math.sqrt(Math.max(0,1-Math.pow(u,2.3)))}
// t：0＝尾びれのつけ根〜1＝口先。返り値：[背中までの高さ, 腹までの高さ]（体長を1とした単位）
function fProf(n,t){const s=FSTY[n]||FSTY['ウグイ'],k=s.h*fShape(t),bb=t>.25&&t<.75?1+.1*Math.sin((t-.25)/.5*Math.PI):1;return[k*(s.longD?.6:.53),k*.47*bb]}
function paintFish(g,n,ox,oy,s){const st=FSTY[n]||FSTY['ウグイ'],R=srnd(n),X=t=>ox+(t+.2)*s,Ty=t=>fProf(n,t)[0],By=t=>fProf(n,t)[1],P=(t,y)=>[X(t),oy-y*s],h=st.h;
  const path=pts=>{g.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath()};
  const fin=(pts,col,a,deco,rays=true)=>{g.save();g.globalAlpha=a;g.fillStyle=col;path(pts);g.fill();g.clip();
    const tg=g.createLinearGradient(...P(pts[0][0],pts[0][1]),...P(pts[1][0],pts[1][1]));tg.addColorStop(0,'rgba(0,0,0,.12)');tg.addColorStop(1,'rgba(255,255,255,.12)');g.fillStyle=tg;g.fill();
    if(rays){const b0=pts[0],b1=pts[pts.length-1],bx=(b0[0]+b1[0])/2,by=(b0[1]+b1[1])/2;g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=Math.max(.6,s*.0022);
      const segs=[];let L=0;for(let i=0;i<pts.length-1;i++){const d=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);segs.push(d);L+=d}
      for(let k=1;k<16;k++){let r=k/16*L,i=0;while(i<segs.length-1&&r>segs[i]){r-=segs[i];i++}const u=r/segs[i],ex=lerp(pts[i][0],pts[i+1][0],u),ey=lerp(pts[i][1],pts[i+1][1],u);
        const a0=P(lerp(bx,ex,.05),lerp(by,ey,.05)),a1=P(ex,ey);g.beginPath();g.moveTo(...a0);g.lineTo(...a1);g.stroke()}}
    if(deco)deco();g.restore()};
  const dots=(n_,x0,x1,y0,y1,r0,col)=>{g.fillStyle=col;for(let i=0;i<n_;i++){const t=lerp(x0,x1,R()),y=lerp(y0,y1,R()),q=P(t,y);g.beginPath();g.arc(q[0],q[1],s*r0*(.6+.8*R()),0,7);g.fill()}};
  const pT=Ty(0),pB=By(0),tH=h*.62,fork=st.sal?.05:.08;
  const finDots=()=>{if(st.finDots)dots(30,-.22,.7,-.2,.3,.0035,'rgba(18,18,14,.75)')};
  // 尾びれ・背びれ・あぶらびれ・しりびれ・はらびれ（体のうしろに描く）
  fin([[.03,pT*.85],[-.2,tH],[-.215,tH*.72],[-.2+fork,0],[-.215,-tH*.72],[-.2,-tH],[.03,-pB*.85]],st.fin,.92,finDots);
  if(st.longD)fin([[.64,Ty(.64)-.01],[.6,Ty(.6)+h*.36],[.4,Ty(.4)+h*.22],[.3,Ty(.3)+h*.12],[.28,Ty(.28)-.01]],st.fin,.9);
  else fin([[.62,Ty(.62)-.01],[.585,Ty(.585)+h*.46],[.5,Ty(.5)+h*.2],[.46,Ty(.46)+h*.1],[.455,Ty(.455)-.01]],st.fin,.92,finDots);
  if(st.sal)fin([[.21,Ty(.21)-.005],[.195,Ty(.2)+h*.15],[.155,Ty(.155)+h*.12],[.145,Ty(.145)-.005]],st.back,.95,null,false);
  const edge=a=>()=>{if(st.edge){g.strokeStyle='rgba(250,246,236,.95)';g.lineWidth=s*.006;g.beginPath();g.moveTo(...P(a[0][0],a[0][1]));g.lineTo(...P(a[1][0],a[1][1]));g.stroke()}};
  const an=[[.34,-By(.34)+.01],[.315,-By(.315)-h*.34],[.24,-By(.24)-h*.14],[.2,-By(.2)-h*.06],[.19,-By(.19)+.01]];fin(an,st.fin,.9,edge(an));
  const pv=[[.52,-By(.52)+.01],[.49,-By(.49)-h*.34],[.44,-By(.44)-h*.2],[.43,-By(.43)+.01]];fin(pv,st.fin,.9,edge(pv));
  // 体
  const yT=oy-Ty(.55)*s,yB=oy+By(.55)*s;const body=()=>{g.beginPath();g.moveTo(...P(0,Ty(0)));for(let i=1;i<=80;i++){const t=i/80;g.lineTo(...P(t,Ty(t)))}for(let i=80;i>=0;i--){const t=i/80;g.lineTo(...P(t,-By(t)))}g.closePath()};
  const bg=g.createLinearGradient(0,yT,0,yB);bg.addColorStop(0,st.back);bg.addColorStop(.2,st.back);bg.addColorStop(.48,st.side);bg.addColorStop(.7,st.side);bg.addColorStop(.86,st.belly);bg.addColorStop(1,st.belly);
  g.save();body();g.fillStyle=bg;g.fill();g.clip();
  if(st.red){const rg=g.createLinearGradient(X(.7),0,X(-.05),0);rg.addColorStop(0,'rgba(190,70,46,0)');rg.addColorStop(1,'rgba(190,70,46,.55)');g.fillStyle=rg;g.fillRect(X(-.1),yT-s*.2,s*1.2,yB-yT+s*.4)}
  const ly=t=>-(Ty(t)-By(t))*.5+Ty(t)*.02;   // 側線のだいたいの高さ
  if(st.pinkB){g.save();g.globalAlpha=st.pinkB;for(let i=0;i<=40;i++){const t=.02+i/40*.8,c=P(t,ly(t)),hh=(Ty(t)+By(t))*s*.16;const pg=g.createLinearGradient(0,c[1]-hh,0,c[1]+hh);pg.addColorStop(0,'rgba(222,104,128,0)');pg.addColorStop(.5,'rgba(222,104,128,1)');pg.addColorStop(1,'rgba(222,104,128,0)');g.fillStyle=pg;g.fillRect(c[0]-s*.012,c[1]-hh,s*.026,hh*2)}g.restore()}
  if(st.band){for(let i=0;i<=40;i++){const t=.05+i/40*.72,c=P(t,-By(t)*.45),hh=By(t)*s*.16;const pg=g.createLinearGradient(0,c[1]-hh,0,c[1]+hh);pg.addColorStop(0,'rgba(214,108,58,0)');pg.addColorStop(.5,st.band);pg.addColorStop(1,'rgba(214,108,58,0)');g.fillStyle=pg;g.fillRect(c[0]-s*.012,c[1]-hh,s*.026,hh*2)}}
  if(st.parr)for(let i=0;i<9;i++){const t=.13+i*.07,c=P(t,ly(t)),ry=(Ty(t)+By(t))*s*.3;g.fillStyle='rgba(66,76,104,.42)';g.beginPath();g.ellipse(c[0],c[1],s*.017,ry,0,0,7);g.fill()}
  // うろこ
  {const sc=s*(st.longD?.026:.016);g.lineWidth=Math.max(.5,sc*.12);for(let y=yT-sc,r=0;y<yB+sc;y+=sc*.62,r++)for(let x=X(.02)+(r%2)*sc*.5;x<X(.8);x+=sc){g.strokeStyle=`rgba(0,0,0,${st.scl*.55})`;g.beginPath();g.arc(x,y,sc*.55,-1.2,1.2);g.stroke();g.strokeStyle=`rgba(255,255,255,${st.scl*.45})`;g.beginPath();g.arc(x-sc*.1,y,sc*.5,-.9,.2);g.stroke()}}
  if(st.dots){g.fillStyle='rgba(22,20,16,.82)';for(let i=0;i<st.dots;i++){const t=lerp(-.02,.86,R()),top=Ty(t),bot=ly(t)-(Ty(t)+By(t))*.12,y=lerp(top,bot,Math.pow(R(),.8)),q=P(t,y),r=s*(.0032+.0042*R())*(st.big?.8:1);g.beginPath();if(st.big&&R()<.5){g.save();g.translate(q[0],q[1]);g.rotate(R()*3);g.fillRect(-r*1.4,-r*.35,r*2.8,r*.7);g.fillRect(-r*.35,-r*1.4,r*.7,r*2.8);g.restore()}else{g.arc(q[0],q[1],r,0,7);g.fill()}}}
  if(st.white){for(let i=0;i<st.white;i++){const t=lerp(.0,.84,R()),y=lerp(Ty(t)*.9,-By(t)*.5,R()),q=P(t,y),r=s*.0052*(st.wR||1)*(.7+.6*R());g.fillStyle='rgba(246,241,226,.9)';g.beginPath();g.arc(q[0],q[1],r,0,7);g.fill()}
    for(let i=0;i<(st.orange||0);i++){const t=lerp(.08,.76,R()),y=lerp(ly(t),-By(t)*.45,R()),q=P(t,y),r=s*.0045;g.fillStyle='rgba(236,132,58,.95)';g.beginPath();g.arc(q[0],q[1],r,0,7);g.fill();g.strokeStyle='rgba(190,210,235,.5)';g.lineWidth=s*.0015;g.stroke()}}
  // 側線・光沢・頭のかげ・えらぶた
  g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=Math.max(.6,s*.002);g.setLineDash([s*.006,s*.004]);g.beginPath();for(let i=0;i<=40;i++){const t=.02+i/40*.76,q=P(t,ly(t));i?g.lineTo(...q):g.moveTo(...q)}g.stroke();g.setLineDash([]);
  {const hl=g.createLinearGradient(0,yT,0,yB);hl.addColorStop(0,'rgba(255,255,255,0)');hl.addColorStop(.33,'rgba(255,255,255,.26)');hl.addColorStop(.42,'rgba(255,255,255,0)');hl.addColorStop(.85,'rgba(0,0,0,0)');hl.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=hl;g.fillRect(X(-.1),yT-2,s*1.2,yB-yT+4)}
  {const hg=g.createLinearGradient(X(.76),0,X(1),0);hg.addColorStop(0,'rgba(0,0,0,0)');hg.addColorStop(1,'rgba(0,0,0,.16)');g.fillStyle=hg;g.fillRect(X(.76),yT-s*.2,s*.3,yB-yT+s*.4)}
  g.strokeStyle='rgba(20,18,14,.45)';g.lineWidth=s*.005;g.beginPath();g.moveTo(...P(.79,Ty(.79)*.92));g.quadraticCurveTo(...P(.75,0),...P(.8,-By(.8)*.92));g.stroke();
  g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=s*.003;g.beginPath();g.moveTo(...P(.795,Ty(.79)*.8));g.quadraticCurveTo(...P(.76,0),...P(.805,-By(.8)*.8));g.stroke();
  g.restore();
  g.strokeStyle='rgba(18,16,12,.4)';g.lineWidth=Math.max(.8,s*.003);body();g.stroke();
  // 目・口・鼻
  {const et=st.big?.9:.905,q=P(et,Ty(et)*.28),r=s*.02*(n==='フナ'?1.15:st.big?.8:1);const ig=g.createRadialGradient(q[0],q[1],r*.3,q[0],q[1],r);ig.addColorStop(0,'#d9b45a');ig.addColorStop(.8,'#8a6a2a');ig.addColorStop(1,'#3a2c14');g.fillStyle=ig;g.beginPath();g.arc(q[0],q[1],r,0,7);g.fill();
    g.fillStyle='#0b0b0d';g.beginPath();g.arc(q[0]+r*.05,q[1],r*.58,0,7);g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(q[0]-r*.22,q[1]-r*.25,r*.18,0,7);g.fill()}
  g.strokeStyle='rgba(30,22,18,.7)';g.lineWidth=s*.004;g.beginPath();g.moveTo(...P(.998,-.002));g.quadraticCurveTo(...P(.97,-By(.97)*.1),...P(st.big?.89:.945,-By(.95)*.35));g.stroke();
  g.fillStyle='rgba(20,18,14,.6)';{const q=P(.955,Ty(.955)*.45);g.beginPath();g.arc(q[0],q[1],s*.004,0,7);g.fill()}
  // 胸びれ（体の上に、半透明で）
  const pc=[[.76,-By(.76)*.25],[.64,-By(.64)*.85-h*.06],[.62,-By(.62)*.62],[.745,-By(.745)*.02]];fin(pc,st.fin,.7,edge(pc));
}
// 記念写真：メジャーをあてた板の上の魚
function catchCard(f,cm){const c=document.createElement('canvas');c.width=720;c.height=405;const g=c.getContext('2d'),R=srnd(f.n+cm);
  const bg=g.createLinearGradient(0,0,0,405);bg.addColorStop(0,'#75583b');bg.addColorStop(1,'#4c3825');g.fillStyle=bg;g.fillRect(0,0,720,405);
  for(let i=0;i<90;i++){g.globalAlpha=.08+R()*.14;g.strokeStyle=R()<.5?'#2b1d10':'#b08e66';g.lineWidth=.6+R()*2.2;const y=R()*405;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(240,y+R()*16-8,480,y+R()*16-8,720,y+R()*10-5);g.stroke()}g.globalAlpha=1;
  g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,128,720,2);g.fillRect(0,262,720,2);
  const ppc=Math.min(13,610/(cm*1.06)),len=cm*ppc,x0=(720-len)/2,s=len/1.2;
  // メジャー
  g.fillStyle='#e8cf5c';g.fillRect(x0-14,318,len+28,40);g.fillStyle='rgba(0,0,0,.15)';g.fillRect(x0-14,354,len+28,4);g.fillStyle='#1d1a12';g.font='bold 13px sans-serif';g.textAlign='center';
  for(let k=0;k<=cm;k++){const x=x0+k*ppc,L=k%10===0?16:k%5===0?11:6;g.fillRect(x-.5,318,1,L);if(k%10===0&&k)g.fillText(k,x,350)}
  // 魚のかげ、魚、ぬれた光
  const oy=205;{const sg=g.createRadialGradient(360,oy+26,10,360,oy+26,len*.55);sg.addColorStop(0,'rgba(0,0,0,.45)');sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.beginPath();g.ellipse(360,oy+26,len*.55,len*.12+20,0,0,7);g.fill()}
  paintFish(g,f.n,x0,oy,s);
  const vg=g.createRadialGradient(360,200,160,360,200,470);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');g.fillStyle=vg;g.fillRect(0,0,720,405);
  g.textAlign='left';g.fillStyle='rgba(14,16,20,.62)';g.fillRect(18,18,320,62);g.fillStyle='#fff';g.font='bold 32px sans-serif';g.fillText(`${f.n}　${cm}cm`,32,60);
  g.textAlign='right';g.font='18px sans-serif';g.fillStyle='rgba(255,255,255,.9)';g.fillText(`そらいろの池・${S.day}日目`,700,40);return c.toDataURL('image/jpeg',.86)}

/* ===== 3Dの釣り：池のほとりで竿を振ってウキを投げ、ウキが沈んだら合わせ、糸の張りを見ながら巻いて、手に取る ===== */
const FTEX={},FMESH={},FU={uT:{value:0},uA:{value:0}};
function fishTex(n){if(FTEX[n])return FTEX[n];const c=document.createElement('canvas');c.width=1024;c.height=600;paintFish(c.getContext('2d'),n,40,300,786);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return FTEX[n]=t}
function wig(m){m.userData.vtx=1;m.onBeforeCompile=sh=>{sh.uniforms.uT=FU.uT;sh.uniforms.uA=FU.uA;sh.vertexShader='uniform float uT;uniform float uA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fk=clamp((.45-position.x)/1.15,0.,1.);transformed.z+=sin(uT*9.-position.x*7.)*uA*fk*fk;')};m.customProgramCacheKey=()=>'fishwig';return m}
// 体長1.2（尾の先 -0.7 〜 口先 +0.5）の魚。+x が頭
function fishMesh(n){if(FMESH[n])return FMESH[n];const st=FSTY[n]||FSTY['ウグイ'],tex=fishTex(n),Wc=1024,Hc=600,s=786,ox=40,oy=300,U=t=>(ox+(t+.2)*s)/Wc,V=y=>1-(oy-y*s)/Hc;
  const NL=44,NR=20,pos=[],uv=[],idx=[];
  for(let i=0;i<=NL;i++){const t=i/NL,[a,b]=fProf(n,t),w=Math.max(a+b,.003)*st.wd*.5;for(let j=0;j<=NR;j++){const ph=j/NR*Math.PI*2,sy=Math.sin(ph),cz=Math.cos(ph),y=sy>0?sy*a:sy*b;pos.push(t-.5,y,cz*w*(1-.25*Math.abs(sy)));uv.push(U(t),V(y))}}
  for(let i=0;i<NL;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const g=new THREE.Group(),body=new THREE.Mesh(geo,wig(new THREE.MeshStandardMaterial({map:tex,roughness:.32,metalness:.12})));
  const fins=new THREE.Mesh(new THREE.PlaneGeometry(Wc/s,Hc/s,24,1),wig(new THREE.MeshStandardMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,roughness:.55})));fins.position.x=(Wc/2-ox)/s-.7;fins.position.y=(oy-Hc/2)/s*-1;
  body.castShadow=fins.castShadow=true;g.add(body,fins);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(Wc/s,Hc/s),new THREE.MeshBasicMaterial({map:tex,color:'#061418',transparent:true,opacity:.5,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.x=fins.position.x;
  const sg=new THREE.Group();sg.add(sh);g.visible=sg.visible=false;scene.add(g,sg);return FMESH[n]={g,sg,sh}}
// 竿・糸・ウキ・水しぶき
const FV={on:false,power:.65};
function fvInit(){if(FV.rod)return;const mGrip=std({color:'#a8814f',roughness:.85}),mRod=new THREE.MeshStandardMaterial({color:'#1b2430',roughness:.3,metalness:.35}),mGuide=new THREE.MeshStandardMaterial({color:'#c9ccd2',metalness:.8,roughness:.25});
  const rg=new THREE.Group(),segs=[];for(let i=0;i<12;i++){const r0=lerp(.013,.0025,i/12),r1=lerp(.013,.0025,(i+1)/12);const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,1,7),i<2?mGrip:mRod);m.castShadow=true;segs.push(m);rg.add(m)}
  const reel=new THREE.Group();{const sp=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,.035,16),mGuide);sp.rotation.z=Math.PI/2;reel.add(sp);const hd=new THREE.Mesh(new THREE.BoxGeometry(.006,.05,.006),mGuide);hd.position.set(.024,-.02,0);reel.add(hd);const ft=new THREE.Mesh(new THREE.BoxGeometry(.008,.04,.012),mRod);ft.position.y=.035;reel.add(ft)}rg.add(reel);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(40*3),3));const line=new THREE.Line(lg,new THREE.LineBasicMaterial({color:'#eef6f8',transparent:true,opacity:.8}));line.frustumCulled=false;
  const bob=new THREE.Group();{const top=new THREE.Mesh(new THREE.SphereGeometry(.045,14,8,0,6.29,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#ff3b1f',roughness:.35,emissive:'#ff3b1f',emissiveIntensity:0}));
    const bot=new THREE.Mesh(new THREE.SphereGeometry(.045,14,8,0,6.29,Math.PI/2,Math.PI/2),std({color:'#f2efe6',roughness:.4}));const stem=new THREE.Mesh(new THREE.CylinderGeometry(.006,.007,.2,6),new THREE.MeshStandardMaterial({color:'#ff6a1a',roughness:.4}));stem.position.y=.12;
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.009,8,6),new THREE.MeshStandardMaterial({color:'#fff3b0',emissive:'#ffe27a',emissiveIntensity:0}));tip.position.y=.225;bob.add(top,bot,stem,tip);bob.userData={top,tip}}
  const rip=[],drops=[];const rm=new THREE.RingGeometry(.86,1,40);rm.rotateX(-Math.PI/2);for(let i=0;i<10;i++){const m=new THREE.Mesh(rm,new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}));m.visible=false;rip.push({m,t:9});scene.add(m)}
  const dg=new THREE.SphereGeometry(.018,6,4);for(let i=0;i<46;i++){const m=new THREE.Mesh(dg,new THREE.MeshBasicMaterial({color:'#eaf7fb',transparent:true,opacity:.85}));m.visible=false;drops.push({m,t:9,v:new THREE.Vector3()});scene.add(m)}
  rg.visible=line.visible=bob.visible=false;scene.add(rg,line,bob);Object.assign(FV,{rod:rg,segs,reel,line,bob,rip,drops})}
function ripple(x,z,size=1,life=1.3){const r=FV.rip.find(o=>o.t>=o.life)||FV.rip[0];r.t=0;r.life=life;r.size=size;r.m.position.set(x,G.water.position.y+.015,z);r.m.visible=true}
function splash(p,n=10,pw=1){let k=0;for(const d of FV.drops){if(k>=n)break;if(d.t<1.2)continue;d.t=0;d.m.position.copy(p);d.m.position.y=G.water.position.y+.02;d.v.set((rnd()-.5)*1.6*pw,(1.2+rnd()*1.8)*pw,(rnd()-.5)*1.6*pw);d.m.visible=true;k++}ripple(p.x,p.z,.5+pw*.5)}
const fV=()=>new THREE.Vector3(),fvA=fV(),fvB=fV(),fvC=fV(),fvD=fV(),fvUp=new THREE.Vector3(0,1,0),fvQ=new THREE.Quaternion();
function fvSetup(f){fvInit();const ch=G.ch;const base=fV();ch.root.getWorldPosition(base);const L=G.P_LAKE,wy=G.water.position.y;let fwd=fV();
  if(G.boat){ch.root.getWorldDirection(fwd);fwd.y=0;fwd.normalize()}else{fwd.set(L.x-base.x,0,L.z-base.z).normalize();W.yaw=Math.atan2(fwd.x,fwd.z);W.camYaw=W.yaw;W.v=0;G.placeChar&&G.placeChar();ch.root.getWorldPosition(base)}
  const right=fV().crossVectors(fwd,fvUp).normalize();let nd=1.6;
  if(!G.boat){for(let d=.5;d<30;d+=.25){const x=base.x+fwd.x*d,z=base.z+fwd.z*d;if(groundY(x,z)<wy-.05){nd=d+.7;break}}}
  Object.assign(f,{base,fwd,right,wy,near:fV().set(base.x+fwd.x*nd,wy,base.z+fwd.z*nd),nd,p0:null,bobP:fV(),fishP:fV(),fishV:fV(),head:0,jT:2,jump:0,crank:0,nibT:0,nib:0,ripT:0,clk:0,lineOn:true,cast0:null,tro:0,rodE:.6,bend:0});
  FV.rod.visible=FV.line.visible=FV.bob.visible=true;FV.on=true;FV.camP=null;
  for(const k in FMESH){FMESH[k].g.visible=FMESH[k].sg.visible=false}}
function fvLand(f){const L=G.P_LAKE,d=f.nd+3+f.power*17;const p=fV().set(f.base.x+f.fwd.x*d,f.wy,f.base.z+f.fwd.z*d);const dx=p.x-L.x,dz=p.z-L.z,r=Math.hypot(dx,dz),mx=L.r-1.5;if(r>mx){p.x=L.x+dx/r*mx;p.z=L.z+dz/r*mx}f.p0=p;f.fishP.copy(p);f.fishP.y=f.wy-.3}
function fvStop(){FV.on=false;if(!FV.rod)return;FV.rod.visible=FV.line.visible=FV.bob.visible=false;for(const k in FMESH){FMESH[k].g.visible=FMESH[k].sg.visible=false}}
// 竿の向きと曲がり：手元から先へ、糸に引かれる向きへしなる
function rodPose(f,grip,e,bend,toward){const D=fvA.copy(f.fwd).multiplyScalar(Math.cos(e)).addScaledVector(fvUp,Math.sin(e)).addScaledVector(f.right,.07).normalize();
  const B=fvB.copy(grip).addScaledVector(D,-.32),Lr=2.5;let bd=fvC.set(0,-1,0);if(toward){bd.copy(toward).sub(B);bd.addScaledVector(D,-bd.dot(D));if(bd.lengthSq()<1e-6)bd.set(0,-1,0)}bd.normalize();
  let prev=B.clone();const pts=[prev];for(let i=1;i<=12;i++){const u=i/12;const p=fV().copy(B).addScaledVector(D,Lr*u*(1-bend*.12*u*u)).addScaledVector(bd,Lr*bend*.32*u*u);pts.push(p)}
  for(let i=0;i<12;i++){const a=pts[i],b=pts[i+1],m=FV.segs[i];m.position.copy(a).add(b).multiplyScalar(.5);const dd=fvD.copy(b).sub(a);m.scale.set(1,dd.length(),1);m.quaternion.setFromUnitVectors(fvUp,dd.normalize())}
  FV.reel.position.copy(pts[1]).addScaledVector(fvUp,-.05);FV.reel.quaternion.setFromUnitVectors(fvUp,fvD.copy(D));FV.reel.rotateY(f.crank);return pts[12]}
function setLine(a,b,sag){const ps=FV.line.geometry.attributes.position;for(let i=0;i<40;i++){const u=i/39;ps.setXYZ(i,lerp(a.x,b.x,u),lerp(a.y,b.y,u)-sag*4*u*(1-u),lerp(a.z,b.z,u))}ps.needsUpdate=true}
function armPose(f,dt){const J=G.ch&&G.ch.J;if(!J)return;const st=f.st,k=f.elapsed;let rx=-.55,rz=-.15,re=-.9,lx=-.45,lz=.14,le=-1.25;
  if(st==='cast'){const c=k/.7;if(c<.3){const u=c/.3;rx=lerp(-.55,-2.2,u);re=lerp(-.9,-1.5,u)}else if(c<.5){const u=(c-.3)/.2;rx=lerp(-2.2,-.5,u);re=lerp(-1.5,-.5,u)}else{rx=-.6;re=-.75}}
  else if(st==='reel'||st==='bite'){rx=-.7-f.tension*.35;re=-.95;const cr=f.crank;lx=-.5+.13*Math.sin(cr);lz=.18+.08*Math.cos(cr);le=-1.35+.12*Math.sin(cr)}
  if(f.tro>0){const u=sstep(0,.9,f.tro);rx=lerp(rx,-1.05,u);rz=lerp(rz,-.3,u);re=lerp(re,-.55,u);lx=lerp(lx,-1.05,u);lz=lerp(lz,.3,u);le=lerp(le,-.55,u)}
  J.shR.rotation.x=rx;J.shR.rotation.z=rz;J.elR.rotation.x=re;J.shL.rotation.x=lx;J.shL.rotation.z=lz;J.elL.rotation.x=le;
  for(const[k2,s_]of[['R',-1],['L',1]]){if(J['fg'+k2])J['fg'+k2].rotation.z=-s_*1.15;if(J['fq'+k2])J['fq'+k2].rotation.z=-s_*1.3;if(J['tb'+k2])J['tb'+k2].rotation.z=-s_*.55}
  if(J.neck)J.neck.rotation.x=f.tro>0?.05:.16}
function fvUpdate(f,dt){if(!FV.on||!G.ch)return;const ch=G.ch,J=ch.J,wy=f.wy,t=performance.now()/1000;G.lock=true;
  armPose(f,dt);ch.root.updateMatrixWorld(true);const grip=fV();J.wrR.localToWorld(grip.set(0,-.07,0));
  const night=env.night||0;FV.bob.userData.tip.material.emissiveIntensity=night*3;FV.bob.userData.top.material.emissiveIntensity=night*.25;
  // ウキ・魚の位置
  const st=f.st,k=f.elapsed;let tipTo=null,lineEnd=null,sag=.25,e=.6,bend=0;FU.uT.value=t;
  const fm=f.fish&&fishMesh(f.fish.f.n),sc=f.fish?f.fish.cm/120:.25;if(fm){fm.g.scale.setScalar(sc);fm.sg.scale.setScalar(sc)}
  let tip;
  if(st==='ready'){e=.6+.03*Math.sin(t*1.3);tip=rodPose(f,grip,e,.02,null);FV.bob.position.copy(tip).addScaledVector(fvUp,-.45);FV.bob.rotation.set(0,0,0);lineEnd=FV.bob.position;sag=0}
  else if(st==='cast'){const c=k/.7;e=c<.3?lerp(.6,1.95,c/.3):c<.5?lerp(1.95,.25,(c-.3)/.2):lerp(.25,.45,(c-.5)/.5);if(!f.p0)fvLand(f);tip=rodPose(f,grip,e,c>.3&&c<.55?.25:.05,null);
    if(c<.45){FV.bob.position.copy(tip).addScaledVector(fvUp,-.45)}else{if(!f.cast0)f.cast0=tip.clone();const u=(c-.45)/.55;FV.bob.position.lerpVectors(f.cast0,f.p0,u);FV.bob.position.y=lerp(f.cast0.y,wy,u)+Math.sin(u*Math.PI)*(2+f.power*3)}
    lineEnd=FV.bob.position;sag=.05}
  else{if(!f.p0)fvLand(f);e=st==='reel'?.8+f.tension*.4:st==='bite'?.7:.45;
    if(st==='wait'){sag=.18;if(f.nib>0)f.nib-=dt;else if(rnd()<dt*.55&&k>.8){f.nib=.22;ripple(f.p0.x,f.p0.z,.25,.8)}const dip=f.nib>0?.014*Math.sin(f.nib/.22*Math.PI):0;FV.bob.position.set(f.p0.x,wy-dip+.006*Math.sin(t*2.1),f.p0.z);FV.bob.rotation.set(.06*Math.sin(t*1.7),0,.05*Math.cos(t*1.3))}
    else if(st==='bite'){const u=Math.min(1,k*6);FV.bob.position.set(f.p0.x+f.fwd.x*k*.25,wy-.07*u+.01*Math.sin(t*25),f.p0.z+f.fwd.z*k*.25);f.ripT-=dt;if(f.ripT<=0){f.ripT=.3;ripple(FV.bob.position.x,FV.bob.position.z,.4,.9)}sag=.2}
    else if(st==='reel'){
      const pr=f.progress,el=f.elapsed,pull=(Math.sin(el*2.1)+1)/2;const tgt=fvA.lerpVectors(f.p0,f.near,pr);tgt.addScaledVector(f.right,Math.sin(el*.8+1)*1.6*(1-pr*.75)).addScaledVector(f.fwd,(pull-.5)*1.2*(1-pr));
      if(st==='reel'){const old=fvB.copy(f.fishP);f.fishP.x+=(tgt.x-f.fishP.x)*Math.min(1,dt*2.2);f.fishP.z+=(tgt.z-f.fishP.z)*Math.min(1,dt*2.2);const vx=f.fishP.x-old.x,vz=f.fishP.z-old.z;if(vx*vx+vz*vz>1e-7){const hd=Math.atan2(-vz,vx);let d=hd-f.head;d=Math.atan2(Math.sin(d),Math.cos(d));f.head+=d*Math.min(1,dt*5)}
        f.jT-=dt;if(f.jump<=0&&f.jT<=0&&pull>.85&&pr<.85&&rnd()<dt*.9){f.jump=.001;f.jT=4+rnd()*3;splash(f.fishP,12,1);sfx.splash()}
        f.ripT-=dt;if(f.ripT<=0){f.ripT=.45-f.tension*.25;ripple(f.fishP.x,f.fishP.z,.3+f.tension*.4,.9)}f.crank+=f.holding?dt*11:0;f.clk-=dt;if(f.holding&&f.clk<=0){f.clk=.075;tone(2100,0,.012,'square',.012)}}
      let fy=wy-.28+pr*.18,show=pr>.82;if(f.jump>0){f.jump+=dt;const u=f.jump/.75;fy=wy+Math.sin(u*Math.PI)*(.35+sc*1.4)-.05;show=true;if(u>=1){f.jump=0;splash(f.fishP,14,1.1);sfx.splash()}}
      if(show&&f.jump<=0)fy=wy+sc*.035;f.fishP.y=fy;
      if(fm){fm.g.visible=show;fm.g.position.copy(f.fishP);fm.g.rotation.set(0,f.head,f.jump>0?Math.cos(f.jump/.75*Math.PI)*.7:0);fm.sg.visible=!show||f.jump>0;fm.sg.position.set(f.fishP.x,wy+.012,f.fishP.z);fm.sg.rotation.y=f.head;fm.sh.material.opacity=.45+pr*.3}
      FU.uA.value=.05+f.tension*.08+(f.jump>0?.12:0);
      FV.bob.position.set(lerp(f.fishP.x,f.near.x,.12),wy+.004,lerp(f.fishP.z,f.near.z,.12));FV.bob.rotation.set(.5*f.fwd.z,0,-.5*f.fwd.x);
      tipTo=f.fishP;sag=.32*(1-f.tension);bend=.12+f.tension*.9}
    else if(st==='end'){FV.bob.position.y=wy+.004*Math.sin(t*2);sag=.4;if(fm&&!f.tro){fm.g.visible=false;fm.sg.visible=false}}
    tip=rodPose(f,grip,e,bend,tipTo||FV.bob.position);lineEnd=st==='reel'?(f.fishP.y>wy?f.fishP:FV.bob.position):FV.bob.position}
  // 釣り上げ：魚を手に取って見せる
  if(f.tro>0&&fm){f.tro+=dt;const J_=J.spine,chest=fV();J_.getWorldPosition(chest);chest.addScaledVector(f.fwd,.42).addScaledVector(fvUp,.16);const u=sstep(0,.9,f.tro);
    const from=fvA.copy(f.near);from.y=wy;fm.g.visible=true;fm.sg.visible=false;fm.g.position.lerpVectors(from,chest,u);fm.g.position.y+=Math.sin(u*Math.PI)*.5;const hd=Math.atan2(-f.right.z,f.right.x);fm.g.rotation.set(0,hd,lerp(.9,0,u));FU.uA.value=.18*Math.max(.15,1-f.tro*.25)*(1+Math.sin(t*3))*.5;
    FV.bob.position.copy(fm.g.position).addScaledVector(fvUp,-.08);lineEnd=FV.bob.position;sag=0}
  if(f.lineOn===false){FV.line.visible=false}else{FV.line.visible=true;setLine(tip,lineEnd,sag)}
  // しぶき・波紋
  for(const r of FV.rip){if(!r.m.visible)continue;r.t+=dt;const u=r.t/r.life;if(u>=1){r.m.visible=false;continue}r.m.scale.setScalar(.05+u*r.size);r.m.material.opacity=.55*(1-u)}
  for(const d of FV.drops){if(!d.m.visible)continue;d.t+=dt;d.v.y-=9.8*dt;d.m.position.addScaledVector(d.v,dt);if(d.m.position.y<wy){d.m.visible=false;d.t=9}}
}
// カメラ：肩ごしに、ウキや魚のほうを見る。釣り上げたら正面から
function fishCam(dt){const f=fishing;if(!f||!f.base)return false;const k=1-Math.exp(-dt*3),P=fvA,T=fvB;
  if(f.tro>.75){const c=fV();G.ch.J.spine.getWorldPosition(c);P.copy(c).addScaledVector(f.fwd,2.1).addScaledVector(f.right,.35).addScaledVector(fvUp,.12);T.copy(c).addScaledVector(f.fwd,.3).addScaledVector(fvUp,-.02)}
  else{const foc=f.st==='reel'?f.fishP:f.p0&&f.st!=='ready'&&f.st!=='cast'?f.p0:fvC.copy(f.base).addScaledVector(f.fwd,8);const fd=Math.hypot(foc.x-f.base.x,foc.z-f.base.z);
    P.copy(f.base).addScaledVector(f.fwd,-3.2-fd*.06).addScaledVector(f.right,1.25).addScaledVector(fvUp,2.25+fd*.05);T.copy(f.base).addScaledVector(fvUp,1.1).lerp(fvD.set(foc.x,f.wy,foc.z),.62)}
  if(!FV.camP){FV.camP=cam.position.clone();FV.camT=T.clone()}if(f.tro>.75&&!f.cut){f.cut=1;FV.camP.copy(P);FV.camT.copy(T)}FV.camP.lerp(P,k);FV.camT.lerp(T,k);const gy=groundY(FV.camP.x,FV.camP.z)+.4;if(FV.camP.y<gy)FV.camP.y=gy;
  cam.position.copy(FV.camP);cam.lookAt(FV.camT);if(Math.abs(cam.fov-50)>.1){cam.fov=lerp(cam.fov,50,.1);cam.updateProjectionMatrix()}return true}
setTimeout(()=>{const oc=G.hooks.cam;G.hooks.cam=dt=>{if(fishing&&FV.on)return fishCam(dt);return oc?oc(dt):false}},0);

// 釣りの操作パネル（画面の下）
let fHud=null;
function hudInit(){if(fHud)return;const st=document.createElement('style');st.textContent=`#fHud{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:20;width:min(440px,94vw);background:rgba(14,20,28,.84);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border-radius:16px;padding:10px 14px 8px;display:none;color:#fff;box-shadow:0 8px 30px rgba(0,0,0,.4);font-size:14px}
#fTop{display:flex;justify-content:space-between;align-items:center;font-size:13px}#fTop b{font-size:15px}
#fCount{background:#092432;color:#fff;font-size:12px;padding:3px 10px;border-radius:14px}
#fMsg{text-align:center;font-size:14px;margin:8px 0;line-height:1.5;min-height:21px}
#fPower{display:block;font-size:13px}#fPower[hidden],#fMeters[hidden]{display:none}#fPower output{float:right;color:#ffce82}
#fPower input{display:block;accent-color:#ffbf65;width:100%;height:30px;touch-action:none}
#fMeters>div{display:grid;grid-template-columns:5em 1fr 3em;align-items:center;gap:6px;line-height:24px;font-size:13px}#fMeters span{text-align:right;font-variant-numeric:tabular-nums}
#fMeters progress{width:100%;accent-color:#57dcd5}
#fRow{display:flex;gap:8px;margin-top:6px}
#fBtn{flex:1;background:#ffbf65;color:#172332;border:0;border-radius:12px;font-weight:bold;font-size:17px;min-height:50px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:pointer}
#fQuit{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:0 14px;font-size:13px;cursor:pointer}#fQuit[hidden]{display:none}
#fHint{text-align:center;font-size:11px;color:#cbd9e5;margin-top:6px}
body.fish3 #xNav,body.fish3 #xHud,body.fish3 #xP,body.fish3 #xPet,body.fish3 #joy,body.fish3 #runB,body.fish3 #hint,body.fish3 #pbB,body.fish3 #xRec{display:none!important}
@media(max-height:520px){#fHud{left:auto;right:10px;transform:none;width:min(360px,46vw);bottom:8px;padding:8px 10px}#fMsg{margin:4px 0}#fBtn{min-height:42px}}`;document.head.appendChild(st);
  fHud=document.createElement('div');fHud.id='fHud';fHud.innerHTML=`<div id="fTop"><b>🎣 そらいろの池</b><span id="fCount"></span></div><div id="fMsg" role="status"></div>
  <label id="fPower">投げる強さ（遠いほど大物のチャンス） <output>65%</output><input type="range" min="10" max="100" step="5" value="65" aria-label="投げる強さ"></label>
  <div id="fMeters" hidden><div>糸の張り <progress max="1" aria-label="糸の張り"></progress><span></span></div><div>巻き取り <progress max="1" aria-label="巻き取り"></progress><span></span></div></div>
  <div id="fRow"><button id="fBtn">投げる</button><button id="fQuit">終える</button></div><div id="fHint"></div>`;document.body.appendChild(fHud);
  const inp=fHud.querySelector('#fPower input');inp.oninput=e=>{FV.power=Number(e.target.value)/100;if(fishing)fishing.power=FV.power;fHud.querySelector('#fPower output').textContent=e.target.value+'%'};
  const b=$('#fBtn');b.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}fishHold=true;fishPress()};
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{fishHold=false};b.onclick=e=>{if(e.detail===0&&!e.pointerType){if(fishing&&fishing.st==='reel')fishHold=!fishHold;else fishPress()}};
  $('#fQuit').onclick=()=>fishStop()}
function fishStart(newSession) {
  if (newSession === true) {
    fishCnt = 0;
    fishCast = 0;
  }
  document.activeElement?.blur();
  hudInit();
  fishHold = false;
  const f = fishing = {st:'ready', power:FV.power, elapsed:0, progress:0, tension:0, holding:false};
  fvSetup(f);
  fHud.style.display='block';document.body.classList.add('fish3');
  $('#fPower').hidden=false;$('#fMeters').hidden=true;$('#fQuit').hidden=false;
  f.button = $('#fBtn');
  f.meters = Array.from($('#fMeters').querySelectorAll('progress'));
  f.button.textContent='投げる';
  $('#fCount').textContent = (fishCast+1)+'/7 投目　'+fishCnt+'/3 匹';
  $('#fHint').textContent=(TOUCH?'ボタンをタップ':'E / Space またはボタン')+'　・　ウキが沈んだら合わせる';
  fishMsg('強さを選んで投げよう。遠くほど大物のチャンス！');
}
function fishStop(){fishing=null;fishHold=false;fvStop();if(fHud)fHud.style.display='none';document.body.classList.remove('fish3');if(!menuOpen)G.lock=false}

// Ignore key repeats, including the key that opened the fishing menu.
addEventListener('keydown',event=>{
  if (!fishing || !['KeyE','Space','Escape'].includes(event.code)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat) return;
  if (event.code==='Escape') fishStop();
  else {
    fishing.key = event.code;
    fishPress();
  }
},true);
addEventListener('keyup',event=>{
  if (fishing && event.code===fishing.key) fishing.key=null;
});
addEventListener('blur',()=>{
  fishHold=false;
  if (fishing) fishing.key=null;
});

function fishMsg(text) {
  const node=$('#fMsg');
  if (node && node.innerHTML!==text) node.innerHTML=text;
}
function fishEnd(text,good=false) {
  const f=fishing;
  if (!f || f.st==='end') return;
  f.st='end';
  fishHold=false;
  $('#fMeters').hidden=true;
  $('#fCount').textContent=fishCast+'/7 投　'+fishCnt+'/3 匹';
  f.last=fishCast>=7 || fishCnt>=3;
  f.button.textContent=f.last?'釣りを終える':'もう一度';
  $('#fQuit').hidden=!!f.last;
  $('#fHint').textContent=f.last?'今回の釣果　'+fishCnt+'匹':'同じ時間帯に続けて釣れます';
  fishMsg(text);
  if (good) {
    sfx.ok();
    f.tro=.001;
    splash(f.near,16,1.2);
  } else {
    sfx.ng();
    if (/切れた/.test(text)) f.lineOn=false;
    if (f.fish && f.fishP) splash(f.fishP,8,.7);
  }
}
function fishPress() {
  const f=fishing;
  if (!f) return;
  if (f.st==='end') return f.last ? fishStop() : fishStart();
  if (f.st==='ready') {
    fishCast++;
    f.st='cast';
    f.elapsed=0;
    f.wait=(2.5+rnd()*3+Math.abs(f.power-.65)*2)*(WX.rain>.5?.7:1);
    f.fish=fishPick(f.power);
    $('#fPower').hidden=true;
    f.button.textContent='キャスト中…';
    fishMsg('水面のウキに注目');
  } else if (f.st==='wait') {
    fishEnd('早すぎた… ウキが完全に沈むまで待とう');
  } else if (f.st==='bite') {
    f.st='reel';
    f.elapsed=0;
    f.tension=.22;
    const species=f.fish.f;
    f.challenge=.68+.4*species.str+.12*(f.fish.cm-species.a)/(species.b-species.a);
    tone(900,0,.06,'square',.06);
    $('#fMeters').hidden=false;
    $('#fHint').textContent=TOUCH?'長押しで巻く ・ 離して緩める':'E / Space 長押しで巻く ・ 離して緩める';
  }
}
function fishHit(){fishPress()}
function fishUpdate(rdt) {
  const f=fishing;
  if (!f) return;
  if (!G.ch || G.mode!=='walk') { fishStop(); return; }
  const dt=Math.min(.12,rdt||0);
  if (document.hidden) return;
  if (f.st!=='end') {
  f.elapsed+=dt;
  if (f.st==='cast' && f.elapsed>=.7) {
    f.st='wait';
    f.elapsed=0;
    sfx.splash();
    if (f.p0) { splash(f.p0,6,.5); ripple(f.p0.x,f.p0.z,1.2,1.6); }
    f.button.textContent='合わせる';
    fishMsg('ウキが沈むまで待とう…');
  } else if (f.st==='wait' && f.elapsed>=f.wait) {
    f.st='bite';
    f.elapsed=0;
    tone(1200,0,.1,'square',.06);
    sfx.splash();
    fishMsg('当たり！ 今すぐ合わせよう！');
    f.button.textContent='合わせる！';
  } else if (f.st==='bite' && f.elapsed>1.8) {
    fishEnd('魚が逃げた… ウキが沈んだ瞬間に合わせよう');
  } else if (f.st==='reel') {
    f.holding=!!(fishHold || f.key);
    const pull=(Math.sin(f.elapsed*2.1)+1)/2;
    const strain=(.16+pull*.14)*f.challenge;
    const speed=.09*(.7+.3*f.power)/f.challenge;
    f.tension=clamp(f.tension+dt*(f.holding?strain:-.42),.05,1);
    f.progress=clamp(f.progress+dt*(f.holding?speed:-.018),0,1);
    if (f.tension>=1) fishEnd('糸が切れた！ 赤くなったら指を離そう');
    else if (f.progress>=1) fishCatch();
    else if (f.elapsed>=40) fishEnd('時間切れ… 魚が逃げてしまった');
    else {
    const danger=f.tension>=.78;
    f.meters[0].style.accentColor=danger?'#ff725f':'#57dcd5';
    f.meters.forEach((meter,i)=>{
      meter.value=i?f.progress:f.tension;
      meter.nextElementSibling.textContent=Math.floor(meter.value*100)+'%';
    });
    const label=f.holding?'巻いている…':'長押しで巻く';
    if (f.button.textContent!==label) f.button.textContent=label;
    fishMsg(danger?'糸が切れそう！ 離して緩めよう':pull>.7?'強い引き！ 糸の張りに注意':'今がチャンス！ 巻こう');
    $('#fCount').textContent='残り '+Math.ceil(40-f.elapsed)+' 秒';
    }
  }
  }
  if (fishing===f) fvUpdate(f,dt);
}
function fishCatch(){const f=fishing,{f:F,cm}=f.fish,v=Math.round(cm*F.pr/10)*10;S.fish=(S.fish||0)+1;S.fishN=(S.fishN||0)+1;fishCnt++;fishSync();S.fishBag[S.fishBag.length-1]={n:F.n,cm,v};
  const rec=S.fishRec||(S.fishRec={}),best=!rec[F.n]||cm>rec[F.n];if(best)rec[F.n]=cm;const big=cm>=F.a+(F.b-F.a)*.78||F.far;
  dlog(`🎣 ${F.n} ${cm}cm を釣った${big?'（大物！）':''}`);addXp(Math.round(10+cm/3+(F.far?40:0)));if(big){const t=today();if(!t.ph||F.far)t.ph=catchCard(F,cm)}
  fishEnd(`<b style="font-size:18px">${F.n}　${cm}cm</b>${best?'　<span style="color:#ffcf7a">自己ベスト！</span>':''}${big?'<br>📷 大物！ 旅日記に記念写真をのこした':''}<br><small style="opacity:.75">売ると ¥${v}・料理にも使えます</small>`,true);statDraw();qCheck();G.save()}
/* sleep */
let busy=false;
function fade(text,mid,hold=1400){busy=true;G.lock=true;xFade.innerHTML=text;xFade.style.opacity=1;setTimeout(()=>{mid();envUpdate();setTimeout(()=>{xFade.style.opacity=0;busy=false;if(!menuOpen)G.lock=false},hold)},1000)}
/* ===== 到着の演出：名所に着いたら、カメラが引いて景色を見せ、地名を大きく出す（タップやキーで飛ばせる） ===== */
{const st=document.createElement('style');st.textContent=`#xCine{position:fixed;inset:0;z-index:9;pointer-events:none;opacity:0;transition:opacity .45s}#xCine.on{opacity:1}
#xCine i{position:absolute;left:0;right:0;height:9vh;background:#000;transition:transform .5s}#xCine i.t{top:0;transform:translateY(-100%)}#xCine i.b{bottom:0;transform:translateY(100%)}#xCine.on i{transform:none}
#xCine .ttl{position:absolute;left:0;right:0;bottom:17vh;text-align:center;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.75),0 0 2px rgba(0,0,0,.9)}
#xCine .ttl b{display:block;font-size:min(8vw,54px);letter-spacing:.14em;font-weight:700;transform:translateY(12px);opacity:0;transition:all .7s .25s}#xCine .ttl span{display:block;margin-top:8px;font-size:min(3.6vw,18px);letter-spacing:.12em;opacity:0;transition:opacity .7s .6s}#xCine .ttl u{display:block;width:0;height:2px;background:#ffcf7a;margin:10px auto 0;transition:width .8s .35s;text-decoration:none}
#xCine.on .ttl b{transform:none;opacity:1}#xCine.on .ttl span{opacity:.95}#xCine.on .ttl u{width:min(46vw,300px)}
body.cine #hud,body.cine #xStat,body.cine #xQ,body.cine #xNav,body.cine #xHud,body.cine #xPet,body.cine #xP,body.cine #xB{opacity:0!important;transition:opacity .3s}`;document.head.appendChild(st)}
const xCine=document.createElement('div');xCine.id='xCine';xCine.innerHTML='<i class="t"></i><i class="b"></i><div class="ttl"><b></b><u></u><span></span></div>';document.body.appendChild(xCine);
let cine=null;
function showTitle(big,sub,ms){const tb=xCine.querySelector('b');tb.textContent=big;
  // 長い地名でも1行におさまるよう、文字数に合わせて大きさを決める
  tb.style.fontSize=Math.max(18,Math.min(54,innerWidth*.08,innerWidth*.86/(big.length*1.16)))+'px';tb.style.whiteSpace='nowrap';
  xCine.querySelector('span').textContent=sub||'';xCine.classList.add('on');
  // 時間つき（導入のタイトルなど）のときも、そのあいだはほかの表示をかくす。操作は止めない
  if(ms){document.body.classList.add('cine');setTimeout(()=>{if(!cine){xCine.classList.remove('on');document.body.classList.remove('cine')}},ms)}}
function arriveFx(pl,sub){if(cine||!pl)return;const c=cam.position,gy=groundY(pl.x,pl.z);cine={p:pl,t:0,dur:3.6,fx:c.x,fy:c.y,fz:c.z,a0:Math.atan2(c.x-pl.x,c.z-pl.z),gy,R:Math.max(pl.r*1.15,16)+9,h:6.5+pl.r*.2};
  showTitle(pl.name,sub);document.body.classList.add('cine');G.lock=true;sfx.jingle&&sfx.jingle();const skip=()=>{if(cine&&cine.t>.5)cine.t=cine.dur};cine.skip=skip;addEventListener('pointerdown',skip);addEventListener('keydown',skip)}
function cineEnd(){removeEventListener('pointerdown',cine.skip);removeEventListener('keydown',cine.skip);cine=null;xCine.classList.remove('on');document.body.classList.remove('cine');if(!menuOpen&&!busy)G.lock=false}
// （タイトル画面のカメラ処理よりあとに差しこむため、読みこみが終わってから取りつける）
setTimeout(()=>{const prev=G.hooks.cam;G.hooks.cam=dt=>{if(!cine)return prev?prev(dt):false;const C=cine,nw=performance.now();C.t+=Math.min(.6,(nw-(C.last||nw))/1000);C.last=nw;   // 実時間で数える（操作を止めているあいだも進むように）
    if(C.t>=C.dur||!['walk','drive'].includes(G.mode)){cineEnd();return false}
    const u=C.t/C.dur,e=u*u*(3-2*u),a=C.a0+.55*e,k=Math.min(1,C.t/.9),ke=k*k*(3-2*k),tx=C.p.x+Math.sin(a)*C.R,ty=C.gy+C.h+1.5*e,tz=C.p.z+Math.cos(a)*C.R;
    cam.position.set(lerp(C.fx,tx,ke),lerp(C.fy,ty,ke),lerp(C.fz,tz,ke));cam.lookAt(C.p.x,C.gy+2.2,C.p.z);if(cam.fov!==48){cam.fov=48;cam.updateProjectionMatrix()}return true}},0);
/* ===== 1日は4手：朝・昼・夕・夜。時間は自動では進まず、「別の場所に着いて過ごす」「ひと休み」で1手すすむ。夜の手で寝場所を決める ===== */
const SLOT_N=['朝','昼','夕','夜'],SLOT_T=[7,12,17,20.5];
function placeNow(m){const mx=m==='drive'||m==='inside'?CAR.x:W.x,mz=m==='drive'||m==='inside'?CAR.z:W.z;for(const p of POI)if(Math.hypot(mx-p.x,mz-p.z)<p.r+6)return p;return null}
// 手を使う：その場で何かをすると、いまの時間帯をそこで過ごしたことになり、次の時間帯へ進む。夜は1回だけ行動できる
/* ===== アプリ版（iPhone / iPad）：1〜2日目は無料。3日目からの旅は「旅の続き」（買い切り）を購入して解放 ===== */
const IAP={native:!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.iap),unlocked:false,price:'¥980',busy:false,wall:false,after:null};
const FREE_DAYS=2;
function iapSend(cmd){try{window.webkit.messageHandlers.iap.postMessage({cmd})}catch(e){IAP.busy=false}}
function locked(){return IAP.native&&!IAP.unlocked}
window.__iap=o=>{const was=IAP.unlocked;if(o.price)IAP.price=o.price;if(o.unlocked!=null)IAP.unlocked=!!o.unlocked;IAP.busy=false;if(o.msg)G.toast(o.msg);
  if(IAP.unlocked&&!was){G.toast('🚐 旅の続きが解放されました。ありがとうございます！');if(IAP.wall){IAP.wall=false;closeMenu();const f=IAP.after;IAP.after=null;f&&setTimeout(f,300)}}
  else if(IAP.wall&&!IAP.unlocked)paywall(IAP.after)};
function paywall(after){IAP.wall=true;IAP.after=after||null;const over=S.day>FREE_DAYS;
  menu({title:'🚐 旅の続きへ',ds:`ここまでが、無料で遊べる旅（1〜2日目）です。<br><br>「旅の続き」を解放すると、3日目から7日目の旅に出られます。まだ行っていない名所、旅人たちのお話の続き、釣りの大物、旅の終わりのふりかえりまで、最後まで遊べます。<br><br><small style="opacity:.8">一度の購入で、ずっと遊べます（買い切り）。同じApple アカウントの iPhone・iPad でも遊べます。<br>ここまでの旅は、そのまま保存されています。</small>`,
   items:[{t:IAP.busy?'お待ちください…':`旅の続きを解放する（${IAP.price}）`,sub:'買い切り',off:IAP.busy,fn:()=>{IAP.busy=true;iapSend('buy');paywall(after)}},
     {t:'購入を復元する',sub:'以前に購入した方',off:IAP.busy,fn:()=>{IAP.busy=true;iapSend('restore');paywall(after)}},
     over?{t:'タイトルにもどる',fn:()=>{IAP.wall=false;closeMenu();saveNow();toTitle()}}:{t:'あとで',fn:()=>{IAP.wall=false;closeMenu()}}],noClose:true})}
if(IAP.native){setTimeout(()=>iapSend('status'),300);setInterval(()=>{if(locked()&&!IAP.wall&&!menuOpen&&!busy&&G.mode!=='title'&&S.day>FREE_DAYS&&!S.tripEnd)paywall()},3000)}
// 旅のルール（1日目のはじめに1回だけ。メニューからいつでも読める）
function rules(first){const row=(ic,h,t)=>`<div style="display:flex;gap:10px;align-items:flex-start;margin:7px 0"><div style="font-size:22px;line-height:1">${ic}</div><div><b>${h}</b><br><span style="opacity:.85">${t}</span></div></div>`;
  menu({title:'🗺 旅のルール',html:`<div style="text-align:left;font-size:13.5px;line-height:1.5;margin:6px 0 10px">
   <div style="display:flex;justify-content:center;gap:6px;margin:4px 0 10px;font-size:13px">${['朝','昼','夕','夜'].map((n,i)=>`<span style="padding:4px 12px;border-radius:12px;background:${i===3?'#3b4f8f':'rgba(255,207,122,.25)'};border:1px solid #ffcf7a">${n}</span>`).join('<span style="opacity:.6;align-self:center">→</span>')}</div>
   ${row('✋','1日は4つの時間（4手）','名所で何かをすると（釣り・旅人と話す・乳しぼり・焚き火など）、1手つかって次の時間へ。着くだけ・写真・スタンプは自由です。')}
   ${row('🔋','1手ごとに、元気と満腹がへる','走っている時間ではへりません。のんびり景色を見ながら走って大丈夫。')}
   ${row('🌙','夜は「行動1回」と「寝場所えらび」','寝る場所と、あすの天気で朝の結果が変わります。予報は7割で当たる、ちょっとした賭けです。')}
   ${row('🚐','7日間の旅','ぜんぶは回りきれません。どこへ行き、誰の話を追うかは、あなたしだい。')}${locked()?row('🎁','1〜2日目は無料で遊べます','3日目からの旅は、「旅の続き」（買い切り '+IAP.price+'）を購入すると遊べます。'):''}</div>`,
   items:[{t:first?'わかった、出発！':'とじる',fn:closeMenu}]})}
function canSlot(){return (S.slot||0)<3||S.nightAct!==S.day}
// 1手ごとに、元気と満腹が少しへる（休むための手は、元気はへらない）
const TIRE_E=10,TIRE_F=8;function tire(o){if(!(o&&o.rest))S.energy=Math.max(0,S.energy-TIRE_E);S.food=Math.max(0,S.food-TIRE_F);statDraw()}
function useSlot(what,fn,o){const sl=S.slot||0;if(sl>=3){if(S.nightAct===S.day){G.toast('🌙 今夜はもう行動しました。あとは「車中泊する」で休みましょう');sfx.ng&&sfx.ng();return false}S.nightAct=S.day;tire(o);fn&&fn();G.toast(`🌙 ${what}で夜をすごした（今夜の行動はこれでおしまい）`);qDraw();G.save();return true}
  S.slot=sl+1;S.slotIn=0;tire(o);fn&&fn();banner(`${SLOT_N[S.slot]}になった`,`${what}で${SLOT_N[sl]}をすごした　のこり ${3-S.slot}手${S.slot===3?'（夜は、行動1回と寝場所えらび）':''}`);sfx.ok&&sfx.ok();qDraw();G.save();return true}
function slotNext(why){if((S.slot||0)>=3)return false;S.slot=(S.slot||0)+1;const left=3-S.slot;banner(`${SLOT_N[S.slot]}になった`,`${why||''}　のこり ${left}手${S.slot===3?'（夜は寝場所を決める時間）':''}`);sfx.ok&&sfx.ok();qDraw();G.save();return true}
function slotTick(dt,m){if(S.slot==null){S.slot=S.time<10?0:S.time<15?1:S.time<19.5?2:3;const p0=placeNow(m);S.slotPlace=p0?p0.id:null}
  // 時刻は、いまの時間帯の時刻へなめらかに寄せる（時間帯の中では、ほんの少しだけ進む）
  const base=SLOT_T[S.slot];S.slotIn=Math.min(1.2,(S.slotIn||0)+dt/60*.15);let tg=base+S.slotIn,d=tg-S.time;if(d<-12)d+=24;S.time+=d*Math.min(1,dt*.9);if(S.time>=24)S.time-=24;
  // 別の名所に着いて止まったら、そこで過ごす＝1手。通りすぎるだけなら進まない
  if(!['walk','drive'].includes(m)||G.inRoom||G.boat||G.lock||menuOpen)return;if(m==='drive'&&Math.abs(CAR.vx)>1)return;const p=placeNow(m);if(!p||p.id===S.slotPlace)return;
  // 着くだけでは手は減らない（スタンプや写真は自由）。ここで何かをすると1手
  const lab=()=>`${S.day}日目・${SLOT_N[S.slot]}${S.slot<3?`　のこり ${3-S.slot}手${S.day===1&&S.slot===0?'（ここで何かをすると1手）':''}`:'　夜：行動1回と寝場所えらび'}`;
  const first=S.slotPlace==null;S.slotPlace=p.id;dplace(S.slot,p.name);arriveFx(p,lab());
  if(!S.firstArr){S.firstArr=1;qCheck();if(!TOUCH)setTimeout(()=>G.toast('🚗 ここからは「定速走行」：W を離しても その速さを保ちます。S でブレーキ・止まる'),4600)}
  if(!first&&S.slot>=3){S.energy=Math.max(0,S.energy-12);statDraw();G.toast(`🌙 夜の移動はつかれる（元気 −12）。${p.name}で寝る？`)}}
/* ===== 旅日記：1日ごとに、回った場所・出来事・寝場所・朝の結果を1ページにまとめる。画像としても保存できる ===== */
function today(){if(!S.today||S.today.day!==S.day)S.today={day:S.day,places:[],ev:[],ph:null,m0:S.money,wx:S.wx.type};return S.today}
function dlog(tx){const t=today();if(t.ev.length<9&&!t.ev.includes(tx))t.ev.push(tx)}
function dplace(slot,name){const t=today();if(!t.places.some(p=>p[1]===name&&p[0]===slot))t.places.push([slot,name])}
function diaryClose(t,st,w,res,fee){const pg={day:t.day,wx:t.wx,places:t.places.slice(0,5),ev:t.ev.slice(0,9),ph:t.ph,night:st.n,nextWx:w,morn:res.slice(0,3),money:S.money-t.m0,fee};S.diary=S.diary||[];S.diary.unshift(pg);S.diary.length=Math.min(S.diary.length,14);
  // 写真は容量をくうので、新しい4ページぶんだけ残す
  S.diary.forEach((d,i)=>{if(i>=4)d.ph=null});S.today=null}
function diaryLines(d){const L=[];if(d.places.length)L.push('🚐 '+d.places.map(([s,n])=>`${SLOT_N[s]}：${n}`).join(' → '));for(const e of d.ev)L.push(e);L.push(`🌙 ${d.night}で車中泊${d.fee?`（利用料 ¥${d.fee}）`:''}`);for(const m of d.morn)L.push('　'+m);return L}
function diaryMenu(i=0){const D=S.diary||[];if(!D.length)return menu({title:'📖 旅日記',ds:'まだページがありません。夜、寝場所を決めて眠ると、その日の1ページができます。',items:[{t:'とじる',fn:closeMenu}]});i=clamp(i,0,D.length-1);const d=D[i],mny=d.money>=0?`＋¥${d.money.toLocaleString()}`:`−¥${Math.abs(d.money).toLocaleString()}`;
  menu({title:`📖 旅日記　${d.day}日目`,html:`<div class="dia">${d.ph?`<img src="${d.ph}">`:''}<div class="hd"><b>${d.day}日目</b><span>${WXI[d.wx]||''}</span><span class="mn">${mny}</span></div>${diaryLines(d).map(l=>`<p>${l}</p>`).join('')}</div>`,
    items:[{t:'🖼 このページを画像で保存',fn:()=>diarySave(d)},...(i<D.length-1?[{t:`◀ ${D[i+1].day}日目`,fn:()=>diaryMenu(i+1)}]:[]),...(i>0?[{t:`${D[i-1].day}日目 ▶`,fn:()=>diaryMenu(i-1)}]:[]),{t:'とじる',fn:closeMenu}]})}
// 1ページを画像にする（縦長。写真があれば上に入れる）
function diaryCanvas(d,done){const W_=1080,H_=1350,c=document.createElement('canvas');c.width=W_;c.height=H_;const g=c.getContext('2d');
  const draw=img=>{g.fillStyle='#f6efe0';g.fillRect(0,0,W_,H_);for(let y=0;y<H_;y+=6){g.fillStyle=`rgba(120,90,50,${.012+.012*Math.sin(y*.7)})`;g.fillRect(0,y,W_,3)}
    let y=70;if(img){const ih=Math.round((W_-120)*img.height/img.width);g.save();g.translate(W_/2,y+ih/2);g.rotate(-.012);g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.25)';g.shadowBlur=24;g.fillRect(-(W_-120)/2-14,-ih/2-14,W_-120+28,ih+28);g.shadowBlur=0;g.drawImage(img,-(W_-120)/2,-ih/2,W_-120,ih);g.restore();y+=ih+70}
    else{const gr=g.createLinearGradient(0,y,0,y+360);gr.addColorStop(0,'#9cc7ec');gr.addColorStop(.62,'#f3e2b8');gr.addColorStop(.63,'#8fb56a');gr.addColorStop(1,'#6f9a52');g.fillStyle=gr;g.fillRect(60,y,W_-120,360);g.fillStyle='#fff';g.fillRect(430,y+252,130,56);g.fillStyle='#3d4852';g.fillRect(446,y+262,44,22);g.beginPath();g.arc(458,y+310,15,0,7);g.arc(532,y+310,15,0,7);g.fill();y+=430}
    g.fillStyle='#3a2c1c';g.textBaseline='top';g.font='bold 76px serif';g.fillText(`${d.day}日目`,70,y);g.font='34px sans-serif';g.fillStyle='#7a6248';g.fillText((WXI[d.wx]||'')+'　'+(d.money>=0?'＋¥':'−¥')+Math.abs(d.money).toLocaleString(),70+g.measureText('').width+ (d.day>9?330:290),y+34);y+=112;
    g.strokeStyle='#c9a86a';g.lineWidth=3;g.beginPath();g.moveTo(70,y);g.lineTo(W_-70,y);g.stroke();y+=30;g.font='36px sans-serif';g.fillStyle='#3a2c1c';
    const wrap=(tx,x,mw)=>{let ln='';for(const ch of tx){if(g.measureText(ln+ch).width>mw){g.fillText(ln,x,y);y+=52;ln='　'}ln+=ch}if(ln.trim()){g.fillText(ln,x,y);y+=52}y+=10};
    for(const l of diaryLines(d)){if(y>H_-150)break;wrap(l,70,W_-140)}
    g.font='28px sans-serif';g.fillStyle='#a08a68';g.textAlign='right';g.fillText('くるま旅日和 ─ 丘のまち編',W_-70,H_-74);g.textAlign='left';done(c)};
  if(d.ph){const im=new Image();im.onload=()=>draw(im);im.onerror=()=>draw(null);im.src=d.ph}else draw(null)}
function diarySave(d){diaryCanvas(d,c=>{let url='';try{url=c.toDataURL('image/jpeg',.9)}catch(e){}if(!url)return G.toast('画像を作れませんでした');
    try{const a=document.createElement('a');a.href=url;a.download=`kuruma-tabi-day${d.day}.jpg`;document.body.appendChild(a);a.click();a.remove()}catch(e){}
    menu({title:`📖 ${d.day}日目のページ`,html:`<div class="dia"><img src="${url}" style="transform:none;border:0;padding:0"><p style="font-size:12px;opacity:.75">保存が始まらないときは、画像を長押し（右クリック）して保存してください。</p></div>`,items:[{t:'もどる',fn:()=>diaryMenu((S.diary||[]).indexOf(d))},{t:'とじる',fn:closeMenu}]})})}
{const st=document.createElement('style');st.textContent=`.dia{background:#f6efe0;color:#3a2c1c;border-radius:10px;padding:14px 16px;margin:8px 0 12px;font-size:13.5px;line-height:1.6;max-height:52vh;overflow:auto;text-align:left}.dia img{display:block;width:100%;border:8px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25);box-sizing:border-box;transform:rotate(-.6deg);margin:2px 0 12px}.dia .hd{display:flex;align-items:baseline;gap:12px;border-bottom:2px solid #c9a86a;padding-bottom:4px;margin-bottom:8px}.dia .hd b{font-size:22px;font-family:serif}.dia .hd .mn{margin-left:auto;color:#7a6248}.dia p{margin:3px 0}`;document.head.appendChild(st)}
/* ===== 今夜どこで寝るか：場所ごとに、朝の結果がちがう。あすの天気を見て寝場所をえらぶ ===== */
const SITE_K={dv:'safe',camp:'camp',lake:'lake',obs:'view',pass:'view',tree:'view',pop:'view',lav:'flower',flw:'flower'};
const SITE_N={safe:'道の駅の駐車場',camp:'キャンプ場',lake:'池のほとり',view:'見晴らしのいい丘',flower:'花畑のそば',road:'道ばた'};
function siteAt(){const cx=CAR.x,cz=CAR.z;let b=null,bd=1e9;for(const p of POI){const d=Math.hypot(cx-p.x,cz-p.z)-p.r;if(d<bd){bd=d;b=p}}return bd<16?{p:b,k:SITE_K[b.id]||'road',n:b.name}:{p:null,k:'road',n:'道ばた'}}
// あすの朝の天気（夕方の予報で決まる。まだなら、その場で決める）
function forecast(){if(S.wxTom&&S.wxTomDay===S.day)return S.wxTom;const r=rnd();S.wxTom=r<.45?'clear':r<.65?'cloudy':r<.85?'rain':r<.94?'fog':'snow';S.wxTomDay=S.day;return S.wxTom}
const wet=w=>w==='rain'||w==='snow';
// 予報は、およそ7割で当たる。外れるときは、となりの天気にずれる（晴れ→くもり、雨→くもり、など）
const FC_HIT=.7,FC_MISS={clear:['cloudy','cloudy','rain'],cloudy:['clear','rain','fog'],rain:['cloudy','cloudy','clear'],fog:['cloudy','clear'],snow:['cloudy','rain']};
function actualWx(w){if(rnd()<FC_HIT)return w;const a=FC_MISS[w]||['cloudy'];return a[Math.floor(rnd()*a.length)]}
// 7日間の旅：思い出の点数と、しめくくり
const TRIP_DAYS=7;
function tripScore(){const st=S.story||{},chs=Object.values(st).reduce((a,x)=>a+(x.ch||0),0),fin=S.fin||0,L=[['名所のスタンプ',SV.stamps.length,10],['旅人のものがたり（話数）',chs,15],['見とどけた ものがたり',fin,60],['泊まった場所の種類',(S.nights||[]).length,20],['丘で見た朝焼け',S.sunrise||0,30],['写真を撮った名所',(S.spots||[]).length,8],['配達',S.jobs||0,12]];
  const pts=L.reduce((a,[,n,k])=>a+n*k,0),rk=pts>=520?['★★★★★','丘のまちの語り部']:pts>=400?['★★★★','旅なれた人']:pts>=280?['★★★','気ままな旅人']:pts>=160?['★★','のんびり屋']:['★','通りすがり'];return{L,pts,rk}}
function tripEnd(){const{L,pts,rk}=tripScore();S.tripEnd=1;S.best=Math.max(S.best||0,pts);G.save();sfx.jingle&&sfx.jingle();
  menu({title:'🚐 7日間の旅、おしまい',html:`<div class="dia"><div class="hd"><b>旅の思い出</b><span>${rk[0]}</span><span class="mn">${pts}点</span></div><p style="font-size:15px;margin-bottom:8px">あなたは <b>「${rk[1]}」</b></p>${L.map(([n,v,k])=>`<p style="display:flex;justify-content:space-between"><span>${n}　×${v}</span><span>${v*k}点</span></p>`).join('')}<p style="margin-top:10px;opacity:.8">7日では、ぜんぶは回りきれません。次の旅では、ちがう人を追いかけてみては。</p></div>`,noClose:true,
    items:[{t:'📖 7日ぶんの旅日記を見る',fn:()=>diaryMenu(0)},{t:'🔁 もう一度、7日間の旅へ',sub:'はじめから。こんどは別の道すじで',fn:()=>{closeMenu();newGame()}},{t:'🌿 この町に、もう少しいる',sub:'日数の区切りなしで、自由に旅をつづける',fn:closeMenu}]})}
// その場所で寝たときの見こみ：rest=元気の回復、fee=料金、lines=説明、morn=朝に起こること
function sitePlan(st,w){const k=st.k,o={rest:60,fee:0,lines:[],morn:[]},hi=st.p&&st.p.id==='pass';
  if(k==='safe'){o.rest=80;o.lines=['無料で安全。ぐっすり眠れる','特別なことは起きない']}
  else if(k==='camp'){o.rest=100;o.fee=800;o.lines=['利用料 ¥800。いちばんよく眠れる',(S.ingr||0)>0?'食材セット1つで、焚き火ごはん（満腹 +45）':'食材がないので、焼きマシュマロだけ（満腹 +15）'];o.morn.push(()=>{if((S.ingr||0)>0){S.ingr--;S.food=Math.min(100,S.food+45);return'🔥 焚き火ごはんで、おなかいっぱい（満腹 +45）'}S.food=Math.min(100,S.food+15);return'🔥 焼きマシュマロを食べた（満腹 +15）'});S.fire=(S.fire||0)}
  else if(k==='view'){if(w==='clear'){o.rest=hi?45:55;const m=hi?1100:700,x=hi?120:80;o.lines=['あすは晴れ：朝焼けが見られる',`朝焼けの写真が売れる（＋¥${m}・経験値 +${x}）`,'風があって、眠りは浅め'];o.morn.push(()=>{S.money+=m;addXp(x);S.sunrise=(S.sunrise||0)+1;return`🌅 丘がオレンジにそまる朝焼け！ 写真が売れた（＋¥${m}）`})}
    else if(w==='cloudy'){o.rest=55;o.lines=['あすはくもり：朝焼けはうっすら（経験値 +25）','風があって、眠りは浅め'];o.morn.push(()=>{addXp(25);return'⛅ 雲のすきまから、うっすら朝の光'})}
    else{o.rest=hi?28:38;o.lines=['あすは天気がくずれる：朝焼けは見えない','吹きさらしで、ほとんど眠れない'];o.morn.push(()=>'🌧 風と雨の音で、何度も目がさめた…')}}
  else if(k==='lake'){if(wet(w)){o.rest=45;o.lines=['あすは雨や雪：岸がぬかるむ','抜け出すのに燃料を使う（燃料 −8）'];o.morn.push(()=>{S.fuel=Math.max(0,S.fuel-8);return'💧 ぬかるみから出るのに、アクセルをふかした（燃料 −8）'})}
    else{const n=w==='fog'?3:2;o.rest=70;o.lines=[`朝まずめ：魚が ${n}匹 釣れる`+(w==='fog'?'（霧の朝はよく釣れる）':''),'水の音で、まずまず眠れる'];o.morn.push(()=>{S.fish=(S.fish||0)+n;S.fishN=(S.fishN||0)+n;return`🎣 朝まずめ！ ねぼけまなこで ${n}匹 釣り上げた`})}}
  else if(k==='flower'){if(w==='clear'||w==='fog'){o.rest=75;o.lines=['朝つゆの花畑（経験値 +40）','花の香りで、よく眠れる'];o.morn.push(()=>{addXp(40);return'🌸 朝つゆが光る花畑。深呼吸（経験値 +40）'})}else{o.rest=62;o.lines=['花の香りで、そこそこ眠れる','あすの天気では、朝の景色は ふつう']}}
  else{o.rest=40;o.lines=['落ち着かず、眠りが浅い','夜中に起こされることがある'];o.morn.push(()=>{if(rnd()<.35){S.energy=Math.max(5,S.energy-15);return'🚨 夜中にトラックの音で起こされた（元気 −15）'}return'🚗 ときどき通る車の音が気になった'})}
  if(S.food<15){o.rest=Math.round(o.rest*.6);o.lines.push('⚠ おなかがすいていて、回復が6割になる')}return o}
const WXI={clear:'☀ 晴れ',cloudy:'☁ くもり',rain:'☔ 雨',fog:'🌫 霧',snow:'❄ 雪'};
function sleepCar(force){const st=siteAt(),w=forecast(),pl=sitePlan(st,w);   // w＝予報。実際の天気は、眠ったあとで決まる
  const go=()=>{if(locked()&&S.day>=FREE_DAYS){paywall(go);return}if(pl.fee&&S.money<pl.fee){G.toast('お金がたりません（利用料 ¥'+pl.fee+'）');return}closeMenu();sfx.sleep();
    fade(`おやすみなさい…<br><small>${st.n}で、車のベッドにもぐりこんだ</small>`,()=>{const tdy=today(),fc=w,aw=actualWx(fc),miss=aw!==fc,pl2=miss?sitePlan(st,aw):pl;S.money-=pl.fee;S.day=S.day+1;S.time=6.5;S.slot=0;S.slotIn=0;S.slotPlace=st.p?st.p.id:null;S.energy=Math.min(100,Math.max(S.energy*.3,0)+pl2.rest*(force?.6:1));S.food=Math.max(5,S.food-22);S.slept++;if(st.k==='camp')S.fire=(S.fire||0)+1;
      const res=pl2.morn.map(f=>f()).filter(Boolean);if(miss)res.unshift(`📻 予報は ${WXI[fc]} だったが、朝は ${WXI[aw]} になった`);if(miss)S.fcMiss=(S.fcMiss||0)+1;diaryClose(tdy,st,aw,res,pl.fee);S.nights=S.nights||[];const key=st.p?st.p.id:'road';if(!S.nights.includes(key))S.nights.push(key);S.lastSite=key;
      // 予報どおりの天気で朝をむかえる
      S.wxTom=null;if(S.wx.auto){setWx(aw,true);S.wx.left=3.5}
      xFade.innerHTML=`${S.day}日目の朝・${WXI[aw]}${miss?'（予報はずれ）':''}<br><small>${st.n}で目がさめた（元気 ${Math.round(S.energy)}）</small>`;S.morning={day:S.day,n:st.n,w:aw,res,fee:pl.fee,energy:Math.round(S.energy)};const last=S.day>TRIP_DAYS&&!S.tripEnd;statDraw();qDraw();qCheck();G.save();
      setTimeout(()=>{if(S.morning)menu({title:last?'🌄 旅のさいごの朝':`🌄 ${S.day}日目の朝`,ds:`<b>${st.n}</b>で朝をむかえた。天気は ${WXI[aw]}。<br><br>${res.length?res.join('<br>'):'静かな朝。とくに何も起きなかった。'}<br><br>元気 ${Math.round(S.energy)}・満腹 ${Math.round(S.food)}${pl.fee?`・利用料 −¥${pl.fee}`:''}`,items:last?[{t:'旅をふりかえる ▶',fn:tripEnd}]:[{t:'旅をつづける',fn:closeMenu},{t:'📖 きのうの旅日記を見る',fn:()=>diaryMenu(0)}]})},3900)},2600)};
  if(!force&&(S.slot||0)<3&&S.energy>15){G.toast(`まだ${SLOT_N[S.slot||0]}です。寝るのは夜の手で（「ひと休み」で時間を進められます）`);return}
  if(force)return go();
  menu({title:'🌙 今夜はここで寝る？',ds:`場所：<b>${st.n}</b>（${SITE_N[st.k]}）<br>あすの朝の予報：<b>${WXI[w]}</b> <small>（当たる見こみ 約7割）</small><br><br>${pl.lines.map(l=>'・'+l).join('<br>')}<br><br><small style="opacity:.8">※下は予報どおりだった場合。外れると、結果も変わります。</small><br>元気の回復：およそ <b>${pl.rest}</b>${pl.fee?`　料金：<b>¥${pl.fee}</b>`:'　料金：なし'}`,
    items:[{t:pl.fee?`ここで寝る（¥${pl.fee}）`:'ここで寝る',off:pl.fee>S.money,fn:go},{t:'ほかの場所をさがす',sub:'道の駅＝安全／キャンプ場＝料理／丘＝朝焼け／池＝朝釣り／花畑＝香り',fn:closeMenu}]})}
// 夕方の予報と、夜ふかしのペナルティ
function nightTick(dt,m){const sl=S.slot||0;if(sl>=2&&S.fcDay!==S.day){S.fcDay=S.day;const w=forecast();banner(S.day>=TRIP_DAYS&&!S.tripEnd?'🌙 旅のさいごの夜':'🌙 今夜どこで寝る？',`あすの朝の予報は ${WXI[w]}（約7割で当たる）。${w==='clear'?'丘で朝焼けがねらえます':wet(w)?'池や丘はさけたほうがよさそう':w==='fog'?'霧の朝は、池がよく釣れます':'どこでも ふつうの朝です'}`);qDraw()}
  if(sl>=3&&S.rmDay!==S.day){S.rmDay=S.day;G.toast('🌙 夜になった。車を止めて「車中泊する」で寝場所を決めよう');qDraw()}
  if(sl>=3&&S.energy<=1&&S.fzDay!==S.day&&!menuOpen&&['walk','drive','inside'].includes(m)){S.fzDay=S.day;G.toast('😵 もう限界… 車にもどって眠ります');if(m==='drive')CAR.vx=0;sleepCar(true)}}
function rest(){if(busy||menuOpen)return;if(G.mode==='drive'&&Math.abs(CAR.vx)>.5){G.toast('止まってから休みましょう');return}if((S.slot||0)>=3){G.toast('もう夜です。寝場所を決めて「車中泊する」');return}fade(`ひと休み…<br><small>何もせずに ${SLOT_N[(S.slot||0)+1]}まで待つ（1手つかう）</small>`,()=>{useSlot('ひと休み',null,{rest:true});statDraw()},900)}
G.hooks.timeBtn=rest;
/* photo */
let snap=false;const pc=document.createElement('canvas');pc.width=320;pc.height=180;
function photo(){if(busy||menuOpen||(!['walk','drive','inside'].includes(G.mode)))return;snap=true}
function doSnap(){snap=false;const g=pc.getContext('2d');const cw=R.domElement.width,chh=R.domElement.height,ar=16/9;let sw=cw,sh=cw/ar;if(sh>chh){sh=chh;sw=chh*ar}
  try{g.drawImage(R.domElement,(cw-sw)/2,(chh-sh)/2,sw,sh,0,0,320,180)}catch(e){}
  sfx.shutter();xFlash.style.transition='none';xFlash.style.opacity=.85;requestAnimationFrame(()=>{xFlash.style.transition='opacity .5s';xFlash.style.opacity=0});
  const fx=G.mode==='drive'?CAR.x:W.x,fz=G.mode==='drive'?CAR.z:W.z;let spot=null;for(const p of POI)if(Math.hypot(fx-p.x,fz-p.z)<p.r+28)spot=p;
  let url='';try{url=pc.toDataURL('image/jpeg',.62)}catch(e){}
  const hh=Math.floor(S.time),name=(spot?spot.name:'丘のまちの道')+'・'+S.day+'日目 '+hh+'時';if(url){S.photos.unshift({u:url,n:name});S.photos.length=Math.min(S.photos.length,6);let big=url;try{const c2=document.createElement('canvas');c2.width=720;c2.height=405;c2.getContext('2d').drawImage(R.domElement,(cw-sw)/2,(chh-sh)/2,sw,sh,0,0,720,405);big=c2.toDataURL('image/jpeg',.72)}catch(e){}today().ph=big}   /* 旅日記には、少し大きめの写真を残す */dlog('📷 '+(spot?spot.name:'道の途中')+'で写真を撮った');
  if(spot&&!S.spots.includes(spot.id)){S.spots.push(spot.id);addXp(40);G.toast('📷 '+spot.name+' の写真を撮った！（名所 '+S.spots.length+'/'+POI.length+'）')}else G.toast('📷 写真を撮りました（メニューのアルバムで見られます）');
  if(spot)(S.did||(S.did={}))['photo:'+spot.id]=S.day;G.hooks.photo&&G.hooks.photo(spot);
  qCheck();G.save()}
/* pause */
function album(){menu({title:'アルバム',ds:S.photos.length?'':'まだ写真がありません。P キー（「写真」ボタン）で撮れます。',html:'<div class="al">'+S.photos.map(p=>`<div><img src="${p.u}"><div>${p.n}</div></div>`).join('')+'</div>',items:[{t:'もどる',fn:pauseMenu}]})}
function shiori(){menu({title:'旅のしおり',html:'<div class="ds">'+Q.map(q=>{const p=q.p&&q.p();return`${S.q[q.id]?'✅':'◻'} ${q.t}${p&&!S.q[q.id]?`（${Math.min(p[0],p[1])}/${p[1]}）`:''}`}).join('\n')+`\n\n走った距離 ${(S.dist/1000).toFixed(1)}km・名所の写真 ${S.spots.length}/${POI.length}・スタンプ ${SV.stamps.length}/${POI.length}</div>`,items:[{t:'もどる',fn:pauseMenu}]})}
// 操作と表示の設定：スライダーとスイッチ。変えるとすぐに反映され、この端末に保存される
function optMenu(){const O=G.OPT,sl=(k,lab,min,max,step,fmt)=>`<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>${lab}</span><b id="ov_${k}">${fmt(O[k])}</b></div><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${O[k]}" style="width:100%"></div>`,
  sw=(k,lab,sub)=>`<label style="display:flex;align-items:center;gap:10px;margin:9px 0;font-size:13px;cursor:pointer"><input type="checkbox" data-k="${k}" ${O[k]?'checked':''} style="width:22px;height:22px"><span>${lab}<br><small style="opacity:.7">${sub}</small></span></label>`,pct=v=>Math.round(v*100)+'%';
  menu({title:'⚙ 操作と表示の設定',html:sl('steer','ハンドルの感度',.5,1.6,.05,pct)+sl('cam','カメラの感度（ドラッグ）',.4,2,.05,pct)+sl('fov','視野の広さ',-10,10,1,v=>(v>0?'+':'')+v+'°')+
    sw('left','左利き用の配置','スティックとアクセルの左右を入れかえる')+sw('follow','歩くとカメラが背中側へ回りこむ','オフにすると、カメラは自分で動かしたときだけ回る')+sw('calm','カメラの揺れをおさえる','ぶつかったときの揺れと、速いときの視野の広がりをなくす（酔いやすい人に）'),
    items:[{t:'はじめの設定にもどす',fn:()=>{Object.assign(G.OPT,{steer:1,cam:1,fov:0,left:false,follow:true,calm:false});G.optApply();optMenu()}},{t:'もどる',fn:pauseMenu}]});
  xM.querySelectorAll('input[data-k]').forEach(el=>{const k=el.dataset.k;el.oninput=el.onchange=()=>{if(el.type==='checkbox')O[k]=el.checked;else{O[k]=+el.value;const b=document.getElementById('ov_'+k);if(b)b.textContent=k==='fov'?((O[k]>0?'+':'')+O[k]+'°'):Math.round(O[k]*100)+'%'}G.optApply()}})}
function pauseMenu(){if(!['walk','drive','inside'].includes(G.mode))return;menu({title:'メニュー',ds:`${S.day}日目・Lv.${lv()} ${TITLES[Math.min(lv()-1,4)]}`,items:[
  {t:'旅をつづける',fn:closeMenu},{t:'📖 旅日記',sub:(S.diary||[]).length+'ページ',fn:()=>diaryMenu(0)},...(S.tripEnd?[{t:'🚐 7日間の旅の思い出',sub:'点数と、もう一度旅に出る',fn:tripEnd}]:[]),{t:'旅のしおり',fn:shiori},{t:'🎒 持ち物',fn:()=>{closeMenu();$('#bProp')&&$('#bProp').click()}},{t:'🎵 BGM',fn:()=>{closeMenu();$('#bBgm')&&$('#bBgm').click()}},{t:'🐕 ペット',fn:()=>{closeMenu();$('#bPet')&&$('#bPet').click()}},{t:'📔 出会った人たち',fn:()=>{closeMenu();$('#bMeet')&&$('#bMeet').click()}},{t:'アルバム',sub:S.photos.length+'枚',fn:album},
  {t:'⚙ 操作と表示の設定',sub:'ハンドル・カメラの感度、視野角、左利き用の配置',fn:optMenu},
  {t:'画質',sub:QN[S.qUser||S.quality]+(S.qUser&&S.qUser!==S.quality?'（いまは自動で「'+QN[S.quality]+'」）':''),fn:()=>{const c=S.qUser||S.quality;S.qUser=S.quality=c==='high'?'mid':c==='mid'?'low':'high';applyQuality();G.save();pauseMenu()}},
  {t:'画質の自動調整',sub:S.qAuto===false?'OFF':'ON（重いときは自動で下げる）',fn:()=>{S.qAuto=S.qAuto===false;if(S.qAuto===false&&S.qUser){S.quality=S.qUser;applyQuality()}G.save();pauseMenu()}},
  {t:'音量',sub:SND.on?Math.round(S.vol*100)+'%':'OFF',fn:()=>{ac();if(!SND.on){SND.on=true;S.vol=.4}else if(S.vol>=.99){SND.on=false}else S.vol=Math.min(1,S.vol+.3);setVol();pauseMenu()}},
  {t:'ひと休み',sub:'1時間すすむ・元気+8',fn:()=>{closeMenu();G.hooks.timeBtn()}},{t:'天気',sub:(S.wx.auto?'自動・':'固定・')+WXN[S.wx.type][0],fn:()=>{const o=['auto','clear','cloudy','rain','fog','snow'],cur=S.wx.auto?'auto':S.wx.type,n=o[(o.indexOf(cur)+1)%o.length];if(n==='auto')S.wx.auto=true;else{S.wx.auto=false;setWx(n,true)}pauseMenu()}},{t:'着せ替え',fn:()=>{closeMenu();$('#bDress').click()}},{t:'🗺 旅のルール',fn:()=>rules()},...(IAP.native?[IAP.unlocked?{t:'✔ 旅の続き',sub:'購入ずみ',fn:()=>{}}:{t:'🚐 旅の続きを解放',sub:IAP.price,fn:()=>paywall()},{t:'購入を復元する',fn:()=>{IAP.busy=true;iapSend('restore');closeMenu();G.toast('購入を確認しています…')}}]:[]),{t:'あそびかた',fn:()=>{closeMenu();$('#help').style.display='flex'}},
  {t:'タイトルにもどる',fn:()=>{closeMenu();saveNow();toTitle()}}],onClose:()=>{G.paused=false}});G.paused=true}

/* ================= interactions ================= */
const IA=[];
{const P=G.P_DV,yaw=P.yaw+Math.PI/2,[ox,oz]=toWorld(0,-16,yaw),bx=P.x+ox,bz=P.z+oz;const at=(lx,lz)=>{const[a,b]=toWorld(lx,lz,yaw);return[bx+a,bz+b]};
  let p=at(0,7.6);IA.push({x:p[0],z:p[1],r:3.2,m:'walk',t:'売店に入る',fn:shop});p=at(-7.95,7.4);IA.push({x:p[0],z:p[1],r:2,m:'walk',t:'自販機で飲みものを買う（¥150）',fn:vend});
  IA.push({x:PUMP.x,z:PUMP.z,r:6.5,m:'drive',t:'給油する',fn:refuel,c:()=>Math.abs(CAR.vx)<.5&&!((S.slot||0)>=3&&S.fuel>35)});
  IA.push({x:G.P_CAMP.x,z:G.P_CAMP.z,r:3.4,m:'walk',t:'焚き火にあたる（1手）',fn:campfire});
  IA.push({x:G.P_LAKE.x,z:G.P_LAKE.z,r:G.P_LAKE.r+6,m:'walk',t:'釣りをする（1手）',fn:()=>{if(useSlot('釣り'))fishStart(true)}});
  {const carPt=(lx,lz)=>{const[a,b]=toWorld(lx,lz,CAR.yaw);return[CAR.x+a,CAR.z+b]},DR=()=>G.carParts.doors||{},still=()=>Math.abs(CAR.vx)<.3;
    const sp=()=>{const V=G.VS;return carPt(V.HWD+.8,V.slideZ!=null?V.slideZ:(V.SEC[V.slide][0]+V.SEC[V.slide+1][0])/2)},rp_=()=>carPt(0,G.VS.tail-.95);
    IA.push({pos:sp,r:1.6,m:'walk',t:'スライドドアを開ける',fn:()=>{DR().slide.t=1;sfx.door()},c:()=>DR().slide&&DR().slide.t<.5&&still()});
    IA.push({pos:sp,r:1.35,m:'walk',t:'車内に入る',fn:()=>G.enterInside(),c:()=>DR().slide&&DR().slide.o>.9});
    IA.push({pos:sp,r:2.8,m:'walk',t:'スライドドアを閉める',low:true,fn:()=>{DR().slide.t=0;sfx.door()},c:()=>DR().slide&&DR().slide.o>.9});
    IA.push({pos:rp_,r:1.7,m:'walk',t:'リアゲートを開ける',fn:()=>{DR().rear.t=1;sfx.door()},c:()=>DR().rear&&DR().rear.t<.5&&still()});
    IA.push({pos:rp_,r:1.35,m:'walk',t:'リアゲートから車内に入る',fn:()=>G.enterInside(),c:()=>DR().rear&&DR().rear.o>.9});
    IA.push({pos:rp_,r:2.8,m:'walk',t:'リアゲートを閉める',low:true,fn:()=>{DR().rear.t=0;sfx.door()},c:()=>DR().rear&&DR().rear.o>.9});
    const ep=()=>{const V=G.VS;return carPt(V.HWD+.85,V.entryZ!=null?V.entryZ-.35:.1)},EN=()=>G.VS.shell&&DR().entry;
    IA.push({pos:ep,r:1.7,m:'walk',t:'入口ドアを開ける',fn:()=>{DR().entry.t=1;DR().entry.h=0;sfx.door()},c:()=>EN()&&DR().entry.t<.5&&still()});
    IA.push({pos:ep,r:1.5,m:'walk',t:'入口から車内に入る',fn:()=>{G.enterInside();DR().entry.t=0},c:()=>EN()&&DR().entry.o>.9});
    IA.push({pos:ep,r:2.9,m:'walk',t:'入口ドアを閉める',low:true,fn:()=>{DR().entry.t=0;sfx.door()},c:()=>EN()&&DR().entry.o>.9});
    IA.push({pos:()=>carPt(1.04+.8,.1),r:1.6,m:'walk',t:'入口から車内に入る',fn:()=>{sfx.door();G.enterInside()},c:()=>G.VS.shell&&!DR().entry&&still()});
    const dp=()=>G.doorPoint();
    IA.push({pos:dp,r:1.5,m:'walk',t:'運転席ドアを開ける',fn:()=>{DR().driver.t=1;DR().driver.h=0;sfx.door()},c:()=>DR().driver&&DR().driver.t<.5&&still()});
    IA.push({pos:dp,r:2.6,m:'walk',t:'運転席ドアを閉める',low:true,fn:()=>{DR().driver.t=0;sfx.door()},c:()=>DR().driver&&DR().driver.o>.9});
    IA.push({x:0,z:0,r:1e9,m:'inside',t:'車中泊する（朝まで眠る）',fn:sleepCar,c:()=>still()&&(env.e<4||S.energy<40||S.time<4.5)});
    IA.push({x:0,z:0,r:1e9,m:'inside',t:'外に出る',fn:()=>G.exitInside(),low:true})}
  IA.push({x:0,z:0,r:1e9,m:'drive',get t(){return (S.slot||0)>=3?`車中泊する（ここ：${siteAt().n}）`:'車中泊する（朝まで眠る）'},fn:sleepCar,c:()=>Math.abs(CAR.vx)<.3&&((S.slot||0)>=3||S.energy<=15),low:true})}
let curIA=null;
let prevIA=null;
function iaUpdate(){curIA=null;if(menuOpen||busy)return xP.style.display='none';const m=G.mode,fx=m==='drive'?CAR.x:W.x,fz=m==='drive'?CAR.z:W.z;let best=1e9;
  for(const a of IA){if(a.m!==m||(a.c&&!a.c()))continue;const ap=a.pos?a.pos():null,d=Math.hypot(fx-(ap?ap[0]:a.x),fz-(ap?ap[1]:a.z));if(d<a.r*(a===prevIA?1.25:1)){const sc=a.low?1e8:d;if(sc<best){best=sc;curIA=a}}}   // いちど出たボタンは少し離れるまで消さない（境目でちらつかないように）
  prevIA=curIA;
  if(curIA){xP.style.display='block';xP.innerHTML=(TOUCH?'':'<kbd>E</kbd>')+curIA.t+(TOUCH?'　<small>タップ</small>':'')}else xP.style.display='none'}
function interact(){if(busy)return;if(curIA){sfx.ui();(S.did||(S.did={}))[curIA.t]=S.day;curIA.fn()}}

/* ================= title / flow ================= */
function saveNow(){S.car={x:CAR.x,z:CAR.z,yaw:CAR.yaw};G.save()}
function toTitle(){G.mode='title';document.body.classList.remove('play');$('#hud').classList.add('hide');xT.style.display='flex';const bt=xT.querySelector('.bt');bt.innerHTML='';
  const add=(t,fn,pri)=>{const b=document.createElement('button');b.textContent=t;if(pri)b.className='pri';b.onclick=()=>{ac();if(!SND.ctx||!toTitle.snd){toTitle.snd=1;SND.on=true}setVol();ambInit();sfx.ui();fn()};bt.appendChild(b)};
  if(S.started)add('つづきから（'+S.day+'日目）',cont,true);add('はじめから',newGame,!S.started);add('画質：'+QN[S.quality],()=>{S.quality=S.quality==='high'?'mid':S.quality==='mid'?'low':'high';applyQuality();G.save();toTitle()});add('あそびかた',()=>{$('#help').style.display='flex'})}
// 遊びはじめたら音を出す（はじめの操作のあとでないと、ブラウザは音を鳴らせない）。BGMは、自分で止めていなければ おまかせで流す
function soundOn(){try{ac();if(!SND.on){SND.on=true;if(!(S.vol>0))S.vol=.8;setVol()}let n=0;const go=()=>{try{if(S.bgmOn===false)return;if(window.__extra){if(!window.__extra.B.on)window.__extra.bgmPlay(null)}else if(n++<20)setTimeout(go,400)}catch(e){}};setTimeout(go,400)}catch(e){}}   /* BGMの部品の読みこみが終わるまで、少し待って流す */
function newGame(){const keep={quality:S.quality,vol:S.vol,tut1:S.tut1};   /* ルールの説明は、2回目の旅からは出さない */for(const k in S)delete S[k];Object.assign(S,JSON.parse(JSON.stringify(DEF)),keep);SV.stamps.length=0;
  const P=G.PCK,[a,b]=toWorld(4,4,P.yaw);Object.assign(CAR,{x:P.x+a,z:P.z+b,yaw:P.yaw,vx:0,vy:0,r:0,gear:1,rev:false});CAR.y=terrH(CAR.x,CAR.z);const[c,d]=toWorld(-3,-2,P.yaw);W.x=P.x+c;W.z=P.z+d;W.y=groundY(W.x,W.z);W.yaw=P.yaw;
  // 導入は短く：運転席からはじまり、道の駅へ向かう道の上。着せ替えは、あとでメニューからできる
  {const q=G.roadAt(.985,1,-1.8);Object.assign(CAR,{x:q.x,z:q.z,yaw:q.yaw});CAR.y=groundY(q.x,q.z);W.x=q.x;W.z=q.z;W.y=CAR.y;W.yaw=q.yaw}
  soundOn();
  xT.style.display='none';G.closeCreator();G.enterCar();S.started=true;S.time=7;S.slot=0;S.slotPlace=null;statDraw();qDraw();
  setTimeout(()=>{if(!S.tut1)setTimeout(()=>{if(!S.tut1&&!menuOpen){S.tut1=1;rules(true)}},3600);showTitle('くるま旅日和','1日目・朝　丘のまちへ',3200);G.toast(TOUCH?'左のスティックを上へ倒すと走り、下へ倒すと止まります':'W で進む・離すと ゆっくり止まる・S でブレーキ・A/D でハンドル')},700)}
function cont(){if(S.car){Object.assign(CAR,{x:S.car.x,z:S.car.z,yaw:S.car.yaw,vx:0,vy:0,r:0});CAR.y=terrH(CAR.x,CAR.z)}const[a,b]=G.doorPoint();W.x=a;W.z=b;W.y=groundY(a,b);W.yaw=CAR.yaw;xT.style.display='none';G.closeCreator();soundOn();G.toast('おかえりなさい！ 旅のつづきを楽しもう')}
G.hooks.start=toTitle;
let tA=0;
G.hooks.cam=dt=>{if(G.mode!=='title')return false;tA+=.035*(dt||.016);const P=G.PCK,r=46;cam.position.set(P.x+Math.cos(tA)*r,P.h+13+Math.sin(tA*.7)*3,P.z+Math.sin(tA)*r);cam.lookAt(P.x,P.h+3,P.z);if(cam.fov!==50){cam.fov=50;cam.updateProjectionMatrix()}return true};
G.hooks.key=c=>{
  if(fishing&&(c==='KeyE'||c==='Space')){fishHit();return true}
  if(menuOpen){if(c==='Escape'&&!fishing||c==='Escape')closeMenu();return true}
  if($('#help').style.display==='flex'){if(c==='Escape')$('#help').style.display='none';return true}
  if(busy)return true;
  if(!['walk','drive','inside'].includes(G.mode))return false;
  if(c==='Escape'){pauseMenu();return true}if(c==='KeyE'){interact();return true}if(c==='KeyP'){photo();return true}
  return false};
G.hooks.stamp=p=>{addXp(30);sfx.ok();qCheck()};

/* ================= main update ================= */
let prevMode='',acc=0,lapAcc=0,lastIdx=-1,warn={},uiT=0,saveT=0,stepN=0,hitPrev=0;
G.hooks.update=(dt,rdt,now)=>{
  U.time.value+=rdt;const m=G.mode,playing=m==='walk'||m==='drive'||m==='inside';
  if(m!==prevMode){if(playing&&(prevMode==='creator'||prevMode==='title')){document.body.classList.add('play');if(!S.started){S.started=true;S.time=9;banner('旅のはじまり','右上の「旅のしおり」を目安に、丘のまちをめぐろう');G.save()}statDraw();qDraw()}
    if(!playing)document.body.classList.remove('play');if((m==='drive'&&prevMode==='walk')||(m==='walk'&&prevMode==='drive'))sfx.door();prevMode=m}
  G.slowStart=playing&&!S.firstArr&&!(S.dist>400);   /* はじめての到着までは、ゆっくり走る（定速走行なし） */
  if(playing&&dt>0&&!busy){slotTick(dt,m);nightTick(dt,m);
    const hrs=dt/60;/* 元気と満腹は、遊んだ時間ではなく「手」で減る（useSlot）。走ったり歩いたりしている時間は減らない */
    if(m==='drive'){const d=Math.abs(CAR.vx)*dt;S.dist+=d;S.fuel=Math.max(0,S.fuel-d*.013-CAR.thr*dt*.005);
      const q=roadQ(CAR.x,CAR.z);if(q.i>=0&&q.d<HW+1){if(lastIdx>=0){let di=q.i-lastIdx;if(di>RN/2)di-=RN;if(di<-RN/2)di+=RN;lapAcc+=di;if(Math.abs(lapAcc)>RN*.96){S.lap++;lapAcc=0;G.toast('丘の道を1周しました！');qCheck()}}lastIdx=q.i}
      if(CAR.hit>.35&&hitPrev<=.35){S.hits++}hitPrev=CAR.hit}
    G.noFuel=S.fuel<=0;
    const w=(k,c,msg)=>{if(c&&!warn[k]){warn[k]=1;G.toast(msg);sfx.ng()}else if(!c)warn[k]=0};
    w('fuel',S.fuel<15&&S.fuel>0,'⛽ 燃料がのこりわずか。道の駅の給油所へ！');w('fuel0',S.fuel<=0,'⛽ ガス欠！… 「ひと休み」するとJAFが少し分けてくれます');w('food',S.food<15,'🍙 おなかがすいた… 道の駅で何か食べよう');w('en',S.energy<15,'😪 ねむい… 車を止めて車中泊しよう');
    if(m==='walk'){const st=Math.floor(G.ch.ph/Math.PI);if(st!==stepN&&W.v>.4){stepN=st;const q=roadQ(W.x,W.z);noise(.05,q.d<HW?900:400,W.v>2.5?.16:.09,1.2,q.d<HW?'bandpass':'lowpass')}}
    acc+=dt;if(acc>1){acc=0;qCheck()}}
  if(S.fuel<=0&&busy&&false){}
  autoQ(rdt,playing);tutUpdate(rdt,playing);wxUpdate(dt,rdt,playing);envUpdate();grassUpdate();fxUpdate(dt);trafficUpdate(playing?dt:rdt*(m==='title'?1:0));animalUpdate(rdt);birdUpdate(rdt,U.time.value);fishUpdate(rdt);ambUpdate(rdt,env.dark);
  uiT-=rdt;if(uiT<0){uiT=.25;if(playing){statDraw();iaUpdate()}else xP.style.display='none';
    if(bT<=0&&bQ.length){const[t,s]=bQ.shift();xB.innerHTML=`<b>${t}</b><span>${s}</span>`;xB.classList.add('show');bT=3.6}}
  if(bT>0){bT-=rdt;if(bT<=0)xB.classList.remove('show')}
  saveT+=rdt;if(saveT>6&&playing){saveT=0;saveNow()}
  // 画質の変更は自動調整の設定を尊重する autoQ に一本化。
};
// ガス欠の救済
const _rest=rest;G.hooks.timeBtn=()=>{if(S.fuel<=0){S.fuel=12;G.toast('ロードサービスが燃料を少し分けてくれた')}_rest()};
/* 軽量化：影の描き直しを、標準は2コマに1回・軽いは3コマに1回にする（きれい は毎コマ） */
let shN=0;
G.hooks.render=()=>{
  // camUpdate 後の位置で草の配置と視野判定をそろえる。
  grass.userData.u.camP.value.copy(cam.position);
  grass.userData.cull();
  R.shadowMap.autoUpdate=true;   /* 影は毎フレーム描き直す（間引くと、人物について動く太陽と影がずれてプルプル震えるため） */if(composer)composer.render();else R.render(scene,cam);if(snap)doSnap()};
addEventListener('pagehide',()=>{if(G.mode==='walk'||G.mode==='drive')saveNow()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&(G.mode==='walk'||G.mode==='drive'))saveNow()});
applyQuality();envUpdate();statDraw();qDraw();
xP.style.cursor='pointer';xP.style.pointerEvents='auto';xP.onclick=()=>interact();
// ===== 画面をすっきり：ボタンは「メニュー・写真・視点・乗る」の4つだけ。ほかはメニューの中へ。情報は左上に小さくまとめる =====
{const st=document.createElement('style');st.id='uiMin';st.textContent=`
#tl{left:8px!important;top:8px!important;font-size:12px!important;line-height:1.3!important;padding:5px 10px!important;white-space:nowrap;border-radius:14px!important}
#tl b{font-size:13px!important}#tl br{display:none}#tl b::after{content:'　'}
#xStat{left:8px!important;top:40px!important;min-width:0!important;padding:4px 10px!important;font-size:12px!important;border-radius:14px!important}
#xStat .row{display:flex;align-items:center;gap:8px;white-space:nowrap}#xStat .lv{opacity:.8;font-size:11px}#xStat .g{display:flex;align-items:center;gap:2px;font-size:11px}#xStat .g .b{width:34px;flex:none;height:6px}
#xQ{left:8px!important;right:auto!important;top:72px!important;max-width:min(270px,62vw)!important;font-size:11.5px!important;padding:4px 10px!important;pointer-events:auto!important;cursor:pointer;border-radius:14px!important;line-height:1.45!important}
#xQ div{padding-left:0!important;text-indent:0!important;margin:0!important}#xQ .ng{color:#ffd27a}#clock .sl{color:#ffd27a}#xQ .q1{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#xQ .tg{opacity:.6;margin-left:6px}#xQ .more{display:none;margin-top:2px!important}#xQ.open .more{display:block}#xQ.open .q1{white-space:normal}
#xPet{top:102px!important;left:8px!important;border-radius:14px!important}
#view,#bDress,#bTime,#bSnd,#bHelp,#bPet,#bRadio,#bBgm,#bProp,#bMeet,#bMore,#bAct{display:none!important}
#tr{right:8px!important;top:8px!important;max-width:none!important;gap:6px!important;flex-wrap:nowrap!important;align-items:center}
#tr small{display:none!important}
#tr button{width:40px;height:40px;padding:0!important;border-radius:50%!important;font-size:18px!important;line-height:1!important}
#tr #bRide{width:auto!important;border-radius:20px!important;padding:0 14px!important;font-size:13px!important;font-weight:bold}
#mini{width:132px!important;height:132px!important;left:8px!important;bottom:8px!important;opacity:.92}
#toast{top:52px!important;font-size:14px!important}
@media(max-width:760px){#mini{width:104px!important;height:104px!important}#xQ{max-width:58vw!important}#toast{top:104px!important;font-size:13px!important}}
#tl{max-width:calc(100vw - 196px);overflow:hidden;text-overflow:ellipsis}
#pbB{right:92px!important;bottom:110px!important;width:72px!important;height:42px!important;font-size:11px!important;border-radius:12px!important}
@media(max-width:760px){#stampc{display:none}#clock::after{content:''}}
@media(max-height:520px){#xQ{right:auto!important;max-width:min(270px,44vw)!important}#mini{width:96px!important;height:96px!important}#joy{bottom:8px!important;left:116px!important}#pbB{right:178px!important;bottom:10px!important}#runB{right:16px!important;bottom:16px!important}#gas{bottom:92px!important;height:min(190px,calc(100vh - 150px))!important}}`;document.head.appendChild(st);
  const set=(id,ic,tt)=>{const b=$(id);if(b){b.innerHTML=ic;b.title=tt}};set('#bMenu','☰','メニュー');set('#bPhoto','📷','写真を撮る（P）');set('#bView','👁','視点を切りかえる（C）');
  xQ.onclick=()=>xQ.classList.toggle('open')}
// ===== 画面の整理：左上は1枚のカード、お知らせは上の細い帯、まん中は空ける。運転中の案内は前方のHUDだけにする =====
{const st=document.createElement('style');st.id='uiLay';st.textContent=`
#hudL{position:fixed;left:8px;top:8px;z-index:6;display:none;flex-direction:column;gap:3px;background:rgba(18,22,30,.72);color:#fff;border-radius:14px;padding:6px 11px;max-width:min(330px,46vw);box-shadow:0 2px 10px rgba(0,0,0,.25);backdrop-filter:blur(4px)}
#hudL>#tl,#hudL>#xStat,#hudL>#xQ,#hudL>#xPet{position:static!important;background:none!important;box-shadow:none!important;border:0!important;padding:0!important;margin:0!important;min-width:0!important;max-width:none!important;left:auto!important;top:auto!important;border-radius:0!important;backdrop-filter:none!important}
#hudL>#tl{font-size:12px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hudL>#xQ{border-top:1px solid rgba(255,255,255,.14)!important;padding-top:3px!important}
#hudL>#xPet{font-size:11px!important;border-top:1px solid rgba(255,255,255,.14)!important;padding-top:3px!important}#hudL>#xPet .ev{margin:0!important;padding:0!important;border:0!important}
#xB{top:10px!important;width:auto!important;max-width:min(520px,60vw);padding:6px 18px!important;border-radius:20px!important;white-space:nowrap}#xB b{display:inline!important;font-size:15px!important;margin-right:10px}#xB span{font-size:12.5px!important}
#toast{top:52px!important;font-size:14px!important;max-width:min(560px,62vw)!important;padding:6px 16px!important;border-radius:18px!important}
#xHud{top:96px!important;pointer-events:auto!important;cursor:pointer}
body.drv #xNav{display:none!important}
#pbB{right:176px!important;bottom:18px!important;width:68px!important;height:40px!important;font-size:11px!important;border-radius:12px!important}
#hint{bottom:14px!important;font-size:13px!important;padding:5px 14px!important}
#hudL>#xPet,#hudL>#xPet .ev{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#xNav{width:max-content!important;max-width:min(560px,92vw)!important}#xNav .tx{min-width:0;overflow:hidden}#xNav .tx b,#xNav .tx small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
@media(max-width:760px){
 #hudL{top:56px;max-width:calc(100vw - 16px);padding:5px 9px;gap:2px}#hudL>#tl{font-size:11.5px!important}#hudL>#xQ{font-size:10.5px!important}
 #xB{top:166px!important;max-width:94vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:5px 12px!important}#xB b{font-size:13px!important;margin-right:6px}#xB span{font-size:11.5px!important}
 #toast{top:204px!important;max-width:92vw!important;font-size:12.5px!important}
 #xHud{top:244px!important}#xNav{top:244px!important;bottom:auto!important}
 #pbB{right:92px!important;bottom:112px!important}}
@media(max-height:520px){
 #hudL{top:8px;max-width:30vw}#hudL #xStat .g .b{width:20px!important}
 #xB{top:8px!important;max-width:40vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#xB b{display:inline!important;font-size:13px!important}#xB span{font-size:11.5px!important}
 #toast{top:46px!important;max-width:40vw!important;font-size:12px!important}#xHud{top:84px!important}#xNav{top:84px!important;bottom:auto!important}
 #pbB{right:178px!important;bottom:10px!important}}`;document.head.appendChild(st)}
const hudL=document.createElement('div');hudL.id='hudL';document.body.appendChild(hudL);
function layTick(){for(const id of['tl','xStat','xQ','xPet']){const e=document.getElementById(id);if(e&&e.parentNode!==hudL)hudL.appendChild(e)}
  const on=['walk','drive','inside'].includes(G.mode)&&!document.getElementById('hud').classList.contains('hide');hudL.style.display=on?'flex':'none';const tl=document.getElementById('tl');if(tl)tl.style.display=on?'':'none'}
setInterval(layTick,400);

/* ================= 画面の表示をすっきりと：メッセージは画面の上にまとめ、数字の小さな窓は画面の端へ ================= */
{const st=document.createElement('style');st.textContent=`
#xTop{position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:9;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;max-width:min(540px,50vw);width:max-content;transition:top .2s,left .25s,opacity .25s}
#xTop>*{position:static!important;transform:none!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;margin:0!important;max-width:100%!important}
#xTop #toast{font-size:13px!important;padding:4px 12px!important;border-radius:12px;background:rgba(18,22,30,.82);white-space:normal}
#xTop #toast:not(.show){display:none}
#xTop #xTut{font-size:12.5px!important;padding:4px 6px 4px 10px!important;pointer-events:auto}
#xTop #xNav{font-size:12px!important;padding:3px 10px 3px 4px!important;pointer-events:auto}#xTop #xNav .ar{width:24px!important;height:24px!important}#xTop #xNav .ar svg{width:16px!important;height:16px!important}
#xTop #xHud{gap:6px!important;padding:3px 10px;border-radius:12px;background:rgba(10,20,30,.55);text-shadow:none!important}#xTop #xHud svg{width:24px!important;height:24px!important;filter:none!important}
#xTop #xHud>div{display:flex;align-items:baseline;gap:8px}#xTop #xHud .big{font-size:15px!important}#xTop #xHud .big small{font-size:11px!important}#xTop #xHud .sub{font-size:12px!important;margin:0!important}#xTop #xHud .rest{display:none!important}
#xTop #xB{padding:5px 14px!important;font-size:13px!important}#xTop #xB *{font-size:inherit!important}
#xEv{display:none;font-size:12px;padding:4px 12px;border-radius:12px;background:rgba(18,22,30,.82);color:#fff;text-align:center}
#xCine .ttl{bottom:auto!important;top:calc(9vh + 8px)}#xCine .ttl b{font-size:min(5vw,30px)!important}#xCine .ttl span{font-size:min(3vw,14px)!important}
/* 状態の窓：数字だけの小さな1行 */
#xStat{min-width:0!important;font-size:11px!important;padding:3px 8px!important;left:6px!important;top:6px!important}
#xStat .g.n{display:inline-flex;align-items:center;gap:2px;margin-left:6px}#xStat .g.n em{font-style:normal;font-weight:bold}
#xPet{font-size:10.5px!important;min-width:0!important;padding:4px 8px!important}#xPet .pn{display:inline-block;margin-right:8px}
/* 速さの窓：数字だけ、小さく右下のすみへ */
#meter{right:6px!important;bottom:6px!important;min-width:0!important;padding:4px 10px!important}#meter .spd{font-size:24px!important}#meter .u{font-size:10px!important}#meter .rpm{display:none!important}#meter .sub{font-size:10px!important;margin-top:1px!important}
body.lefty #meter{left:6px!important;right:auto!important}
/* アクセルのスライドは使わない（運転はスティックで） */
#gas{display:none!important}`;document.head.appendChild(st)}
function topStack(){let t=document.getElementById('xTop');if(!t){t=document.createElement('div');t.id='xTop';document.body.appendChild(t)}
  if(!document.getElementById('xEv')){const e=document.createElement('div');e.id='xEv';t.appendChild(e)}
  for(const id of['xB','xTut','toast','xEv','xNav','xHud']){const e=document.getElementById(id)||(id==='xTut'?xTut:null);if(e&&e.parentNode!==t)t.appendChild(e)}}
xTut.id='xTut';topStack();setInterval(topStack,1500);
/* 上のメッセージ列を、左上の状態ウィンドウ・右上のボタン・ほかのパネルと重ならない所に置く。
   左右のあいだに十分なすき間があればそこへ、せまい時（スマホなど）は、それらの下にまとめて置く */
function placeTop(){const t=document.getElementById('xTop');if(!t)return;const vw=innerWidth,vh=innerHeight,mid=vw/2;let L=6,R=vw-6,B=0;const obs=[];
  for(const id of['hudL','tr','xStat','xPet']){const e=document.getElementById(id);if(!e||t.contains(e))continue;const r=e.getBoundingClientRect(),s=getComputedStyle(e);if(r.width<2||r.height<2||s.display==='none'||s.visibility==='hidden'||r.top>innerHeight*.4||r.width>vw*.6&&r.height>innerHeight*.5)continue;obs.push(r)}
  for(const r of obs){if((r.left+r.right)/2<mid)L=Math.max(L,r.right+8);else R=Math.min(R,r.left-8);B=Math.max(B,r.bottom+6)}
  const st=t.style,cands=[];
  if(R-L>=300)cands.push([(L+R)/2,6,Math.min(540,R-L)]);
  cands.push([mid,B,Math.min(540,vw-16)]);
  // キャラクターと重なるときは、キャラクターの左右のあいている側へ（幅をせまくして）置く
  const cr=window.__avdOff?null:charRect();
  if(cr)for(const[a,b]of[[6,cr.left-10],[cr.right+10,vw-6]]){if(b-a<170)continue;let tp=6;for(const r of obs)if(r.left<b&&r.right>a)tp=Math.max(tp,r.bottom+6);cands.push([(a+b)/2,tp,Math.min(540,b-a)])}
  const put=c=>{st.maxWidth=c[2]+'px';const w=t.offsetWidth,h=t.offsetHeight;return{left:c[0]-w/2,right:c[0]+w/2,top:c[1],bottom:c[1]+h,h}};   // 幅だけ変えて大きさを測る（位置は最後に1回だけ動かす）
  let pick=null,fb=null;
  if(cr){const order=AVD.topI!=null&&AVD.topI<cands.length?[AVD.topI,...cands.keys()]:[...cands.keys()];
    for(const i of order){const q=put(cands[i]);if(q.h<2){pick=i;break}if(q.bottom<vh-4&&!ovl(q,cr,6)){pick=i;break}
      const ov=Math.max(0,Math.min(q.right,cr.right)-Math.max(q.left,cr.left))*Math.max(0,Math.min(q.bottom,cr.bottom)-Math.max(q.top,cr.top));if(!fb||ov<fb.ov)fb={i,ov}}}
  const i=pick!=null?pick:fb?fb.i:0;AVD.topI=cr?i:null;AVD.topR=put(cands[i]);st.left=cands[i][0]+'px';st.top=cands[i][1]+'px';
  // どこにも置けないときだけ、少し透かして下のキャラクターが見えるようにする
  st.opacity=pick==null&&fb&&fb.ov>0?'.55':''}
addEventListener('resize',placeTop);   /* あとから作られる案内（ナビなど）も上の列へ入れる */

/* ================= メッセージが自分のキャラクターに重ならないようにする =================
   キャラクターの画面上の範囲（頭〜足、両手）を求め、案内やお知らせがそこに重なるときは、
   上の列（お知らせ・ナビ・チュートリアル）はキャラクターの横へ、下の案内（E キーの操作や乗車のヒント）は
   上・下・左右のうち一番少ない移動ですむ、ほかの表示ともぶつからない場所へ、すっとずらす */
const AVD={ids:['xP','hint'],hud:['hudL','tr','mini','joy','runB','pbB'],v:null,topI:null,topR:null};
function charRect(){const ch=G.ch,cam=G.cam,mode=G.mode;if(!ch||!cam||!ch.J||!ch.J.head||!(mode==='walk'||mode==='inside')||document.body.classList.contains('cine'))return null;
  if(ch.root&&!ch.root.visible)return null;const V=AVD.v||(AVD.v=new THREE.Vector3()),cp=cam.getWorldPosition(new THREE.Vector3()),J=ch.J;
  if(cp.distanceTo(J.head.getWorldPosition(V))<.55)return null;   // 一人称のときは本人が映らない
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,n=0;const W=innerWidth,H=innerHeight;
  for(const[j,up]of[[J.head,.2],[J.head,0],[J.hips,0],[J.wrL,0],[J.wrR,0],[J.toL,-.04],[J.toR,-.04],[J.anL,0],[J.anR,0],[J.shL,0],[J.shR,0]]){if(!j)continue;j.getWorldPosition(V);V.y+=up;V.project(cam);if(V.z>1||V.z<-1)continue;
    const x=(V.x+1)/2*W,y=(1-V.y)/2*H;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);n++}
  if(n<3)return null;const pw=Math.max(10,(x1-x0)*.18);x0-=pw;x1+=pw;y0-=8;y1+=8+(y1-y0)*.05;
  if(x1<0||x0>W||y1<0||y0>H)return null;return{left:x0,right:x1,top:y0,bottom:y1}}
const ovl=(a,b,m=0)=>a.left<b.right+m&&a.right>b.left-m&&a.top<b.bottom+m&&a.bottom>b.top-m;
function avoidChar(){if(window.__avdOff)return;const cr=charRect(),W=innerWidth,H=innerHeight,placed=[];
  if(AVD.topR&&AVD.topR.h>1)placed.push(AVD.topR);
  const hud=[];for(const id of AVD.hud){const e=document.getElementById(id);if(!e)continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.width>W*.6&&r.height>H*.5||getComputedStyle(e).display==='none')continue;hud.push(r)}
  for(const id of AVD.ids){const e=document.getElementById(id);if(!e)continue;const s=e.style;
    if(!s.transition.includes('translate'))s.transition=(s.transition?s.transition+',':'')+'translate .25s ease-out';
    const cur=e._avd||[0,0],r0=e.getBoundingClientRect(),cs=getComputedStyle(e);
    if(!cr||r0.width<2||cs.display==='none'){if(cur[0]||cur[1]){e._avd=[0,0];s.translate=''}continue}
    // 移動前の（本来の）位置。すべっている途中でも、いま実際にずれている量を差し引く
    const tv=(cs.translate&&cs.translate!=='none'?cs.translate.split(' ').map(parseFloat):[0,0]);const ax=tv[0]||0,ay=tv[1]||0;
    const r={left:r0.left-ax,right:r0.right-ax,top:r0.top-ay,bottom:r0.bottom-ay};
    const bad=q=>q.left<6||q.right>W-6||q.top<4||q.bottom>H-4||hud.some(o=>ovl(q,o,4))||placed.some(o=>ovl(q,o,4));
    let mv=[0,0];
    if(ovl(r,cr,6)){const c=[[0,cr.bottom+10-r.top,1],[0,cr.top-10-r.bottom,1.05],[cr.right+12-r.left,0,1.25],[cr.left-12-r.right,0,1.25]];
      // ずらしてもほかの表示とぶつかるなら、少しずつ先へ
      let best=null;for(const[dx,dy,wt]of c){for(let k=0;k<5;k++){const ex=k*24*Math.sign(dx),ey=k*24*Math.sign(dy),q={left:r.left+dx+ex,right:r.right+dx+ex,top:r.top+dy+ey,bottom:r.bottom+dy+ey};
          if(bad(q))continue;const cost=(Math.abs(dx+ex)+Math.abs(dy+ey))*wt;if(!best||cost<best.c)best={c:cost,m:[dx+ex,dy+ey]};break}}
      if(best)mv=best.m}
    // 小さなゆれで行ったり来たりしないよう、ほとんど同じなら今のまま
    if(Math.abs(mv[0]-cur[0])<6&&Math.abs(mv[1]-cur[1])<6)mv=cur;
    if(mv[0]!==cur[0]||mv[1]!==cur[1]){e._avd=mv;s.translate=(mv[0]||mv[1])?Math.round(mv[0])+'px '+Math.round(mv[1])+'px':''}
    placed.push({left:r.left+mv[0],right:r.right+mv[0],top:r.top+mv[1],bottom:r.bottom+mv[1]})}}
setInterval(()=>{placeTop();avoidChar()},150);window.__avoidChar=avoidChar;window.__charRect=charRect;

/* ================= 動かない建物や小物をまとめて描く（描く回数を大きく減らして、軽くなめらかにする） =================
   しばらく様子を見て、位置も見た目も変わらない部品だけを、同じ材質どうし1つの形にまとめる。動くもの・透けるもの・特別な描き方のものはそのまま */
let mergedOnce=false;
function staticMerge(){if(mergedOnce)return;mergedOnce=true;const sc=G.scene,skip=new Set([G.terrain,G.car,G.ch&&G.ch.root,sky,grass].filter(Boolean)),cand=[];
  for(const top of sc.children){if(skip.has(top)||!top.isObject3D)continue;let bad=false;top.traverse(o=>{if(o.isSkinnedMesh||o.isBone||o.isInstancedMesh||o.isPoints||o.isLine||o.isSprite||o.isLight&&o.castShadow)bad=true});if(bad)continue;
    top.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry||o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length)return;const m=o.material;
      if(m.transparent||m.userData.vtx||m.onBeforeCompile&&/begin_vertex|position/.test(m.onBeforeCompile.toString())||m.isShaderMaterial||o.hasOwnProperty('onBeforeRender'))return;
      let v=true;for(let p=o;p;p=p.parent)if(p.visible===false)v=false;if(!v)return;cand.push({o,m:o.matrixWorld.clone(),top})}),top.userData._mc=1}
  return cand}
function staticMergeFinish(cand){const sc=G.scene,bySig=new Map();let removed=0;
  // 様子を見ているあいだに動いた・消えた部品がある場所（まとまり）は、まとめない
  const moved=new Set();for(const c of cand){c.o.updateMatrixWorld(true);let v=true;for(let p=c.o;p;p=p.parent)if(p.visible===false)v=false;if(!v||!c.o.matrixWorld.equals(c.m)||!c.o.parent)moved.add(c.top)}
  for(const c of cand){if(moved.has(c.top))continue;const g=c.o.geometry,mt=c.o.material;if(c.o.matrixWorld.determinant()<0&&mt.side!==THREE.DoubleSide)continue;
    const a=Object.keys(g.attributes).filter(k=>MKEEP.includes(k)).sort().map(k=>k+g.attributes[k].itemSize).join(','),key=mt.uuid+'|'+a+'|'+(g.index?1:0)+'|'+(c.o.castShadow?1:0)+(c.o.receiveShadow?1:0)+'|'+c.o.renderOrder;
    let L=bySig.get(key);if(!L)bySig.set(key,L=[]);L.push(c)}
  for(const L of bySig.values()){if(L.length<2)continue;const gs=[];let n=0;for(const c of L){const g=c.o.geometry.clone();g.applyMatrix4(c.o.matrixWorld);for(const k of Object.keys(g.attributes))if(!MKEEP.includes(k))g.deleteAttribute(k);gs.push(g);n+=g.attributes.position.count}
    if(n>500000)continue;let mg=null;try{mg=mergeGeometries(gs,false)}catch(e){}for(const g of gs)g.dispose();if(!mg)continue;mg.computeBoundingSphere();
    const m=new THREE.Mesh(mg,L[0].o.material);m.castShadow=L[0].o.castShadow;m.receiveShadow=L[0].o.receiveShadow;m.renderOrder=L[0].o.renderOrder;m.matrixAutoUpdate=false;m.name='merged';sc.add(m);
    const grp={m,L,dead:false};MG.push(grp);
    for(const c of L){c.o.userData.grp=grp;watchVis(c.o,grp);c.o.visible=false;c.o.userData.merged=1;removed++}}
  console.log('static merge: cand',cand.length,'moved tops',moved.size,'hid',removed,'meshes into',MG.length,'groups')}
const MKEEP=['position','normal','uv','uv1','color','tangent'],MG=[];
// まとめた部品の「表示/非表示」がゲームの中で切り替えられたら、そのまとまりを元に戻す
function watchVis(o,grp){let lv=true;o.userData._lv=()=>lv;o._mv=true;Object.defineProperty(o,'visible',{configurable:true,get(){return this._mv},set(v){if(grp.dead||!this.userData.merged){this._mv=v;lv=v;return}if(v!==lv){lv=v;unmerge(grp)}}});o._mv=true}
function unmerge(grp){if(grp.dead)return;grp.dead=true;G.scene.remove(grp.m);grp.m.geometry.dispose();for(const c of grp.L){c.o.userData.merged=0;c.o._mv=c.o.userData._lv()}}
/* ================= 自分の人物が物のかげに隠れたら、さえぎっている物を半透明にする =================
   歩いているときと車内にいるとき、カメラから人物の頭・胸・腰へ見通しの線を引き、間にある物だけを少しずつ透かす。
   見通しがもどったら、少しずつ元の見た目にもどす。まとめて描いている建物にかかったら、そのまとまりを元にもどしてから透かす */
window.__OCC=null;const OCC={list:[],t:0,fade:new Map(),rc:new THREE.Raycaster(),hit:new Set(),v:new THREE.Vector3(),d:new THREE.Vector3(),last:0};
function occList(){const sc=G.scene,ch=G.ch,out=[];if(!sc)return out;
  const skip=new Set([sky,grass].filter(Boolean));
  const walk=(o,vis)=>{if(skip.has(o)||(ch&&o===ch.root))return;vis=vis&&o.visible;
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.geometry&&o.name!=='merged'&&(vis||(o.userData.merged&&o.userData.grp&&!o.userData.grp.dead))){
      const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const sc_=o.matrixWorld.getMaxScaleOnAxis();if(g.boundingSphere&&g.boundingSphere.radius*sc_<25&&!(o.material&&o.material.isShaderMaterial&&!o.userData.occOk))out.push(o)}
    if(!vis&&!o.isMesh&&o.children.length&&!o.userData.merged){/* 見えないまとまりの中でも、まとめて描いている部品は調べる */}
    for(const c of o.children)walk(c,vis||!!c.userData.merged)};
  walk(sc,true);return out}
// 断面ビューなどで描かずに切り取っている所に当たったものは、さえぎっていないとみなす
function occClipped(h){const o=h.object,ms=Array.isArray(o.material)?o.material:[o.material];const m=Array.isArray(o.material)&&h.face?o.material[h.face.materialIndex]:ms[0];const cps=(m&&m.clippingPlanes||[]).concat(G.R&&G.R.clippingPlanes||[]);for(const P of cps)if(P.distanceToPoint(h.point)<0)return true;return false}
function occMat(m,a){const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;if(m.customProgramCacheKey)c.customProgramCacheKey=m.customProgramCacheKey;c.transparent=true;c.opacity=(m.opacity??1)*a;c.depthWrite=false;c.userData={...m.userData,occBase:m.opacity??1};return c}
// 3本の視線が届く範囲の物だけを、詳しい三角形判定に渡す。
// 動くドアや車もあるため、中心と半径は現在の行列から求める。
const occSphere=new THREE.Sphere(),occNear=[],occHits=[],occPoint=new THREE.Vector3();
function occCandidates(cp,joints){
  let reach=0;
  for(const j of joints)reach=Math.max(reach,j.getWorldPosition(occPoint).distanceTo(cp));
  occNear.length=0;
  for(const o of OCC.list){
    const bound=o.geometry.boundingSphere;
    if(bound){
      occSphere.copy(bound).applyMatrix4(o.matrixWorld);
      if(occSphere.center.distanceToSquared(cp)>(reach+occSphere.radius)**2)continue;
    }
    occNear.push(o);
  }
}
function occStep(dt){const mode=G.mode,ch=G.ch,cam=G.cam;const on=!window.__noOcc&&ch&&cam&&(mode==='walk'||mode==='inside')&&!document.body.classList.contains('cine');
  OCC.hit.clear();
  if(on){const now=performance.now();if(now-OCC.last>700){OCC.list=occList();OCC.last=now}
    const J=ch.J,pts=[J.head,J.spine,J.hips].filter(Boolean),cp=cam.getWorldPosition(new THREE.Vector3());
    const hd=J.head.getWorldPosition(OCC.v);if(cp.distanceTo(hd)>.55){   // 一人称（カメラが頭の中）のときは何もしない
      occCandidates(cp,pts);
      for(const j of pts){j.getWorldPosition(OCC.v);OCC.d.subVectors(OCC.v,cp);const L=OCC.d.length();if(L<.6)continue;OCC.d.divideScalar(L);
        OCC.rc.set(cp,OCC.d);OCC.rc.near=.05;OCC.rc.far=L-.22;occHits.length=0;const hs=OCC.rc.intersectObjects(occNear,false,occHits);for(const h of hs){if(occClipped(h))continue;OCC.hit.add(h.object)}}}}
  // まとめて描いている部品にかかったら、そのまとまりを元の部品にもどす（次の確認から、部品ごとに透かす）
  for(const o of OCC.hit)if(o.userData.merged&&o.userData.grp&&!o.userData.grp.dead){unmerge(o.userData.grp);OCC.last=0}
  for(const o of OCC.hit)if(!o.userData.merged&&!OCC.fade.has(o)&&o.material){const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.some(m=>!m||m.isShaderMaterial))continue;
    OCC.fade.set(o,{orig:o.material,a:1,mats:null})}
  const k=1-Math.exp(-dt*9);
  for(const[o,f]of OCC.fade){const want=OCC.hit.has(o)?.07:1;f.a+=(want-f.a)*k;if(Math.abs(f.a-want)<.01)f.a=want;
    if(f.a>=1){if(f.mats){o.material=f.orig;for(const m of f.mats)m.dispose()}OCC.fade.delete(o);continue}
    if(!f.mats){const ms=Array.isArray(f.orig)?f.orig:[f.orig];f.mats=ms.map(m=>occMat(m,f.a));o.material=Array.isArray(f.orig)?f.mats:f.mats[0]}
    for(const m of f.mats)m.opacity=m.userData.occBase*f.a}}
window.__OCC=OCC;{let tp=performance.now();const loop=()=>{const n=performance.now(),dt=Math.min(.1,(n-tp)/1000);tp=n;try{occStep(dt)}catch(e){console.warn('occ',e)}requestAnimationFrame(loop)};requestAnimationFrame(loop)}
// 1秒ごとに、まとめた部品の親（建物のまとまり）が動いたり、消えたりしていないか確かめる
setInterval(()=>{for(const grp of MG){if(grp.dead)continue;for(const c of grp.L){let ok=c.top.parent===G.scene;for(let p=c.o.parent;ok&&p;p=p.parent)if(p.visible===false)ok=false;if(ok&&!c.o.matrixWorld.equals(c.m))ok=false;if(!ok){unmerge(grp);break}}}},1000);
// 旅をはじめて少したったら、まとめる（建物や小物がすべてそろってから）
{let st=0,cand=null;setInterval(()=>{if(window.__noMerge||mergedOnce&&!cand)return;const m=G.mode;if(!['walk','drive','inside'].includes(m))return;st++;if(st===6&&!cand)cand=staticMerge();else if(st===10&&cand){staticMergeFinish(cand);cand=null}},1000)}
window.__plus={rules,useSlot,canSlot,tripScore,tripEnd,actualWx,dlog,diaryMenu,diaryCanvas,arriveFx,showTitle,slotNext,SLOT_N,siteAt,sitePlan,forecast,WX,setWx,IA,PUMP,S,env,NPC,ANIM,shop,sleepCar,photo,fishStart,fishHit,get fishing(){return fishing},fishUpdate,fishPress,catchCard,fishStop,setHold:v=>{fishHold=v},interact,get cur(){return curIA},pauseMenu,closeMenu,newGame,cont,applyQuality,Q,fade,envUpdate,setVol,SND:G.SND,menu,banner,addXp,qCheck,statDraw,pay,sfx};
import('./drive.js').catch(e=>console.warn('drive',e));
