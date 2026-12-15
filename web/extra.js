// BGM（シーンに合わせたオリジナル曲）・持ち物・旅先で出会う人たち・足音
import * as THREE from 'three';
const G=window.G,PL=window.__plus,{S,IA,Q}=PL,{CAR,W,POI,clamp,lerp,toWorld}=G;
const rnd=Math.random,pick=a=>a[Math.floor(rnd()*a.length)];
const hod=()=>S.time,isNight=()=>(PL.env&&PL.env.night>.55),wx=()=>(PL.WX&&PL.WX.type)||'clear';
const meXZ=()=>G.mode==='drive'||G.mode==='inside'?[CAR.x,CAR.z]:[W.x,W.z];
const nearPOI=()=>{const[mx,mz]=meXZ();let b=null,bd=1e9;for(const p of POI){const d=Math.hypot(p.x-mx,p.z-mz)-p.r;if(d<bd){bd=d;b=p}}return{p:b,d:bd}};
function topBtn(id,label,fn){const bd=document.getElementById('bDress');if(!bd)return null;const b=document.createElement('button');b.id=id;b.textContent=label;bd.parentNode.insertBefore(b,bd);b.onclick=fn;return b}

/* ================= BGM：音を重ねて作るオリジナル曲（和音のパッド・ベース・分散和音・メロディ・打楽器＋残響） ================= */
const SC={maj:[0,2,4,5,7,9,11],min:[0,2,3,5,7,8,10],dor:[0,2,3,5,7,9,10],mix:[0,2,4,5,7,9,10],lyd:[0,2,4,6,7,9,11]};
// 曲データ：key=主音(MIDI)、prog=1小節ごとの和音（音階の何番目か。7 を足すと七の和音）、a/b/c=1小節のメロディ（"拍位置:音の高さ:長さ"、高さは和音の根音からの音階上の距離）
const TR=[
 {id:'prep',n:'旅じたく',sc:'いつでも・着せ替え',bpm:96,key:60,s:'maj',prog:[0,4,5,3],arp:'up8',bass:'pulse',drum:'soft',lead:'bell',pad:1400,
  a:'0:4:2 2:5:2 4:7:4 8:5:2 10:4:2 12:2:4',b:'0:2:4 4:4:2 6:5:2 8:4:8',c:'0:7:2 2:5:2 4:4:2 6:2:2 8:1:4 12:2:4',form:'abacabcb'},
 {id:'station',n:'道の駅の朝',sc:'道の駅',bpm:104,key:55,s:'maj',prog:[0,3,0,4,5,3,1,4],arp:'alb',bass:'pulse',drum:'brush',lead:'flute',pad:1600,
  a:'0:2:2 2:4:2 4:7:2 6:4:2 8:5:4 12:4:4',b:'0:4:6 6:2:2 8:1:4 12:2:4',c:'0:7:4 4:8:2 6:7:2 8:5:2 10:4:2 12:2:4',form:'abacabac'},
 {id:'hills',n:'丘をこえて',sc:'ドライブ（昼）',bpm:118,key:62,s:'maj',prog:[0,4,5,3,0,2,3,4],arp:'up16',bass:'drive',drum:'drive',lead:'tri',pad:1800,
  a:'0:4:3 3:5:1 4:7:4 8:9:2 10:7:2 12:5:4',b:'0:7:2 2:5:2 4:4:4 8:2:2 10:4:2 12:5:4',c:'0:9:6 6:7:2 8:5:4 12:4:4',form:'abacabac'},
 {id:'breeze',n:'風のとおり道',sc:'ドライブ（昼・2）',bpm:110,key:57,s:'mix',prog:[0,6,3,0,0,6,3,4],arp:'up8',bass:'drive',drum:'drive',lead:'tri',pad:1700,
  a:'0:0:2 2:2:2 4:4:4 8:6:2 10:4:2 12:2:4',b:'0:4:4 4:7:4 8:6:2 10:4:2 12:4:4',c:'0:7:3 3:6:1 4:4:4 8:2:4 12:0:4',form:'abacabcb'},
 {id:'sunset',n:'夕やけドライブ',sc:'ドライブ（夕方）',bpm:84,key:53,s:'maj',prog:[10,4,9,5],arp:'up8',bass:'whole',drum:'soft',lead:'ep',pad:1200,
  a:'0:6:4 4:4:4 8:2:6 14:4:2',b:'0:4:6 6:5:2 8:4:8',c:'0:9:4 4:7:4 8:6:4 12:4:4',form:'abacabcb'},
 {id:'stars',n:'星空ハイウェイ',sc:'ドライブ・散歩（夜）',bpm:78,key:52,s:'min',prog:[0,5,2,6],arp:'up8',bass:'whole',drum:'soft',lead:'bell',pad:1000,
  a:'0:4:6 6:7:2 8:6:8',b:'0:2:4 4:4:4 8:7:8',c:'0:9:4 4:7:4 8:4:4 12:2:4',form:'abacabcb'},
 {id:'rain',n:'雨の日の窓',sc:'雨',bpm:72,key:50,s:'dor',prog:[7,10,7,10,6,3,7,4],arp:'alb',bass:'whole',drum:'none',lead:'ep',pad:900,
  a:'0:4:4 6:6:2 8:4:8',b:'2:2:2 4:4:4 8:1:8',c:'0:7:6 6:6:2 8:4:4 12:2:4',form:'abacabcb'},
 {id:'mist',n:'あさもやの道',sc:'早朝',bpm:66,key:58,s:'lyd',prog:[0,1,0,5],arp:'none',bass:'whole',drum:'none',lead:'flute',pad:1100,
  a:'0:4:8 8:3:4 12:2:4',b:'0:7:12 12:4:4',c:'0:2:4 4:3:4 8:4:8',form:'abacabcb'},
 {id:'lake',n:'そらいろの池',sc:'そらいろの池',bpm:76,key:52,s:'maj',prog:[0,2,3,0,5,3,0,4],arp:'updown',bass:'whole',drum:'none',lead:'bell',pad:1500,
  a:'0:7:4 4:4:4 8:2:8',b:'0:4:2 2:5:2 4:7:4 8:9:8',c:'0:9:4 4:7:2 6:5:2 8:4:8',form:'abacabcb'},
 {id:'fire',n:'焚き火のよる',sc:'キャンプ場（夜）',bpm:70,key:57,s:'min',prog:[0,3,6,2,5,3,4,0],arp:'alb',bass:'whole',drum:'none',lead:'flute',pad:800,
  a:'0:4:4 4:2:2 6:4:2 8:7:8',b:'0:6:4 4:4:4 8:2:8',c:'0:7:2 2:6:2 4:4:4 8:2:4 12:0:4',form:'abacabcb'},
 {id:'birch',n:'白樺のこもれび',sc:'キャンプ場・森',bpm:92,key:55,s:'maj',prog:[0,5,1,4],arp:'alb',bass:'pulse',drum:'shaker',lead:'flute',pad:1500,
  a:'0:2:2 2:4:2 4:5:4 8:4:2 10:2:2 12:4:4',b:'0:7:4 4:5:4 8:4:8',c:'0:4:2 2:2:2 4:1:4 8:2:8',form:'abacabcb'},
 {id:'waltz',n:'花ばたけのワルツ',sc:'ラベンダー畑・花畑',bpm:132,key:57,s:'maj',m:3,prog:[0,3,4,0,5,1,4,0],arp:'waltz',bass:'whole',drum:'none',lead:'bell',pad:1600,
  a:'0:4:4 4:5:4 8:7:4',b:'0:9:8 8:7:4',c:'0:7:4 4:4:4 8:2:4',d:'0:4:12',form:'abcdabcd'},
 {id:'patch',n:'パッチワークの丘',sc:'展望台・一本木・峠',bpm:100,key:60,s:'lyd',prog:[0,1,5,4],arp:'up8',bass:'pulse',drum:'soft',lead:'tri',pad:2000,
  a:'0:4:4 4:7:4 8:9:6 14:7:2',b:'0:7:2 2:6:2 4:4:4 8:3:4 12:4:4',c:'0:9:8 8:7:4 12:4:4',form:'abacabcb'},
 {id:'cabin',n:'くるまの中のひととき',sc:'車内',bpm:80,key:51,s:'maj',prog:[7,12,8,11],arp:'none',bass:'walk',drum:'brush',lead:'ep',pad:1100,
  a:'0:6:3 3:4:3 6:2:2 8:4:8',b:'2:2:2 4:4:2 6:6:2 8:7:8',c:'0:9:4 4:6:4 8:4:4 12:2:4',form:'abacabcb'},
 {id:'lullaby',n:'おやすみ、車中泊',sc:'車内（夜）',bpm:60,key:53,s:'maj',m:3,prog:[0,3,0,4],arp:'waltz',bass:'whole',drum:'none',lead:'bell',pad:800,
  a:'0:4:4 4:2:4 8:4:4',b:'0:7:8 8:4:4',c:'0:5:4 4:4:4 8:2:4',d:'0:0:12',form:'abcdabcd'},
 {id:'meet',n:'旅のであい',sc:'人と話すとき',bpm:112,key:58,s:'maj',prog:[0,3,4,0,5,1,4,0],arp:'alb',bass:'pulse',drum:'shaker',lead:'flute',pad:1700,
  a:'0:4:2 2:4:2 4:5:2 6:7:2 8:9:4 12:7:4',b:'0:7:2 2:5:2 4:4:4 8:2:8',c:'0:9:2 2:7:2 4:5:2 6:4:2 8:2:4 12:4:4',form:'abacabcb'},
 {id:'stroll',n:'さんぽ道',sc:'散歩（昼）',bpm:100,key:62,s:'maj',prog:[0,1,4,0,3,2,1,4],arp:'up8',bass:'pulse',drum:'shaker',lead:'bell',pad:1500,
  a:'0:2:2 2:4:2 4:4:2 6:5:2 8:4:4 12:2:4',b:'0:7:4 4:5:2 6:4:2 8:2:8',c:'0:4:4 4:2:4 8:1:4 12:2:4',form:'abacabcb'}];
for(const T of TR){T.mo={};for(const k of'abcd')if(T[k])T.mo[k]=T[k].split(' ').map(x=>x.split(':').map(Number))}
const B={on:false,auto:true,cur:null,want:null,step:0,next:0,timer:null,out:null,since:0,talk:0};
function bgmGraph(){const A=G.SND.ctx;if(B.out||!A)return;
  B.out=A.createGain();B.out.gain.value=0;B.out.connect(G.SND.g);
  B.dry=A.createGain();B.dry.connect(B.out);
  // 残響（ノイズから作ったインパルス）とディレイで、音に奥行きと厚みを出す
  const len=A.sampleRate*2.6,ir=A.createBuffer(2,len,A.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){const n=(rnd()*2-1)*Math.pow(1-i/len,2.6);lp+=(n-lp)*.35;d[i]=lp}}
  B.rev=A.createConvolver();B.rev.buffer=ir;const rg=A.createGain();rg.gain.value=.9;B.rev.connect(rg);rg.connect(B.out);
  B.del=A.createDelay(1.5);B.fb=A.createGain();B.fb.gain.value=.32;const dl=A.createBiquadFilter();dl.type='lowpass';dl.frequency.value=2200;B.del.connect(dl);dl.connect(B.fb);B.fb.connect(B.del);const dg=A.createGain();dg.gain.value=.5;dl.connect(dg);dg.connect(B.out);dg.connect(B.rev);
  const nb=A.createBuffer(1,A.sampleRate,A.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=rnd()*2-1;B.noise=nb}
const mf=m=>440*Math.pow(2,(m-69)/12);
function env(g,t,a,d,v,r){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setTargetAtTime(0.0001,t+a+d,r)}
function voice(t,dur,v,build,sendR=.3,sendD=0,pan=0){const A=G.SND.ctx,g=A.createGain(),p=A.createStereoPanner?A.createStereoPanner():null;const stop=build(g,A);if(p){p.pan.value=pan;g.connect(p);p.connect(B.dry);if(sendR){const s=A.createGain();s.gain.value=sendR;p.connect(s);s.connect(B.rev)}if(sendD){const s=A.createGain();s.gain.value=sendD;p.connect(s);s.connect(B.del)}}else g.connect(B.dry);return stop}
const osc=(A,type,f,t,end,dst,det=0)=>{const o=A.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=det;o.connect(dst);o.start(t);o.stop(end);return o};
const I={
  pad(ms,t,dur,v,cut){voice(t,dur,v,(g,A)=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(cut*.6,t);f.frequency.linearRampToValueAtTime(cut,t+dur*.5);f.frequency.linearRampToValueAtTime(cut*.7,t+dur);f.Q.value=.6;f.connect(g);
      const end=t+dur+1.6;for(const m of ms){osc(A,'sawtooth',mf(m),t,end,f,-7);osc(A,'sawtooth',mf(m),t,end,f,8);osc(A,'triangle',mf(m)*2,t,end,f,3)}
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v/ms.length,t+Math.min(.7,dur*.4));g.gain.setValueAtTime(v/ms.length,t+dur-.1);g.gain.setTargetAtTime(.0001,t+dur-.1,.45)},.55,0)},
  bass(m,t,dur,v){voice(t,dur,v,(g,A)=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=420;f.connect(g);const end=t+dur+.3;osc(A,'triangle',mf(m),t,end,f);osc(A,'sine',mf(m),t,end,g);osc(A,'sawtooth',mf(m),t,end,f,5).detune.value=5;env(g,t,.015,dur*.7,v,.12)},.08)},
  pluck(m,t,dur,v,pan=0){voice(t,dur,v,(g,A)=>{const f=A.createBiquadFilter();f.type='lowpass';f.Q.value=2;f.frequency.setValueAtTime(3800,t);f.frequency.exponentialRampToValueAtTime(600,t+.28);f.connect(g);const end=t+.9;osc(A,'triangle',mf(m),t,end,f);osc(A,'square',mf(m),t,end,f,6).detune.value=6;osc(A,'sine',mf(m)*2,t,end,f);env(g,t,.004,.06,v,.16)},.35,.25,pan)},
  bell(m,t,dur,v){voice(t,dur,v,(g,A)=>{const end=t+dur+2.2;osc(A,'sine',mf(m),t,end,g);const h=A.createGain();h.gain.setValueAtTime(.32,t);h.gain.setTargetAtTime(.0001,t,.25);h.connect(g);osc(A,'sine',mf(m)*3.01,t,end,h);const h2=A.createGain();h2.gain.value=.22;h2.connect(g);osc(A,'sine',mf(m)*2,t,end,h2);osc(A,'triangle',mf(m),t,end,h2,7);env(g,t,.005,.12,v,.55+dur*.25)},.6,.35)},
  ep(m,t,dur,v){voice(t,dur,v,(g,A)=>{const end=t+dur+1.5;const c=A.createOscillator(),md=A.createOscillator(),mg=A.createGain();c.type='sine';c.frequency.value=mf(m);md.frequency.value=mf(m)*2;mg.gain.setValueAtTime(mf(m)*1.6,t);mg.gain.setTargetAtTime(mf(m)*.2,t,.18);md.connect(mg);mg.connect(c.frequency);c.connect(g);c.start(t);md.start(t);c.stop(end);md.stop(end);osc(A,'triangle',mf(m),t,end,g,-5);env(g,t,.006,.1+dur*.5,v,.4)},.45,.2)},
  flute(m,t,dur,v){voice(t,dur,v,(g,A)=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=2600;f.connect(g);const end=t+dur+.5;const o=osc(A,'triangle',mf(m),t,end,f),o2=osc(A,'sine',mf(m),t,end,f);const l=A.createOscillator(),lg=A.createGain();l.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(mf(m)*.007,t+.35);l.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);l.start(t);l.stop(end);
      const n=A.createBufferSource(),nf=A.createBiquadFilter(),ng=A.createGain();n.buffer=B.noise;n.loop=true;nf.type='bandpass';nf.frequency.value=mf(m)*2;nf.Q.value=3;ng.gain.value=.05;n.connect(nf);nf.connect(ng);ng.connect(f);n.start(t);n.stop(end);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.06);g.gain.setValueAtTime(v*.9,t+Math.max(.07,dur-.05));g.gain.setTargetAtTime(.0001,t+Math.max(.07,dur-.05),.09)},.5,.3)},
  tri(m,t,dur,v){voice(t,dur,v,(g,A)=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=3200;f.connect(g);const end=t+dur+.5;const o=osc(A,'triangle',mf(m),t,end,f),o2=osc(A,'sawtooth',mf(m),t,end,f,9);const g2=A.createGain();g2.gain.value=.5;osc(A,'square',mf(m)/2,t,end,g2);g2.connect(f);const l=A.createOscillator(),lg=A.createGain();l.frequency.value=5.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(mf(m)*.006,t+.3);l.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);l.start(t);l.stop(end);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.6,t+.03);g.gain.setValueAtTime(v*.5,t+Math.max(.05,dur-.04));g.gain.setTargetAtTime(.0001,t+Math.max(.05,dur-.04),.08)},.4,.35)},
  kick(t,v){voice(t,.3,v,(g,A)=>{const o=A.createOscillator();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);o.connect(g);o.start(t);o.stop(t+.4);env(g,t,.003,.08,v,.07)},.05)},
  noise(t,v,type,fq,d,q=1){voice(t,d,v,(g,A)=>{const n=A.createBufferSource(),f=A.createBiquadFilter();n.buffer=B.noise;n.loop=true;f.type=type;f.frequency.value=fq;f.Q.value=q;n.connect(f);f.connect(g);n.start(t,rnd()*.5);n.stop(t+d+.3);env(g,t,.003,d*.3,v,d*.3)},.2,0,(rnd()-.5)*.5)}};
function schedStep(T,step,t,sd){const spb=T.m===3?12:16,bar=Math.floor(step/spb),s=step%spb,sc=SC[T.s],ch=T.prog[bar%T.prog.length],r=ch%7,sev=ch>=7;
  const md=(d,o=0)=>T.key+sc[((d%7)+7)%7]+12*Math.floor(d/7)+12*o,barD=sd*spb;
  const tones=[r,r+2,r+4];if(sev)tones.push(r+6);
  const fold=(m,hi)=>{while(m>hi)m-=12;return m};
  if(s===0){I.pad(tones.map(d=>fold(md(d),T.key+16)),t,barD,.2,T.pad);if(sev||bar%2===0)I.pad([fold(md(r),T.key+16)+12],t,barD,.035,T.pad*1.3)}
  const b0=fold(md(r),T.key+6)-24;
  if(T.bass==='whole'){if(s===0)I.bass(b0,t,barD*.9,.26)}
  else if(T.bass==='pulse'){if(s===0)I.bass(b0,t,sd*6,.27);else if(s===8)I.bass(b0+7,t,sd*3,.2);else if(s===12)I.bass(b0,t,sd*3,.2)}
  else if(T.bass==='drive'){if(s%2===0)I.bass(s===12?b0+7:b0,t,sd*1.6,s%4===0?.25:.17)}
  else if(T.bass==='walk'){if(s%4===0)I.bass(fold(md(r+[0,2,4,5][s/4]),T.key+8)-24,t,sd*3.4,.24)}
  // 分散和音
  const at=tones.map(d=>fold(md(d),T.key+16)+12),n=at.length;
  if(T.arp==='up8'&&s%2===0)I.pluck(at[(s/2)%n]+(s>=8&&s<12?12:0)*0,t,sd*2,.07,((s/2)%2?.3:-.3));
  else if(T.arp==='up16')I.pluck(at[s%n]+(s%8>=4?0:0),t,sd,s%4===0?.065:.04,(s%2?.35:-.35));
  else if(T.arp==='alb'&&s%2===0){const o=[0,2,1,2,0,2,1,2][s/2]%n;I.pluck(at[o],t,sd*2,.065,(o-1)*.3)}
  else if(T.arp==='updown'&&s%2===0){const sq=[0,1,2,3,2,1,2,1],k=sq[s/2],o=k%n;I.pluck(at[o]+(k>=n?12:0),t,sd*2,.07,(k-1.5)*.25)}
  else if(T.arp==='waltz'){if(s===4||s===8)I.pluck(at[1]-12,t,sd*3,.06,-.2),I.pluck(at[2%n]-12,t,sd*3,.06,.2)}
  // 打楽器
  const D=T.drum;
  if(D==='drive'){if(s===0||s===10)I.kick(t,.3);if(s===4||s===12)I.noise(t,.11,'bandpass',1900,.12,.8);if(s%2===0)I.noise(t,s%4===2?.035:.02,'highpass',7000,.04)}
  else if(D==='soft'){if(s===0||s===10)I.kick(t,.2);if(s===4||s===12)I.noise(t,.05,'bandpass',2400,.1);if(s%4===2)I.noise(t,.018,'highpass',8000,.03)}
  else if(D==='brush'){if(s%4===0)I.noise(t,.04,'bandpass',3200,.18,.6);if(s===4||s===12)I.noise(t,.05,'bandpass',1800,.1);if(s===0)I.kick(t,.13)}
  else if(D==='shaker'){if(s%2===0)I.noise(t,s%4===0?.03:.018,'highpass',6500,.05);if(s===0||s===8)I.kick(t,.14)}
  // メロディ：はじめの4小節は伴奏だけ。そのあとも、ときどきメロディを休ませる
  const active=bar>=4&&Math.floor((bar-4)/8)%3!==2,mot=T.mo[T.form[bar%T.form.length]];
  if(active&&mot)for(const[st,d,l]of mot)if(st===s){const m=fold(md(r+d),T.key+26)+(T.lead==='ep'||T.lead==='tri'?0:12),v=T.lead==='bell'?.16:T.lead==='ep'?.17:T.lead==='flute'?.15:.13;I[T.lead](m,t,sd*l*.95,v)}}
function bgmTick(){const A=G.SND.ctx;if(!A||!B.cur)return;const T=B.cur,sd=60/T.bpm/4;if(B.next<A.currentTime-.3)B.next=A.currentTime+.05;
  while(B.next<A.currentTime+.3){try{schedStep(T,B.step,B.next,sd)}catch(e){console.warn('bgm',e)}B.next+=sd;B.step++}}
function bgmStart(id){const A=G.SND.ctx;if(!A)return;bgmGraph();const T=TR.find(x=>x.id===id);if(!T)return;const t=A.currentTime;
  B.out.gain.cancelScheduledValues(t);B.out.gain.setTargetAtTime(0,t,.25);
  clearTimeout(B.sw);B.sw=setTimeout(()=>{B.cur=T;B.step=0;B.next=A.currentTime+.1;B.del.delayTime.value=60/T.bpm*.75;const t2=A.currentTime;B.out.gain.cancelScheduledValues(t2);B.out.gain.setTargetAtTime(bgmVol(),t2,.4);if(!B.timer)B.timer=setInterval(bgmTick,60);bgmLabel()},B.cur?900:50);B.since=performance.now()}
const bgmVol=()=>(S.bgmVol==null?.6:S.bgmVol)*.85;
function bgmStop(){const A=G.SND.ctx;B.on=false;S.bgmOn=false;if(A&&B.out){B.out.gain.cancelScheduledValues(A.currentTime);B.out.gain.setTargetAtTime(0,A.currentTime,.3)}clearTimeout(B.sw);setTimeout(()=>{if(!B.on){clearInterval(B.timer);B.timer=null;B.cur=null}},1200);bgmLabel()}
function bgmPlay(id){G.audioInit();if(!G.SND.ctx)return G.toast('このブラウザでは音を鳴らせませんでした');if(G.SND.ctx.state==='suspended')G.SND.ctx.resume();if(!G.SND.on){G.SND.on=true;PL.setVol()}
  B.on=true;S.bgmOn=true;if(id){B.auto=false;S.bgmAuto=false;S.bgmTrack=id}else{B.auto=true;S.bgmAuto=true;id=sceneTrack()}B.want=id;bgmStart(id)}
// シーンに合う曲をえらぶ
function sceneTrack(){const m=G.mode,h=hod(),night=isNight(),rain=wx()==='rain'||wx()==='storm',{p,d}=nearPOI(),at=d<30?p.id:null;
  if(B.talk>0)return'meet';
  if(m==='creator')return'prep';
  if(m==='inside')return night?'lullaby':'cabin';
  if(rain)return'rain';
  if(m==='drive'){if(night)return'stars';if(h>=16.3&&h<19)return'sunset';if(h<7.5)return'mist';return S.day%2?'hills':'breeze'}
  if(at==='camp')return night?'fire':'birch';
  if(night)return'stars';
  if(at==='dv')return'station';if(at==='lake')return'lake';if(at==='lav'||at==='flw')return'waltz';if(at==='obs'||at==='tree'||at==='pass'||at==='pop')return'patch';
  if(h<7.5)return'mist';return'stroll'}
let bgmBtn=null;function bgmLabel(){if(bgmBtn)bgmBtn.textContent=B.on?'♪ BGM':'BGM'}
function bgmMenu(){const cur=B.cur,v=S.bgmVol==null?.6:S.bgmVol;
  PL.menu({title:'🎵 BGM',ds:B.on?`いま流れている曲：「${cur?cur.n:'…'}」${B.auto?'（シーンに合わせて自動でえらびます）':''}`:'場所・時間・天気に合わせて、曲が自動で変わります。',items:[
    {t:(B.on&&B.auto?'✔ ':'')+'▶ おまかせで流す',sub:'場所・時間・天気に合わせて自動で切りかえ',fn:()=>{bgmPlay(null);bgmMenu()}},
    {t:'■ 止める',off:!B.on,fn:()=>{bgmStop();bgmMenu()}},
    {t:`音量：${Math.round(v*100)}%　（押すと変わります）`,fn:()=>{S.bgmVol=v>=.95?.2:Math.round((v+.2)*10)/10;if(B.on&&B.out){const A=G.SND.ctx;B.out.gain.setTargetAtTime(bgmVol(),A.currentTime,.1)}bgmMenu()}},
    {t:'とじる',fn:()=>PL.closeMenu()}]})}
bgmBtn=topBtn('bBgm','BGM',()=>{if(['walk','drive','inside','creator'].includes(G.mode))bgmMenu()});
function bgmUpdate(dt){if(B.talk>0)B.talk-=dt;if(!B.on||!B.auto)return;const w=sceneTrack();if(w!==B.want&&(performance.now()-B.since>9000||w==='meet'||B.want==='meet')){B.want=w;bgmStart(w)}}

/* ================= 足音（地面の素材ごとに音が変わる）と、地面の素材 ================= */
const SURF_N={road:'舗装路',lot:'駐車場',gravel:'砂利道',grass:'草地',dirt:'土',field:'畑の土',crop:'麦畑'};
let lastPh=0,surfW='road';
function stepSound(surf,run){const A=G.SND.ctx;if(!A||!G.SND.on)return;const t=A.currentTime,s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();
  if(!stepSound.b){const b=A.createBuffer(1,A.sampleRate*.4,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;stepSound.b=b}
  s.buffer=stepSound.b;const hard=surf==='road'||surf==='lot',gr=surf==='gravel';f.type=hard?'bandpass':gr?'highpass':'lowpass';f.frequency.value=hard?900+rnd()*300:gr?2200+rnd()*1500:520+rnd()*200;f.Q.value=hard?1.6:.7;
  const d=hard?.05:gr?.13:.1,v=(hard?.16:gr?.13:.1)*(run?1.5:1);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(G.SND.g);s.start(t,rnd()*.2);s.stop(t+d+.05)}
// 砂ぼこり（砂利道や土を走る・歩くとき）
const DN=60,dGeo=new THREE.BufferGeometry(),dPos=new Float32Array(DN*3),dAl=new Float32Array(DN),dSz=new Float32Array(DN),DP=[];for(let i=0;i<DN;i++){DP.push({l:0,vx:0,vy:0,vz:0});dPos[i*3+1]=-999}
dGeo.setAttribute('position',new THREE.BufferAttribute(dPos,3));dGeo.setAttribute('al',new THREE.BufferAttribute(dAl,1));dGeo.setAttribute('sz',new THREE.BufferAttribute(dSz,1));
const dMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{col:{value:new THREE.Color('#cbb894')}},vertexShader:'attribute float al,sz;varying float vA;void main(){vA=al;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*320./-mv.z;gl_Position=projectionMatrix*mv;}',fragmentShader:'uniform vec3 col;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,d)*vA;if(a<.004)discard;gl_FragColor=vec4(col,a);}'});
const dust=new THREE.Points(dGeo,dMat);dust.frustumCulled=false;dust.renderOrder=4;G.scene.add(dust);dust.visible=false;let dI=0;
function puff(x,y,z,n,sp,sz,al){dust.visible=true;for(let k=0;k<n;k++){const i=dI=(dI+1)%DN,p=DP[i];p.l=1;p.a=al;p.s=sz*(.7+rnd()*.6);p.vx=(rnd()-.5)*sp;p.vz=(rnd()-.5)*sp;p.vy=.25+rnd()*.5;dPos[i*3]=x+(rnd()-.5)*.3;dPos[i*3+1]=y+.05;dPos[i*3+2]=z+(rnd()-.5)*.3}}
function dustUpdate(dt){if(!dust.visible)return;let alive=false;for(let i=0;i<DN;i++){const p=DP[i];if(p.l<=0){dAl[i]=0;continue}p.l-=dt*.8;if(p.l>0)alive=true;dPos[i*3]+=p.vx*dt;dPos[i*3+1]+=p.vy*dt;dPos[i*3+2]+=p.vz*dt;p.vy*=1-dt*1.5;dAl[i]=p.a*Math.max(0,p.l)*Math.min(1,(1-p.l)*8);dSz[i]=p.s*(1.6-p.l*.6)}
  dust.visible=alive;
  dGeo.attributes.position.needsUpdate=dGeo.attributes.al.needsUpdate=dGeo.attributes.sz.needsUpdate=true}
let cdT=0;
function groundFx(dt){const wet=wx()==='rain'||wx()==='storm';
  if(G.mode==='walk'&&G.ch){const ch=G.ch,q=G.roadQ(W.x,W.z);surfW=G.surfAt(W.x,W.z,q);const k=Math.floor(ch.ph/Math.PI);if(k!==lastPh&&W.v>.4){lastPh=k;const run=W.v>2.6;stepSound(surfW,run);if(!wet&&(surfW==='gravel'||surfW==='dirt')&&run)puff(W.x,W.y,W.z,2,.5,.5,.25)}
    // 素材で歩きやすさが少し変わる（草地・砂利は少しだけ遅く）
    G.walkK=surfW==='grass'?.93:surfW==='field'?.85:surfW==='crop'?.88:surfW==='gravel'||surfW==='dirt'?.96:1}
  if(G.mode==='drive'){cdT-=dt;const sp=Math.abs(CAR.vx);if(cdT<=0&&sp>4&&!wet&&(CAR.surf==='gravel'||CAR.surf==='grass'||CAR.surf==='dirt'||CAR.surf==='field')){cdT=.06;const VS=G.VS,[a,b]=toWorld((rnd()<.5?-1:1)*VS.TR,VS.ZR,CAR.yaw);puff(CAR.x+a,CAR.y,CAR.z+b,1,1.2,CAR.surf==='grass'?.7:1.1,(CAR.surf==='grass'?.1:.3)*clamp(sp/14,.3,1))}}
  dustUpdate(dt)}

/* ================= 持ち物（スマホ・カメラ・水筒・地図・かさ・ランタン・リュック） ================= */
const std=o=>new THREE.MeshStandardMaterial({roughness:.7,...o});
const HAND={none:{n:'なにも持たない'},phone:{n:'スマホ',sub:'立ち止まると画面を見ます',pose:['front','down'],grip:.8,tw:-1.15},bottle:{n:'水筒',sub:'手にさげて歩きます',pose:['down','down']},map:{n:'地図',sub:'立ち止まると広げて見ます',pose:['front','down'],grip:.8,tw:-1.15},umb:{n:'かさ',sub:'雨の日に。さして歩きます',pose:['up','up'],tw:-.42},lantern:{n:'ランタン',sub:'夜は足もとを照らします',pose:['down','down']},cone:{n:'ソフトクリーム',sub:'道の駅の名物',pose:['front','front'],grip:1.0}};
function mkHand(k){const g=new THREE.Group(),A=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  if(k==='phone'){A(new THREE.BoxGeometry(.068,.14,.009),std({color:'#1b1d22',roughness:.35,metalness:.4}),0,0,0);const sc=A(new THREE.PlaneGeometry(.06,.128),new THREE.MeshStandardMaterial({color:'#9fd0ff',emissive:'#5aa8ff',emissiveIntensity:.5,roughness:.2}),0,0,.0052);sc.castShadow=false;A(new THREE.CylinderGeometry(.007,.007,.002,12),std({color:'#0b0c10',metalness:.6,roughness:.3}),.02,.05,-.0055).rotation.x=Math.PI/2}
  else if(k==='bottle'){A(new THREE.CylinderGeometry(.034,.034,.19,16),std({color:'#3f7d6e',metalness:.5,roughness:.35}),0,-.03,0);A(new THREE.CylinderGeometry(.03,.034,.035,16),std({color:'#d9d5cb',metalness:.3,roughness:.5}),0,.082,0);const h=A(new THREE.TorusGeometry(.03,.005,6,16,Math.PI),std({color:'#2a2d33'}),0,.1,0)}
  else if(k==='map'){const m=std({color:'#efe6cf',side:THREE.DoubleSide,roughness:.9});const c=document.createElement('canvas');c.width=256;c.height=160;const x=c.getContext('2d');x.fillStyle='#efe6cf';x.fillRect(0,0,256,160);x.strokeStyle='#8db07a';x.lineWidth=14;x.beginPath();x.arc(128,80,52,0,7);x.stroke();x.strokeStyle='#d98c5f';x.lineWidth=3;x.beginPath();x.moveTo(20,130);x.bezierCurveTo(80,60,150,140,236,30);x.stroke();x.fillStyle='#c0392b';for(const[a,b]of[[60,96],[150,96],[210,52]]){x.beginPath();x.arc(a,b,5,0,7);x.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;m.map=t;
    for(const s of[-1,1]){const p=A(new THREE.PlaneGeometry(.15,.2),m,s*.073,0,.01);p.rotation.y=-s*.25}}
  else if(k==='umb'){const sh=std({color:'#2a2d33',metalness:.5,roughness:.4});A(new THREE.CylinderGeometry(.006,.006,.86,8),sh,0,.33,0);A(new THREE.TorusGeometry(.028,.008,6,12,Math.PI),std({color:'#6b4630'}),.028,-.1,0).rotation.z=Math.PI;
    const cv=new THREE.Mesh(new THREE.SphereGeometry(.56,16,8,0,Math.PI*2,0,Math.PI*.36),std({color:'#d9534f',side:THREE.DoubleSide,roughness:.6}));cv.scale.y=.62;cv.position.y=.76-.56*.62+.02;cv.castShadow=true;g.add(cv);A(new THREE.ConeGeometry(.012,.06,6),sh,0,.79,0)}
  else if(k==='lantern'){const bm=std({color:'#2f3a33',metalness:.5,roughness:.5});A(new THREE.CylinderGeometry(.05,.058,.025,14),bm,0,-.19,0);A(new THREE.CylinderGeometry(.03,.05,.03,14),bm,0,-.06,0);const gl=A(new THREE.CylinderGeometry(.042,.042,.1,14),new THREE.MeshStandardMaterial({color:'#ffe9b0',emissive:'#ffb347',emissiveIntensity:.3,transparent:true,opacity:.85,roughness:.2}),0,-.125,0);gl.castShadow=false;g.userData.glow=gl.material;A(new THREE.TorusGeometry(.045,.004,6,16,Math.PI),bm,0,-.045,0);const L=new THREE.PointLight('#ffb866',0,7,1.8);L.position.y=-.12;g.add(L);g.userData.light=L}
  else if(k==='cone'){A(new THREE.ConeGeometry(.028,.11,12),std({color:'#d9a765',roughness:.9}),0,-.02,0).rotation.x=Math.PI;const cr=std({color:'#fff8ea',roughness:.55});A(new THREE.SphereGeometry(.034,12,10),cr,0,.045,0);A(new THREE.SphereGeometry(.027,12,10),cr,0,.078,0);A(new THREE.ConeGeometry(.016,.04,10),cr,0,.112,0)}
  return g}
function mkCam(){const g=new THREE.Group(),bk=std({color:'#1c1e22',roughness:.5,metalness:.3});const b=new THREE.Mesh(new THREE.BoxGeometry(.12,.075,.05),bk);b.castShadow=true;g.add(b);const l=new THREE.Mesh(new THREE.CylinderGeometry(.031,.034,.055,16),bk);l.rotation.x=Math.PI/2;l.position.z=.05;g.add(l);const gl=new THREE.Mesh(new THREE.CircleGeometry(.025,16),new THREE.MeshStandardMaterial({color:'#223',metalness:.9,roughness:.1}));gl.position.z=.079;g.add(gl);const t=new THREE.Mesh(new THREE.BoxGeometry(.045,.02,.035),bk);t.position.y=.045;g.add(t);return g}
function mkPack(w){const g=new THREE.Group(),m=std({color:'#4d6b57',roughness:.9}),m2=std({color:'#3a5142',roughness:.9});const RB=G.RoundedBoxGeometry;const b=new THREE.Mesh(new RB(w*1.5,.4,.16,3,.05),m);b.castShadow=true;g.add(b);const p=new THREE.Mesh(new RB(w*1.15,.17,.06,2,.025),m2);p.position.set(0,-.08,-.1);g.add(p);const tp=new THREE.Mesh(new RB(w*1.45,.1,.17,2,.04),m2);tp.position.set(0,.19,0);g.add(tp);return g}
let propCh=null,propObj={};
function handFrame(ch){const w=ch.J.wrR,gb=ch.gripB,V=THREE.Vector3;let sm=null;ch.root.traverse(o=>{if(o.isSkinnedMesh&&!sm&&o.skeleton&&o.skeleton.bones.includes(w))sm=o});
  if(gb&&sm){const bi=sm.skeleton.bones.indexOf(w),M=new THREE.Matrix4().multiplyMatrices(sm.skeleton.boneInverses[bi],sm.bindMatrix),R=new THREE.Matrix3().setFromMatrix4(M),d=v=>v.clone().applyMatrix3(R).normalize();
    return{c:gb.p.clone().addScaledVector(gb.u,-.016).applyMatrix4(M),f:d(gb.f),n:d(gb.n),g:d(gb.g),L:gb.L}}
  return{c:new V(.03,-.085,0),f:new V(0,-1,0),n:new V(1,0,0),g:new V(0,0,1),L:.17}}
function propAttach(){const ch=G.ch;propCh=ch;propObj={};if(!ch||!ch.J)return;const P=S.props||(S.props={hand:'none',cam:false,pack:false}),J=ch.J;
  if(P.hand!=='none'&&HAND[P.hand]&&J.wrR){const o=mkHand(P.hand),k=P.hand,F=handFrame(ch),V=THREE.Vector3;
    // 右手の「にぎる形」に合わせて置く：c=曲げた指がつくる輪の中心、f=指の向き、n=手のひらの向き、g=親指側（にぎった棒の向き）
    const put=(X,Y,at,pt)=>{const x=X.clone().normalize(),z=new V().crossVectors(x,Y).normalize(),y=new V().crossVectors(z,x).normalize();o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));o.position.copy(at).sub(pt.applyQuaternion(o.quaternion))};
    const nf=F.f.clone().negate(),palm=F.f.clone().multiplyScalar(F.L*.34).addScaledVector(F.n,.013);
    if(k==='bottle')put(F.g,nf,F.c,new V(0,.127,0));            // 持ち手の輪に指を通して、さげて持つ
    else if(k==='lantern')put(F.g,nf,F.c,new V(0,-.003,0));
    else if(k==='umb'){const up=F.g.clone().addScaledVector(F.n,.1).normalize();put(new V().crossVectors(up,F.n),up,F.c,new V(0,-.03,0))}   // 柄をにぎる（親指側が上）
    else if(k==='cone')put(new V().crossVectors(F.g,F.n),F.g,F.c,new V(0,-.035,0));
    else if(k==='phone')put(new V().crossVectors(F.g,F.n),F.g,palm.clone().addScaledVector(F.g,.012),new V(0,0,-.0045));   // 手のひらにのせ、指をそえる（画面は手のひらの外向き）
    else if(k==='map')put(new V().crossVectors(F.g,F.n),F.g,palm.clone().addScaledVector(F.g,.06),new V(0,0,-.012));
    J.wrR.add(o);propObj.hand=o}
  const C=ch.col;if(C&&J.spine){const R=C.rings[3],y=R[0]-C.sy;
    if(P.cam){const o=mkCam();o.position.set(0,y-.02,R[3]+R[2]+.03);o.rotation.x=.12;J.spine.add(o);propObj.cam=o;
      // ストラップ：首のうしろから胸のカメラまで
      const nk=C.rings[4],pts=[];for(let i=0;i<=16;i++){const a=i/16*Math.PI*2,ry=lerp(y+.02,nk[0]-C.sy+.03,(Math.cos(a)*-.5+.5));pts.push(new THREE.Vector3(Math.sin(a)*lerp(.05,nk[1]*1.05,(Math.cos(a)*-.5+.5)),ry,lerp(R[3]+R[2]+.015,nk[3]-nk[2]*.9,(Math.cos(a)*-.5+.5))))}
      const st=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),40,.006,5,true),std({color:'#23252b'}));J.spine.add(st);propObj.strap=st}
    if(P.pack){const o=mkPack(R[1]);o.position.set(0,y-.06,R[3]-R[2]-.085);J.spine.add(o);propObj.pack=o;const sm=std({color:'#3a5142'});
      for(const s of[-1,1]){const pts=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI;pts.push(new THREE.Vector3(s*R[1]*.52,y+.13-(1-Math.cos(a))*.02-Math.sin(a)*-.035-i*.022,R[3]+Math.cos(a)*-(R[2]+.012)*-1))}
        const st=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),20,.012,5),sm);st.scale.z=1;J.spine.add(st);(propObj.straps=propObj.straps||[]).push(st)}}}}
function propUpdate(){const ch=G.ch;if(ch!==propCh)propAttach();if(!ch)return;const P=S.props||{hand:'none'},H=HAND[P.hand];
  ch.hold=H&&H.pose&&G.mode!=='inside'&&G.mode!=='drive'?{pose:H.pose[W.v>.25?1:0],grip:H.grip||1}:null;if(ch.J.wrR){const tw=ch.hold&&ch.hold.pose!=='down'?(H.tw||0):0;ch.J.wrR.rotation.y+=(tw-ch.J.wrR.rotation.y)*.15}const show=G.mode==='walk'||G.mode==='creator';
  if(propObj.hand){propObj.hand.visible=show;const u=propObj.hand.userData;if(u.light){const n=PL.env?PL.env.night:0;u.light.intensity=show?n*2.2:0;u.glow.emissiveIntensity=.3+n*1.8}}
  for(const k of['pack','cam','strap'])if(propObj[k])propObj[k].visible=G.mode!=='drive'&&!(G.mode==='inside'&&k==='pack');if(propObj.straps)for(const s of propObj.straps)s.visible=G.mode!=='drive'&&G.mode!=='inside'}
function propMenu(){const P=S.props||(S.props={hand:'none',cam:false,pack:false});
  PL.menu({title:'🎒 持ち物',ds:'雨の日のかさ、夜のランタン、首からさげるカメラをえらべます。',items:[
    ...Object.entries(HAND).filter(([k])=>['none','umb','lantern'].includes(k)).map(([k,h])=>({t:(P.hand===k?'✔ ':'')+h.n,sub:h.sub||'',fn:()=>{P.hand=k;propDetach();propAttach();G.save();propMenu()}})),
    {t:(P.cam?'✔ ':'')+'カメラを首からさげる',sub:'写真好きの旅人らしく',fn:()=>{P.cam=!P.cam;propDetach();propAttach();G.save();propMenu()}},
    {t:'とじる',fn:()=>PL.closeMenu()}]})}
function propDetach(){for(const k of['hand','cam','strap','pack'])if(propObj[k]&&propObj[k].parent)propObj[k].parent.remove(propObj[k]);if(propObj.straps)for(const s of propObj.straps)s.parent&&s.parent.remove(s);propObj={}}
topBtn('bProp','持ち物',()=>{if(['walk','inside','drive'].includes(G.mode))propMenu()});

/* ================= 旅先で出会う人たち：名所ごとに2〜3人。別の場所でまた会える ================= */
const BASE={faceRef:false,earP:.7,hgt:0,eyeT:'round',faceT:'std',lipC:'#d0707c',eyeA:0,cheekB:0,cheekV:0,jawW:0,chinW:0,chinH:0,faceW:0,eyeS:.5,eyeW:0,faceR:.15,noseS:-.2,noseW:-.2,lipV:.2,mouthW:0,browA:-.2,browH:0,style:'mh',carT:'van',gender:'f',age:'a20',body:'std',tou:7.2,hair:'long',hairC:'#3b2a20',skin:'#fde6d6',eye:'#3a2a22',exp:'smile',outfit:'casual',btm:'pants',top:'#f3efe6',bottom:'#3d5a80',ex:'#e07a5f',acc:'none',carC:'#e9e4d8'};
// 旅人は3人。それぞれ4話の続きもの。1話すむと、次にいる場所を教えてくれる（次の話は、あくる日から）
// ch[]：poi=その話の場所、need=条件（満たさないと「待ち」のせりふ）、pg=せりふ（ページ送り）、q=えらぶ場面、end=しめのせりふ、rw=お礼、next=次の手がかり
const TOD=()=>S.time,WXT=()=>(PL.WX&&PL.WX.type)||'clear';
const NP=[
 {id:'haru',n:'ハルさん',emo:'👵',job:'写真が趣味のおばあちゃん',title:'50年前の写真',home:'dv',cfg:{age:'sen',hair:'bob',hairC:'#c9c9cf',outfit:'outdoor',top:'#8b5e83',bottom:'#6b6258',faceT:'round',body:'std'},
  chs:[
   {poi:'dv',pg:['あら、こんにちは。旅の方？','わたしはね、古いアルバムを持って、この丘を回っているの。','これ、50年前に主人と撮った写真。同じ場所を、もう一度撮って歩いているのよ。'],
    q:{t:'色あせた写真には、若い二人と、丘の道がうつっている。',a:[['おてつだいしますよ','まあ、うれしい。若い人の目のほうが、きっとよく見つかるわ。','help'],['すてきな写真ですね','ありがとう。主人が見たら、てれるでしょうね。','kind']]},
    end:'つぎの一枚は、むらさきの畑の写真なの。あしたは<b>ラベンダー畑</b>にいるわ。',rw:{xp:30}},
   {poi:'lav',pg:['来てくださったのね。ほら、この写真。うしろの山の形が、同じでしょう。','でも立つ場所がちがうみたい。どっちだったかしら…'],
    q:{t:'古い写真と、目の前の景色を見くらべる。',a:[['もう少し右では？','…あら、ほんとう。木がここに重なるわ。','r'],['もう少し左では？','…そう、ここ！ 畑の線が同じになったわ。','l']]},
    end:'カシャ。…撮れたわ。50年ぶりの、同じ一枚。<br>つぎは夕日の写真。あしたの<b>夕方（16〜19時）、丘の一本木</b>で待っているわね。',rw:{xp:40,money:300}},
   {poi:'tree',need:()=>TOD()>=16&&TOD()<19.5?null:'夕日の写真だから、夕方（16〜19時）にまた来てくださる？',pg:['いい夕日ね。あの日も、こんな色だったわ。','主人はね、この木の下で「年をとったら、また来よう」って言ったの。','来られたのは、わたしだけになってしまったけれど。'],
    q:{t:'ハルさんは、木を見上げている。',a:[['さびしくないですか','さびしいわよ。でもね、同じ景色を見ると、となりにいる気がするの。','sad'],['やさしいご主人ですね','ええ。口べたで、写真ばかり撮る人だったけれどね。','warm']]},
    end:'さいごの一枚は、朝焼けなの。<b>晴れた朝（9時まで）に、展望台</b>で。<br>早起きは苦手？ ふふ、前の晩から泊まるといいわ。',rw:{xp:50}},
   {poi:'obs',need:()=>TOD()>=4.5&&TOD()<9?(WXT()==='clear'?null:'きょうは雲が出ているわね。晴れた朝に、また会いましょう。'):'朝焼けは朝のうちだけ。晴れた朝（9時まで）に来てね。',pg:['…きれい。あの朝と、同じ色。','これで、アルバムがぜんぶ そろったわ。','ねえ、さいごの一枚は、あなたもいっしょに入ってくださる？'],
    q:{t:'朝の光のなか、ハルさんがカメラをかまえる。',a:[['よろこんで','はい、わらって。…カシャ。','in'],['ハルさんを撮りますよ','まあ。じゃあ、おねがいするわ。…カシャ。','take']]},
    end:'主人との旅は、これでおしまい。<br>でもね、あしたからは「わたしの旅」を撮ろうと思うの。あなたに会えたおかげよ。',rw:{xp:150,money:2000},fin:'📷 ハルさんから「丘の朝焼け」の写真をもらった'}],
  epi:['きょうは何を撮ろうかしらね。もう、古い写真をさがさなくていいの。','あなたの旅の写真も、いつか見せてちょうだいね。']},
 {id:'kenji',n:'ケンジさん',emo:'🧔',job:'店をたたんだ料理人',title:'もう一度、火をつける',home:'camp',cfg:{gender:'m',age:'mid',hair:'short',hairC:'#1d1a1f',outfit:'outdoor',top:'#2f6f5e',bottom:'#4a4035',body:'stur',faceT:'base',exp:'normal',skin:'#ecc3a3'},
  chs:[
   {poi:'camp',pg:['おっ、旅の人か。ちょうどスープができたところだ。食ってけよ。','…うまいか。そうか。','おれは町で食堂をやってたんだが、たたんじまってな。車ひとつで出てきたんだ。'],
    q:{t:'あたたかいスープを、もう一口。',a:[['どうして、やめたんですか','客がへってな。…いや、ほんとは、作るのが楽しくなくなってたんだ。','why'],['おいしいです','そうか。その顔が見たくて、やってたはずなんだがな。','good']]},
    end:'あしたは<b>道の駅</b>で野菜を見てる。ひまなら寄ってくれ。',rw:{food:30,xp:30}},
   {poi:'dv',pg:['来たか。見ろよ、朝どれの野菜だ。','土のにおいがするだろ。店をやってたころは、仕入れの値段しか見てなかった。','一皿つくりたい。どっちがいいと思う？'],
    q:{t:'直売の台に、野菜がならんでいる。',a:[['ほくほくの じゃがいも','いいな。じゃがいもは うそをつかない。','potato'],['あまい とうきび','いいな。夏のにおいがする。','corn']]},
    end:'あとは魚がほしい。<b>そらいろの池</b>で待ってるから、<b>魚を1匹</b>たのめるか。',rw:{xp:40}},
   {poi:'lake',need:()=>(S.fish||0)>=1?null:'魚がほしいんだ。池で1匹釣ってきてくれるか。桟橋からでも、ボートからでも釣れるぞ。',pg:['おお、いい魚だ。かしてみな。','…塩をふって、火にかざす。それだけでいい。','ほら、食え。'],
    q:{t:'皮はぱりっと、身はふっくら。ケンジさんが、こっちを見ている。',a:[['また店をやればいいのに','…かんたんに言うなよ。でも、そうだな。','shop'],['旅の料理人も、いいですね','はは。屋台でも引くか。それも、わるくない。','cart']]},
    end:'答えは、火の前で出す。<b>夕方5時すぎ、キャンプ場</b>に来てくれ。<b>食材セットを1つ</b>、たのむ。',rw:{food:40,xp:50},use:()=>{S.fish--}},
   {poi:'camp',need:()=>TOD()<17&&TOD()>4?'火は暗くなってからだ。夕方5時すぎに来てくれ。':(S.ingr||0)>=1?null:'食材セットが1つ いるんだ。直売所か道の駅で手に入る。',pg:['来たな。今夜は、ぜんぶ出す。','$VEG のスープ、池の魚、それから焚き火で焼いたパンだ。','…どうだ。'],
    q:{t:'ぱちぱちと、火がはぜる。',a:[['いままでで、いちばんおいしい','…そうか。そうか。','best'],['また食べたいです','ああ。また食わせてやる。','again']]},
    end:'$END',rw:{xp:150,money:1500,ingr:3,foodFull:1},use:()=>{S.ingr--},fin:'🍲 ケンジさんから「焚き火のレシピ」と食材をもらった'}],
  epi:['よう。腹はへってないか。旅人は、まず食うことだ。','火を見てると、次に作りたいものが うかぶんだ。']},
 {id:'mio',n:'ミオさん',emo:'🎨',job:'絵が描けなくなった絵描き',title:'白いスケッチブック',home:'flw',cfg:{age:'a20',hair:'pony',hairC:'#6b4630',outfit:'casual',top:'#f4c430',bottom:'#3d5a80',faceT:'egg',eyeT:'almond',body:'slim'},
  chs:[
   {poi:'flw',pg:['あ、こんにちは。…これですか？ スケッチブックです。まっ白ですけど。','こんなに色があるのに、どの色をぬればいいか、わからなくなっちゃって。','仕事で「売れる絵」ばかり描いていたら、こうなりました。'],
    q:{t:'花畑の前で、ミオさんはえんぴつを持ったまま、とまっている。',a:[['描かなくても、いいのでは','…そう言われたの、はじめてです。','rest'],['見ているだけでも、きれいですよ','そうですね。まずは、ちゃんと見ることから、かな。','look']]},
    end:'あしたは<b>そらいろの池</b>に行ってみます。あの色、ずっと気になっていて。',rw:{xp:30}},
   {poi:'lake',pg:['来てくれたんですね。見てください、この水の色。','写真だと青なのに、ここで見ると、ちがう色に見えるんです。','あなたには、何色に見えますか？'],
    q:{t:'風がふくたび、水面の色がかわる。',a:[['青','青…。空がおちてきたみたいな、青ですね。','blue'],['みどり','みどり。森がとけたみたいな色、ですね。','green'],['空の色','空の色。…そうか、名前がなくてもいいんだ。','sky']]},
    end:'えんぴつ、少しだけ動きました。<br>つぎは、いちばん風の強い場所で描いてみたい。あしたの<b>昼間、峠の見晴らし台</b>にいます。',rw:{xp:40}},
   {poi:'pass',need:()=>TOD()>=7&&TOD()<18?null:'明るいうちに描きたいんです。昼間（7〜18時）に来てもらえますか。',pg:['風、すごいですね！ 紙がとびそう！','でも、ここだと、うまく描こうって気が ふきとんじゃって。','…見てください。線、引けました。'],
    q:{t:'ぐにゃぐにゃの、でも いきおいのある線。',a:[['じょうずです','ふふ、じょうずではないですよ。でも、ありがとう。','good'],['ミオさんらしいです','…わたしらしい、か。それ、いちばんうれしいです。','you']]},
    end:'一枚、ちゃんと仕上げます。あした、<b>丘の一本木</b>に来てください。あの木を描きます。',rw:{xp:50,money:300}},
   {poi:'tree',pg:['できました。見てもらえますか。','丘と、木と、$COL の空。','それから、ここ。小さく描いたの、わかります？'],
    q:{t:'絵のすみに、白い車と、小さな人がひとり。',a:[['これ、わたし？','はい。この旅でいちばん描きたかったのは、あなたの車が走るところでした。','me'],['いい絵ですね','売れる絵じゃないけれど、わたしの絵です。','nice']]},
    end:'この絵、もらってください。<br>わたしは、もう少しこの町で描いていきます。こんどは、白いままじゃない スケッチブックで。',rw:{xp:150,money:1500},fin:'🎨 ミオさんから「丘の一本木」の絵をもらった'}],
  epi:['きょうは何色から ぬろうかな。まよえるのが、たのしいんです。','あなたの車、見かけるたびに描いてますよ。']}];
const ST=()=>S.story||(S.story={});
const stOf=n=>ST()[n.id]||(ST()[n.id]={ch:0,flags:{},day:0});
// いまその人がいる場所（話がすんだら、なじみの場所）
const whereIs=n=>{const s=stOf(n);return s.ch>=n.chs.length?n.home:n.chs[s.ch].poi};
const ready=n=>{const s=stOf(n);return s.ch<n.chs.length&&S.day>s.day};
const LV=k=>['','出会った','顔なじみ','旅のなかま','ものがたり完結'][Math.min(4,k)]||'';
let nAt=null,nAct=[],nBuildQ=[],nDay=-1;
// その場所での立ち位置（名所の中心から見た向きと距離）
function spotFor(p,i,n){const base=(p.yaw||0)+[.6,2.5,4.4][i%3],rr=clamp(p.r*.42,5,13)+i*1.6;for(let k=0;k<10;k++){const a=base+k*.55,x=p.x+Math.sin(a)*rr,z=p.z+Math.cos(a)*rr;const q=G.roadQ(x,z);if(q.d<q.hw+2)continue;if(Math.hypot(x-CAR.x,z-CAR.z)<5)continue;if(p.id==='lake')continue;let hit=false;for(const c of G.nearCols(x,z)){if(G.circleHit(x,z,.6,c)){hit=true;break}}if(!hit)return[x,z,a+Math.PI]}
  // 池などは、岸の外がわに立つ
  const a=base,x=p.x+Math.sin(a)*(p.r+4+i*1.5),z=p.z+Math.cos(a)*(p.r+4+i*1.5);return[x,z,a+Math.PI]}
function choose(p){return NP.filter(n=>whereIs(n)===p.id)}
function arrive(p){for(const a of nAct)leave(a);nAct=[];nAt=p.id;const L=choose(p);L.forEach((n,i)=>{const[x,z,yaw]=spotFor(p,i,L.length);const a={n,x,z,yaw,hy:yaw,ch:null,col:{x,z,hw:.26,hd:.26,rot:0},wave:0,seen:false,poi:p,t:rnd()*5,walk:i===1?{t:6+rnd()*6,dir:1,x0:x,z0:z,v:0}:null};nAct.push(a);nBuildQ.push(a)})}
function leave(a){if(a.ch){G.scene.remove(a.ch.root)}const i=G.dyn.indexOf(a.col);if(i>=0)G.dyn.splice(i,1)}
function buildNpc(a){const n=a.n;if(!n.ch){try{n.ch=G.buildChar({...BASE,...n.cfg})}catch(e){console.warn('npc build',e);return}n.ch.root.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  a.ch=n.ch;G.scene.add(a.ch.root);a.y=G.groundY(a.x,a.z);a.ch.root.position.set(a.x,a.y,a.z);a.ch.root.rotation.y=a.yaw;if(!G.dyn.includes(a.col))G.dyn.push(a.col)}
function npcUpdate(dt){const m=G.mode;if(!['walk','drive','inside'].includes(m)){for(const a of nAct)if(a.ch)a.ch.root.visible=false;return}
  if(S.day!==nDay){nDay=S.day;nAt=null}   // 日がかわったら、旅人の居場所を見直す
  const[mx,mz]=meXZ(),{p,d}=nearPOI();if(p&&d<75&&nAt!==p.id&&nBuildQ.length===0)arrive(p);
  if(nBuildQ.length){const a=nBuildQ.shift();if(nAct.includes(a))buildNpc(a)}
  for(const a of nAct){if(!a.ch)continue;const dist=Math.hypot(a.x-mx,a.z-mz),vis=dist<140;a.ch.root.visible=vis;if(!vis)continue;
    let v=0;const W_=a.walk;
    if(W_&&dist>3.2&&B.talk<=0){W_.t-=dt;if(W_.t<0){W_.t=9+rnd()*8;W_.go=W_.go?0:5.5+rnd()*3;if(W_.go)W_.dir=-W_.dir}
      if(W_.go>0){const ty=a.hy+(W_.dir>0?Math.PI/2:-Math.PI/2),nx=a.x+Math.sin(ty)*.9*dt,nz=a.z+Math.cos(ty)*.9*dt;let ok=Math.hypot(nx-W_.x0,nz-W_.z0)<7&&Math.hypot(nx-CAR.x,nz-CAR.z)>4;const q=G.roadQ(nx,nz);if(q.d<q.hw+1.5)ok=false;if(ok)for(const c of G.nearCols(nx,nz))if(c!==a.col&&G.circleHit(nx,nz,.4,c)){ok=false;break}
        if(ok){a.x=nx;a.z=nz;v=.9;W_.go-=.9*dt;let dy=ty-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.yaw+=dy*Math.min(1,dt*5)}else W_.go=0;a.col.x=a.x;a.col.z=a.z}}
    W_&&(W_.v=lerp(W_.v,v,Math.min(1,dt*6)));
    // 近くに来たら、こちらを向いて手をふる
    const by=Math.atan2(mx-a.x,mz-a.z);let rel=by-a.yaw;rel=Math.atan2(Math.sin(rel),Math.cos(rel));const near=dist<7&&m==='walk';
    if(near&&v<.1){a.yaw+=clamp(rel,-1,1)*Math.min(1,dt*2.2)}else if(v<.1&&!near){let dy=a.hy-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.yaw+=dy*Math.min(1,dt*1)}
    if(near&&!a.seen&&dist<6){a.seen=true;a.wave=2.4}if(dist>14)a.seen=false;if(a.wave>0)a.wave-=dt;
    a.y=lerp(a.y,G.groundY(a.x,a.z),Math.min(1,dt*12));const r=a.ch.root;r.position.set(a.x,a.y,a.z);r.rotation.y=a.yaw;
    if(dist<60){const st={mode:a.wave>0&&v<.1?'wave':'walk',v:W_?W_.v:0,auto:true,lookAt:dist<9?clamp(rel,-.7,.7):null};st.fg=G.footProbe(a.ch,a.y,dt);G.animChar(a.ch,dt,st);if(st.fg)r.position.y=a.y-st.fg.drop}}}
function reward(g){if(!g)return'';const o=[];if(g.money){S.money+=g.money;o.push('＋¥'+g.money)}if(g.xp){PL.addXp(g.xp);o.push('経験値 ＋'+g.xp)}if(g.ingr){S.ingr=(S.ingr||0)+g.ingr;o.push('食材セット ＋'+g.ingr)}if(g.food){S.food=Math.min(100,S.food+g.food);o.push('満腹 ＋'+g.food)}if(g.foodFull){S.food=100;S.energy=Math.min(100,S.energy+40);o.push('満腹・元気 回復')}PL.statDraw();return o.join('・')}
function tip(){const un=POI.filter(p=>!G.SV.stamps.includes(p.id));if(!un.length)return'この町の名所は、もうぜんぶ回ったんですね。すごい！';const[mx,mz]=meXZ(),p=un.reduce((a,b)=>Math.hypot(a.x-mx,a.z-mz)<Math.hypot(b.x-mx,b.z-mz)?a:b),d=Math.hypot(p.x-mx,p.z-mz),a=Math.atan2(p.x-mx,p.z-mz),dir=['北','北東','東','南東','南','南西','西','北西'][Math.round(((Math.PI-a)/(Math.PI/4))+8)%8];return`まだ行っていないなら「${p.name}」がおすすめ。ここから${dir}へ ${Math.round(d/10)*10}m くらいですよ。`}
// せりふの中の入れかえ：前の話でえらんだことが、あとの話に出てくる
function fill(n,t){const f=stOf(n).flags;return t.replace('$VEG',f[1]==='corn'?'とうきび':'じゃがいも').replace('$COL',f[1]==='green'?'みどりがかった':f[1]==='sky'?'名前のない色の':'ふかい青の').replace('$END',f[2]==='cart'?'決めた。屋台を引いて、この丘を回る。店じゃなくていい。食わせたい相手のいる所が、おれの店だ。':'決めた。町にもどって、小さい店をやりなおす。こんどは、客の顔が見える店だ。<br>…その前に、もう少しだけ旅をするがな。')}
function talk(a){const n=a.n,s=stOf(n),hd=`${n.emo} ${n.n}`,sub=`<small style="opacity:.75">${n.job}・「${n.title}」 ${'●'.repeat(Math.min(s.ch,4))}${'○'.repeat(Math.max(0,4-s.ch))}</small><br><br>`,close=()=>{B.talk=2.5};
  B.talk=1e6;if(B.on&&B.auto)bgmUpdate(0);
  const page=(tx,items)=>PL.menu({title:hd,ds:sub+tx,onClose:close,items});
  // 話がすべてすんだ人：あとがたり
  if(s.ch>=n.chs.length)return page(`「${pick(n.epi)}」`,[{t:'おすすめの場所を聞く',fn:()=>page(`「${tip()}」`,[{t:'ありがとう',fn:()=>PL.closeMenu()}])},{t:'またね',fn:()=>{a.wave=2.2;PL.closeMenu()}}]);
  const c=n.chs[s.ch];
  // きょうはもう話した（次の話は、あくる日から）
  if(S.day<=s.day)return page(`「${fill(n,n.chs[s.ch-1].end)}」`,[{t:'またあした',fn:()=>{a.wave=2.2;PL.closeMenu()}}]);
  const wait=c.need&&c.need();if(wait)return page(`「${wait}」`,[{t:'わかりました',fn:()=>PL.closeMenu()}]);
  // 話を進めると1手つかう。もう手がないときは、また今度
  if(!PL.canSlot())return page('「きょうはもう遅いね。つづきは、また明日ゆっくり話そう」',[{t:'またあした',fn:()=>{a.wave=2.2;PL.closeMenu()}}]);
  let i=0;const step=()=>{if(i<c.pg.length){const tx=fill(n,c.pg[i++]);return page(`「${tx}」`,[{t:'つぎへ ▶',fn:step}])}
    page(`<i style="opacity:.85">${c.q.t}</i><br><small style="opacity:.7">（えらぶと、話が進みます。1手つかいます）</small>`,c.q.a.map(([t,rep,fl])=>({t,fn:()=>{if(!PL.useSlot(`${n.n}と話す`))return;s.flags[s.ch]=fl;if(c.use)c.use();const first=s.ch===0;s.ch++;s.day=S.day;PL.dlog&&PL.dlog(`${n.emo} ${n.n}と話した（「${n.title}」第${s.ch}話）`);const rw=reward(c.rw);S.met=Object.values(ST()).filter(x=>x.ch>0).length;PL.sfx.ok&&PL.sfx.ok();
      const fin=s.ch>=n.chs.length;if(fin){S.fin=(S.fin||0)+1;PL.sfx.jingle&&PL.sfx.jingle()}PL.qCheck();G.save();
      page(`「${rep}」<br><br>「${fill(n,c.end)}」${rw?`<br><br>🎁 ${rw}`:''}${c.fin?`<br>${c.fin}`:''}${fin?`<br><br><b>— ${n.n}のものがたり「${n.title}」 おしまい —</b>`:''}`,[{t:fin?'ありがとう':'また、その場所で',fn:()=>{a.wave=2.4;PL.closeMenu()}}])}})))};
  step()}
// ナビに出す「次に会いに行く人」：話のつづきが読める人のうち、いちばん近い場所
function storyTarget(){const[mx,mz]=meXZ();let b=null,bd=1e9;for(const n of NP){const s=stOf(n);if(s.ch===0||!ready(n))continue;const c=n.chs[s.ch];if(c.need&&c.need())continue;const p=POI.find(q=>q.id===c.poi);if(!p)continue;const d=Math.hypot(p.x-mx,p.z-mz);if(d<bd){bd=d;b={x:p.x,z:p.z,r:p.r+6,ic:n.emo,t:`${n.n}が待っている：${p.name}`,h:`「${n.title}」第${s.ch+1}話`,arrive:'近くにいます。話しかけよう'}}}return b}
let nearA=null;
IA.push({pos:()=>nearA?[nearA.x,nearA.z]:[1e9,1e9],r:2.6,m:'walk',get t(){return nearA?`${nearA.n.n}に話しかける`:'話しかける'},c:()=>!!nearA,fn:()=>nearA&&talk(nearA)});
function nearNpc(){let b=null,bd=2.6;for(const a of nAct){if(!a.ch)continue;const d=Math.hypot(a.x-W.x,a.z-W.z);if(d<bd){bd=d;b=a}}nearA=b}
function diary(){PL.menu({title:'📔 旅で出会った人たち',ds:'3人の旅人に、それぞれ4話のものがたりがあります。1話すむと、次にいる場所を教えてくれます（つづきは あくる日から）。',items:[...NP.map(n=>{const s=stOf(n),c=n.chs[s.ch],p=POI.find(q=>q.id===whereIs(n)),w=s.ch>=n.chs.length?'ものがたり完結':s.ch===0?'まだ出会っていない':S.day<=s.day?'つづきは あした':c.need&&c.need()?'条件あり（話しかけると教えてくれます）':'つづきが読めます';
    return{t:s.ch===0?`❔ ${p.name}に、だれかいるようだ`:`${n.emo} ${n.n}　${'●'.repeat(Math.min(s.ch,4))}${'○'.repeat(Math.max(0,4-s.ch))}`,sub:s.ch===0?'話しかけてみよう':`「${n.title}」・いま：${p.name}・${w}`,fn:()=>{}}}),{t:'とじる',fn:()=>PL.closeMenu()}]})}
topBtn('bMeet','出会い',()=>{if(['walk','inside','drive'].includes(G.mode))diary()});
Q.push({id:'meet3',t:'3人の旅人みんなと出会う',p:()=>[Object.values(ST()).filter(x=>x.ch>0).length,3],r:[80,600]},{id:'story1',t:'旅人のものがたりを、1つ最後まで見とどける',g:()=>(S.fin||0)>=1,r:[200,1500]},{id:'story3',t:'3人のものがたりを、すべて見とどける',p:()=>[S.fin||0,3],r:[400,4000]});

// スマホではボタンが多くなるので、「＋」1つにまとめる
{const st=document.createElement('style');st.textContent='#bMore{display:none}@media(max-width:720px){#bBgm,#bProp,#bMeet{display:none!important}#bMore{display:inline-block}}';document.head.appendChild(st);
  const bd=document.getElementById('bDress');if(bd){const b=document.createElement('button');b.id='bMore';b.textContent='＋';const par=bd.parentNode;par.insertBefore(b,par.children[1]||null);
    b.onclick=()=>{if(!['walk','drive','inside','creator'].includes(G.mode))return;PL.menu({title:'＋ そのほか',items:[{t:'🎵 BGM',sub:'シーンに合わせた曲を流す',fn:bgmMenu},{t:'🎒 持ち物',sub:'スマホ・かさ・ランタンなど',fn:propMenu},{t:'📔 出会った人たち',fn:diary},{t:'とじる',fn:()=>PL.closeMenu()}]})}}}
/* ================= まとめて更新 ================= */
{const o=G.hooks.update;G.hooks.update=(dt,rdt,nw)=>{o&&o(dt,rdt,nw);const d=rdt||dt||0;try{bgmUpdate(d);propUpdate();if(dt>0){groundFx(dt);npcUpdate(dt);if(G.mode==='walk')nearNpc();else nearA=null}}catch(e){if(!window.__exErr){window.__exErr=1;console.error('extra',e)}}}}
if(S.bgmOn){const start=()=>{removeEventListener('pointerdown',start);removeEventListener('keydown',start);if(S.bgmOn&&!B.on)bgmPlay(S.bgmAuto===false&&S.bgmTrack?S.bgmTrack:null)};addEventListener('pointerdown',start);addEventListener('keydown',start)}
window.__extra={storyTarget,stOf,whereIs,B,TR,bgmPlay,bgmStop,sceneTrack,NP,get nAct(){return nAct},talk,propMenu,propAttach,propDetach,arrive,puff,get surf(){return surfW}};
