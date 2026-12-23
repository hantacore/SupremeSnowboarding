/* sbmassif.js : construit le massif dans le navigateur (meme principe que tools/build_massif.py, sans Python) et fournit le panneau
   "Editer le massif" du menu : choisir la carte de chaque emplacement, importer une carte (zip), regler l'azimut et la distance, regenerer.
   Un emplacement = {key, src (niveau qui fournit le relief et l'orientation), ids (niveaux dont on trace les pistes), az (deg, 0 = +z, horaire), r0 (m, distance du depart au sommet)}.
   API : SB.massif.build(layout, progress) -> Promise<{m,d}> ; SB.massif.defaults() ; SB.massif.panel(open) */
(function(){
"use strict";
const SB=window.SB=window.SB||{levels:{}};
const CELL=24,EXT=8600,HPEAK=3300,RM=7600,FEATHER=110,KEY="sb_massif_layout";
const smooth=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t);};
const cone=r=>HPEAK*Math.pow(Math.max(0,Math.min(1,1-r/RM)),1.12);
const tick=()=>new Promise(r=>setTimeout(r,0));

/* flou de boite 1D x3 (approche une gaussienne), sur place */
function boxBlur(g,w,h,r){const t=new Float32Array(g.length);
  const pass=(src,dst,len,cnt,stride,step)=>{for(let l=0;l<cnt;l++){const o=l*stride;let a=0;const n=2*r+1;
    for(let x=-r;x<=r;x++)a+=src[o+Math.min(len-1,Math.max(0,x))*step];
    for(let x=0;x<len;x++){dst[o+x*step]=a/n;a+=src[o+Math.min(len-1,x+r+1)*step]-src[o+Math.max(0,x-r)*step];}}};
  pass(g,t,w,h,w,1);pass(t,g,h,w,1,w);}
function gauss(g,w,h,sig){if(sig<0.4)return;const r=Math.max(1,Math.round(Math.sqrt(4*sig*sig+1)/2-.5*0));for(let k=0;k<3;k++)boxBlur(g,w,h,Math.max(1,Math.round(sig*0.9)));}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

const cache={};
async function level(id){
  if(SB.levels&&SB.levels[id]&&SB.levels[id].hq)return SB.levels[id];
  if(cache[id])return cache[id];
  return cache[id]=await SB.io.loadFolder(id);}
function heights(L){const M=L.meta,W=M.w,H=M.h,h=new Float32Array(W*H),s=(M.hmax-M.hmin)/65535;for(let i=0;i<h.length;i++)h[i]=M.hmin+L.hq[i]*s;return{h,W,H,c:M.cell};}
function sampler(f){const{h,W,H,c}=f;return(x,z)=>{let fx=x/c,fy=z/c;fx=fx<0?0:fx>W-1.001?W-1.001:fx;fy=fy<0?0:fy>H-1.001?H-1.001:fy;
  const i=Math.floor(fx),j=Math.floor(fy),a=fx-i,b=fy-j;return(h[j*W+i]*(1-a)+h[j*W+i+1]*a)*(1-b)+(h[(j+1)*W+i]*(1-a)+h[(j+1)*W+i+1]*a)*b;};}

async function build(layout,progress){
  const say=t=>{if(progress)progress(t);return tick();};
  await say("Chargement des cartes...");
  const N=Math.floor(2*EXT/CELL),blocks=[];
  for(const b of layout){
    const L=await level(b.src),f=heights(L),M=L.meta,c=f.c;
    const p=(L.path&&L.path.length>1)?L.path:[L.start,[L.start[0],L.start[1]+100]],s=L.start,beta=Math.atan2(p[p.length-1][0]-p[0][0],p[p.length-1][1]-p[0][1]),th=b.az*Math.PI/180;
    const sig=(CELL/c)/2;if(sig>0.5)gauss(f.h,f.W,f.H,sig);   /* f.h est la copie filtree ; les traces sont calculees sur la copie, ecart negligeable */
    const hs=sampler(f);
    blocks.push({b,L,f,hs,c,s,alpha:th-beta,P:[Math.sin(th)*b.r0,Math.cos(th)*b.r0],off:cone(b.r0)-hs(s[0],s[1]),W:f.W*c,H:f.H*c});}
  await say("Pose des cartes...");
  const xs=new Float32Array(N);for(let k=0;k<N;k++)xs[k]=-EXT+(k+.5)*CELL;
  const sumw=new Float32Array(N*N),acc=new Float32Array(N*N);
  for(const bk of blocks){
    const ca=Math.cos(bk.alpha),sa=Math.sin(bk.alpha),fe=Math.min(FEATHER,0.18*Math.min(bk.W,bk.H));
    for(let j=0;j<N;j++){const dz=xs[j]-bk.P[1];for(let i=0;i<N;i++){const dx=xs[i]-bk.P[0],qx=bk.s[0]+dx*ca-dz*sa,qz=bk.s[1]+dx*sa+dz*ca;
      const d=Math.min(qx,bk.W-qx,qz,bk.H-qz);if(d<=0)continue;const w=smooth(d/fe),k=j*N+i;sumw[k]+=w;acc[k]+=w*(bk.hs(qx,qz)+bk.off);}}
    await tick();}
  await say("Remplissage entre les cartes...");
  const G=8,n2=Math.floor(N/G),T2=new Float32Array(n2*n2),K2=new Uint8Array(n2*n2),B2=new Float32Array(n2*n2);
  for(let j=0;j<n2;j++)for(let i=0;i<n2;i++){let kn=0,hb=0,x=0,z=0;
    for(let b=0;b<G;b++)for(let a=0;a<G;a++){const k=(j*G+b)*N+i*G+a;kn+=sumw[k]>.55?1:0;hb+=sumw[k]>1e-6?acc[k]/Math.max(sumw[k],1e-6):0;x+=xs[i*G+a];z+=xs[j*G+b];}
    const q=j*n2+i;T2[q]=cone(Math.hypot(x/(G*G),z/(G*G)));K2[q]=kn/(G*G)>.6?1:0;B2[q]=hb/(G*G);}
  let Bf=new Float32Array(n2*n2);for(let q=0;q<Bf.length;q++)Bf[q]=K2[q]?B2[q]:T2[q];
  const lam=Math.pow(520/(CELL*G),2),mu=1;let Bn=new Float32Array(n2*n2);
  for(let it=0;it<6000;it++){
    for(let j=0;j<n2;j++){const jm=j?j-1:j,jp=j<n2-1?j+1:j;for(let i=0;i<n2;i++){const q=j*n2+i;if(K2[q]){Bn[q]=B2[q];continue;}
      const im=i?i-1:i,ip=i<n2-1?i+1:i;Bn[q]=(mu*T2[q]+lam*(Bf[jm*n2+i]+Bf[jp*n2+i]+Bf[j*n2+im]+Bf[j*n2+ip]))/(mu+4*lam);}}
    const t=Bf;Bf=Bn;Bn=t;}
  await say("Relief...");
  const B=new Float32Array(N*N);   /* agrandissement bilineaire */
  for(let j=0;j<N;j++){let fy=(j+.5)/G-.5;fy=fy<0?0:fy>n2-1.001?n2-1.001:fy;const j0=Math.floor(fy),b=fy-j0;
    for(let i=0;i<N;i++){let fx=(i+.5)/G-.5;fx=fx<0?0:fx>n2-1.001?n2-1.001:fx;const i0=Math.floor(fx),a=fx-i0;
      B[j*N+i]=(Bf[j0*n2+i0]*(1-a)+Bf[j0*n2+i0+1]*a)*(1-b)+(Bf[(j0+1)*n2+i0]*(1-a)+Bf[(j0+1)*n2+i0+1]*a)*b;}}
  /* detail : aretes de l'image (precalculees dans massif_data.js, N/2) + relief fractal en crete */
  const det=SB.MASSIF&&SB.MASSIF.det,dn=det?det.n:0,dq=det?new Int8Array(Uint8Array.from(atob(det.b64),c=>c.charCodeAt(0)).buffer):null;
  const R=rng(7),rid=new Float32Array(N*N);
  for(const[sg,am]of[[1100,1.0],[520,.55],[250,.3],[120,.15]]){
    const g=new Float32Array(N*N);for(let i=0;i<g.length;i+=2){const u=Math.max(1e-9,R()),v=R(),m=Math.sqrt(-2*Math.log(u));g[i]=m*Math.cos(6.2831853*v);if(i+1<g.length)g[i+1]=m*Math.sin(6.2831853*v);}
    gauss(g,N,N,sg/CELL);let m=0,q=0;for(let i=0;i<g.length;i++){m+=g[i];}m/=g.length;for(let i=0;i<g.length;i++){const d=g[i]-m;q+=d*d;}q=Math.sqrt(q/g.length)||1;
    for(let i=0;i<g.length;i++)rid[i]+=am*Math.pow(1-Math.abs(Math.tanh(1.1*(g[i]-m)/q)),1.6);
    await tick();}
  {let m=0,q=0;for(let i=0;i<rid.length;i++)m+=rid[i];m/=rid.length;for(let i=0;i<rid.length;i++){const d=rid[i]-m;q+=d*d;}q=Math.sqrt(q/rid.length)||1;for(let i=0;i<rid.length;i++)rid[i]=(rid[i]-m)/q;}
  const Hm=new Float32Array(N*N);let hmin=1e9,hmax=-1e9;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,sw=sumw[k],fr=Math.min(1,Math.max(0,1-sw)),r=Math.hypot(xs[i],xs[j]);
    let dt=0;if(dq){let fx=Math.min(dn-1.001,Math.max(0,(i+.5)/2-.5)),fy=Math.min(dn-1.001,Math.max(0,(j+.5)/2-.5));const i0=Math.floor(fx),j0=Math.floor(fy),a=fx-i0,b=fy-j0;
      dt=((dq[j0*dn+i0]*(1-a)+dq[j0*dn+i0+1]*a)*(1-b)+(dq[(j0+1)*dn+i0]*(1-a)+dq[(j0+1)*dn+i0+1]*a)*b)/127*det.s;}
    const env=Math.pow(Math.max(0,Math.min(1,1-r/RM)),.6)*smooth(r/900),Bv=B[k]+fr*(dt*900+rid[k]*190)*env,fill=Math.max(0,1-sw);
    let h=(acc[k]+fill*Bv)/(sw+fill);const edge=smooth((r-RM*.8)/(RM*.22));h*=1-edge;Hm[k]=h<0?0:h;}
  /* adoucissement 3x3 */
  const H2=new Float32Array(N*N);
  for(let j=0;j<N;j++){const jm=j?j-1:j,jp=j<N-1?j+1:j;for(let i=0;i<N;i++){const im=i?i-1:i,ip=i<N-1?i+1:i;
    const v=(4*Hm[j*N+i]+2*(Hm[jm*N+i]+Hm[jp*N+i]+Hm[j*N+im]+Hm[j*N+ip])+Hm[jm*N+im]+Hm[jm*N+ip]+Hm[jp*N+im]+Hm[jp*N+ip])/16;H2[j*N+i]=v;if(v<hmin)hmin=v;if(v>hmax)hmax=v;}}
  const d=new Uint16Array(N*N);for(let i=0;i<d.length;i++)d[i]=Math.round((H2[i]-hmin)/(hmax-hmin)*65535);
  await say("Traces des pistes...");
  const levels=[],bl=[];
  for(const bk of blocks){
    const ca=Math.cos(bk.alpha),sa=Math.sin(bk.alpha),toW=(x,z,y)=>{const dx=x-bk.s[0],dz=z-bk.s[1];return[+(bk.P[0]+dx*ca+dz*sa).toFixed(1),+(y+bk.off).toFixed(1),+(bk.P[1]-dx*sa+dz*ca).toFixed(1)];};
    for(const id of bk.b.ids){const Lx=id===bk.b.src?bk.L:await level(id),p=(Lx.path&&Lx.path.length)?Lx.path:[Lx.start];
      let len=0;for(let k=0;k<p.length-1;k++)len+=Math.hypot(p[k+1][0]-p[k][0],p[k+1][1]-p[k][1]);const step=Math.max(1,Math.round(26/Math.max(1,len/Math.max(1,p.length-1))));
      const idx=[];for(let k=0;k<p.length;k+=step)idx.push(k);if(idx[idx.length-1]!==p.length-1)idx.push(p.length-1);
      levels.push({id,block:bk.b.key,name:Lx.name||id,len:Math.round(len),path:idx.map(k=>toW(p[k][0],p[k][1],bk.hs(p[k][0],p[k][1])))});}
    bl.push({key:bk.b.key,ids:bk.b.ids,az:bk.b.az,r0:bk.b.r0,P:bk.P,alpha:bk.alpha,off:bk.off});}
  const m={cell:CELL,n:N,ext:EXT,hmin,hmax,rm:RM,blocks:bl,levels};
  return{m,d};}

/* ---- emplacements par defaut (ceux de tools/build_massif.py) et memorisation locale ---- */
function defaults(){const M=SB.MASSIF;return M?M.blocks.map(b=>({key:b.key,src:b.ids[0],ids:b.ids.slice(),az:b.az,r0:Math.round(b.r0!=null?b.r0:Math.hypot(b.P[0],b.P[1]))})):[];}
function saved(){try{const s=JSON.parse(localStorage.getItem(KEY)||"null");return Array.isArray(s)&&s.length?s:null;}catch(e){return null;}}
function save(l){try{if(l)localStorage.setItem(KEY,JSON.stringify(l));else localStorage.removeItem(KEY);}catch(e){}}
/* niveaux qui partagent exactement le meme relief que `id` (les pistes d'une meme carte) */
async function sameRelief(id,pool){const L=await level(id),sig=l=>l.meta.w+"x"+l.meta.h+":"+l.hq.length+":"+[0,1,2,3,4,5,6,7,8,9].map(q=>l.hq[Math.floor(l.hq.length*q/10)]).join(",");
  const s0=sig(L),out=[id];for(const o of pool){if(o===id)continue;try{const l=await level(o);if(sig(l)===s0)out.push(o);}catch(e){}}return out;}

/* ---- panneau ---- */
const CSS=`#msf{position:fixed;left:12px;top:56px;bottom:12px;width:430px;max-width:calc(100vw - 24px);z-index:16;background:rgba(20,30,45,.93);color:#fff;border-radius:12px;padding:12px;font:13px system-ui,sans-serif;display:none;flex-direction:column;pointer-events:auto}
#msf.on{display:flex}#msf h3{margin:0 0 6px;font-size:16px}#msf .rows{overflow:auto;flex:1;margin:6px 0}#msf .row{display:grid;grid-template-columns:1fr 62px 66px 24px;gap:5px;align-items:center;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.08)}
#msf select,#msf input[type=number]{background:#0f1824;color:#fff;border:1px solid #3a4a60;border-radius:6px;padding:3px;font-size:12px;width:100%}#msf .hd{display:grid;grid-template-columns:1fr 62px 66px 24px;gap:5px;opacity:.6;font-size:11px}
#msf button{border:0;border-radius:8px;padding:7px 12px;font:600 12px system-ui;cursor:pointer;margin:3px 3px 0 0;background:#3a4a60;color:#fff}#msf button.go{background:#ffb03b;color:#1a1a1a}#msf .st{min-height:16px;opacity:.85;font-size:12px;margin-top:4px}#msf small{opacity:.7}
#msfb{position:absolute;left:12px;top:12px;z-index:16;pointer-events:auto;border:0;border-radius:9px;padding:8px 12px;font:700 13px system-ui;background:rgba(20,30,45,.8);color:#fff;cursor:pointer}`;
let ui=null,layout=null,hooks=null,busy=false;
async function pool(){const ids=new Set((SB.MTN_LEVELS||[]).map(l=>l.id));Object.keys(SB.levels||{}).forEach(k=>{if(SB.levels[k]&&SB.levels[k].hq)ids.add(k);});return[...ids].filter(i=>!/^alpine_test/.test(i)).sort();}
async function render(){
  const ids=await pool(),rows=ui.rows;rows.innerHTML="";
  layout.forEach((b,i)=>{const r=document.createElement("div");r.className="row";
    r.innerHTML='<select>'+ids.map(id=>'<option value="'+id+'"'+(id===b.src?" selected":"")+'>'+id+'</option>').join("")+'</select><input type="number" step="5" value="'+b.az+'" title="azimut (deg)"><input type="number" step="100" value="'+b.r0+'" title="distance au sommet (m)"><button title="retirer" style="padding:2px 6px;margin:0">x</button>';
    const [se,az,r0,x]=r.children;
    se.onchange=async()=>{b.src=se.value;b.ids=await sameRelief(b.src,ids.filter(id=>/_(easy|medium|hard)$/.test(id)||/^practice|^special/.test(id)||true));b.key=b.src;st("Carte "+b.src+" : pistes "+b.ids.join(", "));};
    az.onchange=()=>{b.az=+az.value;};r0.onchange=()=>{b.r0=+r0.value;};x.onclick=()=>{layout.splice(i,1);render();};rows.appendChild(r);});}
function st(t){ui.st.textContent=t;}
function mk(){
  const s=document.createElement("style");s.textContent=CSS;document.head.appendChild(s);
  const d=document.createElement("div");d.id="msf";d.innerHTML='<h3>Editer le massif</h3><small>Chaque ligne = un emplacement : carte, azimut (0 = sud, sens horaire), distance du depart au sommet en m. Les pistes d\'une meme carte suivent.</small><div class="hd"><span>Carte</span><span>Azimut</span><span>Distance</span><span></span></div><div class="rows"></div><div><button class="add">Ajouter un emplacement</button><button class="imp">Importer une carte (.zip)</button><button class="def">Valeurs d\'origine</button></div><div><button class="go">Regenerer le massif</button><button class="cl">Fermer</button></div><div class="st"></div><input type="file" accept=".zip" style="display:none">';
  (document.getElementById("mtn")||document.body).appendChild(d);
  ui={root:d,rows:d.querySelector(".rows"),st:d.querySelector(".st"),file:d.querySelector("input")};
  d.querySelector(".cl").onclick=()=>panel(false);
  d.querySelector(".add").onclick=async()=>{const ids=await pool();layout.push({key:"carte"+layout.length,src:ids[0],ids:[ids[0]],az:0,r0:3000});render();};
  d.querySelector(".def").onclick=()=>{layout=defaults();save(null);render();st("Emplacements d'origine restaures (cliquez sur Regenerer).");};
  d.querySelector(".imp").onclick=()=>ui.file.click();
  ui.file.onchange=async()=>{const f=ui.file.files[0];if(!f)return;try{st("Import...");const L=await SB.io.importZip(await f.arrayBuffer());SB.levels[L.id]=L;
      if(!(SB.MTN_LEVELS||[]).some(l=>l.id===L.id))(SB.MTN_LEVELS=SB.MTN_LEVELS||[]).push({id:L.id,name:L.name||L.id,kind:"custom",len:0,path:[]});
      st("Carte importee : "+(L.name||L.id)+" (disponible dans les listes ; elle n'est pas conservee apres rechargement)");render();}catch(e){st("Echec : "+e.message);}ui.file.value="";};
  d.querySelector(".go").onclick=async()=>{if(busy)return;busy=true;try{const t0=performance.now(),r=await build(layout,st);save(layout);hooks.apply(r.m,r.d);st("Massif regenere en "+((performance.now()-t0)/1000).toFixed(1)+" s");}catch(e){st("Echec : "+e.message);console.error(e);}busy=false;};
  const b=document.createElement("button");b.id="msfb";b.textContent="Editer le massif";b.onclick=()=>panel(!ui.root.classList.contains("on"));(document.getElementById("mtn")||document.body).appendChild(b);ui.btn=b;
}
function panel(on){if(!ui)return;if(on){layout=layout||saved()||defaults();render();}ui.root.classList.toggle("on",!!on);}
/* installe le panneau ; hooks.apply(m,d) remplace le massif affiche. Au demarrage, un agencement memorise est reconstruit en arriere-plan. */
function init(h){hooks=h;mk();layout=saved()||defaults();
  const sv=saved();if(sv)setTimeout(async()=>{try{const r=await build(sv);hooks.apply(r.m,r.d);}catch(e){console.warn("massif memorise : ",e);}},1500);}
function show(v){if(ui)ui.btn.style.display=v?"block":"none";if(!v&&ui)ui.root.classList.remove("on");}
SB.massif={build,defaults,init,panel,show};
})();
