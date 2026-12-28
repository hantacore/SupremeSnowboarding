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
  if(!G||!G.ordre.length){table.style.display="none";return;}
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
    const y0=h(m.x,m.z),ux=n.x/l,uz=n.z/l,base=Math.max(12,(m.y-y0)*2.2,Math.max(t.x,t.z)*sc*1.8);
    for(const k of [1,1.5,2.2]){
      const d=base*k,x=m.x+ux*d,z=m.z+uz*d,y=h(x,z),piste=Math.min(...path.map(p=>Math.hypot(p[0]-x,p[1]-z)));
      const trop=Math.max(0,(m.y-y-1)/(d+3.8)-0.3),travers=Math.abs(h(x-uz*3,z+ux*3)-h(x+uz*3,z-ux*3)),dos=Math.abs(h(x+ux*4,z+uz*4)-y);   /* ecran pas trop haut, pas de mur a cote ni dans le dos */
      const large=SB.models.Billboard_Wide&&g.parameters&&g.parameters.width===SB.models.Billboard_Wide.screens[0].w;   /* un ecran large passe avant les autres */
      const cout=(large?-1000:0)+Math.hypot(x-fin[0],z-fin[1])*0.3+(piste<6?60:0)+trop*400+travers*6+dos*6+d*0.5;
      if(!best||cout<best.cout)best={cout,x,z,dx:-ux,dz:-uz};
    }
  });
  return best;
}
/* sinon : devant un ecran provisoire. Point d'accroche : la cloture derriere la ligne d'arrivee, dans le sens de la piste ;
   l'ecran est parallele a elle, juste derriere, et les spectateurs devant. Sans cloture : a cote de la ligne, du cote le plus plat. */
const RECUL=10;
/* hauteur reelle d'une cloture : ses panneaux sont des modeles FM<n>, F.h n'est qu'une echelle */
function hautCloture(F){
  let y=1;for(const k of new Set(F.i||[])){const m=SB.models&&SB.models["FM"+k];if(!m)continue;const g=SB.propGeo(C.THREE,m);g.computeBoundingBox();y=Math.max(y,g.boundingBox.max.y);g.dispose();}
  return y*(F.h||1);
}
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
      const sx=f[0]+dx*t-nx*1.2,sz=f[1]+dz*t-nz*1.2,rec=Math.min(RECUL+2,t+1);
      if(Math.abs(C.height(sx+nx*rec,sz+nz*rec)-C.height(sx,sz))>3.5)continue;   /* terrain trop pentu pour voir l'ecran */
      const h0=C.height(f[0],f[1]);let cachee=false;for(let k=3;k<=t;k+=3)if(C.height(f[0]+dx*k,f[1]+dz*k)-h0>4){cachee=true;break;}
      if(cachee)continue;   /* une bosse entre l'arrivee et la cloture masquerait l'ecran */
      /* ecran rehausse pour que son bord bas depasse de la cloture vu depuis la camera du spectateur */
      const oeil=C.height(sx+nx*rec,sz+nz*rec)+0.7,haut=C.height(f[0]+dx*t,f[1]+dz*t)+0.2+hautCloture(F)+0.3,D=rec+3.8;
      const hausse=Math.max(0,Math.min(3,oeil+(haut-oeil)*D/(D-1.2)-C.height(sx,sz)-2.2));
      best={t,hausse,ex:sx,ez:sz,dx:-nx,dz:-nz,x:sx+nx*rec,z:sz+nz*rec};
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
  temp=new THREE.Group();temp.position.set(s.ex,C.height(s.ex,s.ez)+(s.hausse||0),s.ez);temp.rotation.y=Math.atan2(-s.dx,-s.dz);
  temp.add(new THREE.Mesh(SB.propGeo(THREE,M),SB.propMat(THREE,M)));
  const geo=new THREE.PlaneGeometry(sc.w,sc.h),f=(SB.vit.VW/SB.vit.VH)/(sc.w/sc.h),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,(1-f)/2+uv.getY(i)*f);   /* meme recadrage que sbvit.js */
  const e=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:SB.vit.tex(THREE),toneMapped:false}));
  e.position.set(sc.c[0],sc.c[1],sc.c[2]+0.015);temp.add(e);
  C.world().add(temp);if(G)G.cherche=0;
}
function enSpectateur(){
  const s=devantEcran()||pointProvisoire(),i=Math.max(0,G.ordre.indexOf(pid)),lat=(i%4-1.5)*1.6,rec=Math.floor(i/4)*1.8;
  const x=s.x-s.dz*lat-s.dx*rec,z=s.z+s.dx*lat-s.dz*rec;
  G.spect=true;SB.hold=false;C.aPied(x,z,Math.atan2(s.dx,s.dz));
  C.WK().cp=-0.45;   /* camera basse : on leve les yeux vers l'ecran */
}
/* ---------- mon passage ---------- */
function monPassage(){
  G.spect=false;G.run={tour:G.tour,envoye:false,chutes:C.S().crashed||0};
  G.interne=true;C.reset();G.interne=false;
  SB.hold=true;G.depart=performance.now()+4000;
}
function envoyer(v){
  if(!G||!G.run||G.run.envoye)return;G.run.envoye=true;G.run.v=Math.max(0,Math.round(v));
  if(G.hote)noter(pid,G.run.tour,G.run.v);
}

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
  if(G.fini){if(G.phase!=="fin"){G.phase="fin";if(!G.spect)enSpectateur();SB.hold=false;}return;}
  if(G.vu===G.tour)return;G.vu=G.tour;G.debutTour=performance.now();G.run=null;
  const n=G.ordre.length,qui=G.ordre[G.tour%n];
  if(qui===pid)monPassage();
  else{if(!G.spect)enSpectateur();C.toast(T("Au tour de")+" "+nomDe(qui)+" ("+(Math.floor(G.tour/n)+1)+"/"+RUNS+")",2500);}
}

/* ---------- entree / sortie ---------- */
function ouvrir(id,level,hote,avant){
  G={id,level,hote,phase:hote?"invitation":"charge",peers:new Map(),ordre:[],scores:{},tour:0,vu:-1,avant,debut:performance.now(),vuHote:performance.now(),tic:0};
  G.room=U.salle("k_"+id,m=>recevoir(m));
}
function quitter(msg){
  if(!G)return;const g=G;G=null;SB.hold=false;
  g.room.ordre({t:g.hote&&!g.fini?"cancel":"bye",pid});g.room.fermer();
  for(const p of g.peers.values())if(p.g&&p.g.parent)p.g.parent.remove(p.g);
  panneau(null);classement();ecranTemp(false);ecransOff();mode(g.avant);if(msg)C.toast(msg,3000);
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
      if(G.hote&&d.res&&d.res.n===G.tour)noter(d.pid,d.res.n,+d.res.v||0);}
    p.vu=performance.now();p.parti=false;return;
  }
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
      if(now>=G.fin){if(!G.peers.size){quitter(T("Personne n'a rejoint : run en solo"));return;}G.phase="attente";}
      else panneau("hote",T("Concours : en attente de joueurs...")+" ("+Math.ceil((G.fin-now)/1000)+" s)"+[...G.peers.values()].map(p=>"\n+ "+p.n).join(""),[[T("Commencer maintenant"),()=>{if(G)G.fin=performance.now();}]]);
    }
    if(G.phase==="attente"){
      for(const [id,p] of G.peers)if(now-p.vu>ATTENTE)G.peers.delete(id);
      if(!G.peers.size){quitter(T("Personne n'a rejoint : run en solo"));return;}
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
  if(now-tv.last<(!G.spect?120:tv.moy<22?30:tv.moy<30?48:75))return;tv.last=now;
  const qui=G.phase==="fin"?G.ordre.reduce((a,b)=>meilleur(b)>meilleur(a)?b:a):G.ordre[G.tour%G.ordre.length],p=G.peers.get(qui),cible=qui===pid?C.rider.position:p&&p.g?p.g.position:null;if(!cible)return;
  const {camera,renderer,scene,THREE}=C,L=C.Lv(),h=new THREE.Vector3(cible.x,cible.y+1,cible.z),cams=(L.cams||[]).filter(c=>c[0]===1||c[0]===2);
  tv.pos.copy(camera.position);tv.q.copy(camera.quaternion);tv.up.copy(camera.up);const fov=camera.fov,asp=camera.aspect;
  if(cams.length){const d=c=>Math.hypot(c[1]-h.x,-c[2]-h.y,c[3]-h.z),c=cams.reduce((a,b)=>d(b)<d(a)?b:a);camera.position.set(c[1],-c[2],c[3]);}
  else camera.position.set(h.x-6,h.y+4,h.z-6);
  camera.up.set(0,1,0);camera.lookAt(h);camera.fov=Math.max(14,Math.min(60,2*Math.atan(4/Math.max(1,camera.position.distanceTo(h)))*180/Math.PI));camera.aspect=SB.vit.VW/SB.vit.VH;camera.updateProjectionMatrix();C.followSky();camera.updateMatrixWorld();
  for(const [mesh] of tv.meshes)mesh.visible=false;
  if(temp)temp.visible=false;   /* l'ecran provisoire ne doit pas masquer le surfeur filme */
  const retablir=C.allege?C.allege():null;
  renderer.setRenderTarget(tv.rt);renderer.render(scene,camera);renderer.setRenderTarget(null);
  if(retablir)retablir();
  for(const [mesh] of tv.meshes)mesh.visible=true;
  if(temp)temp.visible=true;
  camera.position.copy(tv.pos);camera.quaternion.copy(tv.q);camera.up.copy(tv.up);camera.fov=fov;camera.aspect=asp;camera.updateProjectionMatrix();C.followSky();camera.updateMatrixWorld();
}

SB.concours={
  init(c){C=c;setInterval(maintenance,250);},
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
  state(){return G?{phase:G.phase,hote:G.hote,tour:G.tour,ordre:G.ordre.length,scores:G.ordre.map(id=>G.scores[id]||[]),spect:!!G.spect,peers:G.peers.size,fini:!!G.fini,ecrans:tv&&tv.on?tv.meshes.length:0}:{phase:null};},
  tick(dt){
    classement();if(!G||!C.R()||!C.Lv()||C.Lv().id!==G.level||G.phase==="charge")return;
    const now=performance.now();
    if(G.run&&!G.run.envoye&&G.depart&&SB.hold&&now>=G.depart){SB.hold=false;G.parti=now;C.toast(T("Partez !"),900);}
    if(G.run&&!G.run.envoye&&!SB.hold&&!C.S().running&&now-G.parti>30000)C.S().running=true;   /* pas parti : le chrono de la competition demarre */
    if(now-tPose>=100){tPose=now;G.room.pose(maPose());}
    for(const p of G.peers.values())if(!p.parti)V.animer(p,now,dt,C);
  }
};
setInterval(()=>{if(document.hidden&&G&&G.phase!=="charge"&&C.R())G.room.pose(maPose());},1000);
SB.i18n&&SB.i18n.add("en",{"Surfeur":"Rider","Meilleur":"Best","Au tour de":"Now riding:","Concours annule":"Contest cancelled","Concours complet ou deja commence":"Contest full or already started",
  "Personne n'a rejoint : run en solo":"Nobody joined: solo run","Concours : en attente de joueurs...":"Contest: waiting for players...","Commencer maintenant":"Start now","Inscrit au concours, en attente du signal...":"Signed up, waiting for the signal...",
  "Quitter":"Leave","Ex aequo":"Tie","Vainqueur":"Winner","Fermer":"Close","A toi ! Run":"Your turn! Run","Run abandonne : 0":"Run abandoned: 0","lance un concours freestyle sur":"is starting a freestyle contest on"});
})();
