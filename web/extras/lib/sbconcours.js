/* sbconcours.js : concours freestyle en ligne (big air et half-pipe). Ajout du projet, pas du jeu d'origine.
   Quand un joueur demarre une rampe ou un pipe (freestyle ou competition), les autres sont invites. Chacun passe a son tour,
   3 fois ; le classement retient le meilleur des 3 runs ; une chute met le run a 0. Pendant un passage les autres sont a pied
   devant un ecran qui retransmet le run : ceux de la carte, sinon un ecran provisoire a cote de l'arrivee.
   L'hote (celui qui a lance) tient l'ordre et les scores ; salle relais "k_<concours>". */
(function(){
const SB=window.SB;
if(!SB||!SB.net||!SB.net.enabled||!SB.versus||window.top!==window)return;
const V=SB.versus,U=V.util,pid=U.pid,INVITE=10000,ATTENTE=30000,RUNS=3,MAX=8,ENTRE=5000;
const T=s=>SB.t?SB.t(s):s;
let C=null,G=null,calme=false,boite=null,table=null,tPose=0,tv=null,temp=null;
let ov=null;
const limite=()=>SB.modes.limit(C.Lv().id);
const freestyle=L=>{const k=L&&SB.modes.kind(L.id);return (k==="pipe"||k==="ramp")&&/^(free|comp)$/.test(SB.modes.get(L.id));};
function mode(m){SB.modes.set(m);const s=document.getElementById("lmode");if(s&&C.Lv())s.value=SB.modes.get(C.Lv().id);}

/* ---------- affichage ---------- */
function div(css){const d=document.createElement("div");d.setAttribute("data-notr","");d.style.cssText=css;for(const ev of ["pointerdown","keydown","keyup"])d.addEventListener(ev,e=>e.stopPropagation());document.body.appendChild(d);return d;}
function panneau(cle,texte,boutons){
  if(!boite)boite=div("position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:39;display:none;text-align:center;background:rgba(12,24,44,.88);color:#fff;border-radius:12px;padding:10px 16px;font:15px system-ui,sans-serif;max-width:90vw;white-space:pre-line");
  if(!cle){boite.style.display="none";boite.dataset.k="";return;}
  if(boite.dataset.k!==cle){boite.dataset.k=cle;boite.textContent="";boite.append(document.createElement("div"),...(boutons||[]).map(([t,f])=>U.bouton(t,f)));}
  boite.firstChild.textContent=texte;boite.style.display="";
}
const nomDe=id=>id===pid?U.moi():(G.peers.get(id)||{}).n||"?";
const meilleur=id=>Math.max(0,...(G.scores[id]||[]).filter(v=>v!=null));
function classement(){
  if(!table)table=div("position:fixed;right:8px;top:30%;z-index:19;display:none;background:rgba(12,24,44,.78);color:#fff;border-radius:10px;padding:8px 10px;font:13px system-ui,sans-serif;pointer-events:none");
  if(!G||!G.ordre.length||zoom){table.style.display="none";return;}
  const n=G.ordre.length,cur=G.fini?null:G.ordre[G.tour%n],runCur=Math.floor(G.tour/n),ids=G.ordre.slice().sort((a,b)=>meilleur(b)-meilleur(a));
  table.textContent="";const t=document.createElement("table");t.style.cssText="border-collapse:collapse;white-space:nowrap";
  const ligne=(cells,gras)=>{const tr=document.createElement("tr");cells.forEach((c,i)=>{const td=document.createElement(gras?"th":"td");td.textContent=c;td.style.cssText="padding:1px 6px;text-align:"+(i===1?"left":"right");tr.appendChild(td);});t.appendChild(tr);};
  ligne(["",T("Surfeur"),"R1","R2","R3",T("Meilleur")],true);
  ids.forEach((id,i)=>{const s=G.scores[id]||[],p=G.peers.get(id);
    ligne([(id===cur?"\u25B6 ":"")+(i+1),nomDe(id)+(p&&p.parti?" ("+T("abandon")+")":""),
      ...[0,1,2].map(r=>s[r]!=null?String(s[r]):id===cur&&r===runCur?"\u2026"+(id===pid?C.S().score:(p&&p.sc)||0):"-"),String(meilleur(id))]);});
  table.appendChild(t);table.style.display="";
}

/* ---------- spectateurs ---------- */
/* La carte a-t-elle deja des ecrans (objets dont le modele declare des `screens`) ? Sinon le moteur en pose un provisoire :
   rien a configurer, cela vaut pour toute rampe ou tout pipe, y compris crees avec l'editeur. */
const aDesEcrans=()=>(C.Lv().objects||[]).some(o=>SB.models&&SB.models[o[0]]&&SB.models[o[0]].screens);
/* devant un ecran de la carte : la face la plus commode (pres de l'arrivee, hors de la piste, terrain de niveau) */
function devantEcran(){
  if(!aDesEcrans()||!SB.vit)return null;
  const THREE=C.THREE,tex=SB.vit.tex(THREE),path=C.path(),fin=path[path.length-1],h=C.height;let best=null;
  C.world().updateMatrixWorld(true);
  C.world().traverse(o=>{
    if(!o.isMesh||!o.material||o.parent===temp||!(o.material.map===tex||(tv&&o.material.map===tv.rt.texture)))return;
    const g=o.geometry,P=g.attributes.position,I=g.index,n=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),u=new THREE.Vector3();
    for(let i=0;i<(I?I.count:P.count);i+=3){a.fromBufferAttribute(P,I?I.getX(i):i);b.fromBufferAttribute(P,I?I.getX(i+1):i+1);c.fromBufferAttribute(P,I?I.getX(i+2):i+2);n.add(u.subVectors(c,b).cross(a.sub(b)));}
    n.transformDirection(o.matrixWorld);const l=Math.hypot(n.x,n.z);if(l<0.3)return;
    g.computeBoundingBox();const m=g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld),t=g.boundingBox.getSize(new THREE.Vector3()),sc=o.getWorldScale(new THREE.Vector3()).x;
    const ecran={x:m.x,y:m.y,z:m.z,nx:n.x/l,nz:n.z/l,w:Math.max(t.x,t.z)*sc,h:t.y*sc};
    const y0=h(m.x,m.z),ux=n.x/l,uz=n.z/l,base=Math.max(12,(m.y-y0)*2.2,Math.max(t.x,t.z)*sc*1.8);
    for(const k of [1,1.5,2.2]){
      const d=base*k,x=m.x+ux*d,z=m.z+uz*d,y=h(x,z),piste=Math.min(...path.map(p=>Math.hypot(p[0]-x,p[1]-z)));
      const trop=Math.max(0,(m.y-y-1)/(d+3.8)-0.3),travers=Math.abs(h(x-uz*3,z+ux*3)-h(x+uz*3,z-ux*3)),dos=Math.abs(h(x+ux*4,z+uz*4)-y);   /* ecran pas trop haut, pas de mur a cote ni dans le dos */
      const large=SB.models.Billboard_Wide&&g.parameters&&g.parameters.width===SB.models.Billboard_Wide.screens[0].w;   /* un ecran large passe avant les autres */
      const cout=(large?-1000:0)+Math.hypot(x-fin[0],z-fin[1])*0.3+(piste<6?60:0)+trop*400+travers*6+dos*6+d*0.5;
      if(!best||cout<best.cout)best={cout,x,z,dx:-ux,dz:-uz,ecran};
    }
  });
  return best;
}
/* sinon : devant un ecran provisoire. Point d'accroche : la cloture derriere la ligne d'arrivee, dans le sens de la piste ;
   l'ecran est parallele a elle, devant (cote piste), et les spectateurs face a lui. Sans cloture : a cote de la ligne, du cote le plus plat. */
const RECUL=10;
function pointCloture(){
  const path=C.path(),n=path.length,f=path[n-2]||path[n-1],a=path[Math.max(0,n-8)];
  let dx=f[0]-a[0],dz=f[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  let best=null;
  for(const F of C.Lv().fences||[]){if(F.safe)continue;const p=F.p;
    for(let i=0;i+1<p.length;i++){
      const ax=p[i][0],az=p[i][p[i].length-1],ex=p[i+1][0]-ax,ez=p[i+1][p[i+1].length-1]-az,lg=Math.hypot(ex,ez),den=dx*ez-dz*ex;
      if(lg<1||Math.abs(den)/lg<0.85)continue;   /* clotures en travers de la piste (a 30 degres pres), pas celles des cotes */
      const t=((ax-f[0])*ez-(az-f[1])*ex)/den,u=((ax-f[0])*dz-(az-f[1])*dx)/den;
      if(u<0||u>1||t<3||t>150||(best&&t>=best.t))continue;
      let nx=-ez/lg,nz=ex/lg;if(nx*dx+nz*dz>0){nx=-nx;nz=-nz;}   /* normale vers l'arrivee */
      /* ecran devant la cloture, cote piste (1,5 m : la cloture suit une courbe, pas tout a fait la corde) */
      const sx=f[0]+dx*t+nx*1.5,sz=f[1]+dz*t+nz*1.5,rec=Math.min(RECUL+2,Math.max(8,t-2));
      if(Math.abs(C.height(sx+nx*rec,sz+nz*rec)-C.height(sx,sz))>3.5)continue;   /* terrain trop pentu pour voir l'ecran */
      const h0=C.height(f[0],f[1]);let cachee=false;for(let k=3;k<=t;k+=3)if(C.height(f[0]+dx*k,f[1]+dz*k)-h0>4){cachee=true;break;}
      if(cachee)continue;   /* une bosse entre l'arrivee et la cloture masquerait l'ecran */
      best={t,ex:sx,ez:sz,dx:-nx,dz:-nz,x:sx+nx*rec,z:sz+nz*rec};
    }
  }
  return best;
}
function pointProvisoire(){
  const c=pointCloture();if(c)return c;
  const path=C.path(),n=path.length,f=path[n-2]||path[n-1],a=path[Math.max(0,n-8)];
  let dx=f[0]-a[0],dz=f[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const h=C.height,h0=h(f[0],f[1]);let best=null;
  for(const o of [9,12,15])for(const c of [1,-1]){
    const ex=f[0]-dx*5-dz*o*c,ez=f[1]-dz*5+dx*o*c,px=ex-dx*RECUL,pz=ez-dz*RECUL;
    const cout=Math.abs(h(ex,ez)-h0)+Math.abs(h(px,pz)-h(ex,ez))+Math.abs(h(ex-dz*4,ez+dx*4)-h(ex+dz*4,ez-dx*4))+o*0.15;
    if(!best||cout<best.cout)best={cout,ex,ez,dx,dz,x:px,z:pz};
  }
  return best;
}
/* l'ecran provisoire est le modele Billboard_Wide du jeu (panneau simple sur 2 poteaux), face aux spectateurs */
function ecranTemp(veut){
  if(veut?temp&&temp.parent===C.world():!temp)return;
  ecransOff();
  if(temp){if(temp.parent)temp.parent.remove(temp);temp.traverse(o=>{if(o.isMesh)o.geometry.dispose();});temp=null;}
  const M=SB.models&&SB.models.Billboard_Wide;
  if(!veut||!SB.vit||!M)return;
  const THREE=C.THREE,s=pointProvisoire(),sc=M.screens[0];
  temp=new THREE.Group();temp.position.set(s.ex,C.height(s.ex,s.ez),s.ez);temp.rotation.y=Math.atan2(-s.dx,-s.dz);
  temp.add(new THREE.Mesh(SB.propGeo(THREE,M),SB.propMat(THREE,M)));
  const geo=new THREE.PlaneGeometry(sc.w,sc.h),f=(SB.vit.VW/SB.vit.VH)/(sc.w/sc.h),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,(1-f)/2+uv.getY(i)*f);   /* meme recadrage que sbvit.js */
  const e=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:SB.vit.tex(THREE),toneMapped:false}));
  e.position.set(sc.c[0],sc.c[1],sc.c[2]+0.015);temp.add(e);
  C.world().add(temp);if(G)G.cherche=0;
}
function ecranDe(s){   /* le Billboard_Wide provisoire pose au point s */
  if(s.ecran)return s.ecran;const sc=SB.models.Billboard_Wide.screens[0];
  return {x:s.ex,y:C.height(s.ex,s.ez)+sc.c[1],z:s.ez,nx:-s.dx,nz:-s.dz,w:sc.w,h:sc.h};
}
function enSpectateur(){
  const s=devantEcran()||pointProvisoire();G.ecran=SB.models&&SB.models.Billboard_Wide?ecranDe(s):s.ecran;const i=Math.max(0,G.ordre.indexOf(pid)),lat=(i%4-1.5)*1.6,rec=Math.floor(i/4)*1.8;
  const x=s.x-s.dz*lat-s.dx*rec,z=s.z+s.dx*lat-s.dz*rec;
  G.spect=true;SB.hold=false;C.aPied(x,z,Math.atan2(s.dx,s.dz));
  C.WK().cp=-0.45;   /* camera basse : on leve les yeux vers l'ecran */
}
/* ---------- mon passage ---------- */
function monPassage(){
  G.spect=false;G.run={tour:G.tour,envoye:false,chutes:C.S().crashed||0};
  G.interne=true;C.reset();G.interne=false;
  SB.hold=true;G.depart=performance.now()+(G.tour===0?11500:4000);   /* v238 : le 1er passage laisse place a l'intro du concours (9 s) */
  /* sons de freestyle (v238) : intro de la competition au 1er passage, puis voix d'encouragement ; l'annonce du passage suit */
  const SN=SB.snd,fx=(n,v,d)=>{if(SN&&SN.fx)SN.fx(n,v,d);};
  fx(Math.random()<0.5?"fs_turn1":"fs_turn2",1,G.tour===0?9.8:0.4);
  /* annonce du passage, avec le nom de son personnage ; les spectateurs la recoivent comme le reste des commentaires */
  if(SB.ann&&SB.ann.active(G.level)){const ev=SB.modes.kind(G.level)==="pipe"?"half_pipe":"big_air",d0=G.tour===0?10200:2600;void ev;void d0;}   /* v243 : plus d'annonce d'introduction d'origine (welcome_to / next_up) en multijoueur */
}
function envoyer(v){
  if(!G||!G.run||G.run.envoye)return;G.run.envoye=true;G.run.v=Math.max(0,Math.round(v));
  if(G.hote)noter(pid,G.run.tour,G.run.v);
}

/* ---------- enregistrement des runs : le meilleur de chacun est rejoue a la fin sur l'ecran ---------- */
function enregistrer(id,d){
  if(d.w||G.fini)return;const now=performance.now();   /* d.w : a pied, donc pas en train de rider */
  let r=G.rec;if(!r||r.tour!==G.tour)r=G.rec={id,tour:G.tour,run:Math.floor(G.tour/G.ordre.length),t0:now,f:[]};
  if(r.fait||r.f.length>=2000)return;
  if(r.f.length===1&&Math.hypot(d.v[0]-r.f[0].d.v[0],d.v[2]-r.f[0].d.v[2])<1.5){r.t0=now;r.f[0]={t:0,d};return;}   /* encore au depart */
  r.f.push({t:now-r.t0,d});
}
function garder(){
  const r=G.rec;if(!r||r.fait)return;const v=(G.scores[r.id]||[])[r.run];if(v==null)return;r.fait=true;
  if(r.f.length>1&&(!G.best[r.id]||v>G.best[r.id].v))G.best[r.id]={v,f:r.f};
}
const vainqueur=()=>G.ordre.slice().sort((a,b)=>meilleur(b)-meilleur(a))[0];
/* replay du meilleur run du vainqueur : un surfeur "fantome", visible seulement sur l'ecran */
function fantome(now,dt){
  const id=vainqueur(),rp=G.best[id];if(!rp)return null;
  if(!G.fant||G.fant.id!==id){const p=G.peers.get(id);G.fant={id,n:nomDe(id),c:p?p.c:C.char(),b:p?p.b:C.board(),s:[],g:null,t0:now};}
  const F=G.fant,f=rp.f,dur=f[f.length-1].t,tr=(now-F.t0)%(dur+2000);let i=0;while(i<f.length-2&&f[i+1].t<=tr)i++;
  const base=now-150-tr;F.s=[{t:base+f[i].t,d:f[i].d},{t:base+f[i+1].t,d:f[i+1].d}];V.animer(F,now,dt,C);F.g.visible=false;
  return F.g;
}
/* classement incruste dans l'image de l'ecran ; les bords haut et bas sont rognes par le panneau : tout reste au centre */
function incrustation(){
  const fin=G.phase==="fin",n=G.ordre.length,run=Math.floor(G.tour/n),qui=G.ordre[G.tour%n];
  if(!fin&&(G.scores[qui]||[])[run]==null)return null;   /* seulement entre deux passages et a la fin */
  const ids=G.ordre.slice().sort((a,b)=>meilleur(b)-meilleur(a)),sig=JSON.stringify([fin,ids.map(id=>[nomDe(id),G.scores[id]])]);
  const W=SB.vit.VW,H=SB.vit.VH,THREE=C.THREE;
  if(!ov){const cv=document.createElement("canvas");cv.width=W;cv.height=H;const tx=new THREE.CanvasTexture(cv);tx.minFilter=THREE.LinearFilter;tx.generateMipmaps=false;
    const sc=new THREE.Scene(),m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));m.frustumCulled=false;sc.add(m);
    ov={cv,tx,sc,cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),sig:""};}
  if(ov.sig!==sig){ov.sig=sig;const x=ov.cv.getContext("2d");x.clearRect(0,0,W,H);
    const lh=Math.min(34,224/Math.max(1,ids.length)),haut=58+ids.length*lh,y0=(H-haut)/2;
    x.fillStyle=fin?"rgba(8,18,34,.66)":"rgba(8,18,34,.82)";x.fillRect(36,y0,W-72,haut+8);x.textBaseline="middle";
    const txt=(s,px,py,al,coul,taille)=>{x.textAlign=al;x.fillStyle=coul;x.font="600 "+taille+"px system-ui,sans-serif";x.fillText(s,px,py);};
    txt(T(fin?"Classement final":"Classement"),56,y0+22,"left","#fff",22);["R1","R2","R3",T("Meilleur")].forEach((c,i)=>txt(c,[330,394,458,536][i],y0+22,"right","#9fb4c8",15));
    ids.forEach((id,i)=>{const py=y0+46+i*lh+lh/2,or=i===0,coul=or?"#ffd34d":"#fff",t=Math.min(or?22:19,lh*0.7),s=G.scores[id]||[];
      if(or){x.fillStyle="rgba(255,200,40,.18)";x.fillRect(40,py-lh/2,W-80,lh);}
      txt((i+1)+". "+nomDe(id),56,py,"left",coul,t);for(let r=0;r<3;r++)txt(s[r]!=null?String(s[r]):"-",330+r*64,py,"right",coul,t*0.85);txt(String(meilleur(id)),536,py,"right",coul,t);});
    ov.tx.needsUpdate=true;}
  return ov;
}

/* ---------- regarder l'ecran en grand (saut devant l'ecran ; saut / frein / Echap : retour), comme dans le lobby ---------- */
let zoom=false,zt=0,saut=true,frein=false,aide=null;
function finZoom(){if(boite)boite.style.visibility="";if(zoom&&C)C.rider.visible=true;zoom=false;zt=0;if(aide)aide.style.display="none";document.body.classList.remove("ecranzoom");}
function regarder(dt){
  const E=G&&G.spect&&G.ecran,INP=C.INP,jp=INP.jump&&!saut,fr=INP.brake&&!frein;saut=INP.jump;frein=INP.brake;
  if(!E){if(zoom||zt)finZoom();else if(aide)aide.style.display="none";return;}
  const p=C.S().p,dx=p.x-E.x,dz=p.z-E.z,dev=dx*E.nx+dz*E.nz,cote=Math.abs(dx*E.nz-dz*E.nx),pres=dev>0.3&&dev<Math.max(26,E.w*3)&&cote<E.w/2+7;
  if(zoom&&(jp||fr)){zoom=false;C.rider.visible=true;}else if(!zoom&&pres&&jp){zoom=true;C.rider.visible=false;}
  if(!aide){aide=div("position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:38;display:none;background:rgba(12,24,44,.85);color:#fff;border-radius:10px;padding:6px 14px;font:14px system-ui,sans-serif;pointer-events:none;white-space:nowrap");}
  aide.textContent=T(zoom?"Saut / frein / Echap : retour":"Saut : regarder l'ecran");aide.style.display=zoom||pres?"":"none";
  zt+=((zoom?1:0)-zt)*Math.min(1,dt*5);if(!zoom&&zt<0.003)zt=0;
  document.body.classList.toggle("ecranzoom",zoom||zt>0.05);if(boite)boite.style.visibility=zoom?"hidden":"";
  if(!zt)return;
  const THREE=C.THREE,cam=C.camera,e=zt*zt*(3-2*zt),t20=Math.tan(20*Math.PI/180),dist=Math.max(E.h*1.12/(2*t20),E.w*1.06/(2*t20*(cam.aspect||1.78)));
  const c=new THREE.Vector3(E.x,E.y,E.z),o=new THREE.Vector3(E.x+E.nx*dist,E.y,E.z+E.nz*dist),q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(o,c,new THREE.Vector3(0,1,0)));
  cam.position.lerp(o,e);cam.quaternion.slerp(q,e);cam.fov+=(40-cam.fov)*e;cam.updateProjectionMatrix();C.followSky();
}
addEventListener("keydown",e=>{if(zoom&&e.code==="Escape"){zoom=false;C.rider.visible=true;e.preventDefault();}});

/* ---------- hote ---------- */
function noter(id,tour,v){
  if(!G||G.fini||tour!==G.tour||G.ordre[tour%G.ordre.length]!==id||G.suivant)return;
  (G.scores[id]||(G.scores[id]=[]))[Math.floor(tour/G.ordre.length)]=v;G.suivant=performance.now()+ENTRE;diffuser();
}
function diffuser(){
  G.tic=performance.now()+1000;
  G.room.ordre({t:"ct",pid,o:G.ordre,s:G.ordre.map(id=>G.scores[id]||[]),n:G.tour,f:G.fini?1:0});
}
/* nouvel etat (hote ou invite) : a qui le tour ? */
function appliquer(){
  if(G.fini){if(G.phase!=="fin"){G.phase="fin";if(!G.spect)enSpectateur();SB.hold=false;if(SB.snd&&SB.snd.fx)SB.snd.fx("fs_winner",1,0.5);}return;}
  if(G.vu===G.tour)return;G.vu=G.tour;G.debutTour=performance.now();G.run=null;if(G.tour===0&&SB.snd&&SB.snd.fx)SB.snd.fx("fs_intro",1,0.3);   /* v238 : intro de la competition, pour tous */
  const n=G.ordre.length,qui=G.ordre[G.tour%n];
  if(qui===pid)monPassage();
  else{if(!G.spect)enSpectateur();C.toast(T("Au tour de")+" "+nomDe(qui)+" ("+(Math.floor(G.tour/n)+1)+"/"+RUNS+")",2500);}
}

/* ---------- entree / sortie ---------- */
function ouvrir(id,level,hote,avant){
  G={id,level,hote,phase:hote?"invitation":"charge",peers:new Map(),ordre:[],scores:{},best:{},tour:0,vu:-1,avant,debut:performance.now(),vuHote:performance.now(),tic:0};
  G.room=U.salle("k_"+id,m=>recevoir(m));
}
function quitter(msg){
  if(!G)return;const g=G;G=null;SB.hold=false;
  g.room.ordre({t:g.hote&&!g.fini?"cancel":"bye",pid});g.room.fermer();
  for(const p of g.peers.values())if(p.g&&p.g.parent)p.g.parent.remove(p.g);
  panneau(null);classement();ecranTemp(false);ecransOff();finZoom();if(g.fant&&g.fant.g&&g.fant.g.parent)g.fant.g.parent.remove(g.fant.g);mode(g.avant);if(msg)C.toast(msg,3000);
}
function inviter(){
  const L=C.Lv();
  if(!freestyle(L)||!U.prete()||U.accueil()||(window.__edit&&window.__edit.on)||!SB.online||SB.online.count()<2)return;
  ouvrir(pid+Math.random().toString(36).slice(2,6),L.id,true,SB.modes.get(L.id));G.fin=performance.now()+INVITE;SB.hold=true;
}
function rejoindre(v){
  V.abandonner();quitter();if(!C.liste().some(l=>l[0]===v.level))return;
  ouvrir(v.r,v.level,false,SB.modes.cur);G.pidHote=v.pid;SB.modes.set("comp");G.interne=true;C.charger(v.level);if(G)G.interne=false;
}
function commencer(){
  G.phase="jeu";G.ordre=[pid,...G.peers.keys()];mode("comp");diffuser();appliquer();
}
function recevoir(m){
  if(!G)return;const d=m.d;if(m.left||!d||typeof d.pid!=="string"||d.pid===pid)return;
  if(d.t==="p"||d.t==="hello"){
    const pose=d.t==="p";if(pose&&(!Array.isArray(d.v)||d.v.length!==9||!d.v.every(Number.isFinite)))return;
    let p=G.peers.get(d.pid);
    if(!p){if(G.hote&&(G.phase!=="invitation"&&G.phase!=="attente"||G.peers.size>=MAX-1))return;p={n:String(d.n||"").slice(0,16),c:d.c,b:d.b,s:[],g:null,sc:0,ready:false};G.peers.set(d.pid,p);}
    if(pose){p.s.push({t:performance.now(),d});if(p.s.length>12)p.s.shift();p.ready=!!d.ready;p.sc=+d.sc||0;
      if(G.phase==="jeu"&&d.pid===G.ordre[G.tour%G.ordre.length]&&!(d.res&&d.res.n===G.tour))enregistrer(d.pid,d);
      if(G.hote&&d.res&&d.res.n===G.tour)noter(d.pid,d.res.n,+d.res.v||0);}
    p.vu=performance.now();p.parti=false;return;
  }
  if(d.t==="voix"){   /* commentaires du surfeur qui passe : les spectateurs les entendent sortir de l'ecran */
    if(G.spect&&d.pid===G.ordre[G.tour%G.ordre.length]&&Array.isArray(d.v)&&SB.snd){const v=d.v.slice(0,30).map(String).filter(n=>/^announcer\//.test(n));if(SB.ann)SB.ann.load(()=>SB.snd.voice(v,1));}
    return;}
  if(d.t==="fx"){if(G.spect&&d.pid===G.ordre[G.tour%G.ordre.length]&&/^fs_(cheer[123]|gasp)$/.test(String(d.n))&&SB.snd&&SB.snd.fx)SB.snd.fx(d.n,1);return;}
  if(d.t==="bye"){const p=G.peers.get(d.pid);if(p){p.parti=true;p.s=[];if(p.g&&p.g.parent)p.g.parent.remove(p.g);p.g=null;if(G.phase==="invitation"||G.phase==="attente")G.peers.delete(d.pid);}
    if(!G.hote&&d.pid===G.pidHote&&!G.fini)quitter(T("Concours annule"));return;}
  if(G.hote)return;
  if(d.t==="cancel"){quitter(T("Concours annule"));return;}
  if(d.t==="ct"&&Array.isArray(d.o)&&d.o.every(x=>typeof x==="string")){
    G.pidHote=d.pid;G.vuHote=performance.now();
    if(!d.o.includes(pid)){quitter(T("Concours complet ou deja commence"));return;}
    if(G.phase==="charge")return;
    G.ordre=d.o;G.scores={};d.o.forEach((id,i)=>G.scores[id]=(d.s&&d.s[i])||[]);G.tour=d.n|0;G.fini=!!d.f;if(G.phase!=="fin")G.phase="jeu";appliquer();
  }
}
function maPose(){
  const S=C.S(),R=C.R(),WK=C.WK(),p=C.rider.position,q=C.rider.quaternion,r=v=>Math.round(v*1000)/1000,a=G.run;
  return {t:"p",pid,n:U.moi(),c:C.char(),b:C.board(),ready:1,sc:S.score||0,res:a&&a.envoye?{n:a.tour,v:a.v}:undefined,
    v:[r(p.x),r(p.y),r(p.z),r(q.x),r(q.y),r(q.z),r(q.w),R.root.scale.z<0?-1:1,r(R.inner?R.inner.rotation.y:0)],
    w:WK.st?[r(WK.ph||0),r(WK.amp||0),r(WK.rb||0),r(WK.st===2?1:WK.tau),r(WK.st===2?1:WK.mix)]:null,
    a:WK.st===2?[]:(C.AN.last||[]).slice(0,7).map(l=>[l.c,r(l.t),Math.round(l.w*100)/100,l.loop?1:0])};
}
function maintenance(){
  if(!G||!C)return;const now=performance.now(),L=C.Lv();
  if(G.hote){
    if(G.phase==="invitation"){
      if(now>=G.tic){G.tic=now+1000;U.annoncer({t:"invc",k:"concours",pid,r:G.id,level:G.level,n:U.moi(),ms:Math.max(0,Math.round(G.fin-now))});}
      if(now>=G.fin){if(!G.peers.size){{const id=G.level;quitter(T("Personne n'a rejoint : run en solo"));if(SB.ann)SB.ann.intro(id);}return;}G.phase="attente";}
      else panneau("hote",T("Concours : en attente de joueurs...")+" ("+Math.ceil((G.fin-now)/1000)+" s)"+[...G.peers.values()].map(p=>"\n+ "+p.n).join(""),[[T("Commencer maintenant"),()=>{if(G)G.fin=performance.now();}]]);
    }
    if(G.phase==="attente"){
      for(const [id,p] of G.peers)if(now-p.vu>ATTENTE)G.peers.delete(id);
      if(!G.peers.size){{const id=G.level;quitter(T("Personne n'a rejoint : run en solo"));if(SB.ann)SB.ann.intro(id);}return;}
      if([...G.peers.values()].every(p=>p.ready)||now>G.fin+ATTENTE)commencer();
      else panneau("att",T("Chargement de la piste chez les autres joueurs..."),[[T("Annuler"),()=>quitter()]]);
    }
    if(G&&G.phase==="jeu"&&!G.fini){
      const qui=G.ordre[G.tour%G.ordre.length],p=G.peers.get(qui);
      if(!G.suivant&&((p&&(p.parti||now-p.vu>20000))||now-G.debutTour>(limite()+70)*1000))noter(qui,G.tour,0);   /* absent ou bloque : 0 */
      if(G.suivant&&now>=G.suivant){G.suivant=0;G.tour++;if(G.tour>=RUNS*G.ordre.length){G.tour--;G.fini=true;}diffuser();appliquer();}
    }
    if(G&&G.phase!=="invitation"&&G.ordre.length&&now>=G.tic)diffuser();
  }else{
    if(G.phase==="charge"){
      if(now>=(G.salut||0)){G.salut=now+1000;G.room.ordre({t:"hello",pid,n:U.moi(),c:C.char(),b:C.board()});}
      if(L&&L.id===G.level&&G.charge){G.phase="pret";enSpectateur();}
      else if(now-G.debut>ATTENTE){quitter(T("Concours annule"));return;}
      else if(!L||L.id!==G.level){G.interne=true;C.charger(G.level);if(G)G.interne=false;}
    }
    if(G&&G.phase==="pret")panneau("pret",T("Inscrit au concours, en attente du signal..."),[[T("Quitter"),()=>quitter()]]);
    if(G&&!G.fini&&now-G.vuHote>ATTENTE){quitter(T("Concours annule"));return;}
  }
  if(!G)return;
  if(G.phase==="fin"){const g=G.ordre.slice().sort((a,b)=>meilleur(b)-meilleur(a)),ex=g.filter(id=>meilleur(id)===meilleur(g[0]));
    panneau("fin",(ex.length>1?T("Ex aequo")+" : "+ex.map(nomDe).join(", "):T("Vainqueur")+" : "+nomDe(g[0]))+" \u2014 "+meilleur(g[0])+" pts",[[T("Fermer"),()=>{quitter();calme=true;C.reset();calme=false;}]]);}
  else if(G.phase==="jeu"){const qui=G.ordre[G.tour%G.ordre.length],run=Math.floor(G.tour/G.ordre.length)+1,reste=Math.ceil(((G.depart||0)-now)/1000);
    if(qui===pid&&G.run&&!G.run.envoye&&reste>0)panneau("moi",T("A toi ! Run")+" "+run+"/"+RUNS+" \u2014 "+reste,[]);
    else panneau(null);}
}

/* ---------- retransmission sur les ecrans de la carte ---------- */
function ecransOff(){if(!tv||!tv.on)return;for(const [mesh,map] of tv.meshes){mesh.material.map=map;mesh.material.needsUpdate=true;}tv.on=false;tv.meshes=[];if(SB.vit&&C.Lv())SB.vit.onLevel(C.Lv(),C.world(),C.height,C.THREE);}
function ecransOn(){
  if(!SB.vit)return false;const THREE=C.THREE,tex=SB.vit.tex(THREE),meshes=[];
  C.world().traverse(o=>{if(o.isMesh&&o.material&&o.material.map===tex)meshes.push([o,tex]);});
  if(!meshes.length)return false;
  if(!tv)tv={rt:new THREE.WebGLRenderTarget(SB.vit.VW*3/4,SB.vit.VH*3/4),last:0,vu:0,moy:33,pos:new THREE.Vector3(),q:new THREE.Quaternion(),up:new THREE.Vector3()};
  SB.vit.stopAll();tv.meshes=meshes;tv.on=true;for(const [mesh] of meshes){mesh.material.map=tv.rt.texture;mesh.material.needsUpdate=true;}
  return true;
}
/* appele par le jeu juste avant le rendu de la scene : filme le surfeur qui passe depuis la camera de piste la plus proche */
function filmer(now){
  if(!G||(G.phase!=="jeu"&&G.phase!=="fin")){ecransOff();return;}
  ecranTemp(!!G.spect&&!aDesEcrans());
  if(!(tv&&tv.on)){if(now<(G.cherche||0))return;G.cherche=now+2000;if(!ecransOn())return;}
  /* cadence : jusqu'a 30 images/s, moins si le jeu rame (duree moyenne d'une image) ; 8/s pour celui qui ride */
  if(tv.vu)tv.moy+=(Math.min(100,now-tv.vu)-tv.moy)*0.05;tv.vu=now;
  if(now-tv.last<(!G.spect?120:tv.moy<22?30:tv.moy<30?48:75))return;const dtv=Math.min(0.1,(now-tv.last)/1000);tv.last=now;
  const fin=G.phase==="fin",F=fin?fantome(now,dtv):null,qui=fin?vainqueur():G.ordre[G.tour%G.ordre.length],p=G.peers.get(qui);
  const cible=F?F.position:qui===pid?C.rider.position:p&&p.g?p.g.position:null;if(!cible)return;
  const {camera,renderer,scene,THREE}=C,L=C.Lv(),h=new THREE.Vector3(cible.x,cible.y+1,cible.z),cams=(L.cams||[]).filter(c=>c[0]===1||c[0]===2);
  tv.pos.copy(camera.position);tv.q.copy(camera.quaternion);tv.up.copy(camera.up);const fov=camera.fov,asp=camera.aspect;
  if(cams.length){const d=c=>Math.hypot(c[1]-h.x,-c[2]-h.y,c[3]-h.z),c=cams.reduce((a,b)=>d(b)<d(a)?b:a);camera.position.set(c[1],-c[2],c[3]);camera.position.y=C.camSol(camera.position,h);}
  else camera.position.set(h.x-6,h.y+4,h.z-6);
  camera.up.set(0,1,0);camera.lookAt(h);camera.fov=Math.max(14,Math.min(60,2*Math.atan(4/Math.max(1,camera.position.distanceTo(h)))*180/Math.PI));camera.aspect=SB.vit.VW/SB.vit.VH;camera.updateProjectionMatrix();C.followSky();camera.updateMatrixWorld();
  for(const [mesh] of tv.meshes)mesh.visible=false;
  if(temp)temp.visible=false;   /* l'ecran provisoire ne doit pas masquer le surfeur filme */
  if(F)F.visible=true;const cache=C.rider.visible;if(F&&qui===pid)C.rider.visible=false;
  const c3=SB.cams3d&&SB.cams3d.state&&SB.cams3d.state.g,c3v=c3&&c3.visible;if(c3)c3.visible=false;   /* on filme depuis une camera : son modele 3D masquerait l'image */
  const retablir=C.allege?C.allege():null;
  renderer.setRenderTarget(tv.rt);renderer.render(scene,camera);renderer.setRenderTarget(null);
  if(retablir)retablir();
  if(c3)c3.visible=c3v;
  const o=incrustation();if(o){renderer.setRenderTarget(tv.rt);const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(o.sc,o.cam);renderer.autoClear=ac;renderer.setRenderTarget(null);}
  if(F)F.visible=false;C.rider.visible=cache;
  for(const [mesh] of tv.meshes)mesh.visible=true;
  if(temp)temp.visible=true;
  camera.position.copy(tv.pos);camera.quaternion.copy(tv.q);camera.up.copy(tv.up);camera.fov=fov;camera.aspect=asp;camera.updateProjectionMatrix();C.followSky();camera.updateMatrixWorld();
}

SB.concours={
  init(c){C=c;setInterval(maintenance,250);
    /* les commentaires entendus par celui qui ride sont relayes aux spectateurs */
    if(SB.snd){const dire=SB.snd.voice;SB.snd.voice=function(noms){if(G&&G.phase==="jeu"&&!G.spect)G.room.ordre({t:"voix",pid,v:noms});return dire.apply(this,arguments);};
      const fx0=SB.snd.fx;if(fx0)SB.snd.fx=function(n){if(G&&G.phase==="jeu"&&!G.spect&&/^fs_(cheer[123]|gasp)$/.test(n))G.room.ordre({t:"fx",pid,n});return fx0.apply(this,arguments);};}},   /* v243 : les spectateurs entendent aussi les acclamations et le « slam gasp » du surfeur qui passe */
  post(dt){if(C)regarder(dt);},
  zoom(){return zoom;},
  /* l'ecran regarde est aussi un haut-parleur du commentateur */
  sons(){return G&&G.ecran&&(G.spect||G.phase==="jeu")?[{x:G.ecran.x,y:G.ecran.y,z:G.ecran.z,vol:6,ref:30}]:[];},
  rejoindre,tv:filmer,
  onReset(){
    const L=C&&C.Lv();if(!L)return;
    if(G){
      if(G.phase==="charge"){if(L.id===G.level){G.charge=true;}return;}
      if(L.id!==G.level||G.fini){quitter();}
      else if(G.interne)return;
      else if(G.phase==="invitation"){quitter();}
      else{   /* touche R pendant le concours : run abandonne si c'etait le mien, sinon retour a la place de spectateur */
        if(G.run&&!G.run.envoye){envoyer(0);C.toast(T("Run abandonne : 0"),2000);}
        enSpectateur();return;}
    }
    if(!calme)setTimeout(()=>{if(!G&&C.Lv()===L)inviter();},0);
  },
  /* fin de run : rend true si c'etait un run du concours (pas d'ecran de resultat individuel) */
  finRun(why){
    if(!G||!G.run||G.run.envoye||G.spect)return false;
    if(why==="chute"||(C.S().crashed||0)>G.run.chutes)C.S().score=0;
    const v=C.S().score;envoyer(v);G.finLocal=performance.now();return true;
  },
  spectateur(){return !!(G&&G.spect);},
  liveRoom(){return G&&G.phase==="jeu"&&G.peers.size?"k_"+G.id:"";},   /* v230 : salle du concours en cours (diffusion vers le lobby) */
  state(){return G?{phase:G.phase,hote:G.hote,tour:G.tour,ordre:G.ordre.length,scores:G.ordre.map(id=>G.scores[id]||[]),spect:!!G.spect,peers:G.peers.size,fini:!!G.fini,ecrans:tv&&tv.on?tv.meshes.length:0}:{phase:null};},
  tick(dt){
    classement();if(!G||!C.R()||!C.Lv()||C.Lv().id!==G.level||G.phase==="charge")return;
    const now=performance.now();
    if(G.run&&!G.run.envoye&&G.depart&&SB.hold&&now>=G.depart){SB.hold=false;G.parti=now;C.toast(T("Partez !"),900);}
    if(G.run&&!G.run.envoye&&!SB.hold&&!C.S().running&&now-G.parti>30000)C.S().running=true;   /* pas parti : le chrono de la competition demarre */
    if(now-tPose>=100){tPose=now;const moi=maPose();G.room.pose(moi);if(G.phase==="jeu"&&G.run&&!G.run.envoye&&!SB.hold)enregistrer(pid,moi);}
    if(G.ordre.length)garder();
    for(const p of G.peers.values())if(!p.parti)V.animer(p,now,dt,C);
  }
};
setInterval(()=>{if(document.hidden&&G&&G.phase!=="charge"&&C.R())G.room.pose(maPose());},1000);
SB.i18n&&SB.i18n.add("en",{"Surfeur":"Rider","Meilleur":"Best","Au tour de":"Now riding:","Concours annule":"Contest cancelled","Concours complet ou deja commence":"Contest full or already started",
  "Personne n'a rejoint : run en solo":"Nobody joined: solo run","Concours : en attente de joueurs...":"Contest: waiting for players...","Commencer maintenant":"Start now","Inscrit au concours, en attente du signal...":"Signed up, waiting for the signal...",
  "Quitter":"Leave","Ex aequo":"Tie","Vainqueur":"Winner","Fermer":"Close","A toi ! Run":"Your turn! Run","Run abandonne : 0":"Run abandoned: 0","Classement":"Standings","Classement final":"Final standings","Saut / frein / Echap : retour":"Jump / brake / Esc: back","Saut : regarder l'ecran":"Jump: watch the screen","lance un concours freestyle sur":"is starting a freestyle contest on"});
})();
