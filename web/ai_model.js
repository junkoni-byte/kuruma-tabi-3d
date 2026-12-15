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
  // 股関節を深く曲げると、腰と太ももの境目で元の重みが急に変わり、
  // お尻の下に深い切れ込みが出る。後ろ側は広い範囲で腰から脚へ移行させる。
  const hips=rig.bones.indexOf('hips'),left=rig.bones.indexOf('thL'),right=rig.bones.indexOf('thR');
  const smooth=THREE.MathUtils.smoothstep,points=geo.attributes.position;
  for(let i=0;i<n;i++){
    const y=points.getY(i);
    if(y<.36||y>.59)continue;
    const j=i*4,x=points.getX(i),z=points.getZ(i);
    let total=0;
    for(let k=j;k<j+4;k++)if(si[k]===hips||si[k]===left||si[k]===right)total+=sw[k];
    if(total<.8)continue;
    let other=hips;
    for(let k=j;k<j+4;k++)if(sw[k]&&si[k]!==hips&&si[k]!==left&&si[k]!==right)other=si[k];
    const front=smooth(z,-.06,.04);
    const leg=1-smooth(y,.37+.075*front,.54+.015*front);
    const side=smooth(x,-.018,.018);
    si.set([hips,left,right,other],j);
    sw.set([(1-leg)*total,leg*side*total,leg*(1-side)*total,Math.max(0,1-total)],j);
  }
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  // 腕と体（または脚）が触れ合って皮膚がつながっている所は切り離し、腕側・体側それぞれの切り口をふたでふさぐ
  // （腕を動かしても、皮膚が膜のように引き伸ばされたり、体にくっついたままにならないように）
  // 表裏が逆向きになっている三角形を直す（そのままだと、そこだけ光の当たり方が逆になって白く浮いて見える）
  // 同じ所に2枚重なっている面（頬など）は1枚を取りのぞく。重なったままだと、画面で交互にちらついてギザギザに見える
  if(rig.zrm&&rig.zrm.length&&geo.index){const ix=geo.index.array;for(const t of rig.zrm){ix[t*3+1]=ix[t*3+2]=ix[t*3]}geo.index.needsUpdate=true}   // 面の番号は変えずに、大きさ0の面にする
  if(rig.flip&&geo.index){const ix=geo.index.array;for(const t of rig.flip){const a=ix[t*3+1];ix[t*3+1]=ix[t*3+2];ix[t*3+2]=a}geo.index.needsUpdate=true}
  if(rig.cutT){const q=atob(rig.cutT),a8=new Uint8Array(q.length);for(let i=0;i<q.length;i++)a8[i]=q.charCodeAt(i);const cut=new Set(new Uint32Array(a8.buffer)),ix=geo.index.array,out=[];
    for(let t=0;t<ix.length/3;t++)if(!cut.has(t))out.push(ix[t*3],ix[t*3+1],ix[t*3+2]);geo.setIndex(out)}
  geo=mesh.geometry;
  const mat=mesh.material;
  // きせかえ・色変えに使う地図（テクスチャの1画素ごとに、体のどの部分か・何の色か・体のどこにあるか）
  const img=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(u);const bm=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});return px(bm)};
  const px=bm=>{const cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);return g.getImageData(0,0,cv.width,cv.height)};
  try{const[rg,ps]=await Promise.all([img('mh/hi3d_reg.png'),img('mh/hi3d_pos.png')]);this.reg=rg;this.pos=ps;
    if(mat.map&&mat.map.image){const im=mat.map.image,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
      // あごの横の、肌と髪の境目のギザギザをならした修正画像を重ねる
      this.base=g.getImageData(0,0,cv.width,cv.height);this.baseCv=cv;
      // 肌の色をそろえる：顔の正面の肌の色を基準にして、①顔の横（耳の手前）の暗く塗られた肌、②首〜体の肌を、同じ色味と濃淡に近づける
      // （顔の横の終わりや首のあたりで、肌の色が変わって境目に見えないように）。まゆ・まつ毛などの暗い所と、顔の正面の中心部は変えない
      if(rg.width===cv.width&&rg.height===cv.height){const D=this.base.data,Rg=rg.data,Pd=ps.data,NN=cv.width*cv.height,fm=[0,0,0],bm=[0,0,0];let fn=0,bn=0;
        const LU=j=>.3*D[j]+.59*D[j+1]+.11*D[j+2];
        for(let i=0;i<NN;i++){const j=i*4;if(Rg[j]>>5!==1||!Pd[j+2])continue;const y=Rg[j+2]/255,z=Pd[j+1]/255*.6-.3,L=LU(j);if(L<120)continue;
          if(y>.82&&y<.90&&z>.02){fm[0]+=D[j];fm[1]+=D[j+1];fm[2]+=D[j+2];fn++}else if(y<.72&&y>.4){bm[0]+=D[j];bm[1]+=D[j+1];bm[2]+=D[j+2];bn++}}
        if(fn>100&&bn>100){for(let k=0;k<3;k++){fm[k]/=fn;bm[k]/=bn}const Lf=.3*fm[0]+.59*fm[1]+.11*fm[2],Lb=.3*bm[0]+.59*bm[1]+.11*bm[2];
          const SKL=j=>{const c=Rg[j]>>5;if(c===1)return true;if(c!==2)return false;const M_=Math.max(D[j],D[j+1],D[j+2]);return LU(j)>110&&(M_-Math.min(D[j],D[j+1],D[j+2]))/M_<.42};   // 髪と判定されていても、肌色の画素は肌として扱う
          for(let i=0;i<NN;i++){const j=i*4;if(!Pd[j+2]||!SKL(j))continue;const y=Rg[j+2]/255,x=Pd[j]/255*.6-.3,z=Pd[j+1]/255*.6-.3,L=LU(j);if(L<85)continue;let w=0,k=1;
            if((Rg[j]&31)===3){const side=Math.min(1,Math.max(0,(Math.abs(x+.012)-.03)/.025))*(z<.06?1:Math.max(0,1-(z-.06)/.03));w=side*Math.min(1,(L-85)/30);k=1+.45*(L/Lf-1);
              if(L<Lf*.92)k=Math.max(k,.9)}   /* 顔の横：暗い塗りを持ち上げる（陰影は少しだけ残す） */
            else{w=y<.80?.8:Math.max(0,.8*(1-(y-.80)/.03));k=1+.6*(L/Lb-1)}   /* 首〜体：色味を顔に寄せる */
            if(w<=0)continue;for(let c=0;c<3;c++){const t=Math.min(255,fm[c]*k);D[j+c]=D[j+c]+(t-D[j+c])*w}}
          this._nkCtx={fm,Lf,LU};   // 髪の束の判定（形を整えたあと）で使う。首の横〜あごの下の髪色の所は、首の後ろに垂れている髪なので肌にはぬり直さない
          g.putImageData(this.base,0,0);if(mat.map){mat.map.image=cv;mat.map.needsUpdate=true}this.skinMatch={fm,bm}}}}}catch(e){console.warn('hi3d maps',e)}
  // あごのふち〜耳の下：顔の面のふちが、のこぎりの歯のようにとがった形になっている所を見つけて、頂点をならす（髪の束は動かさない）
  if(this.reg){const A=geo.attributes.position,U=geo.attributes.uv,ix=geo.index.array,N=A.count,key=new Map(),id=new Uint32Array(N),P=[],Rg=this.reg,RW=Rg.width,RH=Rg.height;
    for(let i=0;i<N;i++){const k=Math.round(A.getX(i)*2e5)+','+Math.round(A.getY(i)*2e5)+','+Math.round(A.getZ(i)*2e5);let q=key.get(k);if(q===undefined){q=P.length/3;key.set(k,q);P.push(A.getX(i),A.getY(i),A.getZ(i))}id[i]=q}
    const M=P.length/3,skin=new Uint8Array(M),hair=new Uint8Array(M),nb=Array.from({length:M},()=>new Set()),ns=new Float32Array(M*3),mn=new Float32Array(M).fill(1),fn=[];
    for(let i=0;i<N;i++){const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH)));const v_=Rg.data[(py*RW+px)*4],c_=v_>>5,b_=v_&31;if(c_===2)hair[id[i]]=1;else if(c_===1&&(b_===12||b_===13||b_===15||b_===16))skin[id[i]]=1;else if(b_>=4&&b_<=11)hair[id[i]]=1}   // 腕・手（指）は動かさない
    const va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3();
    for(let t=0;t<ix.length;t+=3){const a=id[ix[t]],b=id[ix[t+1]],c=id[ix[t+2]];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b);va.fromArray(P,a*3);vb.fromArray(P,b*3).sub(va);vc.fromArray(P,c*3).sub(va);vb.cross(vc).normalize();fn.push(vb.x,vb.y,vb.z);for(const q of[a,b,c]){ns[q*3]+=vb.x;ns[q*3+1]+=vb.y;ns[q*3+2]+=vb.z}}
    for(let t=0;t<ix.length;t+=3)for(let k=0;k<3;k++){const q=id[ix[t+k]],l=Math.hypot(ns[q*3],ns[q*3+1],ns[q*3+2])||1,d=(fn[t]*ns[q*3]+fn[t+1]*ns[q*3+1]+fn[t+2]*ns[q*3+2])/l;if(d<mn[q])mn[q]=d}
    const F=rig.face,side=q=>{const x=P[q*3],y=P[q*3+1],a=Math.abs((x-F.M[0])*F.R[0]+(y-F.M[1])*F.R[1]),b=(x-F.M[0])*F.U[0]+(y-F.M[1])*F.U[1];const E=rig.eyes,ea=Math.hypot(E[0][0]-E[1][0],E[0][1]-E[1][1])/2,eye=((a-ea)/.02)**2+(b/.013)**2<1,nose=a<.011&&b<-.004&&b>-.032,mouth=a<.02&&b<-.026&&b>-.046;
      return y>.78&&y<.95&&P[q*3+2]>-.04&&!hair[q]&&!eye&&!nose&&!mouth};   // 目・鼻・口だけは形を動かさない（頬やあごは、折れ目をならす）
    const inz=new Uint8Array(M);for(let q=0;q<M;q++)if(side(q))inz[q]=1;   // 顔の肌は左右とも全体をならす（三角形の面のかどが光で浮き出ないように）。目・鼻・口はのぞく   // まわりと向きが大きくちがう（折れ曲がった）面の点
    const Q=Float64Array.from(P),S=new Float64Array(Q.length);for(let it=0;it<30;it++){S.set(Q);const lam=it%2?-.53:.5;   /* ふくらみを保つならし方（縮めて、ふくらますを交互に） */for(let q=0;q<M;q++){if(!inz[q])continue;let sx=0,sy=0,sz=0,n=0;for(const k of nb[q]){if(hair[k])continue;sx+=S[k*3];sy+=S[k*3+1];sz+=S[k*3+2];n++}if(!n)continue;Q[q*3]+=lam*(sx/n-S[q*3]);Q[q*3+1]+=lam*(sy/n-S[q*3+1]);Q[q*3+2]+=lam*(sz/n-S[q*3+2])}}
    // 顔の面のふち（あごの後ろ〜耳の下で、面が首の上で途切れている所）は、ふちの線がのこぎり状にギザギザしている。
    // ふちの点を、ふちに沿ったとなりの点の平均へくり返し寄せて、なめらかな曲線にし、少しだけ内側（首の側）へ沈めて段差を見せない
    {const ec=new Map(),ek=(a,b)=>a<b?a*1048576+b:b*1048576+a;for(let t=0;t<ix.length;t+=3){const v=[id[ix[t]],id[ix[t+1]],id[ix[t+2]]];if(v[0]===v[1]||v[1]===v[2]||v[0]===v[2])continue;for(let k=0;k<3;k++){const e=ek(v[k],v[(k+1)%3]);ec.set(e,(ec.get(e)||0)+1)}}
      const bn=new Map();for(const[e,c]of ec){if(c!==1)continue;const a=Math.floor(e/1048576),b=e%1048576;if(P[a*3+1]<.76||P[b*3+1]<.76)continue;(bn.get(a)||bn.set(a,[]).get(a)).push(b);(bn.get(b)||bn.set(b,[]).get(b)).push(a)}
      const bv=[...bn.keys()].filter(q=>bn.get(q).length===2&&!hair[q]);
      for(let it=0;it<30;it++){S.set(Q);for(const q of bv){const[a,b]=bn.get(q);for(let k=0;k<3;k++)Q[q*3+k]=.5*S[q*3+k]+.25*(S[a*3+k]+S[b*3+k])}}
      // ふちの点を、すぐ下の首の面の上へ寄せる（顔の面の終わりが首から浮いて段になって見えないように）。
      // まわり数段のつながりの外にある、近くの首の肌の点から「その場所の面」を求め、その面の上へ落とす
      {const near=new Set(),hop=q=>{const S_=new Set([q]);let fr=[q];for(let h=0;h<4;h++){const nx=[];for(const a of fr)for(const k of nb[a])if(!S_.has(k)){S_.add(k);nx.push(k)}fr=nx}return S_};
        const cs=.02,grid=new Map(),gk=(x,y,z)=>Math.floor(x/cs)+','+Math.floor(y/cs)+','+Math.floor(z/cs);
        for(let q=0;q<M;q++){if(hair[q])continue;const y=P[q*3+1];if(y<.68||y>.9)continue;const k=gk(P[q*3],y,P[q*3+2]);(grid.get(k)||grid.set(k,[]).get(k)).push(q)}
        let st=0;const why=[0,0,0,0];why.bv=bv.length;for(const q of bv){const own=hop(q),x=Q[q*3],y=Q[q*3+1],z=Q[q*3+2],r=.016;let W=0,c=[0,0,0],n=[0,0,0],cnt=0;
          const ix_=Math.floor(x/cs),iy=Math.floor(y/cs),iz=Math.floor(z/cs);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const L=grid.get((ix_+i)+','+(iy+j)+','+(iz+k));if(!L)continue;
            for(const p of L){if(own.has(p)||bn.has(p)||P[p*3+1]>y+.004)continue;const d=Math.hypot(P[p*3]-x,P[p*3+1]-y,P[p*3+2]-z);if(d>=r)continue;const w=(1-d/r)**2,l=Math.hypot(ns[p*3],ns[p*3+1],ns[p*3+2])||1;W+=w;cnt++;c[0]+=P[p*3]*w;c[1]+=P[p*3+1]*w;c[2]+=P[p*3+2]*w;n[0]+=ns[p*3]/l*w;n[1]+=ns[p*3+1]/l*w;n[2]+=ns[p*3+2]/l*w}}
          if(cnt<3){why[0]++;continue}c=c.map(v=>v/W);const nl=Math.hypot(...n);if(nl<.4*W){why[1]++;continue}n=n.map(v=>v/nl);const dd=(x-c[0])*n[0]+(y-c[1])*n[1]+(z-c[2])*n[2];if(Math.abs(dd)>.014){why[2]++;why[3]+=Math.abs(dd);continue}
          const t=dd-(dd>0?.0008:-.0008);Q[q*3]-=n[0]*t;Q[q*3+1]-=n[1]*t;Q[q*3+2]-=n[2]*t;near.add(q);st++}
        this._stitch=[st,why,why.bv];
        // 首へ寄せたふちに合わせて、すぐ内側の点もなめらかにつなぐ
        const ring2=new Set();for(const q of near)for(const k of nb[q])if(!hair[k]&&!bn.has(k))ring2.add(k);for(let it=0;it<8;it++){S.set(Q);for(const q of ring2){let x=0,y=0,z=0,m_=0;for(const k of nb[q]){x+=S[k*3];y+=S[k*3+1];z+=S[k*3+2];m_++}if(!m_)continue;Q[q*3]=.5*S[q*3]+.5*x/m_;Q[q*3+1]=.5*S[q*3+1]+.5*y/m_;Q[q*3+2]=.5*S[q*3+2]+.5*z/m_;inz[q]=1}}
        for(const q of near)inz[q]=1;
        var stitched=near}
      const hc=[0,.86,0];for(const q of bv){if(stitched.has(q))continue;const dx=hc[0]-Q[q*3],dz=hc[2]-Q[q*3+2],l=Math.hypot(dx,dz)||1;Q[q*3]+=dx/l*.002;Q[q*3+2]+=dz/l*.002;inz[q]=1}
      // ふちのすぐ内側の点も、ふちに合わせて軽くならす
      const ring=new Set();for(const q of bv)for(const k of nb[q])if(!hair[k]&&!bn.has(k))ring.add(k);for(let it=0;it<6;it++){S.set(Q);for(const q of ring){let x=0,y=0,z=0,n=0;for(const k of nb[q]){x+=S[k*3];y+=S[k*3+1];z+=S[k*3+2];n++}Q[q*3]=.5*S[q*3]+.5*x/n;Q[q*3+1]=.5*S[q*3+1]+.5*y/n;Q[q*3+2]=.5*S[q*3+2]+.5*z/n}}for(const q of ring)inz[q]=1}
    // 頬が内側へ折れ返っている所（光が逆に当たって、灰色の筋やすき間に見える）は、まわりの点の平均へくり返し寄せて、折れ目をのばす
    if(rig.fold&&rig.fold.length){const fs=new Set(rig.fold.map(v=>id[v]));for(let r=0;r<2;r++){const add=[];for(const q of fs)for(const k of nb[q])if(!hair[k])add.push(k);for(const k of add)fs.add(k)}
      const core=new Set(rig.fold.map(v=>id[v]));for(let it=0;it<60;it++){S.set(Q);for(const q of fs){let x=0,y=0,z=0,n=0;for(const k of nb[q]){if(hair[k])continue;x+=S[k*3];y+=S[k*3+1];z+=S[k*3+2];n++}if(!n)continue;const w=core.has(q)?.7:.35;Q[q*3]+=w*(x/n-S[q*3]);Q[q*3+1]+=w*(y/n-S[q*3+1]);Q[q*3+2]+=w*(z/n-S[q*3+2])}}
      for(const q of fs)inz[q]=1}
    // 顔の輪郭のでっぱりをならす：正面から見た顔の幅（左右それぞれ）を高さごとに測り、なめらかな曲線より外へ出っぱっている所だけ、
    // その高さの外側の点を内側へ寄せる（右のほおの目の横だけがふくらんで見えるのと、輪郭の角をなくす）。顔の中心部は動かさない
    if(typeof window==="undefined"||!window.__noSym){const fa=q=>(Q[q*3]-F.M[0])*F.R[0]+(Q[q*3+1]-F.M[1])*F.R[1],fb=q=>(Q[q*3]-F.M[0])*F.U[0]+(Q[q*3+1]-F.M[1])*F.U[1];
      const B0=-.072,B1=.032,BS=.003,NB=Math.round((B1-B0)/BS)+1,ok=q=>!hair[q]&&Q[q*3+1]>.785&&Q[q*3+2]>-.01;const W=[new Float64Array(NB),new Float64Array(NB)],pts=[];
      for(let q=0;q<M;q++){if(!ok(q))continue;const a=fa(q),b=fb(q);if(b<B0||b>B1||Math.abs(a)>.075)continue;const sd=a>0?0:1,k=Math.round((b-B0)/BS);W[sd][k]=Math.max(W[sd][k],Math.abs(a));pts.push(q)}
      const T0=W.map(w=>{for(let k=0;k<NB;k++)if(!w[k]){let l=k-1,r=k+1;while(l>=0&&!w[l])l--;while(r<NB&&!w[r])r++;w[k]=l>=0&&r<NB?(w[l]+w[r])/2:l>=0?w[l]:r<NB?w[r]:0}
        let S=Float64Array.from(w);for(let it=0;it<4;it++){const P_=S.slice();for(let k=0;k<NB;k++){let s_=0,n_=0;for(let d=-2;d<=2;d++){const j=Math.min(NB-1,Math.max(0,k+d)),ww=[1,4,6,4,1][d+2];s_+=P_[j]*ww;n_+=ww}S[k]=s_/n_}}
        return {w,S}}).map((o,sd,arr)=>o);
      // 左右の幅もそろえる：反対側のなめらかな幅より 3mm 以上は外へ出さない（片方のほおだけ張り出して見えないように）
      const T=T0.map((o,sd)=>Float64Array.from(o.w,(v,k)=>Math.min(v,o.S[k],T0[1-sd].S[k]+.001)));
      const at=(w,b)=>{const f=Math.min(NB-1.001,Math.max(0,(b-B0)/BS)),k=Math.floor(f),r=f-k;return w[k]*(1-r)+w[k+1]*r};let mvN=0,mx=0;
      for(const q of pts){const a=fa(q),b=fb(q),sd=a>0?0:1,ws=at(W[sd],b),wt=at(T[sd],b);if(ws<.008||wt>=ws)continue;const ra=Math.abs(a)/ws;let f=Math.min(1,Math.max(0,(ra-.3)/.7));f=f*f*(3-2*f);
        const fe=Math.min(1,(b-B0)/.01,(B1-b)/.01),da=Math.max(-.008,Math.min(.008,a*(Math.max(.75,wt/ws)-1)*f*Math.max(0,fe)));if(!da)continue;Q[q*3]+=da*F.R[0];Q[q*3+1]+=da*F.R[1];inz[q]=1;mvN++;mx=Math.max(mx,Math.abs(da))}
      if(typeof window!=='undefined')window.__faceW={moved:mvN,max:mx.toFixed(4)}}
    for(let i=0;i<N;i++){const q=id[i];if(inz[q])A.setXYZ(i,Q[q*3],Q[q*3+1],Q[q*3+2])}}
  // 法線を作り直す：テクスチャの継ぎ目で頂点が分かれている所も、同じ位置なら同じ法線にする（継ぎ目が線になって見えないように）
  {const A=geo.attributes.position,ix=geo.index.array,N=A.count,key=new Map(),id=new Uint32Array(N);let m=0;
    for(let i=0;i<N;i++){const k=Math.round(A.getX(i)*2e5)+','+Math.round(A.getY(i)*2e5)+','+Math.round(A.getZ(i)*2e5);let j=key.get(k);if(j===undefined){j=m++;key.set(k,j)}id[i]=j}
    // 法線は、ごく近い頂点（0.5mm以内。すき間のある継ぎ目）もまとめて平均する：継ぎ目が光の当たり方で線に見えないように
    const kn=new Map(),idn=new Uint32Array(N);let mn_=0;for(let i=0;i<N;i++){const k=Math.round(A.getX(i)*2000)+','+Math.round(A.getY(i)*2000)+','+Math.round(A.getZ(i)*2000);let j=kn.get(k);if(j===undefined){j=mn_++;kn.set(k,j)}idn[i]=j}
    const mag=new Float64Array(mn_),N0=geo.attributes.normal;
    let acc=new Float64Array(mn_*3);const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    // 面の向き（頂点の並び順）が、まわりの面と逆になっている三角形は並び順を直す。そのうえで法線を作り直す（向きが逆の面だけ白く浮いて見えるのを防ぐ）
    for(let pass=0;pass<3;pass++){acc=new Float64Array(mn_*3);mag.fill(0);const fnv=new Float32Array(ix.length);
      for(let t=0;t<ix.length;t+=3){a.fromBufferAttribute(A,ix[t]);b.fromBufferAttribute(A,ix[t+1]);c.fromBufferAttribute(A,ix[t+2]);b.sub(a);c.sub(a);b.cross(c);fnv[t]=b.x;fnv[t+1]=b.y;fnv[t+2]=b.z;const bl=b.length();for(let k=0;k<3;k++){const j=idn[ix[t+k]]*3;acc[j]+=b.x;acc[j+1]+=b.y;acc[j+2]+=b.z;mag[j/3]+=bl}}
      if(pass===2)break;let nf=0;
      // 直すのは髪と頭まわりだけ（服のすそなど、もともと折り返しのある所は触らない）
      if(!this._hv&&this.reg){const U=geo.attributes.uv,Rg=this.reg,RW=Rg.width,RH=Rg.height,hv=this._hv=new Uint8Array(N);for(let i=0;i<N;i++){const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH)));if((Rg.data[(py*RW+px)*4]>>5)===2||A.getY(i)>.8)hv[i]=1}}
      const hv=this._hv;
      for(let t=0;t<ix.length;t+=3){if(hv&&!(hv[ix[t]]||hv[ix[t+1]]||hv[ix[t+2]]))continue;let sx=0,sy=0,sz=0;for(let k=0;k<3;k++){const j=idn[ix[t+k]]*3;sx+=acc[j];sy+=acc[j+1];sz+=acc[j+2]}
        sx-=3*fnv[t];sy-=3*fnv[t+1];sz-=3*fnv[t+2];   // 自分の面をのぞいた、まわりの向き
        const l=Math.hypot(sx,sy,sz),fl=Math.hypot(fnv[t],fnv[t+1],fnv[t+2]);if(l>1e-12&&fl>0&&(sx*fnv[t]+sy*fnv[t+1]+sz*fnv[t+2])/(l*fl)<-.3){const q=ix[t+1];ix[t+1]=ix[t+2];ix[t+2]=q;nf++}}
      if(!nf)break;geo.index.needsUpdate=true}
    const nr=new Float32Array(N*3);for(let i=0;i<N;i++){const j=idn[i]*3,l=Math.hypot(acc[j],acc[j+1],acc[j+2]);
      // 表と裏の面が重なって向きが打ち消し合う所（平均がほぼゼロ）は、元データの法線をそのまま使う（面がまっ白に光るのを防ぐ）
      if(l<.3*mag[j/3]||!l){if(N0){nr[i*3]=N0.getX(i);nr[i*3+1]=N0.getY(i);nr[i*3+2]=N0.getZ(i)}else nr[i*3+1]=1;continue}
      nr[i*3]=acc[j]/l;nr[i*3+1]=acc[j+1]/l;nr[i*3+2]=acc[j+2]/l}
    // 顔の肌は、法線（光の当たる向き）をとなり同士でならして、やわらかく丸い陰影にする（低いポリゴンの面のかどが、光で三角形に見えないように）
    if(this.reg&&rig.face){const U=geo.attributes.uv,Rg=this.reg,RW=Rg.width,RH=Rg.height,F=rig.face,E=rig.eyes,ea=Math.hypot(E[0][0]-E[1][0],E[0][1]-E[1][1])/2,fz=new Uint8Array(mn_);
      for(let i=0;i<N;i++){const x=A.getX(i),y=A.getY(i),z=A.getZ(i);if(y<.70||y>.95||(y>=.8&&z<-.02))continue;const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH))),v=Rg.data[(py*RW+px)*4];if((v>>5)!==1||(y>=.8&&(v&31)!==3&&(v&31)!==2))continue;   /* 顔に加えて、首〜胸の上の肌も陰影をならす（顔と首の明るさの境目をなくす） */
        const a=Math.abs((x-F.M[0])*F.R[0]+(y-F.M[1])*F.R[1]),b=(x-F.M[0])*F.U[0]+(y-F.M[1])*F.U[1];if(((a-ea)/.022)**2+(b/.015)**2<1)continue;fz[idn[i]]=1}
      const nbn=Array.from({length:mn_},()=>new Set());for(let t=0;t<ix.length;t+=3){const a=idn[ix[t]],b=idn[ix[t+1]],c=idn[ix[t+2]];if(fz[a]||fz[b]||fz[c]){nbn[a].add(b).add(c);nbn[b].add(a).add(c);nbn[c].add(a).add(b)}}
      const G=new Float32Array(mn_*3);for(let i=0;i<N;i++){const j=idn[i];G[j*3]=nr[i*3];G[j*3+1]=nr[i*3+1];G[j*3+2]=nr[i*3+2]}
      for(let it=0;it<5;it++){const S=G.slice();for(let j=0;j<mn_;j++){if(!fz[j])continue;let x=S[j*3]*2,y=S[j*3+1]*2,z=S[j*3+2]*2;for(const k of nbn[j]){const d=S[k*3]*S[j*3]+S[k*3+1]*S[j*3+1]+S[k*3+2]*S[j*3+2],sg=d<0?-1:1;x+=S[k*3]*sg;y+=S[k*3+1]*sg;z+=S[k*3+2]*sg}const l=Math.hypot(x,y,z)||1;G[j*3]=x/l;G[j*3+1]=y/l;G[j*3+2]=z/l}}
      for(let i=0;i<N;i++){const j=idn[i];if(!fz[j])continue;const sg=G[j*3]*nr[i*3]+G[j*3+1]*nr[i*3+1]+G[j*3+2]*nr[i*3+2]<0?-1:1;nr[i*3]=G[j*3]*sg;nr[i*3+1]=G[j*3+1]*sg;nr[i*3+2]=G[j*3+2]*sg}}
    geo.setAttribute('normal',new THREE.BufferAttribute(nr,3));this.weld=id;this.weldN=m}
  if(this.weld&&!window.__noRef)for(let lv=0;lv<2;lv++)this.refineFace(geo);   // 顔の面を細かく分けて丸める（あごやほおの輪郭が角ばって見えないように）
  /* 髪の束を形で見分ける：髪の束は薄いリボンなので、面から内側へ少し進むとすぐ裏の面に当たる（首や頭は中が詰まっていて数cm進む）。
     首の横〜後ろで、薄い面の画素を「髪の束」とし、①髪の束に肌の色で塗られた画素は髪の色にして髪として扱う、
     ②髪の束の明るい所が、肌の色を変えたときに肌と同じ色に変わらないようにする */
  if(this.reg&&this._nkCtx&&this.baseCv){const Rg=this.reg.data,Pd=this.pos.data,RW=this.reg.width,RH=this.reg.height,NN=RW*RH,D=this.base.data,{Lf,LU}=this._nkCtx;
    const Pa=geo.attributes.position.array,ix=geo.index.array,U=geo.attributes.uv.array,NT=ix.length/3,cs=.012,grid=new Map(),key=(i,j,k)=>i+','+j+','+k;
    const inR=(y,z)=>y>.55&&y<.95&&(z<.035||y<.80);
    for(let t=0;t<NT;t++){let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let k=0;k<3;k++){const v=ix[t*3+k]*3;x0=Math.min(x0,Pa[v]);x1=Math.max(x1,Pa[v]);y0=Math.min(y0,Pa[v+1]);y1=Math.max(y1,Pa[v+1]);z0=Math.min(z0,Pa[v+2]);z1=Math.max(z1,Pa[v+2])}
      if(y1<.52||y0>.98)continue;for(let i=Math.floor(x0/cs);i<=Math.floor(x1/cs);i++)for(let j=Math.floor(y0/cs);j<=Math.floor(y1/cs);j++)for(let k=Math.floor(z0/cs);k<=Math.floor(z1/cs);k++){const q=key(i,j,k);let L=grid.get(q);if(!L)grid.set(q,L=[]);L.push(t)}}
    const va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3(),o=new THREE.Vector3(),d=new THREE.Vector3(),n=new THREE.Vector3(),p=new THREE.Vector3(),hit=new THREE.Vector3(),ray=new THREE.Ray(),TH=.02;
    const cv=document.createElement('canvas');cv.width=RW;cv.height=RH;const g=cv.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.strokeStyle='#fff';g.lineWidth=1.5;let nThin=0;
    for(let t=0;t<NT;t++){va.fromArray(Pa,ix[t*3]*3);vb.fromArray(Pa,ix[t*3+1]*3);vc.fromArray(Pa,ix[t*3+2]*3);o.copy(va).add(vb).add(vc).multiplyScalar(1/3);if(!inR(o.y,o.z))continue;
      n.subVectors(vb,va).cross(d.subVectors(vc,va));if(n.lengthSq()<1e-16)continue;d.copy(n).normalize().negate();ray.set(o,d);const seen=new Set();let thin=false;
      for(let st=0;st<=TH&&!thin;st+=cs*.5){p.copy(o).addScaledVector(d,st);const L=grid.get(key(Math.floor(p.x/cs),Math.floor(p.y/cs),Math.floor(p.z/cs)));if(!L)continue;
        for(const u of L){if(u===t||seen.has(u))continue;seen.add(u);va.fromArray(Pa,ix[u*3]*3);vb.fromArray(Pa,ix[u*3+1]*3);vc.fromArray(Pa,ix[u*3+2]*3);if(ray.intersectTriangle(va,vb,vc,false,hit)){const dd=hit.distanceTo(o);if(dd>2e-4&&dd<TH){thin=true;break}}}}
      if(!thin)continue;nThin++;g.beginPath();for(let k=0;k<3;k++){const v=ix[t*3+k];const X=U[v*2]*RW,Y=U[v*2+1]*RH;k?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath();g.fill();g.stroke()}
    const SD=g.getImageData(0,0,RW,RH).data,stm=new Uint8Array(NN);let hm=[0,0,0],hn=0;
    for(let i=0;i<NN;i++){const j=i*4;if(SD[j]<128||!Pd[j+2])continue;const y=Rg[j+2]/255,z=Pd[j+1]/255*.6-.3;if(!inR(y,z))continue;const cl=Rg[j]>>5;
      if(cl===2){stm[i]=1;const L=LU(j);if(L>25&&L<150){hm[0]+=D[j];hm[1]+=D[j+1];hm[2]+=D[j+2];hn++}}else if((cl===1||cl===0)&&y<.845&&z<.035)stm[i]=2}
    if(hn>50){hm=hm.map(v=>v/hn);
      for(let i=0;i<NN;i++)if(stm[i]===2){const j=i*4,f=Math.max(.65,Math.min(1.35,LU(j)/Lf));for(let c=0;c<3;c++)D[j+c]=Math.min(255,hm[c]*f)}}   // 髪の束の上の肌色 → 髪の色
    this.strandMask=stm;this.thinTri=nThin;
    this.baseCv.getContext('2d').putImageData(this.base,0,0);if(mat.map){mat.map.image=this.baseCv;mat.map.needsUpdate=true}}
  mat.metalnessMap=null;mat.roughnessMap=null;mat.metalness=0;mat.roughness=.76;   // つやの画像も使わず、肌や布らしい落ち着いた質感にそろえる（面がぎらっと白く光るのを防ぐ）
  mat.normalMap=null;   // 元データの凹凸用の画像（法線マップ）は、テクスチャの継ぎ目に沿って縫い目のような筋が出るので使わない
  mat.side=THREE.DoubleSide;mat.shadowSide=THREE.BackSide;   /* 自分の影で髪がギザギザに黒くならないように */
  if(this.reg&&rig.face&&rig.eyes)faceCoordinates(geo,rig,this.reg);
  this.geo=geo;this.mat=mat;this.rig=rig;this.ready=true})();return this._p};

// 顔の肌の三角形を細かく分ける（1つを4つに）。新しい点は、まわりの面の向き（法線）にそって少しふくらませる（Phong のふくらませ方）ので、
// 輪郭や頬が丸くなめらかになる。となりの面とのつなぎ目は、分けた辺に合わせて2つ・3つに分けて、すき間ができないようにする
AIM.refineFace=function(geo){const A=geo.attributes.position,Nm=geo.attributes.normal,U=geo.attributes.uv,SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight,ix=geo.index.array,N=A.count,id=this.weld,R=this.reg,RW=R.width,RH=R.height;
  const names=Object.keys(geo.attributes);let M=this.weldN;
  // 位置ごと（継ぎ目で重なった点はひとつ）に、髪かどうかと、平均の向きをまとめる
  const hair=new Uint8Array(M),wn=new Float32Array(M*3);
  for(let i=0;i<N;i++){const q=id[i];const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH)));if(R.data[(py*RW+px)*4]>>5===2)hair[q]=1;
    let nx=Nm.getX(i),ny=Nm.getY(i),nz=Nm.getZ(i);if(wn[q*3]*nx+wn[q*3+1]*ny+wn[q*3+2]*nz<0){nx=-nx;ny=-ny;nz=-nz}wn[q*3]+=nx;wn[q*3+1]+=ny;wn[q*3+2]+=nz}
  for(let q=0;q<M;q++){const l=Math.hypot(wn[q*3],wn[q*3+1],wn[q*3+2])||1;wn[q*3]/=l;wn[q*3+1]/=l;wn[q*3+2]/=l}
  const face=i=>{const q=id[i];return !hair[q]&&A.getY(i)>.79&&A.getY(i)<.97&&A.getZ(i)>-.03};
  // 分ける辺を決める（顔の肌の三角形のすべての辺）
  const ek=(a,b)=>a<b?a*4194304+b:b*4194304+a,split=new Set();
  for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2];if(!(face(a)&&face(b)&&face(c)))continue;split.add(ek(id[a],id[b]));split.add(ek(id[b],id[c]));split.add(ek(id[c],id[a]))}
  if(!split.size)return;
  const add={};for(const k of names)add[k]=[];const newId=[],wmid=new Map(),vmid=new Map();let n=N;
  const P=(i,k)=>A.array[i*3+k];
  const mid=(a,b)=>{const vk=a<b?a*4194304+b:b*4194304+a;let v=vmid.get(vk);if(v!==undefined)return v;v=n++;vmid.set(vk,v);
    const qa=id[a],qb=id[b],wk=ek(qa,qb);let w=wmid.get(wk);
    // 位置：辺のまん中を、両はしの点の接する平面へ寄せた点の平均（3/4 だけ）。継ぎ目の両側で同じ位置になるよう、位置ごとの向きを使う
    const p=[0,1,2].map(k=>(P(a,k)+P(b,k))/2);let pos;
    {const na=[wn[qa*3],wn[qa*3+1],wn[qa*3+2]],nb=[wn[qb*3],wn[qb*3+1],wn[qb*3+2]];let da=0,db=0;for(let k=0;k<3;k++){da+=(p[k]-P(a,k))*na[k];db+=(p[k]-P(b,k))*nb[k]}
      pos=[0,1,2].map(k=>p[k]*.25+.75*((p[k]-da*na[k])+(p[k]-db*nb[k]))/2)}
    if(w===undefined){w=M++;wmid.set(wk,w);const nx=wn[qa*3]+wn[qb*3],ny=wn[qa*3+1]+wn[qb*3+1],nz=wn[qa*3+2]+wn[qb*3+2],l=Math.hypot(nx,ny,nz)||1;wn2.push(nx/l,ny/l,nz/l);hair2.push(hair[qa]&&hair[qb]?1:0)}
    newId.push(w);
    for(const k of names){const at=geo.attributes[k],sz=at.itemSize,arr=at.array;
      if(k==='position'){add[k].push(...pos);continue}
      if(k==='skinIndex'||k==='skinWeight')continue;
      if(k==='normal'){let x=arr[a*3]+arr[b*3],y=arr[a*3+1]+arr[b*3+1],z=arr[a*3+2]+arr[b*3+2];const l=Math.hypot(x,y,z)||1;add[k].push(x/l,y/l,z/l);continue}
      for(let c=0;c<sz;c++)add[k].push((arr[a*sz+c]+arr[b*sz+c])/2)}
    // 骨の重み：両はしの重みを半分ずつ合わせ、大きい順に4つ
    const wm=new Map();for(const v of[a,b])for(let c=0;c<4;c++){const bi=SI.getComponent(v,c),bw=SW.getComponent(v,c)*.5;if(bw>0)wm.set(bi,(wm.get(bi)||0)+bw)}
    const top=[...wm].sort((x,y)=>y[1]-x[1]).slice(0,4),tot=top.reduce((s_,x)=>s_+x[1],0)||1;for(let c=0;c<4;c++){add.skinIndex.push(top[c]?top[c][0]:0);add.skinWeight.push(top[c]?top[c][1]/tot:0)}
    return v};
  const wn2=[],hair2=[];
  const out=[];for(let t=0;t<ix.length;t+=3){const v=[ix[t],ix[t+1],ix[t+2]],s_=[0,1,2].map(k=>split.has(ek(id[v[k]],id[v[(k+1)%3]])));const ns=s_.filter(Boolean).length;
    if(ns===0){out.push(...v);continue}
    if(ns===3){const m0=mid(v[0],v[1]),m1=mid(v[1],v[2]),m2=mid(v[2],v[0]);out.push(v[0],m0,m2,m0,v[1],m1,m2,m1,v[2],m0,m1,m2);continue}
    if(ns===1){const k=s_.indexOf(true),a=v[k],b=v[(k+1)%3],c=v[(k+2)%3],m=mid(a,b);out.push(a,m,c,m,b,c);continue}
    const k=s_.indexOf(false),a=v[(k+1)%3],b=v[(k+2)%3],c=v[k],m0=mid(a,b),m1=mid(b,c);out.push(m0,b,m1,a,m0,m1,a,m1,c)}   // 分けない辺は c→a
  const g=geo;for(const k of names){const at=g.attributes[k],sz=at.itemSize,T=at.array.constructor,arr=new T(n*sz);arr.set(at.array.subarray(0,N*sz));arr.set(add[k],N*sz);g.setAttribute(k,new THREE.BufferAttribute(arr,sz,at.normalized))}
  g.setIndex(out);const id2=new Uint32Array(n);id2.set(id);id2.set(newId,N);this.weld=id2;this.weldN=M;g.computeBoundingSphere()};

// ---- きせかえと色 ----
// 元のテクスチャの各色のおよその平均（この色を基準に、明るさのむらを残したまま色を置きかえる）
const MEAN={skin:[209,169,154],hair:[50,26,17],top:[17,9,9],shorts:[23,33,45],lip:[187,128,118]};
// 画面に見えるおよその色（色見本のいちばん左）。選んだ色がこの見え方の色になるよう、明るさをそろえる
const DISP={hair:[184,98,42],skin:[240,214,200],lip:[224,150,140]};
export const AI_DEF={aiTop:'orig',aiTopC:'#1d1d22',aiTopP:'plain',aiBtm:'orig',aiBtmC:'#24365e',aiBtmP:'plain',aiShoe:'none',aiShoeC:'#f3efe6',aiHairC:'#b8622a',aiSkin:'#f0d6c8',aiIris:'#5a7bd0',aiLip:'#e0968c',aiEye:0,aiFaceW:0,aiChin:0,aiHead:0,aiExp:'orig',aiOutfit:'own'};
const hex=h=>{const n=parseInt((h||'#000').slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const hue=([r,g,b])=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;if(!d)return[0,0,M/255];let h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[(h/6+1)%1,d/M,M/255]};
const hsv2=(h,s,v)=>{const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);const[r,g,b]=[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];return[r*255,g*255,b*255]};
// 服のきまり：体のどの部分（骨・高さ・位置）に、どの服（1=トップス 2=ボトムス 3=くつ）がかかるか
function garm(o,cl,bo,t,y,x,z){const front=z>.015&&Math.abs(x+.012)<.05,K2=o.aiBtm,skirt=K2[0]==='s';
  const isTop=()=>{const k=o.aiTop;if(k==='orig'||cl===4)return false;if(cl===3&&bo!==2&&bo!==3)return true;
    if(bo===1)return y<(k==='tank'?(front?.755:.79):(front?.775:.80));if(bo===0)return y>(skirt?.575:.555);if(bo===4||bo===8)return k!=='tank'||t<.35;
    if(bo===5||bo===9)return k==='long'||(k==='tee'&&t<.42);if(bo===6||bo===10)return k==='long'&&t<.93;return false};
  const isBtm=()=>{if(K2==='orig')return false;if(cl===4)return true;if(bo===0)return y<(skirt?.575:.6);if(skirt)return(bo===12||bo===15)&&t<.3;if(bo===12||bo===15)return true;if(bo===13||bo===16)return t<(K2==='long'?.93:.12);return false};
  const isShoe=()=>{const k=o.aiShoe;if(k==='none')return false;if(bo===14||bo===17)return true;if(bo===13||bo===16)return t>(k==='boots'?.45:.93);return false};
  return isShoe()?3:cl===4&&isBtm()?2:isTop()?1:isBtm()?2:0}
// 顔の正中線に沿った座標を、変形前に一度だけ作る。髪や後頭部には投影しない。
function faceCoordinates(geo,rig,reg){
  const {position:p,uv}=geo.attributes,{M,R,U}=rig.face;
  const coords=new THREE.BufferAttribute(new Float32Array(p.count*3),3);
  const smooth=THREE.MathUtils.smoothstep;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)-M[0],y=p.getY(i)-M[1],z=p.getZ(i);
    const a=x*R[0]+y*R[1],b=x*U[0]+y*U[1];
    if(Math.abs(a)>.065||Math.abs(b)>.07||z<.025)continue;
    const px=Math.min(reg.width-1,Math.floor(uv.getX(i)*reg.width));
    const py=Math.min(reg.height-1,Math.floor(uv.getY(i)*reg.height));
    // 元の暗い眉毛やまつ毛も髪と分類される。眼窩の奥行きと位置で区別する。
    const socket=Math.abs(a)<.041&&b>-.012&&b<.022&&z>.047&&z<.089;
    const hair=!socket&&(reg.data[(py*reg.width+px)*4]>>5)===2;
    const radius=Math.hypot(a/.057,(b+.008)/.061);
    const weight=(1-smooth(radius,.83,1))*smooth(z,.029,.046);
    // 眼窩の細かな折り返しは、閉眼時にも深い筋を残す。まぶたの光を頬とつなぐ。
    const eye=1-smooth(Math.hypot((Math.abs(a)-.025)/.026,(b-.004)/.026),.65,1);
    if(!hair&&eye>0){
      const normal=geo.attributes.normal;
      const v=new THREE.Vector3().fromBufferAttribute(normal,i);
      const target=new THREE.Vector3(a*13-.05,b*10+.08,1).normalize();
      if(v.dot(target)<0)target.negate();
      v.lerp(target,eye*weight*.97).normalize();
      normal.setXYZ(i,v.x,v.y,v.z);
    }
    coords.setXYZ(i,.5+a/.128,.5+b/.128,hair?0:socket?1:weight);
  }
  geo.setAttribute('portrait',coords);
}

// 小さな元画像で失われた瞳・まつ毛・唇の輪郭を補う。上下半分に開眼と閉眼を収録。
function portraitMap(o,skin,eyes){
  const cv=document.createElement('canvas');cv.width=512;cv.height=1024;
  const g=cv.getContext('2d'),tone=hex(o.aiSkin),lip=hex(o.aiLip),iris=hex(o.aiIris);
  const rgb=(c,k=1)=>'rgb('+c.map(v=>Math.round(v*k)).join(',')+')';
  const base=skin.map((v,i)=>v*1.08*tone[i]/DISP.skin[i]);
  const ink=rgb(hex(o.aiHairC).map(v=>25+.23*v));
  const cx=Math.hypot(eyes[0][0]-eyes[1][0],eyes[0][1]-eyes[1][1])*500;
  const path=(d,color,width)=>{
    const p=new Path2D(d);
    if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke(p)}
    else{g.fillStyle=color;g.fill(p)}
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill()};
  for(let closed=0;closed<2;closed++){
    g.setTransform(4,0,0,-4,256,256+512*closed);
    g.fillStyle=rgb(base);g.fillRect(-64,-64,128,128);g.lineCap='round';
    for(const sign of [-1,1]){
      g.save();g.scale(sign,1);g.translate(cx,0);
      const blush=g.createRadialGradient(3,-14,0,3,-14,15);
      blush.addColorStop(0,'rgba(219,77,65,.26)');blush.addColorStop(1,'rgba(219,77,65,0)');
      dot(3,-14,15,blush);
      path('M-14 14 Q-5 20 8 16 L13 13 Q3 17 -12 12 Z',ink);
      if(closed){
        path('M-12 -1 Q0 -8 13 0 L16 1 Q2 -10 -12 -2Z','#37232a');
      }else{
        g.save();
        const eye=new Path2D('M-12 -1 Q-4 11 13 4 Q10 -7 0 -6 Q-8 -6 -12 -1Z');
        g.clip(eye);g.fillStyle='#fff7ef';g.fillRect(-15,-8,30,17);
        const grad=g.createLinearGradient(0,6,0,-6);
        grad.addColorStop(0,rgb(iris,.26));grad.addColorStop(.65,rgb(iris));grad.addColorStop(1,rgb(iris,1.36));
        dot(-1,.6,7.5,'#291e2a');dot(-1,.6,6.7,grad);dot(-1,1,3.7,'#181424');
        dot(-1-sign*3,3,1.7,'white');dot(-1+sign*3,-2,.8,'#fffcf3');g.restore();
        path('M-12 -1 Q-5 12 12 5 L16 6 L12 2 Q-3 10 -12 -1Z','#30212a');
        path('M4 -5.5 Q10 -4 12 2',ink,.6);
      }
      g.restore();
    }
    path('M-3 -22 Q0 -24 3 -22',rgb(base,.68),.8);
    const tint=lip.map((v,i)=>v*(.45+.5*tone[i]/DISP.skin[i]));
    path('M-13 -34 Q-5 -35 -3 -33 L0 -34 L3 -33 Q5 -35 13 -34 Q0 -45 -13 -34',rgb(tint));
    path('M-13 -34 Q0 -38 13 -34',rgb(tint,.62),1);
    path('M-3 -37.5 L2 -37.5','rgba(255,237,222,.6)',.75);
  }
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}

function attachPortrait(mat,tex){
  const blink={value:0};
  mat.userData={portrait:tex,blink};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.portraitMap={value:tex};shader.uniforms.blink=blink;
    shader.vertexShader='attribute vec3 portrait; varying vec3 vPortrait;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPortrait=portrait;');
    shader.fragmentShader='uniform sampler2D portraitMap; uniform float blink; varying vec3 vPortrait;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        if(vPortrait.z>0.0){
          vec2 coord=vec2(vPortrait.x, (vPortrait.y+1.0-blink)*0.5);
          diffuseColor.rgb=mix(diffuseColor.rgb, texture2D(portraitMap,coord).rgb, vPortrait.z);
        }`);
  };
}

AIM.texFor=function(c){if(!this.base||!this.reg)return this.mat;const keys=Object.keys(AI_DEF).filter(k=>!/^ai(Eye|FaceW|Chin|Head|Exp|Outfit)$/.test(k)),v=keys.map(k=>c[k]??AI_DEF[k]),key=v.join('|')+(c.aiBare?'|bare':'');
  this._mc=this._mc||new Map();if(this._mc.has(key))return this._mc.get(key);
  const o=Object.fromEntries(keys.map((k,i)=>[k,v[i]])),same=k=>o[k]===AI_DEF[k];
  const mkTx=cv=>{const tx=new THREE.CanvasTexture(cv),m0=this.mat.map;tx.flipY=m0.flipY;tx.colorSpace=m0.colorSpace;tx.wrapS=m0.wrapS;tx.wrapT=m0.wrapT;tx.anisotropy=4;return tx};
  const mkMat=cv=>{
    const m=this.mat.clone();m.map=mkTx(cv);
    if(this.geo.attributes.portrait)attachPortrait(m,portraitMap(o,this.skinMatch?.fm||MEAN.skin,this.rig.eyes));
    return m
  };
  if(keys.every(same)&&!c.aiBare){if(!this.mat0)this.mat0=this.baseCv?mkMat(this.baseCv):this.mat;return this.mat0}
  const STM=this.strandMask,B=this.base.data,R=this.reg.data,P=this.pos.data,N=this.base.width*this.base.height,out=new ImageData(this.base.width,this.base.height),O=out.data,JT=this.rig.joints;
  const tc=hex(o.aiTopC),bc=hex(o.aiBtmC),sc=hex(o.aiShoeC),hc=hex(o.aiHairC),sk=hex(o.aiSkin),lc=hex(o.aiLip),ih=hue(hex(o.aiIris))[0];
  const LUM=a=>.3*a[0]+.59*a[1]+.11*a[2],Lr={1:LUM(MEAN.skin),2:LUM(MEAN.hair),3:LUM(MEAN.top),4:LUM(MEAN.shorts),5:60,6:LUM(MEAN.lip),0:LUM(MEAN.skin)};
  // 体の軸のまわりの位置（柄を体に巻き付けるため）。腕・脚は骨の線、胴体は体の中心線のまわり
  const AX={};const SEG={shL:['shL','elL',.03],elL:['elL','wrL',.025],shR:['shR','elR',.03],elR:['elR','wrR',.025],thL:['thL','knL',.055],knL:['knL','anL',.04],thR:['thR','knR',.055],knR:['knR','anR',.04],anL:['anL','toeL',.03],anR:['anR','toeR',.03]};
  const BN=this.rig.bones;BN.forEach((n,i)=>{if(SEG[n]){const[a,b,r]=SEG[n];AX[i]=[JT[a],JT[b],r]}});
  const pat=(kind,u,y,col)=>{if(kind==='border'){return Math.floor(y/.024)%2?col:col.map(x=>x+(255-x)*.8)}
    if(kind==='check'){const a=Math.floor(y/.02)%2,b=Math.floor(u/.02)%2;return a&&b?col.map(x=>x*.55):a||b?col.map(x=>x*.8+30):col.map(x=>x+(255-x)*.15)}
    if(kind==='dot'){const cu=u/.03,cy=y/.03,du=cu-Math.round(cu),dy=cy-Math.round(cy);return du*du+dy*dy<.07?col.map(x=>x+(255-x)*.85):col}return col};
  for(let i=0;i<N;i++){const j=i*4,cl0=R[j]>>5;let bo=R[j]&31;const t=R[j+1]/255,y=R[j+2]/255,x=P[j]/255*.6-.3,z=P[j+1]/255*.6-.3;
    let cl=cl0;if(STM&&STM[i])cl=2;let r=B[j],g=B[j+1],b=B[j+2];const L=.3*r+.59*g+.11*b;
    /* 顔のふち（おでこ・あご・ほお）で「髪」と判定されていても、明るく色のうすい肌色の画素は肌として残す（髪の色を変えた時に顔が欠けて見えないように）。hw=髪らしさ */
    let hw=1;if(cl===2&&y>.55&&L>70){const M=Math.max(r,g,b),sat=(M-Math.min(r,g,b))/M;hw=Math.min(1,Math.max(0,(sat-.27)/.12));if(L<95)hw=Math.max(hw,(95-L)/25)}
    if(STM&&STM[i])hw=1;   // 形で見分けた髪の束は、いつも髪として扱う
    // 1. もとの部分の色を変える
    if(cl===1||cl===0){if(!same('aiSkin')){r*=sk[0]/DISP.skin[0];g*=sk[1]/DISP.skin[1];b*=sk[2]/DISP.skin[2]}}
    else if(cl===2){/* 髪と判定された所でも肌色の部分（顔のふち・首など）は、肌の色を変えたとき顔や体と同じ色に変える */const r0=r,g0=g,b0=b;let rs=r,gs=g,bs=b;if(!same('aiSkin')&&hw<1){rs=r*sk[0]/DISP.skin[0];gs=g*sk[1]/DISP.skin[1];bs=b*sk[2]/DISP.skin[2]}
      let rh=r0,gh=g0,bh=b0;if(!same('aiHairC')){const k=Math.min(1.6,L/Lr[2])*Lr[2]/LUM(DISP.hair)*1.8;rh=hc[0]*k;gh=hc[1]*k;bh=hc[2]*k}
      r=rs+(rh-rs)*hw;g=gs+(gh-gs)*hw;b=bs+(bh-bs)*hw}
    else if(c.aiBare&&(cl===3||cl===4||(cl===2&&bo!==2&&bo!==3&&y<.8&&L<60))){const k=Math.max(.9,Math.min(1.02,.96+.12*(L/Lr[cl===2?3:cl]-1)));r=MEAN.skin[0]*sk[0]/DISP.skin[0]*k;g=MEAN.skin[1]*sk[1]/DISP.skin[1]*k;b=MEAN.skin[2]*sk[2]/DISP.skin[2]*k}   /* まわりの肌と同じ色味にそろえる */
    else if(cl===3){if(o.aiTop==='orig'&&!same('aiTopC')){const k=Math.min(2.2,.35+L/Lr[3]*.65);r=tc[0]*k;g=tc[1]*k;b=tc[2]*k}}
    else if(cl===4){if(o.aiBtm==='orig'&&!same('aiBtmC')){const k=Math.min(2,L/Lr[4]);r=bc[0]*k;g=bc[1]*k;b=bc[2]*k}}
    else if(cl===5){if(!same('aiIris')){const[h0,s0,v0]=hue([r,g,b]);if(s0>.15)[r,g,b]=hsv2(ih,s0,v0)}}
    else if(cl===6){if(!same('aiLip')){r*=lc[0]/DISP.lip[0];g*=lc[1]/DISP.lip[1];b*=lc[2]/DISP.lip[2]}
      /* 肌の色を変えたときは、唇も肌の色味に半分ほど寄せる（顔の中で唇だけ元の色で浮かないように） */
      if(!same('aiSkin')){for(let q=0;q<3;q++){const f=sk[q]/DISP.skin[q];const m=.4+.6*f;if(q===0)r*=m;else if(q===1)g*=m;else b*=m}}}
    // 2. 服を重ねて描く（髪・瞳・唇の上には描かない）
    // 髪と判定された所でも、胴体・腕・脚の上のごく暗い所は「髪のすき間から見える服」として服の色をぬる（黒い元の服が残って見えないように）
    const dk=cl===2&&(L<34&&y<.80||(y<.70&&L<62||y<.75&&(bo===1||(bo>=4&&bo<=10))))&&y>.3;if(dk&&(bo===2||bo===3))bo=1;
    if((cl!==2||dk)&&cl!==5&&cl!==6){let col=null,kind='plain',mul=1;
      const gk=garm(o,cl,bo,t,y,x,z),skirt=o.aiBtm[0]==='s';
      if(gk===3){col=sc;mul=.8}else if(gk===2){col=bc;kind=skirt?'plain':o.aiBtmP;if(skirt)mul=.6}else if(gk===1){col=tc;kind=o.aiTopP}
      if(col){let u;const ax=AX[bo];if(ax){const[a,bb,rad]=ax,cx=a[0]+(bb[0]-a[0])*t,cz=a[2]+(bb[2]-a[2])*t;u=Math.atan2(x-cx,z-cz)*rad}else u=Math.atan2(x+.012,z)*.1;
        const cc=pat(kind,u,y,col),k=(dk?.8:Math.max(.62,Math.min(1.05,.82+(cl===3||cl===4?.1:.3)*(L/Lr[cl]-1))))*mul;   /* 下の服や肌の濃淡は少しだけ残し、ほぼ平らな布の色にする */r=cc[0]*k;g=cc[1]*k;b=cc[2]*k}}
    O[j]=r>255?255:r;O[j+1]=g>255?255:g;O[j+2]=b>255?255:b;O[j+3]=255}
  const cv=document.createElement('canvas');cv.width=out.width;cv.height=out.height;cv.getContext('2d').putImageData(out,0,0);
  const m=mkMat(cv);if(this._mc.size>=3){const[k0,m1]=this._mc.entries().next().value;m1.map.dispose();m1.userData.portrait?.dispose();m1.dispose();this._mc.delete(k0)}this._mc.set(key,m);return m};

// ---- 顔の形（目の大きさ・顔の幅・あごの長さ）：骨に結び付ける前の形を少し動かす ----
// 顔はもとのモデルで少し傾いているので、顔の正中線（両目の真ん中を通る線）を基準にした座標で、左右対称に動かす
AIM.defPt=function(x,y,z,hair,head,c){const F=this.rig.face;if(!F||y<.76)return[x,y,z];const e=c.aiEye||0,fw=c.aiFaceW||0,cn=c.aiChin||0,ex=c.aiExp&&c.aiExp!=='orig'?c.aiExp:'';if(!e&&!fw&&!cn&&!ex)return[x,y,z];
  const[Mx,My]=F.M,[Rx,Ry]=F.R,[Ux,Uy]=F.U;let a=(x-Mx)*Rx+(y-My)*Ry,b=(x-Mx)*Ux+(y-My)*Uy;const E=this.rig.eyes,ea=Math.hypot(E[0][0]-E[1][0],E[0][1]-E[1][1])/2,ez=(E[0][2]+E[1][2])/2;
  if(e&&!hair)for(const sg of[1,-1]){const da=a-sg*ea,dz=z-ez,d=Math.hypot(da,b,dz*.6);if(d<.03&&dz>-.03){const f=(1-d/.03)**2*e*.28;a+=da*f;b+=b*f;z+=dz*f*.3}}
  // あごと首の境界は複数の面に分かれている。色や所属する骨で変形を切ると
  // 輪郭にとげが出るため、内側の埋め合わせも含め、同じ位置には同じ変位を与える。
  const smooth=THREE.MathUtils.smoothstep;
  if(fw){
    const g=(1-smooth(Math.abs(b+.03),0,.07))*(.6+.4*smooth(z,-.03,.01));
    a*=1+fw*.1*g*(1-smooth(Math.abs(a),.06,.1));
  }
  if(cn){
    const w=smooth(-b,.005,.046)*(1-smooth(-b,.063,.096))*
      (1-smooth(Math.abs(a),0,.065))*smooth(z,.004,.048);
    b-=cn*.012*w;z+=cn*.003*w;
  }
  // 表情：口角・まゆ・目の開き方を、顔の正中線に対して左右対称に動かす
  if(ex&&head&&!hair&&z>.03){const A=Math.abs(a),sg=a<0?-1:1,G=(da,db,sd)=>Math.exp(-(da*da+db*db)/(2*sd*sd)),mc=G(A-.012,b+.035,.007),bi=G(A-.009,b-.016,.008),bo2=G(A-.03,b-.016,.009),ey=Math.max(0,1-Math.hypot(A-ea,b)/.02),lo=G(A,b+.045,.012);
    if(ex==='smile'){b+=.003*mc;a+=sg*.0018*mc;const ck=G(A-.024,b+.022,.012);b+=.002*ck;z+=.0015*ck;b-=b*.26*ey}
    else if(ex==='serious'){b-=.0042*bi;b+=.002*bo2;b-=.0016*mc;b-=b*.1*ey}
    else if(ex==='surprise'){b+=b*.22*ey;b+=.0052*(bi+bo2*.8);b-=.0045*lo;a-=sg*.0015*mc}
    else if(ex==='sad'){b+=.0045*bi;b-=.0026*bo2;b-=.0052*mc;b-=b*.08*ey}}
  return[Mx+a*Rx+b*Ux,My+a*Ry+b*Uy,z]};
AIM.shape=function(ge,c){if(!(c.aiEye||c.aiFaceW||c.aiChin||(c.aiExp&&c.aiExp!=='orig')))return;const A=ge.attributes.position,U=ge.attributes.uv,R=this.reg,W=R?R.width:0,H=R?R.height:0;
  // 同じ位置に重なった頂点（テクスチャの継ぎ目）は同じだけ動かすよう、位置ごとに「髪か」「頭か」をまとめておく
  const id=this.weld,n=this.weldN,hair=new Uint8Array(n),head=new Uint8Array(n);
  for(let i=0;i<A.count;i++){if(A.getY(i)<.76)continue;let cl=1,bo=3;if(R){const px=Math.min(W-1,Math.max(0,Math.floor(U.getX(i)*W))),py=Math.min(H-1,Math.max(0,Math.floor(U.getY(i)*H))),v=R.data[(py*W+px)*4];cl=v>>5;bo=v&31}
    if(cl===2)hair[id[i]]=1;if(bo===3||bo===2)head[id[i]]=1}
  for(let i=0;i<A.count;i++){const y=A.getY(i);if(y<.76)continue;const q=this.defPt(A.getX(i),y,A.getZ(i),!!hair[id[i]],!!head[id[i]],c);A.setXYZ(i,q[0],q[1],q[2])}A.needsUpdate=true};

// ---- 立体の小物：くつ・スカート・まぶた ----
const CV=h=>new THREE.Color(h);
// くつ：足の大きさ（モデルを測った値）に合わせて、くつ底・甲・つま先を組み立てる。単位はモデルの大きさ（身長=1）
// ---- 本物らしいくつ：足の形をモデルから測り、靴底（つま先の反り・かかとのブロック）・甲・はき口・ベロ・ひも・ステッチを作る。
// ブーツは足首からすねまで1枚でつながった筒にして、足首と膝の骨の両方に重みをつける（歩いても足首にすき間ができない）
AIM.footProfile=function(S){if(!this._fp)this._fp={};if(this._fp[S])return this._fp[S];const A=this.geo.attributes.position,b=this.rig.feet[S],x0=b[0]-.004,x1=b[1]+.004,z0=b[2],z1=b[3],N=24,pr=[];
  for(let i=0;i<=N;i++){const zc=z0+(z1-z0)*i/N;let lo=1,hi=-1,yt=0,xl=1,xh=-1;for(let k=0;k<A.count;k++){const y=A.getY(k),x=A.getX(k),z=A.getZ(k);if(y>.085||x<x0||x>x1||Math.abs(z-zc)>(z1-z0)/N*.7)continue;if(x<xl)xl=x;if(x>xh)xh=x;if(y>yt)yt=y}
    if(xh<xl){xl=(x0+x1)/2-.01;xh=xl+.02;yt=.02}pr.push({z:zc,xl,xh,yt})}
  for(let it=0;it<3;it++)for(let i=1;i<N;i++){for(const k of['xl','xh','yt'])pr[i][k]=(pr[i-1][k]+2*pr[i][k]+pr[i+1][k])/4}
  return this._fp[S]={pr,z0,z1}};
AIM.mkFoot=function(S,kind,hexc,s,skel,bm){const B=this.rig.bones,ai=B.indexOf('an'+S),ki=B.indexOf('kn'+S),J=this.rig.joints,fp=this.footProfile(S),pr=fp.pr,N=pr.length-1,boots=kind==='boots';
  const col=CV(hexc),dark=new THREE.Color(boots?'#2a221c':'#e9e6df'),sole2=new THREE.Color(boots?'#1c1713':'#c9c4bb'),stitch=new THREE.Color(boots?col.clone().multiplyScalar(1.6):new THREE.Color('#ffffff')),toecap=boots?col.clone().multiplyScalar(.8):new THREE.Color('#f4f2ee');
  const pos=[],colr=[],si=[],sw=[],idx=[],an=J['an'+S],kn=J['kn'+S],ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  const pv=(x,y,z,c,wk)=>{pos.push(x*s,y*s,z*s);colr.push(c.r,c.g,c.b);const w=wk==null?Math.min(.98,ss(an[1]+.01,an[1]+.09,y)):wk;si.push(ai,ki,0,0);sw.push(1-w,w,0,0);return pos.length/3-1};
  const grid=(o,rows,cols,closeU)=>{for(let i=0;i<rows-1;i++)for(let k=0;k<cols-1+(closeU?1:0);k++){const k1=(k+1)%cols,a=o+i*cols+k,b=o+i*cols+k1,c=o+(i+1)*cols+k,d=o+(i+1)*cols+k1;idx.push(a,c,b,b,c,d)}};
  const M=26,soleT=boots?.016:.014,toeUp=.01,heelH=boots?.018:0;
  // 1. 靴底（上下2段＋側面）。つま先は少し反り上がる
  const off=v=>v;const base=pos.length/3;
  for(let i=0;i<=N;i++){const p=pr[i],t=i/N,cx=(p.xl+p.xh)/2,hw=(p.xh-p.xl)/2+.006,lift=toeUp*ss(.82,1,t)**1.5,hb=t<.28?heelH:heelH*ss(.4,.28,t);
    for(let k=0;k<M;k++){const th=k/M*Math.PI*2,ex=Math.sign(Math.cos(th))*Math.abs(Math.cos(th))**.35,ez=Math.sin(th)*.004;
      const top=soleT+lift,bot=lift*.6-hb*0;const yy=k<M/2?bot:top;pv(cx+hw*ex,k<M/2?Math.max(0,lift*.8):top,p.z+ez,k<M/2?sole2:dark,0)}}
  grid(base,N+1,M,true);
  // 2. 甲（アッパー）：足の形に沿って、少しゆとりを持たせる。かかとは高め、つま先は丸く低く
  const U=30,ub=pos.length/3,open0=boots?-1:.18,open1=boots?-1:.42;
  for(let i=0;i<=N;i++){const p=pr[i],t=i/N,cx=(p.xl+p.xh)/2,hw=(p.xh-p.xl)/2+.007,h=Math.max(p.yt+.008,soleT+.02),lift=toeUp*ss(.82,1,t)**1.5,rnd=1-.55*ss(.85,1,t)**2;
    for(let k=0;k<=U;k++){const th=Math.PI*k/U,cx2=Math.cos(th),sy=Math.sin(th);let y=soleT+lift+(h-soleT)*Math.pow(sy,.7)*rnd;const x=cx+hw*Math.sign(cx2)*Math.abs(cx2)**.8*(.95+.05*sy);
      let c=col;if(!boots&&t>.8)c=toecap;if(sy<.1)c=dark;if(!boots&&t<.16&&sy>.35)c=col.clone().multiplyScalar(.85);
      pv(x,y,p.z,c,null)}}
  grid(ub,N+1,U+1,false);
  // かかとの後ろとつま先の前をふさぐ
  for(const[i,dir]of[[0,-1],[N,1]]){const c0=pv((pr[i].xl+pr[i].xh)/2,soleT+(i?toeUp*.7:0)+.004,pr[i].z+dir*.004,dark);for(let k=0;k<U;k++){const a=ub+i*(U+1)+k;dir<0?idx.push(c0,a+1,a):idx.push(c0,a,a+1)}}
  // 3. はき口（スニーカー）・筒（ブーツ）：足首を包む輪を、膝の方向へ積み上げる
  const R=24,collar=[];const ax=[kn[0]-an[0],kn[1]-an[1],kn[2]-an[2]],al=Math.hypot(...ax);ax[0]/=al;ax[1]/=al;ax[2]/=al;
  const top=boots?.24:an[1]+.035,rows=boots?9:2,A=this.geo.attributes.position;
  const legR=(y)=>{const k0=an[0]+ax[0]*(y-an[1])/ax[1],kz=an[2]+ax[2]*(y-an[1])/ax[1],xs=[],zs=[];for(let k=0;k<A.count;k++){const yy=A.getY(k);if(Math.abs(yy-y)>.006)continue;const x=A.getX(k),z=A.getZ(k);if(Math.sign(x)!==Math.sign(an[0])||Math.hypot(x-k0,z-kz)>.045)continue;xs.push(x);zs.push(z)}
    if(xs.length<6)return{cx:k0,cz:kz,rx:.026,rz:.03};xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b);const q=(a,f)=>a[Math.min(a.length-1,Math.max(0,Math.round(f*(a.length-1))))],xl=q(xs,.03),xh=q(xs,.97),zl=q(zs,.03),zh=q(zs,.97);return{cx:(xl+xh)/2,cz:(zl+zh)/2,rx:(xh-xl)/2,rz:(zh-zl)/2}};
  const cb=pos.length/3,y0=an[1]-.012;
  const LR=[];for(let r=0;r<=rows;r++){const y=y0+(top-y0)*r/rows;LR.push(legR(Math.min(y,.26)))}
  for(let it=0;it<3;it++)for(let r=1;r<rows;r++)for(const k of['cx','cz','rx','rz'])LR[r][k]=(LR[r-1][k]+2*LR[r][k]+LR[r+1][k])/4;   // 筒の太さをなめらかに（でこぼこしないように）
  for(let r=0;r<=rows;r++){const y=y0+(top-y0)*r/rows,L=LR[r],g=boots?.006+.005*r/rows:.006;
    for(let k=0;k<R;k++){const th=k/R*Math.PI*2;let c=col;if(!boots&&r===rows)c=dark;if(boots&&r===rows)c=col.clone().multiplyScalar(.75);
      pv(L.cx+(L.rx+g)*Math.sin(th),y,L.cz+(L.rz+g)*Math.cos(th),c,null)}}
  grid(cb,rows+1,R,true);
  // はき口のふち（内側へ折り返す厚み）
  {const r0=cb+rows*R,ib=pos.length/3;for(let k=0;k<R;k++){const p=r0+k;pv(pos[p*3]/s*.985+(1-.985)*LR[rows].cx,pos[p*3+1]/s-.006,pos[p*3+2]/s*.985+(1-.985)*LR[rows].cz,dark)}for(let k=0;k<R;k++){const k1=(k+1)%R;idx.push(r0+k,ib+k,r0+k1,r0+k1,ib+k,ib+k1)}}
  // 4. ひも・ベロ（スニーカー）、ステッチ（どちらも）
  const extra=[];
  if(!boots){for(let j=0;j<5;j++){const t=.46+j*.07,i=Math.round(t*N),p=pr[i],cx=(p.xl+p.xh)/2,y=Math.max(p.yt+.008,soleT+.02)+.0035,w=(p.xh-p.xl)*.32;extra.push({x:cx,y,z:p.z,w,h:.0035,d:.006,rx:-.35,c:'#f7f5f0'})}
    const p=pr[Math.round(.4*N)];extra.push({x:(p.xl+p.xh)/2,y:Math.max(p.yt,soleT)+.014,z:p.z-.002,w:(p.xh-p.xl)*.42,h:.005,d:.03,rx:-.55,c:hexc})}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colr,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:boots?.42:.62,metalness:0,side:THREE.DoubleSide,normalMap:leatherN(boots),normalScale:new THREE.Vector2(boots?.35:.55,boots?.35:.55)});
  const m=new THREE.SkinnedMesh(g,mat);m.castShadow=true;m.frustumCulled=false;m.bind(skel,bm);
  const parts=[m];for(const e of extra){const bx=new THREE.Mesh(new THREE.BoxGeometry(e.w,e.h,e.d),new THREE.MeshStandardMaterial({color:e.c,roughness:.7}));bx.position.set(e.x,e.y,e.z);bx.rotation.x=e.rx;bx.castShadow=true;bx.userData.bone='an'+S;parts.push(bx)}
  return parts};
// 革や布の細かな凹凸（小さな画像を作って、光の当たり方に表情をつける）
let _lnT={};function leatherN(boots){const k=boots?'b':'s';if(_lnT[k])return _lnT[k];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),im=g.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,n=boots?Math.sin(x*.9+Math.sin(y*.37)*3)*.5+Math.sin(y*1.3+x*.21)*.5:((x%6<3)!==(y%6<3)?.6:-.6);im.data[i]=128+n*22;im.data[i+1]=128+Math.cos(x*.7+y*.5)*18*(boots?1:.4);im.data[i+2]=255;im.data[i+3]=255}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,6);return _lnT[k]=t}
// 柄の小さな画像
function patTex(kind,hexc){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),c=CV(hexc),css=(k,w=0)=>'#'+new THREE.Color(c.r*k+w*(1-c.r*k),c.g*k+w*(1-c.g*k),c.b*k+w*(1-c.b*k)).getHexString();
  g.fillStyle=css(1);g.fillRect(0,0,64,64);
  if(kind==='border'){g.fillStyle=css(1,.8);g.fillRect(0,0,64,16);g.fillRect(0,32,64,16)}
  else if(kind==='check'){g.fillStyle=css(.8,.12);g.fillRect(0,0,32,64);g.fillRect(0,0,64,32);g.fillStyle=css(.55);g.fillRect(0,0,32,32)}
  else if(kind==='dot'){g.fillStyle=css(1,.85);for(const[x,y]of[[16,16],[48,48]]){g.beginPath();g.arc(x,y,8,0,7);g.fill()}}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
// スカート：腰から下へ広がる布。体の太さを高さごとに測った型紙（rig.skirt）より外側に作り、腰と太ももの骨に結び付けて歩きや座りについて動く
AIM.mkSkirt=function(kind,hexc,pat,s){const K=this.rig.skirt,B=this.rig.bones,bi=n=>B.indexOf(n),[cx,cz]=K.c,ys=K.ys,NA=K.r[0].length,hem=kind==='skirtS'?.435:kind==='skirtM'?.315:.15,yw=.628,flare=kind==='skirtL'?.1:kind==='skirtM'?.14:.17;
  const rows=[];for(let i=0;i<ys.length;i++)if(ys[i]<=yw+.012&&ys[i]>=hem-.001)rows.push(i);const NC=96,pos=[],uv=[],si=[],sw=[],idx=[],ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  // すその線は、いちばん外へ張り出す所より内側に入らない（布がまっすぐ垂れる）
  const base=rows.map(i=>K.r[i]);
  rows.forEach((ri,j)=>{const y=ys[ri],dn=yw-y,pl=ss(.01,.1,dn);
    for(let q=0;q<=NC;q++){const f=q/NC*NA,k0=Math.floor(f)%NA,k1=(k0+1)%NA,fr=f-Math.floor(f),th=-Math.PI+q/NC*Math.PI*2;let r=base[j][k0]*(1-fr)+base[j][k1]*fr;
      r+=.007+.007*ss(.585,.615,y)+flare*dn*(.55+.45*pl)+.016*ss(-.2,.6,Math.cos(th))*ss(.6,.52,y);   /* 前側は少しゆとりを持たせる（座ったとき太ももが布を突き抜けにくいように） */r*=1+.022*pl*Math.cos(q/NC*Math.PI*2*16);const x=cx+r*Math.sin(th),z=cz+r*Math.cos(th);pos.push(x*s,y*s,z*s);uv.push(q/NC*10,dn*14);
      const fr2=ss(-.03,.05,z-cz),a=ss(.565,.46,y)*(.62+.36*fr2),kk=ss(.30,.2,y)*.7,sL=ss(-.085,.085,x-cx)   /* 前側は太ももにしっかりついて動く（座ると太ももの上に乗る）。後ろ側はゆるめ */,w=[[bi('hips'),1-a],[bi('thL'),a*sL*(1-kk)],[bi('thR'),a*(1-sL)*(1-kk)],[bi('knL'),a*sL*kk],[bi('knR'),a*(1-sL)*kk]].sort((p,q)=>q[1]-p[1]).slice(0,4),tot=w.reduce((p,q)=>p+q[1],0);
      for(const[b,v]of w){si.push(b);sw.push(v/tot)}}});
  for(let j=0;j<rows.length-1;j++)for(let q=0;q<NC;q++){const a=j*(NC+1)+q,b=a+1,c=a+NC+1,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({map:patTex(pat,hexc),roughness:.9,side:THREE.DoubleSide}));m.castShadow=true;m.frustumCulled=false;return m};
// 厚みのある服：体の表面のうち服がかかる部分を写し取り、でこぼこをならして少し外へふくらませた「布の層」を作る。
// 体にぴったり貼り付かず、すそやそで口に段がつく。骨の重みは体と同じなので、動きにはそのままついてくる
AIM.mkCloth=function(ge,c,s,hide){const R=this.reg;if(!R)return[];const o={...AI_DEF,...c},A=ge.attributes.position,U=ge.attributes.uv,Nn=this.geo.attributes.normal,SI=ge.attributes.skinIndex,SW=ge.attributes.skinWeight,ix=ge.index.array,N=A.count,id=this.weld,M=this.weldN,W=R.width,H=R.height,Pp=this.pos.data;
  const code=new Uint8Array(N),bone=new Uint8Array(N),tt=new Float32Array(N),old=new Uint8Array(N);
  for(let i=0;i<N;i++){const px=Math.min(W-1,Math.max(0,Math.floor(U.getX(i)*W))),py=Math.min(H-1,Math.max(0,Math.floor(U.getY(i)*H))),j=(py*W+px)*4,v=R.data[j],cl=v>>5,bo=v&31;bone[i]=bo;tt[i]=R.data[j+1]/255;
    if(cl===3||cl===4)old[i]=1;if(cl===2||cl===5||cl===6)continue;const k=garm(o,cl,bo,tt[i],R.data[j+2]/255,Pp[j]/255*.6-.3,Pp[j+1]/255*.6-.3);code[i]=k===3?0:k}
  const out=[],JT=this.rig.joints,BN=this.rig.bones,SEG={shL:['shL','elL',.03],elL:['elL','wrL',.025],shR:['shR','elR',.03],elR:['elR','wrR',.025],thL:['thL','knL',.055],knL:['knL','anL',.04],thR:['thR','knR',.055],knR:['knR','anR',.04]};
  for(const[gk,kind,col,th,its]of[[1,o.aiTopP,o.aiTopC,.0075,6],[2,o.aiBtmP,o.aiBtmC,.008,6]]){if(gk===1&&o.aiTop==='orig')continue;if(gk===2&&(o.aiBtm==='orig'||o.aiBtm[0]==='s'))continue;
    const loc=new Int32Array(M).fill(-1),src=[],idx=[],covered=[];for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],d=ix[t+2];if(code[a]!==gk||code[b]!==gk||code[d]!==gk)continue;covered.push(t);for(const v of[a,b,d]){const w=id[v];if(loc[w]<0){loc[w]=src.length;src.push(v)}idx.push(loc[w])}}
    const n=src.length;if(n<30)continue;if(hide)for(const t of covered)hide.add(t);const P0=new Float32Array(n*3),Nr=new Float32Array(n*3),nb=Array.from({length:n},()=>new Set());
    for(let k=0;k<n;k++){const v=src[k];P0[k*3]=A.getX(v);P0[k*3+1]=A.getY(v);P0[k*3+2]=A.getZ(v);Nr[k*3]=Nn.getX(v);Nr[k*3+1]=Nn.getY(v);Nr[k*3+2]=Nn.getZ(v)}
    for(let t=0;t<idx.length;t+=3){const a=idx[t],b=idx[t+1],d=idx[t+2];nb[a].add(b).add(d);nb[b].add(a).add(d);nb[d].add(a).add(b)}
    const Q=Float32Array.from(P0),scratch=new Float32Array(Q.length),fr=new Uint8Array(n);if(gk===2)for(let k=0;k<n;k++)fr[k]=old[src[k]];   // すそのギザギザをならすのはボトムスだけ（トップスは形をくずさない）
    for(let it=0;it<its+(gk===2?26:0);it++){const S=scratch;S.set(Q);const only=it>=its+4;for(let k=0;k<n;k++){if(only&&!fr[k])continue;const m=nb[k].size;if(!m)continue;let sx=0,sy=0,sz=0;for(const q of nb[k]){sx+=S[q*3];sy+=S[q*3+1];sz+=S[q*3+2]}
      let x=S[k*3]+.5*(sx/m-S[k*3]),y=S[k*3+1]+.5*(sy/m-S[k*3+1]),z=S[k*3+2]+.5*(sz/m-S[k*3+2]);const d=(x-P0[k*3])*Nr[k*3]+(y-P0[k*3+1])*Nr[k*3+1]+(z-P0[k*3+2])*Nr[k*3+2];if(d<0&&!fr[k]){x-=Nr[k*3]*d;y-=Nr[k*3+1]*d;z-=Nr[k*3+2]*d}   // 体の内側へは入らない（ふくらむ向きだけ）。元の服のしわ・すそのギザギザの所は、自由にならして平らにする
      Q[k*3]=x;Q[k*3+1]=y;Q[k*3+2]=z}}
    // 袖・襟・裾の境界だけ元の頂点に縫い合わせる。ポーズが変わっても
    // 体を省いた部分と布の間に背景が見えないよう、骨の重みも元のまま使う。
    const edges=new Set(),seam=new Uint8Array(n);
    for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++){
      const a=idx[i+j],b=idx[i+(j+1)%3],key=Math.min(a,b)*n+Math.max(a,b);
      if(!edges.delete(key))edges.add(key);
    }
    for(const key of edges){seam[Math.floor(key/n)]=1;seam[key%n]=1}
    const pos=new Float32Array(n*3),uv=new Float32Array(n*2),si=new Uint16Array(n*4),sw=new Float32Array(n*4);
    for(let k=0;k<n;k++){const v=src[k],x=Q[k*3]+Nr[k*3]*th,y=Q[k*3+1]+Nr[k*3+1]*th,z=Q[k*3+2]+Nr[k*3+2]*th;pos[k*3]=(seam[k]?A.getX(v):x)*s;pos[k*3+1]=(seam[k]?A.getY(v):y)*s;pos[k*3+2]=(seam[k]?A.getZ(v):z)*s;
      const sg=SEG[BN[bone[v]]];let u,vv=y;if(sg){const a=JT[sg[0]],b=JT[sg[1]],t=tt[v];u=Math.atan2(x-(a[0]+(b[0]-a[0])*t),z-(a[2]+(b[2]-a[2])*t))*sg[2]}else u=Math.atan2(x+.012,z)*.1;uv[k*2]=u/.048;uv[k*2+1]=vv/.048;
      for(let q=0;q<4;q++){si[k*4+q]=SI.getComponent(v,q);sw[k*4+q]=SW.getComponent(v,q)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
    const m=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({map:patTex(kind,col),roughness:.92,side:THREE.DoubleSide}));m.castShadow=true;m.frustumCulled=false;out.push(m)}
  return out};
// 共有している本体の色・革の法線マップはキャッシュ側で管理する。
AIM.dispose=function(ch){
  ch.sourceSkeleton?.dispose();
  ch.fittedSkeleton?.dispose();
  ch.aiSkull?.material.dispose();
  for(const part of ch.aiX)part.material.dispose();
  for(const part of [...ch.aiLayers,ch.aiSkirt]){
    if(!part)continue;
    part.material.map.dispose();
    part.material.dispose();
  }
};

// まばたき：顔のテクスチャの上下を、まばたきの一瞬だけ切りかえる（まぶたを顔の表面にそのまま描くので、浮いたりずれたりしない）
AIM.blink=function(ch){const blink=ch.ai?.material.userData.blink;if(blink)blink.value=ch.blink<0?1:0};

// ---- 「自分で作る」人物と同じ服を着せる ----
// 服はもともと「自分で作る」人物の体に合わせて作られている。①骨をこのモデルの関節に動かして服もいっしょに動かし（おおまかに体型をそろえる）、
// ②服のそれぞれの点を、いちばん近い元の体の点が、このモデルの体の表面へ移るのと同じだけ動かし、③なめらかにならし、④体にめり込む所は外へ押し出す。
// 服で隠れるモデルの体の面（元の服や肌）は描かない
AIM.wear=function(ch,sm,ge,s){const root=ch.root;root.updateMatrixWorld(true);let body=null;const gars=[],rig=[];
  root.traverse(o=>{if(o.userData&&o.userData.mhBody)body=o;else if(o.userData&&o.userData.wear){if(o.isSkinnedMesh)gars.push(o);else rig.push(o)}});
  if(!body||(!gars.length&&!rig.length))return;
  const V=THREE.Vector3,tmp=new V();
  // このモデルの体の表面（髪はのぞく）：位置と法線を、3cm角のます目に分けておく
  const A=ge.attributes.position,Nn=ge.attributes.normal,U=ge.attributes.uv,R=this.reg,RW=R?R.width:0,RH=R?R.height:0,NA=A.count,ok=new Uint8Array(NA),hd=new Uint8Array(NA),tor=new Uint8Array(NA),orig=new Uint8Array(NA);
  for(let i=0;i<NA;i++){let cl=1;if(R){const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH)));cl=R.data[(py*RW+px)*4]>>5}ok[i]=cl!==2&&cl!==5&&cl!==6?1:0;if(cl===3||cl===4)orig[i]=1;if(R){const px=Math.min(RW-1,Math.max(0,Math.floor(U.getX(i)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U.getY(i)*RH))),bo=R.data[(py*RW+px)*4]&31;if(bo===3||(bo===2&&A.getY(i)>.83*s))hd[i]=1;if(bo<2||bo===4||bo===8)tor[i]=1}}
  const CS=.03*s/1.6,G=new Map(),key=(x,y,z)=>Math.floor(x/CS)+','+Math.floor(y/CS)+','+Math.floor(z/CS);
  const G2=new Map();for(let i=0;i<NA;i++){if(!ok[i])continue;const k=key(A.getX(i),A.getY(i),A.getZ(i));let a=G.get(k);if(!a)G.set(k,a=[]);a.push(i);if(!hd[i]){let b=G2.get(k);if(!b)G2.set(k,b=[]);b.push(i)}}
  const near=(x,y,z,maxR=4,GM=G)=>{const cx=Math.floor(x/CS),cy=Math.floor(y/CS),cz=Math.floor(z/CS);let best=-1,bd=1e9;
    for(let r=0;r<=maxR;r++){for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){if(Math.max(Math.abs(i),Math.abs(j),Math.abs(k))!==r)continue;const a=GM.get((cx+i)+','+(cy+j)+','+(cz+k));if(!a)continue;for(const q of a){const dx=A.getX(q)-x,dy=A.getY(q)-y,dz=A.getZ(q)-z,d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;best=q}}}
      if(best>=0&&Math.sqrt(bd)<r*CS)break}return best};
  // ① 元の体の点が、骨を動かしたあとどこへ行くか（skeleton をいまの骨の姿勢で計算）
  body.skeleton.update();const BA=body.geometry.attributes.position,NB=BA.count,bR=new Float32Array(NB*3),bD=new Float32Array(NB*3);
  for(let i=0;i<NB;i++){body.getVertexPosition(i,tmp);bR[i*3]=tmp.x;bR[i*3+1]=tmp.y;bR[i*3+2]=tmp.z}
  // ② その点から、このモデルの表面のいちばん近い点までのずれ
  const yc=.83*s;   // あごの高さ。首から下の元の体は、顔ではなく首・体の表面へ合わせる
  // 胸まわり（胴体の前と横）は、元の体の点から外向き（法線の向き）に線をのばし、その線のいちばん外側にあるこのモデルの表面へ合わせる
  // （いちばん近い点に合わせると、ふくらんだ胸の下側に合ってしまい、服を胸が突き抜けるため）
  const BNn=body.geometry.attributes.normal,ray=(i)=>{const x=bR[i*3],y=bR[i*3+1],z=bR[i*3+2],nx=BNn.getX(i),ny=BNn.getY(i),nz=BNn.getZ(i),cx=Math.floor(x/CS),cy=Math.floor(y/CS),cz=Math.floor(z/CS);let best=-1,ba=-1e9;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const L=G2.get((cx+a)+','+(cy+b)+','+(cz+c));if(!L)continue;for(const q of L){const dx=A.getX(q)-x,dy=A.getY(q)-y,dz=A.getZ(q)-z,al=dx*nx+dy*ny+dz*nz,pp=dx*dx+dy*dy+dz*dz-al*al;if(pp<(.012*s/1.6)**2&&al>-.03*s/1.6&&al<.09*s/1.6&&al>ba){ba=al;best=q}}}
    return best};
  for(let i=0;i<NB;i++){const y=bR[i*3+1],torso=y>.6*s&&y<yc&&Math.abs(bR[i*3])<.13*s&&BNn.getZ(i)>-.2;let q=torso?ray(i):-1;if(q<0)q=near(bR[i*3],bR[i*3+1],bR[i*3+2],4,y<yc+.01*s?G2:G);if(q<0)continue;bD[i*3]=A.getX(q)-bR[i*3];bD[i*3+1]=A.getY(q)-bR[i*3+1];bD[i*3+2]=A.getZ(q)-bR[i*3+2]}
  // ずれをなめらかにならす（元の体の面のつながりにそって）
  {const ix=body.geometry.index.array,nb=Array.from({length:NB},()=>[]);for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2];nb[a].push(b,c);nb[b].push(a,c);nb[c].push(a,b)}
    for(let it=0;it<8;it++){const S=bD.slice();for(let i=0;i<NB;i++){const l=nb[i];if(!l.length)continue;let x=0,y=0,z=0;for(const k of l){x+=S[k*3];y+=S[k*3+1];z+=S[k*3+2]}const n=l.length;bD[i*3]=.5*S[i*3]+.5*x/n;bD[i*3+1]=.5*S[i*3+1]+.5*y/n;bD[i*3+2]=.5*S[i*3+2]+.5*z/n}}}
  // 元の体の点（骨を動かす前の位置）を、ます目に分けておく
  const BG=new Map(),bkey=(x,y,z)=>Math.floor(x/.03)+','+Math.floor(y/.03)+','+Math.floor(z/.03);for(let i=0;i<NB;i++){const k=bkey(BA.getX(i),BA.getY(i),BA.getZ(i));let a=BG.get(k);if(!a)BG.set(k,a=[]);a.push(i)}
  const bnear=(x,y,z)=>{const cx=Math.floor(x/.03),cy=Math.floor(y/.03),cz=Math.floor(z/.03),out=[];for(let r=1;r<=3&&out.length<4;r++){out.length=0;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){const a=BG.get((cx+i)+','+(cy+j)+','+(cz+k));if(a)for(const q of a){const dx=BA.getX(q)-x,dy=BA.getY(q)-y,dz=BA.getZ(q)-z;out.push([dx*dx+dy*dy+dz*dz,q])}}}out.sort((a,b)=>a[0]-b[0]);return out.slice(0,4)};
  const cover=new Uint8Array(NA),sink=new Float32Array(NA*3),clr=.008*s/1.6,gp=[];
  const fittedSkeleton=new THREE.Skeleton(body.skeleton.bones);
  for(const g of gars){g.skeleton.update();const GA=g.geometry.attributes.position,n=GA.count,out=new Float32Array(n*3);
    for(let i=0;i<n;i++){g.getVertexPosition(i,tmp);const nb=bnear(GA.getX(i),GA.getY(i),GA.getZ(i));let dx=0,dy=0,dz=0,ws=0;for(const[d2,q]of nb){const w=1/(Math.sqrt(d2)+.004);dx+=bD[q*3]*w;dy+=bD[q*3+1]*w;dz+=bD[q*3+2]*w;ws+=w}
      if(ws){tmp.x+=dx/ws;tmp.y+=dy/ws;tmp.z+=dz/ws}
      // 襟元：あごより上へ出る襟やマフラーは、高さを低くたたんで、顔にかからないようにする
      if(tmp.y>yc)tmp.y=yc+(tmp.y-yc)*.35;
      // ④ 体の表面より内側（または近すぎ）なら、外へ押し出す
      const h=near(tmp.x,tmp.y,tmp.z,3);if(h>=0){const ex=tmp.x-A.getX(h),ey=tmp.y-A.getY(h),ez=tmp.z-A.getZ(h),nx=Nn.getX(h),ny=Nn.getY(h),nz=Nn.getZ(h),dn=ex*nx+ey*ny+ez*nz,c2=hd[h]?clr*2.2:clr;if(dn<c2){tmp.x+=nx*(c2-dn);tmp.y+=ny*(c2-dn);tmp.z+=nz*(c2-dn)}}
      out[i*3]=tmp.x;out[i*3+1]=tmp.y;out[i*3+2]=tmp.z}
    g.geometry.setAttribute('position',new THREE.BufferAttribute(out,3));g.geometry.computeVertexNormals();g.geometry.computeBoundingSphere();g.visible=true;gp.push(out);g.bind(fittedSkeleton,g.matrixWorld)}
  // 服の表面を細かく点で取る（三角形の中も）。服のすぐ下にある体の面、服を突き抜けて外へ出ている体の面（胸など）は描かない
  //（穴の向こうには服の裏地が見えるので、穴には見えない）
  {const GG=new Map(),gk=(x,y,z)=>Math.floor(x/CS)+','+Math.floor(y/CS)+','+Math.floor(z/CS);
    // 腕と脇腹が近くても、胴の服で腕を切り抜かない。各メッシュの骨番号は
    // 異なるので、支配的な骨の参照から左右の腕と胴を区別する。
    const armGroups=mesh=>{
      const {skinIndex:indices,skinWeight:weights}=mesh.geometry.attributes;
      const groups=new Uint8Array(indices.count);
      const arm=mesh.skeleton.bones.map(b=>{
        for(const joint of ['sh','el','wr']){
          if(b===ch.J[joint+'L'])return 1;
          if(b===ch.J[joint+'R'])return 2;
        }
        return 0;
      });
      for(let i=0;i<groups.length;i++){
        let best=0;
        for(let k=1;k<4;k++)if(weights.getComponent(i,k)>weights.getComponent(i,best))best=k;
        groups[i]=arm[indices.getComponent(i,best)];
      }
      return groups;
    };
    const bodyGroup=armGroups(sm);
    for(const g of gars){const group=armGroups(g),P=g.geometry.attributes.position.array,ix=g.geometry.index?g.geometry.index.array:null,nt=ix?ix.length/3:P.length/9;
      for(let t=0;t<nt;t++){const a=ix?ix[t*3]:t*3,b=ix?ix[t*3+1]:t*3+1,c=ix?ix[t*3+2]:t*3+2;for(let u=0;u<=3;u++)for(let v=0;v<=3-u;v++){const fu=u/3,fv=v/3,fw=1-fu-fv,x=P[a*3]*fw+P[b*3]*fu+P[c*3]*fv,y=P[a*3+1]*fw+P[b*3+1]*fu+P[c*3+1]*fv,z=P[a*3+2]*fw+P[b*3+2]*fu+P[c*3+2]*fv,k=gk(x,y,z);let L=GG.get(k);if(!L)GG.set(k,L=[]);L.push(x,y,z,group[fu>fv&&fu>fw?b:fv>fw?c:a])}}}
    const lim=.03*s/1.6;
    for(let h=0;h<NA;h++){if(hd[h]||(!ok[h]&&!(tor[h]&&A.getY(h)<.8*s)))continue;const x=A.getX(h),y=A.getY(h),z=A.getZ(h),nx=Nn.getX(h),ny=Nn.getY(h),nz=Nn.getZ(h),cx=Math.floor(x/CS),cy=Math.floor(y/CS),cz=Math.floor(z/CS),L2=(orig[h]||tor[h]?lim*1.7:lim)**2,tl2=(.012*s/1.6)**2;let hit=false,ab=0,be=0;
      for(let i=-2;i<=2&&!hit;i++)for(let j=-2;j<=2&&!hit;j++)for(let k=-2;k<=2&&!hit;k++){const L=GG.get((cx+i)+','+(cy+j)+','+(cz+k));if(!L)continue;for(let q=0;q<L.length;q+=4){if(bodyGroup[h]!==L[q+3]&&y<.76*s)continue;const dx=L[q]-x,dy=L[q+1]-y,dz=L[q+2]-z,d2=dx*dx+dy*dy+dz*dz;if(d2>=L2)continue;const dn=dx*nx+dy*ny+dz*nz;if(d2-dn*dn<tl2){hit=true;break}if(dn<-.004*s/1.6){if(dy>.008*s/1.6)ab=1;else if(dy<-.008*s/1.6)be=1;else{hit=true;break}if(ab&&be){hit=true;break}}}}   // 胸などが服を突き抜けている所（上にも下にも服がある所）も消す。服のすその下は消さない   // 体の点の真上（法線の向き）に服があるときだけ（服のすその外は消さない）
      if(hit)cover[h]=1}}
  // 帯やスカートなど形の決まった服は、このモデルの胴まわり（胸のふくらみも）より少し大きくなるよう、横と前後に広げる
  // 帯・スカート・浴衣のすそなど形の決まった服は、その高さにある体（胴・お尻・太もも・すね）がすっぽり入るよう、高さごとに測って横と前後に広げる
  for(const o of rig){if(!o.userData.fit||!o.geometry)continue;o.updateMatrixWorld(true);const G_=o.geometry.attributes.position,NB=12,bb=(o.geometry.computeBoundingBox(),o.geometry.boundingBox),rx=new Float32Array(NB),rz=new Float32Array(NB),bin=y=>Math.max(0,Math.min(NB-1,Math.floor((y-bb.min.y)/(bb.max.y-bb.min.y+1e-6)*NB)));
    for(let k=0;k<G_.count;k++){const b=bin(G_.getY(k));rx[b]=Math.max(rx[b],Math.abs(G_.getX(k)));rz[b]=Math.max(rz[b],Math.abs(G_.getZ(k)))}
    for(let b=0;b<NB;b++){if(!rx[b]){rx[b]=rx[Math.max(0,b-1)]||.1;rz[b]=rz[Math.max(0,b-1)]||.1}}
    const inv=o.matrixWorld.clone().invert(),p=new V(),U2=ge.attributes.uv,pts=[];let sc=1;
    for(let h=0;h<NA;h++){if(hd[h])continue;if(R){const px=Math.min(RW-1,Math.max(0,Math.floor(U2.getX(h)*RW))),py=Math.min(RH-1,Math.max(0,Math.floor(U2.getY(h)*RH))),v0=R.data[(py*RW+px)*4],bo=v0&31;if((bo>=4&&bo<=11)||(v0>>5)===2)continue}   // 腕と髪は測らない
      p.set(A.getX(h),A.getY(h),A.getZ(h)).applyMatrix4(sm.matrixWorld).applyMatrix4(inv);if(p.y<bb.min.y||p.y>bb.max.y)continue;pts.push(p.x,p.y,p.z)}
    // 体の中心に合わせて服の位置をずらしてから、はみ出さない大きさを求める
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<pts.length;k+=3){x0=Math.min(x0,pts[k]);x1=Math.max(x1,pts[k]);z0=Math.min(z0,pts[k+2]);z1=Math.max(z1,pts[k+2])}
    const cx=pts.length?(x0+x1)/2:0,cz=pts.length?(z0+z1)/2:0;for(let k=0;k<pts.length;k+=3){const b=bin(pts[k+1]),q=Math.hypot((pts[k]-cx)/rx[b],(pts[k+2]-cz)/rz[b]);if(q>sc)sc=q}
    const off=new V(cx,0,cz).multiply(o.scale).applyQuaternion(o.quaternion);o.position.add(off);
    sc=Math.min(sc*1.03,1.6);o.scale.x*=sc;o.scale.z*=sc}
  for(const o of rig){o.visible=true;let p=o.parent;while(p&&p!==root){p.visible=true;p=p.parent}}
  // 服で隠れる体の面は描かない（同じ位置の頂点はまとめて判定）
  {const ix=ge.index.array,keep=[];for(let t=0;t<ix.length;t+=3){const a=ix[t],b=ix[t+1],c=ix[t+2];if(cover[a]&&cover[b]&&cover[c])continue;keep.push(a,b,c)}ge.setIndex(keep)}
  ch.fittedSkeleton=fittedSkeleton;ch.aiWear=gars};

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
  const ge=this.geo.clone();this.shape(ge,c);const cloth=(!c.aiOutfit||c.aiOutfit==='own')&&
    ((c.aiTop&&c.aiTop!=='orig')||(c.aiBtm&&c.aiBtm!=='orig'&&!c.aiBtm.startsWith('s')));
  const hide=new Set(),layers=cloth?this.mkCloth(ge,c,s,hide):[];
  ge.scale(s,s,s);ge.computeBoundingSphere();
  const sm=new THREE.SkinnedMesh(ge,this.texFor(c.aiOutfit&&c.aiOutfit!=='own'?{...c,aiTop:'orig',aiBtm:'orig',aiShoe:'none',aiBare:1}:c)   /* 別の服を着るときは、元の服（黒いトップス・ショートパンツ）を肌の色にぬって、すき間から見えないようにする */);sm.castShadow=true;sm.receiveShadow=false;   /* 自分の髪の影が顔や髪にギザギザに落ちるのを防ぐ（地面への影は落とす） */sm.frustumCulled=false;
  // 元の人物の見た目は隠す（骨と手の持ち方の情報はそのまま使う）
  ch.root.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints)o.visible=false});
  const skel=new THREE.Skeleton(bones);ch.root.add(sm);sm.bind(skel);
  const mhw=c.aiOutfit&&c.aiOutfit!=='own';if(mhw)this.wear(ch,sm,ge,s);
  // 頭のしん：顔の面と髪のあいだのすき間から、頭の中（面の裏側）が見えないよう、内側を肌色の丸い形で埋める（頭の骨について動く）
  if(this.rig.skull){const K=this.rig.skull,NT=K.nt,NP=K.np,cc=K.c,pos=[],col=[],idx=[],sk=hex(c.aiSkin||AI_DEF.aiSkin),tk=[sk[0]/DISP.skin[0],sk[1]/DISP.skin[1],sk[2]/DISP.skin[2]];
    /* 頭の内側をふさぐ形の色：すき間から見えても目立たないよう、明るい所は顔の肌と同じ色味（肌の色を変えたらその色）、暗い所は髪の色（髪の色を変えたらその色）にする */
    const fm=this.skinMatch?this.skinMatch.fm:MEAN.skin,Lf=.3*fm[0]+.59*fm[1]+.11*fm[2],hcs=c.aiHairC&&c.aiHairC!==AI_DEF.aiHairC?hex(c.aiHairC):null,Lh=.3*MEAN.hair[0]+.59*MEAN.hair[1]+.11*MEAN.hair[2],LD=.3*DISP.hair[0]+.59*DISP.hair[1]+.11*DISP.hair[2];
    const skc=q=>{const r0=K.col[q],g0=K.col[q+1],b0=K.col[q+2],L=.3*r0+.59*g0+.11*b0,hw=Math.min(1,Math.max(0,(118-L)/28)),f=Math.min(1.05,L/Lf);
      return[0,1,2].map(k=>{const sC=fm[k]*f*tk[k],hC=hcs?hcs[k]*Math.min(1.6,L/Lh)*Lh/LD*1.8:[r0,g0,b0][k];return Math.min(255,sC*(1-hw)+hC*hw)})};
    for(let i=0;i<NT;i++){const t=Math.PI*i/(NT-1);for(let j=0;j<NP;j++){const p=2*Math.PI*j/NP,r=K.r[i*NP+j];const xyz=this.defPt(cc[0]+r*Math.sin(t)*Math.sin(p),cc[1]+r*Math.cos(t),cc[2]+r*Math.sin(t)*Math.cos(p),false,true,c);pos.push(xyz[0]*s,xyz[1]*s,xyz[2]*s);const q=(i*NP+j)*3;col.push(...skc(q).map(v=>Math.pow(v/255,2.2)))}}
    for(let i=0;i<NT-1;i++)for(let j=0;j<NP;j++){const a=i*NP+j,b=i*NP+(j+1)%NP,d=(i+1)*NP+j,e=(i+1)*NP+(j+1)%NP;idx.push(a,d,b,b,d,e)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0}));ch.root.updateMatrixWorld(true);m.applyMatrix4(hb.matrixWorld.clone().invert().multiply(ch.root.matrixWorld));hb.add(m);ch.aiSkull=m}
  // 立体の小物を、骨がモデルの形に合っているこの姿勢のうちに取り付ける
  ch.aiX=[];const R0=new THREE.Group();ch.root.add(R0);R0.scale.setScalar(s);R0.updateMatrixWorld(true);
  if(!mhw&&c.aiShoe&&c.aiShoe!=='none'&&this.rig.feet)for(const S of['L','R']){const parts=this.mkFoot(S,c.aiShoe,c.aiShoeC||AI_DEF.aiShoeC,s,skel,sm.bindMatrix);
    for(const m of parts){if(m.isSkinnedMesh){ch.root.add(m);m.bind(skel,sm.bindMatrix)}else{R0.add(m);m.updateMatrixWorld(true);J[m.userData.bone].attach(m)}ch.aiX.push(m)}}
  ch.root.remove(R0);
  ch.aiLayers=layers;
  for(const m of layers){ch.root.add(m);m.bind(skel,sm.bindMatrix)}
  // 衣服と靴は同じ元の面番号で判定し、一度だけ削除する。
  const shoes=!mhw&&c.aiShoe&&c.aiShoe!=='none'&&this.rig.feet;
  if(hide.size||shoes){
    const lim=(c.aiShoe==='boots'?.2:this.rig.joints.anL[1]+.015)*s;
    const P=ge.attributes.position,ix=ge.index.array,out=[];
    for(let t=0;t<ix.length;t+=3){
      const a=ix[t],b=ix[t+1],d=ix[t+2];
      if(hide.has(t)||(shoes&&P.getY(a)<lim&&P.getY(b)<lim&&P.getY(d)<lim))continue;
      out.push(a,b,d);
    }
    ge.setIndex(out);
  }
  if(!mhw&&c.aiBtm&&c.aiBtm[0]==='s'&&this.rig.skirt){const sk=this.mkSkirt(c.aiBtm,c.aiBtmC||AI_DEF.aiBtmC,c.aiBtmP||'plain',s);ch.root.add(sk);sk.bind(skel,sm.bindMatrix);ch.aiSkirt=sk}

  for(const S of['L','R'])for(const n of['sh','el','wr','th','kn','an'])J[n+S].rotation.set(0,0,0);
  // 3. 歩き方・座り方の計算に使う寸法を、このモデルに合わせる
  const ankleY=W('anL').y,[thighL,shinL]=len.thL,hipY=ankleY+shinL+thighL-(W('thL').y-W('hips').y)+.004*s;   // 足の裏が地面より下にならないよう、わずかに上げる
  J.hips.position.y=hipY;
  Object.assign(ch.p,{hipY,legL:thighL+shinL+ankleY,thighL,shinL,ankH:ankleY,rTh:.058*s,uaL:len.shL[0],rh:.075*s});
  // 腕が体をよける判定（体の太さの輪）も、このモデルの体型に合わせる
  if(this.rig.col)ch.col={sy:W('spine').y,hy:W('hips').y,rings:this.rig.col.map(q=>q.map(x=>x*s))};
  // 口の位置の目印（頭の骨につける）：飲むしぐさで、カップを口元へ運ぶのに使う
  {const F=this.rig.face;if(F){const mu=new THREE.Object3D(),mx=F.M[0]+F.U[0]*-.036,my=F.M[1]+F.U[1]*-.036;ch.root.updateMatrixWorld(true);const w=new THREE.Vector3(mx*s,my*s,.074*s);ch.root.localToWorld(w);J.head.worldToLocal(w);mu.position.copy(w);J.head.add(mu);ch.mouth=mu}}
  ch.hhS=1+(c.aiHead||0)*.12;ch.ai=sm;ch.sourceSkeleton=ch.skel;ch.skel=skel;ch.root.updateMatrixWorld(true);return ch};
