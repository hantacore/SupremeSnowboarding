/* sbproc.js : mode "procedural" (v245). Piste de descente quasi infinie generee a partir d'une graine (seed) : le relief est une FONCTION
   analytique h(x,z) (la physique l'interroge directement, rien a charger) et le sol visible est decoupe en tuiles (chunks de 64 m) creees devant le
   joueur et liberees derriere lui, avec 3 niveaux de detail (2 m / 4 m / 8 m) et des jupes pour boucher les fractures entre niveaux.
   Rien n'est modifie pour les niveaux d'origine : index.html ne consulte SB.proc que si le niveau charge a le drapeau `proc`.
   Graine : ?seed=1234 dans l'URL (sinon la derniere utilisee, sinon aleatoire) ; SB.proc.setSeed(n) la change et recharge le niveau.
   Le niveau est enregistre sous l'id n_procedural (liste des niveaux, entree « Procedural »). */
(function(){
const SB=window.SB=window.SB||{levels:{}},O=SB.proc={on:false,seed:1,X0:50000,Z0:1000,R:640,CH:64};
const ID="n_procedural";
/* ---------- graine et bruit ---------- */
let SEED=1;
function hash(ix,iz){let h=(Math.imul(ix,374761393)+Math.imul(iz,668265263)+SEED)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
function vn(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fz*fz*fz*(fz*(fz*6-15)+10),
  a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
const CA=0.8,SA=0.6;   /* rotation entre octaves (casse l'alignement sur les axes) */
const sm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);};
/* ---------- couloir de descente (trace de reference de la piste) ---------- */
O.xc=function(z){const q=z-O.Z0;return O.X0+55*Math.sin(q/260)+30*Math.sin(q/97+1.3)+18*Math.sin(q/41+SEED*0.01);};
/* ---------- relief ---------- */
const SLOPE0=0.5,SLOPE_V=0.15,SLOPE_P=900;   /* pente moyenne 0,5 (27 deg), variant de 0,35 a 0,65 sur ~5,6 km */
function relief(x,z){
  const zz=z-O.Z0,dc=Math.abs(x-O.xc(z)),k=sm(8,75,dc),lo=0.55+0.45*k,hi=0.4+0.6*k,start=sm(0,160,zz);
  /* deformation de domaine : crees des formes moins regulieres */
  const wx=x+9*(vn(x*0.011+7.3,z*0.011)-0.5)*2,wz=z+9*(vn(x*0.011,z*0.011+3.1)-0.5)*2;
  let h=lo*14*(vn(wx/170,wz/170)-0.5)*2;
  { const a=wx*CA-wz*SA,b=wx*SA+wz*CA;
    h+=lo*9*(vn(a/75+11.7,b/75)-0.5)*2;
    const a2=a*CA-b*SA,b2=a*SA+b*CA;
    h+=hi*4.5*(vn(a2/34+3.3,b2/34+9.1)-0.5)*2;
    const a3=a2*CA-b2*SA,b3=a2*SA+b2*CA;
    h+=hi*1.1*(vn(a3/16+5.5,b3/16+1.7)-0.5)*2;
    h+=hi*0.3*(vn(a/8+2.2,b/8+8.8)-0.5)*2;
    /* cretes vives (hors couloir) : rochers et barres */
    const r=1-Math.abs(vn(a/120+20.1,b/120+6.6)*2-1);h+=k*k*12*r*r; }
  /* cuvette autour du couloir : murs lateraux doux pour guider la descente */
  const w=Math.max(0,dc-28);h+=Math.min(35,0.0011*w*w);
  return h*start;}
O.h=function(x,z){const zz=z-O.Z0;return -SLOPE0*zz+SLOPE_V*SLOPE_P*Math.cos(zz/SLOPE_P)+relief(x,z);};
const _e=0.6;
O.n=function(x,z,o){const hx=(O.h(x+_e,z)-O.h(x-_e,z))/(2*_e),hz=(O.h(x,z+_e)-O.h(x,z-_e))/(2*_e);return o.set(-hx,1,-hz).normalize();};
/* ---------- niveau ---------- */
function makePath(){const P=[],step=15,n=Math.round(300000/step);for(let i=0;i<n;i++){const z=O.Z0+10+i*step;P.push([+O.xc(z).toFixed(2),z]);}return P;}
function makeLevel(){
  const L={id:ID,name:"Procedural - descente infinie",proc:true,seed:O.seed,format:3,
    meta:{w:3,h:3,cell:4,hmin:-30000,hmax:1000,edge_walls:false,gsh:[0,0]},hq:new Uint16Array(9).fill(32768),
    objects:[],fences:[],checkpoints:[],rivals:[],aiTimes:[],lights:[],noGen:true,gates:false,rings:false,trace:false,
    start:[0,0],startYaw:0,path:[],
    light:{day:{amb:[0.38,0.52,0.62],ambI:1.0,sun:[1.0,0.93,0.82],sunI:5.5,dir:[0.5,0.8,-0.25]},
      sunset:{amb:[0.25,0.25,0.35],ambI:1.0,sun:[1.0,0.6,0.35],sunI:4.5,dir:[0.6,0.45,-0.3]},
      night:{amb:[0.12,0.16,0.28],ambI:1.0,sun:[0.45,0.55,0.9],sunI:1.6,dir:[0.4,0.7,-0.3]},
      cloudy:{amb:[0.45,0.5,0.55],ambI:1.0,sun:[0.8,0.82,0.85],sunI:3.0,dir:[0.5,0.8,-0.25]}}};
  L.path=makePath();L.start=[L.path[0][0],L.path[0][1]];return L;}
function register(){SEED=(O.seed|0)||1;SB.levels[ID]=makeLevel();}
(function init(){let s=NaN;try{const q=/[?&]seed=(-?\d+)/.exec(location.search);if(q)s=+q[1];else s=parseInt(localStorage.getItem("sb_procseed"));}catch(e){}
  if(!isFinite(s))s=Math.floor(Math.random()*1e6)+1;O.seed=s;try{localStorage.setItem("sb_procseed",String(s));}catch(e){}register();
  (SB.NORM_LEVELS=SB.NORM_LEVELS||[]).push([ID,"Procedural - descente infinie"]);})();
O.setSeed=function(s){s=Math.max(1,Math.floor(+s)||1);O.seed=s;try{localStorage.setItem("sb_procseed",String(s));}catch(e){}register();
  if(O.on){const e=document.getElementById("lvl");if(e){e.value=ID;e.dispatchEvent(new Event("change"));}}return s;};
/* ---------- tuiles de sol ---------- */
const LODS=[{cell:2,r:200},{cell:4,r:420},{cell:8,r:1e9}];
const IDX={};   /* indices partages par taille de grille */
function indexFor(n){if(IDX[n])return IDX[n];const nv=(n+1)*(n+1),idx=[];
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){const a=r*(n+1)+c,b=a+1,d=a+n+1,e=d+1;idx.push(a,d,b,b,d,e);}
  const sk=i=>nv+i;let q=0;const edge=[];   /* jupe : 4 bords, un sommet duplique abaisse par sommet de bord */
  const E=[[],[],[],[]];for(let i=0;i<=n;i++){E[0].push(i);E[1].push(n*(n+1)+i);E[2].push(i*(n+1));E[3].push(i*(n+1)+n);}
  for(const e of E){for(let i=0;i<n;i++){const a=e[i],b=e[i+1],sa=sk(q+i),sb=sk(q+i+1);idx.push(a,b,sb,a,sb,sa,a,sb,b,a,sa,sb);}q+=n+1;}
  return IDX[n]=new Uint32Array(idx);}
const _o={x:0,y:1,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c;return this;},normalize(){const l=Math.hypot(this.x,this.y,this.z)||1;this.x/=l;this.y/=l;this.z/=l;return this;}};
let T=null,CK=new Map(),ctx=null;
function buildChunk(ci,cj,lod){
  const THREE=ctx.THREE,CH=O.CH,cell=LODS[lod].cell,n=CH/cell,nv=(n+1)*(n+1),ns=4*(n+1),NV=nv+ns,x0=ci*CH,z0=cj*CH;
  const pos=new Float32Array(NV*3),nrm=new Float32Array(NV*3),col=new Float32Array(NV*3),rk=new Float32Array(NV);
  for(let r=0;r<=n;r++)for(let c=0;c<=n;c++){const i=r*(n+1)+c,x=x0+c*cell,z=z0+r*cell,e=Math.min(1,cell*0.5);
    const hx=(O.h(x+e,z)-O.h(x-e,z))/(2*e),hz=(O.h(x,z+e)-O.h(x,z-e))/(2*e),l=Math.hypot(hx,1,hz);
    pos[i*3]=x;pos[i*3+1]=O.h(x,z);pos[i*3+2]=z;nrm[i*3]=-hx/l;nrm[i*3+1]=1/l;nrm[i*3+2]=-hz/l;
    const sl=Math.acos(Math.min(1,Math.max(0,nrm[i*3+1]))),t=sm(0.78,1.12,sl),j=hash(Math.floor(x/cell),Math.floor(z/cell))*0.05-0.025;
    rk[i]=t;col[i*3]=col[i*3+1]=col[i*3+2]=1+j;}
  /* jupe : copie des sommets de bord, abaissee de 6 m (meme ordre que indexFor) */
  let q=nv;const E=[[],[],[],[]];for(let i=0;i<=n;i++){E[0].push(i);E[1].push(n*(n+1)+i);E[2].push(i*(n+1));E[3].push(i*(n+1)+n);}
  for(const e of E)for(const s of e){pos[q*3]=pos[s*3];pos[q*3+1]=pos[s*3+1]-6;pos[q*3+2]=pos[s*3+2];nrm[q*3]=nrm[s*3];nrm[q*3+1]=nrm[s*3+1];nrm[q*3+2]=nrm[s*3+2];col[q*3]=col[s*3];col[q*3+1]=col[s*3+1];col[q*3+2]=col[s*3+2];rk[q]=rk[s];q++;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(nrm,3));
  g.setAttribute("color",new THREE.BufferAttribute(col,3));g.setAttribute("aRock",new THREE.BufferAttribute(rk,1));g.setIndex(new THREE.BufferAttribute(indexFor(n),1));
  g.computeBoundingSphere();g.computeBoundingBox();
  return g;}
function lodOf(d){return d<LODS[0].r?0:d<LODS[1].r?1:2;}
function drop(k){const c=CK.get(k);if(!c)return;if(c.m.parent)c.m.parent.remove(c.m);c.m.geometry.dispose();CK.delete(k);}
function clear(){for(const k of [...CK.keys()])drop(k);}
function mk(ci,cj,lod){const k=ci+","+cj,old=CK.get(k);if(old){if(old.lod===lod)return;drop(k);}
  const m=new ctx.THREE.Mesh(buildChunk(ci,cj,lod),ctx.mat);m.frustumCulled=true;ctx.world.add(m);CK.set(k,{m,lod,ci,cj});}
/* tuiles a creer / changer / liberer autour du joueur ; budget : `max` constructions par appel */
function ensure(px,pz,max){const CH=O.CH,R=O.R,ci0=Math.floor((px-R)/CH),ci1=Math.floor((px+R)/CH),cj0=Math.floor((pz-R)/CH),cj1=Math.floor((pz+R)/CH),want=[];
  for(let cj=cj0;cj<=cj1;cj++)for(let ci=ci0;ci<=ci1;ci++){const d=Math.hypot((ci+0.5)*CH-px,(cj+0.5)*CH-pz);if(d>R)continue;
    const lod=lodOf(d),c=CK.get(ci+","+cj);if(!c||c.lod!==lod)want.push([d,ci,cj,lod]);}
  want.sort((a,b)=>a[0]-b[0]);let n=0;for(const w of want){if(n>=max)break;mk(w[1],w[2],w[3]);n++;}
  for(const [k,c] of CK){const d=Math.hypot((c.ci+0.5)*CH-px,(c.cj+0.5)*CH-pz);if(d>R+CH*1.5)drop(k);}
  return want.length-n;}
/* ---------- interface avec index.html ---------- */
let hud=null,x0=0,z0=0,best=0,lastZ=0;
function fmtM(m){return m>=1000?(m/1000).toFixed(2)+" km":Math.round(m)+" m";}
function mkHud(){if(hud)return;hud=document.createElement("div");hud.id="procHud";hud.style.cssText="position:fixed;top:66px;left:50%;transform:translateX(-50%);padding:6px 16px;border-radius:10px;background:rgba(10,20,34,.55);color:#fff;font:600 15px/1.3 system-ui,sans-serif;text-align:center;z-index:5;pointer-events:none;display:none;white-space:nowrap";document.body.appendChild(hud);}
O.onLevel=function(L,world,mat,terr,scene,camera,THREE){
  O.on=!!(L&&L.proc);mkHud();
  const row=document.getElementById("dist")&&document.getElementById("dist").parentNode,mini=document.getElementById("mini");
  if(!O.on){clear();ctx=null;if(hud)hud.style.display="none";if(row)row.style.display="";if(mini)mini.style.display="";return;}
  SEED=(L.seed|0)||1;ctx={world,mat,scene,camera,THREE};CK=new Map();
  if(terr&&terr.g)world.traverse(o=>{if(o.isMesh&&o.geometry===terr.g)o.visible=false;});   /* terrain factice (3x3) du chargeur d'origine : masque, on garde son materiau */
  if(row)row.style.display="none";if(mini)mini.style.display="none";
  x0=L.start[0];z0=L.start[1];best=0;
  ensure(x0,z0+20,9999);   /* premiere couronne complete tout de suite (sinon le surfeur partirait dans le vide) */
  hud.style.display="block";O.hud(x0,z0);};
O.hud=function(x,z){if(!hud||!O.on)return;const d=Math.max(0,z-z0);if(d>best)best=d;
  hud.textContent=fmtM(d)+"   |   "+(window.SB&&SB.t?SB.t("Record"):"Record")+" "+fmtM(best)+"   |   seed "+O.seed;};
let acc=0;
O.tick=function(px,pz,fog){if(!O.on||!ctx)return;ensure(px,pz,2);if(((acc=(acc+1)%6))===0)O.hud(px,pz);
  if(fog&&fog.near!==undefined){fog.near=O.R*0.3;fog.far=O.R*1.0;}};
})();
