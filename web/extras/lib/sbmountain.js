/* Menu "massif" : une montagne 3D (un simple cone pour l'instant) sur laquelle on tourne a 360 degres et ou l'on choisit un depart.
   Donnees des niveaux : extras/lib/mountain_data.js (tools/build_mountain.py). Relief : cone procedural, ou image optionnelle mountain/heightmap.png
   (niveaux de gris, blanc = sommet, carre, centre = centre du massif ; si elle est absente ou illisible on garde le cone).
   API : SB.mountain.init({renderer,onPick(id),best(id),fmt(t)}) ; open() ; close() ; .on ; frame(dt) appelee a chaque image tant que .on. */
(function(){
"use strict";
const SB=window.SB=window.SB||{levels:{}},T=window.THREE;
if(!T)return;
const R=100,RAD=Math.PI/180;let HT=60;
/* emplacement de chaque depart : angle (deg, 0 = +z, sens horaire vu du dessus), rayon de depart/arrivee en fraction du rayon du massif, couleur du balisage */
const PLACE={
  alpine_easy:{a:20,r0:.16,r1:.66,c:0x2fc45a},alpine_medium:{a:62,r0:.16,r1:.68,c:0x3a8dff},alpine_hard:{a:104,r0:.15,r1:.70,c:0xe23b3b},
  forest_easy:{a:162,r0:.30,r1:.78,c:0x2fc45a},forest_medium:{a:188,r0:.30,r1:.80,c:0x3a8dff},forest_hard:{a:214,r0:.30,r1:.82,c:0xe23b3b},
  village_easy:{a:268,r0:.46,r1:.90,c:0x2fc45a},village_medium:{a:293,r0:.46,r1:.92,c:0x3a8dff},village_hard:{a:318,r0:.46,r1:.92,c:0xe23b3b},
  special_easy:{a:350,r0:.20,r1:.86,c:0xb25cff},practice:{a:0,r0:.58,r1:.84,c:0x20c9c0},
  alpine_pipe:{a:124,r0:.54,c:0xffa733},alpine_ramp:{a:138,r0:.48,c:0xffd23a},forest_pipe:{a:230,r0:.56,c:0xffa733},forest_ramp:{a:242,r0:.50,c:0xffd23a},
  village_pipe:{a:246,r0:.70,c:0xffa733},village_ramp:{a:256,r0:.62,c:0xffd23a}
};
const DIFF={easy:"Facile",medium:"Moyen",hard:"Difficile"};
let ctx=null,scene,cam,terrain,hmGrid=null,marks=[],labels=[],ui=null,sel=-1,hov=-1;
const st={vaz:0,az:20,el:26,dist:250,taz:null,idle:0,drag:null,moved:0,pin:null};

/* ---- relief ---- */
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
const vnoise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),fx=x-i,fy=z-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return hash(i,j)*(1-u)*(1-v)+hash(i+1,j)*u*(1-v)+hash(i,j+1)*(1-u)*v+hash(i+1,j+1)*u*v;};
const fbm=(x,z)=>{let a=.5,f=1,s=0;for(let o=0;o<4;o++){s+=a*vnoise(x*f,z*f);f*=2.03;a*=.5;}return s;};
function hCone(x,z){const r=Math.hypot(x,z)/R;if(r>=1.2)return 0;
  const base=HT*Math.pow(Math.max(0,1-r/1.0),1.12),rug=(fbm(x*.045+7,z*.045+3)-.45)*HT*.34*Math.min(1,r*3.2)*Math.min(1,(1.1-r)*3);
  return Math.max(0,base+rug*Math.min(1,base/14));}
function hMap(x,z){const u=(x/R+1.2)/2.4,v=(z/R+1.2)/2.4;if(u<0||v<0||u>1||v>1)return 0;
  const g=hmGrid,fx=u*(g.w-1),fy=v*(g.h-1),i=Math.min(g.w-2,Math.floor(fx)),j=Math.min(g.h-2,Math.floor(fy)),a=fx-i,b=fy-j,d=g.d;
  return HT*((d[j*g.w+i]*(1-a)+d[j*g.w+i+1]*a)*(1-b)+(d[(j+1)*g.w+i]*(1-a)+d[(j+1)*g.w+i+1]*a)*b);}
/* avec une heightmap : forme de cone (KC) + arêtes de l'image (1-KC) */
const KC=0.42,coneS=(x,z)=>HT*Math.pow(Math.max(0,1-Math.hypot(x,z)/(R*1.05)),1.2);
/* massif fusionne (tools/build_massif.py -> lib/massif_data.js) : les vraies heightmaps des niveaux posees autour d'un sommet ; 1 unite = 80 m, relief x1,5 */
let MS=null;const KM=R/8000;
function massifInit(){const m=SB.MASSIF;if(!m||!m.b64)return;try{const b=atob(m.b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);MS={m,d:new Uint16Array(u.buffer),vs:KM*1.5};HT=m.hmax*MS.vs;}catch(e){MS=null;}}
/* niveaux affiches : ceux de mountain_data.js (noms) + cartes importees ; avec un massif, seulement ceux qui y sont poses */
const KCOL={custom:0x20c9c0};
/* deux montagnes : 0 = niveaux d'origine (levels/), 1 = niveaux convertis au format normalise (extras/levels_n/, ids n_<id>) */
let SET=0;const rid=id=>SET?"n_"+id:id,hasN=id=>(SB.NORM_LEVELS||[]).some(q=>q[0]==="n_"+id);
function LV(){const a=SB.MTN_LEVELS||[],F=l=>l.filter(q=>!SET||hasN(q.id));if(!MS)return F(a);const ex=MS.m.levels.filter(l=>!a.some(q=>q.id===l.id)).map(l=>({id:l.id,name:l.name||l.id,kind:"custom",len:l.len||0,path:[]}));
  return F(a.concat(ex).filter(l=>MS.m.levels.some(q=>q.id===l.id)));}
const placeOf=id=>PLACE[id]||(PLACE[id]={a:0,r0:0,c:0x20c9c0});
function hMassif(x,z){const m=MS.m,n=m.n,fx=Math.min(n-1.001,Math.max(0,(x/KM+m.ext)/m.cell-.5)),fy=Math.min(n-1.001,Math.max(0,(z/KM+m.ext)/m.cell-.5)),i=Math.floor(fx),j=Math.floor(fy),a=fx-i,b=fy-j,d=MS.d,
  v=(d[j*n+i]*(1-a)+d[j*n+i+1]*a)*(1-b)+(d[(j+1)*n+i]*(1-a)+d[(j+1)*n+i+1]*a)*b;return (m.hmin+v*(m.hmax-m.hmin)/65535)*MS.vs;}
const H=(x,z)=>MS?hMassif(x,z):hmGrid?KC*coneS(x,z)+(1-KC)*hMap(x,z):hCone(x,z);
const surf=(a,r)=>{const x=Math.sin(a*RAD)*r*R,z=Math.cos(a*RAD)*r*R;return new T.Vector3(x,H(x,z),z);};

/* traces des pistes sur le massif : points (x,z) + hauteur lissee ; le relief est creuse/aplani le long de la trace (couloir) et autour des departs sans trace */
let LP=[];
function levelPaths(){LP=[];
  if(MS){for(const L of LV()){const P=placeOf(L.id),ml=MS.m.levels.find(q=>q.id===L.id);if(!P||!ml)continue;
      const pts=ml.path.map(p=>{const x=p[0]*KM,z=p[2]*KM;return {x,z,y:H(x,z)};});LP.push({id:L.id,pts,flat:pts.length<2});}
    return;}
  for(const L of LV()){const P=PLACE[L.id];if(!P)continue;const pts=[];
    if(L.path&&L.path.length&&P.r1!=null){
      /* descente : on suit la ligne de plus grande pente (les vallees), avec le caractere llate­ral de la vraie piste */
      let x=Math.sin(P.a*RAD)*P.r0*R,z=Math.cos(P.a*RAD)*P.r0*R,dx=x,dz=z,l0=Math.hypot(dx,dz)||1;dx/=l0;dz/=l0;
      const Lmax=(P.r1-P.r0)*R*1.35,step=1.6,n=Math.ceil(Lmax/step),base=[];
      for(let k=0;k<=n;k++){base.push({x,z});
        const gx=(H(x-3,z)-H(x+3,z)),gz=(H(x,z-3)-H(x,z+3)),gl=Math.hypot(gx,gz),rl=Math.hypot(x,z)||1;
        let nx=gl>0.05?gx/gl:x/rl,nz=gl>0.05?gz/gl:z/rl;nx=nx*.75+x/rl*.35;nz=nz*.75+z/rl*.35;const nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;
        dx=dx*.82+nx*.18;dz=dz*.82+nz*.18;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;x+=dx*step;z+=dz*step;if(Math.hypot(x,z)>R*1.0)break;}
      for(let k=0;k<base.length;k++){const t=k/Math.max(1,base.length-1),f=t*(L.path.length-1),i=Math.min(L.path.length-2,Math.floor(f)),u=f-i,lat=(L.path[i][1]*(1-u)+L.path[i+1][1]*u)*Lmax*.5,
          q=base[Math.min(base.length-1,k+1)],o=base[Math.max(0,k-1)];let tx=q.x-o.x,tz=q.z-o.z;const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
        pts.push({x:base[k].x-tz*lat,z:base[k].z+tx*lat,y:0});}
    }else{const x=Math.sin(P.a*RAD)*P.r0*R,z=Math.cos(P.a*RAD)*P.r0*R;pts.push({x,z,y:0});}
    for(const p of pts){let a=0,c=0;for(let q=0;q<9;q++){const ang=q/9*6.283;a+=H(p.x+Math.cos(ang)*3,p.z+Math.sin(ang)*3);c++;}p.y=(a+H(p.x,p.z))/(c+1);}
    const y0=pts.map(p=>p.y);for(let i=0;i<pts.length;i++){let a=0,c=0;for(let q=-4;q<=4;q++){const j=Math.min(pts.length-1,Math.max(0,i+q));a+=y0[j];c++;}pts[i].y=a/c;}
    LP.push({id:L.id,pts,flat:pts.length===1});}}
function carve(x,z,h){let best=h,bw=0;
  for(const L of LP){const pts=L.pts;
    if(L.flat){const d=Math.hypot(x-pts[0].x,z-pts[0].z);if(d<9){const w=d<4?1:1-(d-4)/5;if(w>bw){bw=w;best=h+(pts[0].y-h)*w;}}continue;}
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);
      if(d<8){const w=d<3.2?1:1-(d-3.2)/4.8,yy=a.y+(b.y-a.y)*t;if(w>bw){bw=w;best=h+(yy-h)*w;}}}}
  return best;}
/* traces peintes sur le terrain : une texture 2048 px couvrant le massif (x,z de -EO a EO), dessinee en 2D puis echantillonnee par le shader du terrain */
const EO=R*1.2,OS=2048;let OV=null,ovKey="";
function paintOverlay(force){
  const key=sel+"/"+hov;if(!force&&key===ovKey)return;ovKey=key;
  if(!OV){const c=document.createElement("canvas");c.width=c.height=OS;const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;t.minFilter=T.LinearMipmapLinearFilter;OV={c,t,x:c.getContext("2d")};}
  const x=OV.x,k=OS/(2*EO),col=n=>"#"+(n>>>0).toString(16).padStart(6,"0"),pt=p=>[(p.x+EO)*k,(p.z+EO)*k];
  x.clearRect(0,0,OS,OS);x.lineJoin=x.lineCap="round";
  const anySel=sel>=0&&marks[sel];
  const draw=(L,i)=>{const P=PLACE[L.id];if(!P)return;const on=anySel&&marks[sel].id===L.id,hv=anySel&&marks[hov]&&marks[hov].id===L.id||(!anySel&&marks[hov]&&marks[hov].id===L.id),a=on?1:anySel?.5:.92;
    const w=on?13:hv?10:8;x.globalAlpha=a;
    const path=()=>{x.beginPath();L.pts.forEach((p,j)=>{const q=pt(p);j?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});};
    if(L.pts.length<2){const q=pt(L.pts[0]);x.fillStyle=col(P.c);x.strokeStyle="#fff";x.lineWidth=3;x.beginPath();x.arc(q[0],q[1],on?14:9,0,6.283);x.fill();x.stroke();return;}
    if(on){x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=w+14;path();x.stroke();}
    x.strokeStyle="#fff";x.lineWidth=w+3;path();x.stroke();x.strokeStyle=col(P.c);x.lineWidth=w;path();x.stroke();};
  LP.forEach((L,i)=>{if(!(anySel&&marks[sel].id===L.id))draw(L,i);});
  LP.forEach((L,i)=>{if(anySel&&marks[sel].id===L.id)draw(L,i);});
  x.globalAlpha=1;OV.t.needsUpdate=true;}
/* textures du jeu (neige / roche), reduites a 256 px, projetees en triplanaire et fondues selon l'altitude et la pente */
let TEX=null;
function smallTex(url){const t=new T.CanvasTexture(document.createElement("canvas"));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=c.height=256;c.getContext("2d").drawImage(im,0,0,256,256);t.image=c;t.needsUpdate=true;};im.src=url;return t;}
function terrainMat(){
  if(!TEX)TEX={s:smallTex("textures/ground/ground_snow.jpg"),r:smallTex("textures/ground/ground_rock.jpg"),g:smallTex("textures/ground/ground_grass.jpg")};
  const m=new T.MeshLambertMaterial({vertexColors:true,transparent:true});
  m.onBeforeCompile=sh=>{sh.uniforms.tS={value:TEX.s};sh.uniforms.tR={value:TEX.r};sh.uniforms.tG={value:TEX.g};paintOverlay(true);sh.uniforms.tO={value:OV.t};sh.uniforms.eO={value:EO};
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 aW;varying vec3 vW;varying vec3 vP;varying vec3 vN;").replace("#include <begin_vertex>","#include <begin_vertex>\nvW=aW;vP=position;vN=normal;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform sampler2D tS;uniform sampler2D tR;uniform sampler2D tG;uniform sampler2D tO;uniform float eO;varying vec3 vW;varying vec3 vP;varying vec3 vN;\nvec3 tri(sampler2D t,float sc){vec3 b=pow(abs(normalize(vN)),vec3(4.0));b/=b.x+b.y+b.z;return texture2D(t,vP.zy*sc).rgb*b.x+texture2D(t,vP.xz*sc).rgb*b.y+texture2D(t,vP.xy*sc).rgb*b.z;}")
      .replace("#include <color_fragment>","#include <color_fragment>\nvec3 tx=tri(tS,0.045)*vW.x*1.05+tri(tR,0.07)*vW.y*1.7+tri(tG,0.06)*vW.z*1.1+vColor*1.2*max(0.0,1.0-vW.x-vW.y-vW.z);diffuseColor.a*=1.0-smoothstep(96.0,119.0,length(vP.xz));diffuseColor.rgb=tx*mix(vec3(1.0),vColor*1.25,0.45*(1.0-vW.x));vec4 ov=texture2D(tO,(vP.xz+eO)/(2.0*eO));diffuseColor.rgb=mix(diffuseColor.rgb,ov.rgb,ov.a);");};
  return m;}
/* teintes par altitude (m) : vallee, foret, alpage, roche */
const ALT=[[0,0xcfd8e0],[60,0x9aa87a],[320,0x80806a],[700,0x6e695d],[1400,0x7d776b],[1800,0x8a857b],[4000,0x9a958c]];
function buildTerrain(){levelPaths();
  if(terrain){scene.remove(terrain);terrain.geometry.dispose();terrain.material.dispose();}
  const N=MS?340:200,E=R*1.2,pos=[],col=[],idx=[],wts=[],c=new T.Color(),ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=-E+2*E*i/N,z=-E+2*E*j/N,h=H(x,z);pos.push(x,!MS&&Math.abs(x)<R*1&&Math.abs(z)<R*1?carve(x,z,h):h,z);}
  const hAt=(i,j)=>pos[(Math.min(N,Math.max(0,j))*(N+1)+Math.min(N,Math.max(0,i)))*3+1],step=2*E/N;
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const h=hAt(i,j),sl=Math.hypot(hAt(i+1,j)-hAt(i-1,j),hAt(i,j+1)-hAt(i,j-1))/(2*step),f=h/HT,n=fbm(i*.35,j*.35);
    if(MS){const hm=h/MS.vs,rk=ss(0.78,1.3,sl),sn=ss(1150,1700,hm+(n-.5)*340)*(1-rk*.85),wg=hm<45?0:1-ss(120,430,hm+(n-.5)*300),wr0=rk*(hm<60?0:1),ws=Math.min(1-wg,sn)*(1-wr0),wr=Math.max(0,1-wg-ws);
      {const q=hm+(fbm(i*.12+3,j*.12+9)-.5)*420,stops=ALT;let k=0;while(k<stops.length-2&&q>stops[k+1][0])k++;const u=Math.min(1,Math.max(0,(q-stops[k][0])/(stops[k+1][0]-stops[k][0])));c.setHex(stops[k][1]).lerp(new T.Color(stops[k+1][1]),u);c.lerp(new T.Color(0xcfd8e0),hm<45?1:0);}
      col.push(c.r,c.g,c.b);wts.push(hm<45?0:ws,hm<45?0:wr,wg);continue;}
    if(h<0.25)c.setHex(0xcfd8e0);                                     /* plaine enneigee autour du massif */
    else if(sl>0.95&&f<0.8)c.setHex(0x6c675f).lerp(new T.Color(0x8a847a),n);                     /* roche */
    else if(f>0.5+n*.08)c.setHex(0xf4f8ff).lerp(new T.Color(0xdbe6f2),n*.5);                    /* neige */
    else if(f>0.34)c.setHex(0x7d776b).lerp(new T.Color(0xeef3fa),Math.max(0,.4-sl)*.9);          /* roche / neige */
    else if(f>0.12)c.setHex(0x3f6b3a).lerp(new T.Color(0x2c5530),n);                              /* foret */
    else c.setHex(0x6f8f55).lerp(new T.Color(0x86a566),n);                                        /* vallee */
    col.push(c.r,c.g,c.b);
    const plain=1-ss(0.4,2.2,h),aS=ss(0.03+n*.03,0.10+n*.03,f),aG=1-ss(0.02,0.09,f),rk=Math.min(1,Math.max(1-aS-aG,0)*.5+ss(0.95,1.7,sl)*(1-aG*0.5));
    const wR=rk*(1-plain),wS=1-wR;wts.push(wS,wR,0);}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,d=a+N+1,e=d+1;idx.push(a,d,b,b,d,e);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setAttribute("aW",new T.Float32BufferAttribute(wts,3));g.setIndex(idx);g.computeVertexNormals();
  
  terrain=new T.Mesh(g,terrainMat());scene.add(terrain);
}

/* ---- pistes (rubans) et marqueurs ---- */
function ribbon(pts,w,color,dy,order){
  const pos=[],idx=[];
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];let dx=q.x-o.x,dz=q.z-o.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    pos.push(p.x-dz*w,p.y+dy,p.z+dx*w,p.x+dz*w,p.y+dy,p.z-dx*w);if(i)idx.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.renderOrder=order;return m;}
function buildLevels(){
  marks.forEach(m=>scene.remove(m.g));labels.forEach(l=>l.remove());marks=[];labels=[];
  for(const L of LV()){const P=placeOf(L.id);
    const lp=LP.find(q=>q.id===L.id);if(!lp)continue;const md=lp.pts[Math.floor(lp.pts.length/2)];P.a=Math.atan2(md.x,md.z)/RAD;const g=new T.Group(),s=new T.Vector3(lp.pts[0].x,lp.pts[0].y,lp.pts[0].z);
        const mk=new T.Group();mk.position.copy(s);
    const pole=new T.Mesh(new T.CylinderGeometry(.18,.18,5,6),new T.MeshBasicMaterial({color:0x222222}));pole.position.y=2.5;mk.add(pole);
    const flag=new T.Mesh(new T.BoxGeometry(2.4,1.5,.15),new T.MeshBasicMaterial({color:P.c}));flag.position.set(1.2,4.2,0);mk.add(flag);
    const ring=new T.Mesh(new T.RingGeometry(1.5,2.1,24),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,opacity:.0,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.4;ring.renderOrder=9;mk.add(ring);
    g.add(mk);scene.add(g);
    const el=document.createElement("div");el.className="mtl";el.textContent=L.name;ui.lab.appendChild(el);labels.push(el);
    marks.push({id:L.id,name:L.name,kind:L.kind,len:L.len,P,g,mk,ring,lp,pos:new T.Vector3(md.x,md.y+3.5,md.z)});}
  sel=-1;hov=-1;paintOverlay(true);
}

/* ---- interface ---- */
const CSS=`#mtn .mtv{position:absolute;right:12px;bottom:8px;font-size:12px;opacity:.7;text-shadow:0 1px 3px #000}#mtn{position:fixed;inset:0;z-index:15;pointer-events:none;font:14px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6);display:none}
#mtn.on{display:block}#mtn .mtt{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:6px 16px;border-radius:12px;background:rgba(20,30,45,.55);text-align:center;font-size:20px;font-weight:700;white-space:nowrap}#mtn .mtt small{display:block;font-size:12px;font-weight:400;opacity:.85;margin-top:2px}
#mtn .mtl{position:absolute;left:0;top:0;padding:2px 7px;border-radius:9px;background:rgba(20,30,45,.68);font-size:11px;white-space:nowrap;transform:translate(-50%,-100%)}#mtn .mtl.hot{background:#ffb03b;color:#1a1a1a;text-shadow:none;font-weight:700}
#mtn .mtc{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);min-width:260px;padding:12px 16px;border-radius:12px;background:rgba(20,30,45,.82);pointer-events:auto;text-align:center;display:none}
#mtn .mtc b{font-size:17px}#mtn .mtc div{margin:2px 0;opacity:.9}#mtn .mtc button,#mtn .mtx{pointer-events:auto;border:0;border-radius:9px;padding:9px 18px;font:700 15px system-ui;cursor:pointer;margin:6px 4px 0}
#mtn .mts{position:absolute;left:12px;bottom:12px;pointer-events:auto;border:0;border-radius:9px;padding:9px 14px;font:700 14px system-ui;cursor:pointer;background:rgba(20,30,45,.85);color:#fff}#mtn .mtc .go{background:#ffb03b;color:#1a1a1a}#mtn .mtx{position:absolute;right:12px;top:12px;background:rgba(20,30,45,.8);color:#fff;font-size:20px;padding:4px 12px}`;
function mkUI(){
  const st0=document.createElement("style");st0.textContent=CSS+"body.mtn>*:not(canvas):not(#mtn):not(#load){display:none!important}";document.head.appendChild(st0);
  const d=document.createElement("div");d.id="mtn";d.innerHTML='<div class="mtt">Choisissez votre piste<small>Glisser : tourner le massif - molette / pincer : zoom - cliquer sur un drapeau</small></div><div class="lab"></div><div class="mtc"><b></b><div class="inf"></div><div class="rec"></div><button class="go">Descendre</button></div><button class="mtx" title="Retour a la course">&times;</button><button class="mts" title="Basculer entre la montagne des niveaux d\'origine et celle des niveaux convertis"></button><div class="mtv"></div>';
  document.body.appendChild(d);{const v=d.querySelector(".mtv");if(v)v.textContent="proto web v"+(window.SB&&SB.version||"?")+(SB.date?" \u00b7 "+SB.date:"");}ui={root:d,lab:d.querySelector(".lab"),card:d.querySelector(".mtc"),name:d.querySelector(".mtc b"),inf:d.querySelector(".inf"),rec:d.querySelector(".rec"),close:d.querySelector(".mtx"),set:d.querySelector(".mts")};ui.set.onclick=()=>setSet(SET?0:1);setSetLabel();
  ui.card.querySelector(".go").onclick=()=>play();ui.close.onclick=()=>M.close();
}
function setSetLabel(){if(ui&&ui.set)ui.set.textContent=SET?"Montagne : niveaux convertis":"Montagne : niveaux d'origine";}
function setSet(v){SET=v;sel=-1;hov=-1;if(ui&&ui.card)ui.card.style.display="none";setSetLabel();try{buildTerrain();buildLevels();}catch(e){console.error(e);}}
function select(i){sel=i;const m=marks[i];if(!m){ui.card.style.display="none";return;}
  const k=m.kind,dl=/_(easy|medium|hard)$/.exec(m.id);
  ui.name.textContent=m.name;ui.inf.textContent=(k==="pipe"?"Half-pipe":k==="ramp"?"Tremplin":k==="special"?"Descente spéciale":k==="practice"?"Entraînement":"Piste "+(dl?DIFF[dl[1]].toLowerCase():""))+(m.len>300?" - "+(m.len/1000).toFixed(1)+" km":"");
  const b=ctx.best?ctx.best(rid(m.id)):0;ui.rec.textContent=b?"Record : "+ctx.fmt(b):"";ui.card.style.display="block";
  let d=m.P.a-st.az;d=((d+540)%360)-180;st.taz=st.az+d;st.idle=0;}
function play(){const m=marks[sel];if(!m)return;M.close();ctx.onPick(rid(m.id));}

/* ---- camera / entrees ---- */
const tgt=new T.Vector3(0,HT*.33,0),tmp=new T.Vector3();
function place(){const e=st.el*RAD,a=st.az*RAD;cam.position.set(tgt.x+Math.sin(a)*Math.cos(e)*st.dist,tgt.y+Math.sin(e)*st.dist,tgt.z+Math.cos(a)*Math.cos(e)*st.dist);cam.lookAt(tgt);}
function pick(px,py,rect){let best=-1,bd=30;
  marks.forEach((m,i)=>{tmp.copy(m.pos).project(cam);if(tmp.z<1){const d=Math.hypot((tmp.x+1)/2*rect.width-px,(1-tmp.y)/2*rect.height-py);if(d<bd){bd=d;best=i;}}
    const pp=m.lp.pts,stp=Math.max(1,pp.length>>6);for(let k=0;k<pp.length;k+=stp){tmp.set(pp[k].x,pp[k].y+.4,pp[k].z).project(cam);if(tmp.z>1)continue;const d=Math.hypot((tmp.x+1)/2*rect.width-px,(1-tmp.y)/2*rect.height-py)+6;if(d<bd){bd=d;best=i;}}});
  return best;}
function hook(c){
  const pts=new Map();
  c.addEventListener("pointerdown",e=>{if(!M.on)return;try{c.setPointerCapture(e.pointerId);}catch(_){}pts.set(e.pointerId,[e.clientX,e.clientY]);st.drag={x:e.clientX,y:e.clientY};st.moved=0;st.vaz=0;st.idle=0;st.taz=null;
    if(pts.size===2){const [a,b]=[...pts.values()];st.pin=Math.hypot(a[0]-b[0],a[1]-b[1]);}});
  c.addEventListener("pointermove",e=>{if(!M.on)return;const r=c.getBoundingClientRect();
    if(pts.has(e.pointerId)){pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(st.pin)st.dist=Math.min(330,Math.max(70,st.dist*st.pin/d));st.pin=d;st.moved=99;return;}
      if(st.drag){const dx=e.clientX-st.drag.x,dy=e.clientY-st.drag.y;st.moved+=Math.abs(dx)+Math.abs(dy);{const k=e.pointerType==='mouse'?.4:.75;st.az-=dx*k;st.vaz=st.vaz*.6-dx*k*60*.4;}st.el=Math.min(82,Math.max(6,st.el+dy*(e.pointerType==='mouse'?.3:.45)));st.drag.x=e.clientX;st.drag.y=e.clientY;st.idle=0;}}
    else{hov=pick(e.clientX-r.left,e.clientY-r.top,r);c.style.cursor=hov>=0?"pointer":"grab";}});
  const up=e=>{if(!M.on)return;const r=c.getBoundingClientRect();if(pts.has(e.pointerId)&&st.moved<6&&pts.size===1){const i=pick(e.clientX-r.left,e.clientY-r.top,r);if(i>=0){if(i===sel&&e.detail>1)play();else select(i);}}pts.delete(e.pointerId);st.drag=null;st.pin=null;};
  c.addEventListener("pointerup",up);c.addEventListener("pointercancel",up);
  c.addEventListener("wheel",e=>{if(!M.on)return;e.preventDefault();st.dist=Math.min(330,Math.max(70,st.dist*(1+Math.sign(e.deltaY)*.08)));st.idle=0;},{passive:false});
  addEventListener("keydown",e=>{if(!M.on)return;
    if(e.code==="ArrowLeft"){st.az-=6;st.idle=0;st.taz=null;}else if(e.code==="ArrowRight"){st.az+=6;st.idle=0;st.taz=null;}else if(e.code==="ArrowUp")st.el=Math.min(82,st.el+4);else if(e.code==="ArrowDown")st.el=Math.max(6,st.el-4);
    else if(e.code==="Enter"||e.code==="Space"){if(sel>=0)play();}else if(e.code==="Escape"||e.code==="KeyJ"){if(ctx.canClose&&ctx.canClose())M.close();}else return;e.preventDefault();e.stopImmediatePropagation();},true);
}
/* flou de boite repete (approche une gaussienne) : adoucit les aretes trop fines de l'image pour que le massif reste lisible */
function blur(g,w,h,r,n){const t=new Float32Array(g.length);
  for(let k=0;k<n;k++){
    for(let y=0;y<h;y++){let a=0,c=0;const o=y*w;for(let x=-r;x<=r;x++){a+=g[o+Math.min(w-1,Math.max(0,x))];c++;}for(let x=0;x<w;x++){t[o+x]=a/c;a+=g[o+Math.min(w-1,x+r+1)]-g[o+Math.max(0,x-r)];}}
    for(let x=0;x<w;x++){let a=0,c=0;for(let y=-r;y<=r;y++){a+=t[Math.min(h-1,Math.max(0,y))*w+x];c++;}for(let y=0;y<h;y++){g[y*w+x]=a/c;a+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x];}}}}
function loadHeightmap(){try{const im=new Image();im.onload=()=>{try{const c=document.createElement("canvas");c.width=im.width;c.height=im.height;const x=c.getContext("2d");x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data,g=new Float32Array(c.width*c.height);
    for(let i=0;i<g.length;i++)g[i]=d[i*4]/255;blur(g,c.width,c.height,Math.max(2,Math.round(c.width/170)),3);for(let i=0;i<g.length;i++)g[i]=Math.pow(g[i],0.62);hmGrid={w:c.width,h:c.height,d:g};buildTerrain();buildLevels();}catch(e){hmGrid=null;}};im.onerror=()=>{};im.src="extras/mountain/heightmap.png";}catch(e){}}

/* les 6 faces n'ont pas la meme taille (sol en 256 px) : on les redessine toutes en 1024 px pour obtenir un cube complet */
function skyLoad(){const names=["px","nx","py","ny","pz","nz"],cv=[];let n=0;
  names.forEach((f,i)=>{const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=c.height=1024;c.getContext("2d").drawImage(im,0,0,1024,1024);cv[i]=c;
    if(++n===6){const t=new T.CubeTexture(cv);t.needsUpdate=true;scene.background=t;}};im.src="skyboxes/alpine_day/"+f+".jpg";});}
const M=SB.mountain={on:false,
  setMassif(m,d){MS={m,d,vs:KM*1.5};HT=m.hmax*MS.vs;tgt.y=HT*.33;sel=-1;hov=-1;ui.card.style.display="none";buildTerrain();buildLevels();},
  select:i=>select(i),ids:()=>marks.map(m=>m.id),
  init(c){ctx=c;scene=new T.Scene();scene.background=new T.Color(0x8fbfe8);scene.fog=new T.Fog(0xc9d3e3,500,1100);
    /* ciel : skybox Alpine jour du jeu (textures deja livrees dans skyboxes/) */
    skyLoad();
    cam=new T.PerspectiveCamera(45,1,1,1200);scene.add(new T.HemisphereLight(0xdfeeff,0x6a7a68,.95));const sun=new T.DirectionalLight(0xfff2d8,.85);sun.position.set(-120,160,90);scene.add(sun);
    massifInit();tgt.y=HT*.33;mkUI();buildTerrain();buildLevels();hook(c.renderer.domElement);if(!MS)loadHeightmap();if(SB.massif&&MS)SB.massif.init({apply:(m,d)=>M.setMassif(m,d)});},
  open(){if(!ctx)return;M.on=true;ctx.renderer.domElement.style.touchAction="none";ui.root.classList.add("on");document.body.classList.add("mtn");ui.close.style.display=ctx.canClose&&ctx.canClose()?"block":"none";
    const cc=(ctx.current&&ctx.current())||"",sw=/^n_/.test(cc)?1:0;if(sw!==SET)setSet(sw);const cur=marks.findIndex(m=>rid(m.id)===cc);if(cur>=0)select(cur);else{sel=-1;ui.card.style.display="none";}st.idle=0;},
  close(){M.on=false;if(ctx)ctx.renderer.domElement.style.touchAction="";if(ui)ui.root.classList.remove("on");document.body.classList.remove("mtn");},
  frame(dt){
    const rd=ctx.renderer,cv=rd.domElement,w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;
    if(cam.aspect!==w/h){cam.aspect=w/h;cam.updateProjectionMatrix();}
    if(st.taz!=null){const d=st.taz-st.az;st.az+=d*Math.min(1,dt*5);if(Math.abs(d)<.2)st.taz=null;}
    else if(!st.drag){st.az+=st.vaz*dt;st.vaz*=Math.exp(-dt*2.2);if(Math.abs(st.vaz)<2)st.vaz=0;st.idle+=dt;if(st.idle>3)st.az+=dt*4;}
    place();paintOverlay();
    marks.forEach((m,i)=>{const on=i===sel||i===hov,s=on?1.35:1;m.mk.visible=on;m.mk.scale.set(s,s,s);m.ring.material.opacity=i===sel?.95:i===hov?.6:0;
      tmp.copy(m.pos).project(cam);const el=labels[i],front=Math.cos((m.P.a-st.az)*RAD)>-.15;
      el.style.display=tmp.z<1&&front?"block":"none";el.style.transform="translate("+((tmp.x+1)/2*w).toFixed(0)+"px,"+((1-tmp.y)/2*h).toFixed(0)+"px) translate(-50%,-100%)";el.classList.toggle("hot",on);});
    rd.render(scene,cam);}
};
})();
