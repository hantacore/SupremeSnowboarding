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
const SLOPE0=0.78,SLOPE_V=0.2,SLOPE_P=900;   /* v246 : pente moyenne 1,0 (45 deg), variant de 0,75 a 1,25 (37 a 51 deg) sur ~5,6 km */
/* bruit de gradient (Perlin) avec derivees : ND = [valeur (~ -1..1), d/dx, d/dz] ; pas de motif de grille visible comme avec le bruit de valeur */
function nd(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fz*fz*fz*(fz*(fz*6-15)+10),du=30*fx*fx*(fx-1)*(fx-1),dv=30*fz*fz*(fz-1)*(fz-1),
  ta=hash(ix,iz)*6.2832,tb=hash(ix+1,iz)*6.2832,tc=hash(ix,iz+1)*6.2832,td=hash(ix+1,iz+1)*6.2832,
  ax=Math.cos(ta),ay=Math.sin(ta),bx=Math.cos(tb),by=Math.sin(tb),cx=Math.cos(tc),cy=Math.sin(tc),dx=Math.cos(td),dy=Math.sin(td),
  va=ax*fx+ay*fz,vb=bx*(fx-1)+by*fz,vc=cx*fx+cy*(fz-1),vd=dx*(fx-1)+dy*(fz-1),k4=va-vb-vc+vd;
  ND[0]=(va+u*(vb-va)+v*(vc-va)+u*v*k4)*1.4;
  ND[1]=(ax+u*(bx-ax)+v*(cx-ax)+u*v*(ax-bx-cx+dx)+du*(vb-va+v*k4))*1.4;
  ND[2]=(ay+u*(by-ay)+v*(cy-ay)+u*v*(ay-by-cy+dy)+dv*(vc-va+u*k4))*1.4;}
const ND=[0,0,0],MWL=300,MAMP=170,MG=0.42,MOCT=5,MK=0.9,GFLOOR=0,VW0=20,VW1=300,CW=6,CD=3.2,ROLL1=110,ROLL2=50,ROLL3=24,R1A=13,R2A=5,R3A=0.9,JA=2.6,TL=86,TA=3.6;
/* montagnes erodees : fbm a cretes (1-|2n-1|) dont chaque octave est amortie par le gradient cumule (les pentes fortes restent lisses, les creux se ramifient en vallees) */
function mtn(x,z){let px=x/MWL+3.7,pz=z/(MWL*1.7)+9.2,t=0,b=1,dx=0,dz=0;
  for(let i=0;i<MOCT;i++){nd(px,pz);const s=Math.max(-1,Math.min(1,ND[0])),r0=1-Math.abs(s),r=r0*(1.2-0.2*r0);dx+=ND[1]*b;dz+=ND[2]*b;t+=b*r/(1+MK*(dx*dx+dz*dz));b*=MG;
    const qx=px*CA*0.6+px*0.4-pz*SA*0.5,qz=px*SA*0.5+pz*CA*0.6+pz*0.4;px=qx*2.03+17.3;pz=qz*2.03+5.1;}
  return t;}
/* v255 : sommets (buttes rocheuses) poses sur la pente, a contourner : 0 a 2 par maille de 170 m, 28-73 m de haut, 65-130 m de rayon, flancs irreguliers */
const PG=170;
function peaks(x,z){let t=0;const i0=Math.floor(x/PG),j0=Math.floor(z/PG);
  for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){if(hash(i*5+1,j*3+2)>0.62)continue;
    const px=(i+0.15+0.7*hash(i*7+3,j*11+5))*PG,pz=(j+0.15+0.7*hash(i*13+7,j*5+1))*PG,H=28+45*hash(i*17+2,j*19+9),r=65+65*hash(i*23+4,j*29+6),
      d=Math.hypot((x-px)*1.0,(z-pz)*0.8)/r;if(d>=1)continue;const u=1-d;
    t+=H*Math.pow(u,1.6)*(0.88+0.24*vn(x/30+i,z/30+j));}
  return t;}
function relief(x,z){
  /* v252 : ressenti des pistes Alpine (mesure : pente mediane 13 deg, p95 25-31 deg, ~620 m de denivele sur 2,8 km, vallees larges aux parois raides). Vallee sinueuse (O.xc) de pente moderee, parois montagneuses de part et d'autre, rouleaux lisses a l'echelle du surfeur et quelques crevasses (tranchees douces) a traverser. */
  const zz=z-O.Z0,dc=Math.abs(x-O.xc(z)),start=sm(0,200,zz);
  /* v257 : zones qui se succedent le long de la descente (variete) : Zc = goulet (parois qui se resserrent et montent), Zt = barres rocheuses (ressauts en travers de la pente), Zr = intensite des rouleaux (doux -> houleux) */
  const Zc=sm(0.52,0.72,vn(zz/800+4.1,11.7)),Zt=sm(0.56,0.72,vn(zz/650+8.8,2.2)),Zr=0.4+1.6*vn(zz/520+1.3,5.5);
  const g=GFLOOR+(1-GFLOOR)*sm(VW0*(1-0.55*Zc),VW1*(1-0.65*Zc),dc);
  const M=MAMP*(1+0.5*Zc)*mtn(x,z)*g;
  const inside=1-sm(30,160,dc),ra=(0.35+0.65*inside)*Zr;
  nd(x/ROLL1+5.5,z/(ROLL1*1.4)+1.7);const r1=ND[0]*R1A*ra;
  nd(x/ROLL2+2.2,z/(ROLL2*1.3)+8.8);const r2=ND[0]*R2A*ra;
  nd(x/150+1.7,zz/230+9.9);const uT=(zz+55*ND[0]+(x-O.xc(z))*0.12)/TL,frT=uT-Math.floor(uT),ter=-TA*Zt*(sm(0.9,1.0,frT)-frT)*sm(200,500,zz);
  nd(x/ROLL3+7.7,z/ROLL3+3.3);const r3=ND[0]*R3A;
  /* crevasses : lignes ou un champ de bruit s'annule, profil en cloche (largeur ~10 m, profondeur 1,5-4 m), presentes par zones */
  nd(x/260+11.1,z/200+4.4);const cv=ND[0],cg=ND[1]/260,cz=ND[2]/200,cgm=Math.hypot(cg,cz)+1e-6,dist=Math.abs(cv)/cgm;
  nd(x/500+31.7,z/380+2.9);const pres=sm(0.05,0.35,ND[0]),w=CW*(0.7+0.6*vn(x/90+3,z/90+9)),q=dist/w;
  const crev=-CD*pres*(q<3?Math.exp(-q*q):0)*sm(120,500,zz);
  /* v254 : tremplins naturels = levres (montee douce, chute nette sur ~4 m) le long de lignes qui traversent la pente, par zones */
  nd(x/230+21.3,z/170+14.1);const jv=ND[0],jgx=ND[1]/230,jgz=ND[2]/170,jgm=Math.hypot(jgx,jgz)+1e-6,sd=jv/jgm*(jgz>0?1:-1);
  nd(x/420+3.3,z/330+19.7);const jp=sm(0.0,0.3,ND[0])*sm(0.35,0.8,Math.abs(jgz)/jgm)*sm(150,420,zz);
  const jmp=JA*jp*(sd<0?Math.exp(-(sd/16)*(sd/16)):Math.exp(-(sd/3.5)*(sd/3.5)));
  return (M+r1+r2+r3+crev+jmp+ter+peaks(x,z))*start;}
O.h=function(x,z){const zz=z-O.Z0;return -SLOPE0*zz+SLOPE_V*SLOPE_P*Math.cos(zz/SLOPE_P)+0.17*380*Math.cos(zz/380+1.3)+relief(x,z);};
const _e=0.6;
O.n=function(x,z,o){const hx=(O.h(x+_e,z)-O.h(x-_e,z))/(2*_e),hz=(O.h(x,z+_e)-O.h(x,z-_e))/(2*_e);return o.set(-hx,1,-hz).normalize();};
/* plaques de roche : masque par bruit (se superpose a la roche des pentes raides) ; meme valeur pour l'aspect du sol et la physique */
O.rock=function(x,z){const zz=z-O.Z0;if(zz<200)return 0;const dc=Math.abs(x-O.xc(z)),n=vn(x/70+51.3,z/90+17.7)*0.6+vn(x/23+3.3,z/29+8.1)*0.4;return sm(0.62,0.76,n)*sm(22,70,dc);};
/* ---------- qualite de neige : alternance previsible tous les 1500 m (graine sans effet) ---------- */
const SNP=1500,SNT=60,SNZ=[[0,0,0],[0.18,0,0.45],[0.38,0,1],[0.55,0,0],[0.68,0,0.7],[0.78,0.85,0],[0.92,1,0],[0.97,0,0]];   /* [debut (fraction de la periode), glace, poudreuse] : normale, poudreuse legere, profonde, normale, moyenne, dure, glace, normale */
O.snowZones=SNZ;O.snowPeriod=SNP;
O.snow=function(x,z){const zz=z-O.Z0;if(zz<250)return [0,0];const m=((zz%SNP)+SNP)%SNP;let ic=SNZ[0][1],pw=SNZ[0][2];
  for(let k=1;k<SNZ.length;k++){const b=SNZ[k][0]*SNP;if(m<b-SNT/2)break;const w=sm(b-SNT/2,b+SNT/2,m);ic+=(SNZ[k][1]-SNZ[k-1][1])*w;pw+=(SNZ[k][2]-SNZ[k-1][2])*w;}
  return [ic,pw];};
/* ---------- niveau ---------- */
function makePath(){const P=[],step=15,n=Math.round(300000/step);for(let i=0;i<n;i++){const z=O.Z0+10+i*step;P.push([+O.xc(z).toFixed(2),z]);}return P;}
function makeLevel(){
  const L={id:ID,name:"Procedural - descente infinie",proc:true,seed:O.seed,format:3,
    meta:{w:3,h:3,cell:4,hmin:-30000,hmax:1000,edge_walls:false,gsh:[0,0]},hq:new Uint16Array(9).fill(32768),
    objects:[],fences:[],checkpoints:[],rivals:[],aiTimes:[],lights:[],noGen:true,gates:false,rings:false,trace:false,
    start:[0,0],startYaw:0,path:[],
    light:{day:{amb:[0.38,0.52,0.62],ambI:1.0,sun:[1.0,0.93,0.82],sunI:5.5,dir:[0.3,0.8,0.5]},
      sunset:{amb:[0.25,0.25,0.35],ambI:1.0,sun:[1.0,0.6,0.35],sunI:4.5,dir:[0.5,0.6,0.55]},
      night:{amb:[0.12,0.16,0.28],ambI:1.0,sun:[0.45,0.55,0.9],sunI:1.6,dir:[0.3,0.75,0.4]},
      cloudy:{amb:[0.45,0.5,0.55],ambI:1.0,sun:[0.8,0.82,0.85],sunI:3.0,dir:[0.3,0.8,0.5]}}};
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
  const pos=new Float32Array(NV*3),nrm=new Float32Array(NV*3),col=new Float32Array(NV*3),rk=new Float32Array(NV),sn=new Float32Array(NV*2);
  for(let r=0;r<=n;r++)for(let c=0;c<=n;c++){const i=r*(n+1)+c,x=x0+c*cell,z=z0+r*cell,e=Math.min(1,cell*0.5);
    const h0=O.h(x,z),hx=(O.h(x+e,z)-h0)/e,hz=(O.h(x,z+e)-h0)/e,l=Math.hypot(hx,1,hz);
    pos[i*3]=x;pos[i*3+1]=h0;pos[i*3+2]=z;nrm[i*3]=-hx/l;nrm[i*3+1]=1/l;nrm[i*3+2]=-hz/l;
    const sl=Math.acos(Math.min(1,Math.max(0,nrm[i*3+1]))),t=sm(0.92,1.3,sl),j=hash(Math.floor(x/cell),Math.floor(z/cell))*0.05-0.025;
    rk[i]=Math.max(t,O.rock(x,z));col[i*3]=col[i*3+1]=col[i*3+2]=1+j;const q=O.snow(x,z);sn[i*2]=q[0];sn[i*2+1]=q[1];col[i*3]*=1-0.2*q[0]+0.02*q[1];col[i*3+1]*=1-0.09*q[0]+0.02*q[1];col[i*3+2]*=1+0.03*q[0]+0.03*q[1];}
  /* jupe : copie des sommets de bord, abaissee de 6 m (meme ordre que indexFor) */
  let q=nv;const E=[[],[],[],[]];for(let i=0;i<=n;i++){E[0].push(i);E[1].push(n*(n+1)+i);E[2].push(i*(n+1));E[3].push(i*(n+1)+n);}
  for(const e of E)for(const s of e){pos[q*3]=pos[s*3];pos[q*3+1]=pos[s*3+1]-6;pos[q*3+2]=pos[s*3+2];nrm[q*3]=nrm[s*3];nrm[q*3+1]=nrm[s*3+1];nrm[q*3+2]=nrm[s*3+2];col[q*3]=col[s*3];col[q*3+1]=col[s*3+1];col[q*3+2]=col[s*3+2];rk[q]=rk[s];sn[q*2]=sn[s*2];sn[q*2+1]=sn[s*2+1];q++;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(nrm,3));
  g.setAttribute("color",new THREE.BufferAttribute(col,3));g.setAttribute("aRock",new THREE.BufferAttribute(rk,1));g.setAttribute("aSn",new THREE.BufferAttribute(sn,2));g.setIndex(new THREE.BufferAttribute(indexFor(n),1));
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
/* ---------- decor : arbres, rochers, pitons, arches (generes par cellule de 32 m, a partir de la graine) ---------- */
const CS=32,DEC=new Map();let ED=null,decCls=null;
const TREES=[["Tree_Fir_1",.3],["Tree_Fir_2",.3],["Tree",.14],["Tree_Alpine02",.1],["Tree_Snow_P1",.05],["Tree_Snow_P2",.05]],
  ROCKS=[["Rock_1",1],["Rock_3",.9],["Rock_2",.8]],PITONS=[["Rock_Wall_2",1],["Rock_Wall_1",.7]],ARCHES=[["Arch_Rock",1],["Arch_Snow",.8],["Arch_Rock",.6]];
function rngOf(ci,cj,salt){let st=(Math.imul(ci,73856093)^Math.imul(cj,19349663)^Math.imul(SEED,83492791)^Math.imul(salt,2654435761))|0;
  return()=>{st=(st+0x6D2B79F5)|0;let t=Math.imul(st^(st>>>15),1|st);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function pickW(L,r){let t=0;for(const a of L)t+=a[1];let q=r*t;for(const a of L){q-=a[1];if(q<=0)return a[0];}return L[0][0];}
function archOf(b){const ra=rngOf(b,7,3);if(ra()>0.6)return null;const z=O.Z0+b*420+80+ra()*260,x=O.xc(z)+(ra()-0.5)*16,k=pickW(ARCHES,ra());
  return {k,x,z,s:k==="Arch_Rock_2"?1.1+ra()*0.6:0.7+ra()*0.3,yaw:Math.PI*Math.round(ra())};}
O.archOf=archOf;
const slopeAt=(x,z)=>{const h=O.h(x,z);return Math.hypot((O.h(x+1.5,z)-h)/1.5,(O.h(x,z+1.5)-h)/1.5);};
/* v257 : objets couches (troncs, barrieres) : poses a plat sur la pente (yaw + inclinaison suivant le gradient), sinon leur point bas s'enfoncait de plusieurs metres dans le terrain : invisibles mais avec collision */
const gradAt=(x,z)=>{const h=O.h(x,z);return[(O.h(x+1.5,z)-h)/1.5,(O.h(x,z+1.5)-h)/1.5];};
function layFlat(x,z,axis,j){const g=gradAt(x,z),n=Math.hypot(g[0],g[1]);
  if(n<0.04)return[j*6.283,null];
  if(axis==="z"){const yaw=Math.atan2(-g[1],g[0])+j*0.35,u=[Math.cos(yaw),-Math.sin(yaw)];return[yaw,[0,Math.atan(g[0]*u[0]+g[1]*u[1]),0]];}
  const yaw=Math.atan2(-g[0],-g[1])+j*0.35,t=[Math.sin(yaw),Math.cos(yaw)];return[yaw,[Math.atan(-(g[0]*t[0]+g[1]*t[1])),0,0]];}
function cellObjs(ci,cj){
  const R=rngOf(ci,cj,1),out=[],x0=ci*CS,z0=cj*CS,pts=[];
  if(z0+CS<O.Z0+60)return out;
  /* v255 : plus de zone d'exclusion le long de la ligne centrale (plus de piste) ; seul le depart reste degage (150 m) */
  const CF=(dc,z,a,b)=>{const zz=z-O.Z0;return zz>170?1:1-(1-sm(a,b,dc))*(1-sm(110,170,zz));};
  const near=(x,z,d)=>{for(const q of pts)if((q[0]-x)**2+(q[1]-z)**2<d*d)return true;return false;};
  /* arches : une bande de 420 m peut en contenir une, posee sur le couloir et ouverte dans le sens de la descente */
  const b0=Math.floor((z0-O.Z0)/420),b1=Math.floor((z0+CS-O.Z0)/420);
  for(let b=b0;b<=b1;b++){const A=archOf(b);if(!A)continue;
    if(A.z>=z0&&A.z<z0+CS&&A.x>=x0&&A.x<x0+CS){out.push([A.k,A.x,0,A.z,A.s,A.yaw,0,0,0]);pts.push([A.x,A.z]);}}
  /* demi-arches : arches enfoncees a moitie dans les parois (2 a 4 par bande de 420 m, cote vallee) */
  for(let k=0;k<2;k++){const x=x0+R()*CS,z=z0+R()*CS,u=R(),dc=Math.abs(x-O.xc(z));
    if(u<0.07&&dc>10&&dc<260&&slopeAt(x,z)>0.55&&!near(x,z,14)){const sc=0.3+R()*0.4;out.push([R()<0.6?"Arch_Rock":"Arch_Snow",x,0,z,sc*(R()<0.7?1:0.7),R()*6.283,-(0.3+R()*0.12)*12*sc,0,0]);pts.push([x,z]);}}
  /* arbres : bosquets denses, clairieres, grands vides et arbres isoles (trois echelles de bruit) */
  for(let k=0;k<12;k++){const x=x0+R()*CS,z=z0+R()*CS,u=R(),dc=Math.abs(x-O.xc(z));
    const f1=vn(x/55+31.7,z/55+4.4),f2=vn(x/180+5.9,z/180+13.3),f3=vn(x/560+1.1,z/560+60.2),
      thick=sm(0.5,0.63,f1*0.4+f2*0.6)*sm(0.22,0.5,f3),dens=CF(dc,z,11,46)*(0.03+0.97*thick);
    if(u>dens||near(x,z,2.6+2.2*(1-thick))||slopeAt(x,z)>1.35)continue;
    const kind=pickW(TREES,R()),s=(0.6+R()*R()*1.3)*(1.15-0.35*thick);out.push([kind,x,0,z,s,R()*6.283,0,0,0]);pts.push([x,z]);}
  /* zones de tempete : troncs debout, souches et troncs couches en travers de la pente */
  for(let k=0;k<5;k++){const x=x0+R()*CS,z=z0+R()*CS,u=R(),dc=Math.abs(x-O.xc(z)),storm=sm(0.58,0.7,vn(x/120+77,z/120+5.5));
    if(u>storm*0.65*CF(dc,z,8,28)||near(x,z,3.4)||slopeAt(x,z)>1.5)continue;const q=R();
    if(q<0.42){out.push(["Tree_Old",x,0,z,1.0+R()*0.9,R()*6.283,0,0,0]);}
    else if(q<0.6){out.push(["Tree_Stump_1",x,0,z,0.8+R()*0.7,R()*6.283,0,0,0]);}
    else{const kp=R()<0.3,sc=kp?0.8+R()*0.5:1.0+R()*1.2,lf=layFlat(x,z,kp?"x":"z",R()-0.5),yaw=lf[0];
      const o=[kp?"Kaatunut_Puu":"Log",x,0,z,sc,yaw,kp?0.05:0.12*sc,0,0];if(lf[1])o[9]=lf[1];if(!kp)o._log={len:4.6*sc,r:0.32*sc};out.push(o);}
    pts.push([x,z]);}
  /* rochers : champs de blocs separes par de grands vides */
  for(let k=0;k<5;k++){const x=x0+R()*CS,z=z0+R()*CS,u=R(),dc=Math.abs(x-O.xc(z)),fld=sm(0.56,0.7,vn(x/100+9.1,z/100+2.2));
    const dens=CF(dc,z,7,30)*(0.04+0.8*fld);if(u>dens||near(x,z,3.6))continue;
    const s=Math.exp(Math.log(0.8)+R()*R()*Math.log(1.5)*(0.6+fld));out.push([pickW(ROCKS,R()),x,0,z,s,R()*6.283,0,0,0]);pts.push([x,z]);}
  /* pitons rocheux : rares, plutot dans les champs de blocs */
  { const x=x0+R()*CS,z=z0+R()*CS,u=R(),dc=Math.abs(x-O.xc(z)),fld=sm(0.5,0.7,vn(x/100+9.1,z/100+2.2));
    if(u<(0.02+0.09*fld)*CF(dc,z,26,90)&&!near(x,z,9)){const pc=pickW(PITONS,R());out.push([pc,x,0,z,(pc==='Rock_Wall_2'?0.7+R()*0.6:0.9+R()*0.7),R()*6.283,0,0,pc==='Rock_Wall_2'?1.5:0.9,0,1]);pts.push([x,z]);} }
  /* barrieres a avalanche (rangees en travers de la pente) et panneaux d'avertissement */
  { const x=x0+R()*CS,z=z0+R()*CS,u=R(),sl=slopeAt(x,z);
    if(u<0.025*CF(Math.abs(x-O.xc(z)),z,20,60)&&sl>0.55&&sl<1.3&&!near(x,z,12)){const n=2+Math.floor(R()*3),lb=layFlat(x,z,"x",(R()-0.5)*0.5),cy=Math.cos(lb[0]),sy=-Math.sin(lb[0]);
      for(let i=0;i<n;i++){const d=(i-(n-1)/2)*9.2,bx=x+cy*d,bz=z+sy*d,o=["Avalanche_Barrier",bx,0,bz,1.0,lb[0],0,0,0];if(lb[1])o[9]=lb[1];out.push(o);}
      out.push(["Sign_Avalanche",x-(n/2)*9.2-2.5,0,z-4,1.0,(R()-0.5)*0.8,0,0,0]);pts.push([x,z]);} }
  /* station de recherche : tres rare, sur replat */
  { const x=x0+R()*CS,z=z0+R()*CS,u=R();
    if(u<0.004&&z-O.Z0>300&&slopeAt(x,z)<0.5&&!near(x,z,20))out.push(["Research_Station",x,0,z,1.0,R()*6.283,0,0,0]); }
  return out;}
let decQ=[];
function decTick(px,pz,maxAdd,maxDel){if(!ED)return;const RR=O.RD,ci0=Math.floor((px-RR)/CS),ci1=Math.floor((px+RR)/CS),cj0=Math.floor((pz-RR)/CS),cj1=Math.floor((pz+RR)/CS),want=[];
  for(let cj=cj0;cj<=cj1;cj++)for(let ci=ci0;ci<=ci1;ci++){const d=Math.hypot((ci+0.5)*CS-px,(cj+0.5)*CS-pz);if(d<RR&&!DEC.has(ci+","+cj))want.push([d,ci,cj]);}
  want.sort((a,b)=>a[0]-b[0]);let n=0;for(const w of want){if(n>=maxAdd)break;const list=cellObjs(w[1],w[2]),objs=[];
    for(const o of list){o._g=1;o._mg=o[10]===1;if(ED.add(o)){objs.push(o);if(o._log&&ED.circle){const L=o._log,sy=Math.sin(o[5]),cy=Math.cos(o[5]);o._pc=[];for(let d=0.3;d<L.len;d+=0.9){const e=d-L.len/2;o._pc.push(ED.circle(o[1]+sy*e,o[3]+cy*e,L.r,o[0]));}}}}DEC.set(w[1]+","+w[2],objs);n++;}
  let m=0;for(const [k,objs] of DEC){if(m>=maxDel)break;const p=k.split(","),d=Math.hypot((+p[0]+0.5)*CS-px,(+p[1]+0.5)*CS-pz);if(d>RR+CS*2.5){for(const o of objs){if(o._pc){o._pc.forEach(ED.uncircle);o._pc=null;}ED.remove(o);}DEC.delete(k);m++;}}}
function decClear(){if(ED)for(const objs of DEC.values())for(const o of objs){if(o._pc){o._pc.forEach(ED.uncircle);o._pc=null;}ED.remove(o);}DEC.clear();}
O.RD=440;O.cell=cellObjs;O.dbg=()=>{const a=[];for(const v of DEC.values())for(const o of v)a.push(o);return a;};
/* ---------- interface avec index.html ---------- */
let hud=null,x0=0,z0=0,best=0,lastZ=0;
function fmtM(m){return m>=1000?(m/1000).toFixed(2)+" km":Math.round(m)+" m";}
function mkHud(){if(hud)return;hud=document.createElement("div");hud.id="procHud";hud.style.cssText="position:fixed;top:66px;left:50%;transform:translateX(-50%);padding:6px 16px;border-radius:10px;background:rgba(10,20,34,.55);color:#fff;font:600 15px/1.3 system-ui,sans-serif;text-align:center;z-index:5;pointer-events:none;display:none;white-space:nowrap";document.body.appendChild(hud);}
/* qualite de neige dans le sol : attribut aSn = [glace, poudreuse] -> poids de texture (glace, poudreuse) du shader d'origine */
function patchMat(mat){if(!mat||mat._proc)return;mat._proc=1;const orig=mat.onBeforeCompile,key=mat.customProgramCacheKey;
  mat.onBeforeCompile=sh=>{orig&&orig(sh);
    sh.vertexShader=sh.vertexShader.replace("attribute float aRock;varying float vRock;","attribute float aRock;attribute vec2 aSn;varying vec2 vSn;varying float vRock;").replace("vRock=aRock;","vRock=aRock;vSn=aSn;");
    sh.fragmentShader=sh.fragmentShader.replace("varying float vRock;","varying vec2 vSn;varying float vRock;").replace("float wr=vRock,wi=0.0,ws=0.0,wp=0.0;","float wr=vRock,wi=vSn.x,ws=0.0,wp=vSn.y;");};
  mat.customProgramCacheKey=()=>(key?key.call(mat):"")+"S";}
O.onLevel=function(L,world,mat,terr,scene,camera,THREE,edobj){
  O.on=!!(L&&L.proc);mkHud();
  try{if(typeof snowSet==="function"){if(O.on){if(O._sn==null)O._sn=snowLvl;const k=localStorage.getItem("sb_snow");snowSet(3);if(k!=null)localStorage.setItem("sb_snow",k);}else if(O._sn!=null){snowSet(O._sn);O._sn=null;}}}catch(e){}
  const row=document.getElementById("dist")&&document.getElementById("dist").parentNode,mini=document.getElementById("mini");
  if(!O.on){clear();decClear();ED=null;ctx=null;if(hud)hud.style.display="none";if(row)row.style.display="";if(mini)mini.style.display="";return;}
  SEED=(L.seed|0)||1;ctx={world,mat,scene,camera,THREE};CK=new Map();DEC.clear();ED=edobj||null;patchMat(mat);
  if(terr&&terr.g)world.traverse(o=>{if(o.isMesh&&o.geometry===terr.g)o.visible=false;});   /* terrain factice (3x3) du chargeur d'origine : masque, on garde son materiau */
  if(row)row.style.display="none";if(mini)mini.style.display="none";
  x0=L.start[0];z0=L.start[1];best=0;
  ensure(x0,z0+20,9999);if(ED)decTick(x0,z0+20,60,0);   /* premiere couronne complete tout de suite (sinon le surfeur partirait dans le vide) */
  hud.style.display="block";O.hud(x0,z0);};
O.hud=function(x,z){if(!hud||!O.on)return;const d=Math.max(0,z-z0);if(d>best)best=d;
  hud.textContent=fmtM(d)+"   |   "+(window.SB&&SB.t?SB.t("Record"):"Record")+" "+fmtM(best)+"   |   seed "+O.seed;};
let acc=0;
O.tick=function(px,pz,fog){if(!O.on||!ctx)return;ensure(px,pz,2);decTick(px,pz,2,3);if(((acc=(acc+1)%6))===0)O.hud(px,pz);
  if(fog&&fog.near!==undefined){fog.near=O.R*0.2;fog.far=O.R*0.8;}};
})();
