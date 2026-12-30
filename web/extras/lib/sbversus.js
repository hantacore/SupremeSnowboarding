/* sbversus.js : course en ligne. Ajout du projet, pas du jeu d'origine.
   Quand un joueur demarre une course et que d'autres sont en ligne, il les invite pendant 10 s ; ceux qui acceptent
   sont places sur la ligne de depart, on attend qu'ils aient charge la piste, puis decompte commun. Personne : course normale contre l'IA.
   Tout passe par les salles relais du serveur : "course_annonces" (invitations) et "c_<course>" (une salle par course).
   Celui qui a lance la course (l'hote) distribue les places et donne le depart. */
(function(){
const SB=window.SB;
if(!SB||!SB.net||!SB.net.enabled||window.top!==window)return;
const N=SB.net,INVITE=10000,ATTENTE=30000,ARRIERE=150;
const PLACES=[0,1.7,-1.7,3.4,-3.4,5.1,-5.1,6.8,-6.8,8.5,-8.5,10.2,-10.2,11.9,-11.9,13.6];
const T=(s,v)=>SB.t?SB.t(s,v):s;
let G=null,ann=null,annRetry=0,S_=null,invit=null,boite=null,tableau=null;
const vues=new Set(),pid=Math.random().toString(36).slice(2,10);
const moi=()=>{const a=N.account();if(a)return a.name;try{return localStorage.getItem("sb_pseudo")||T("Invite");}catch(e){return T("Invite");}};
const accueil=()=>{const h=document.getElementById("home");return !!(h&&getComputedStyle(h).display!=="none");};
const r3=v=>Math.round(v*1000)/1000;

/* salle avec file d'attente : le relais limite a un message toutes les 90 ms, les ordres ne doivent pas se perdre */
function salle(nom,recu){
  const file=[],s=N.join(nom,m=>{try{recu(m);}catch(e){console.error("sbversus",e);}});let ferme=false,pose=null,h=0;
  /* les ordres passent d'abord ; la derniere pose reste en attente jusqu'a son envoi (images lentes comprises) */
  const vider=()=>{if(file.length){if(s.send(file[0]))file.shift();}else if(pose){if(s.send(pose))pose=null;}else if(ferme){clearInterval(h);s.close();}if(s.closed())clearInterval(h);};
  h=setInterval(vider,100);
  return {ordre:d=>file.push(d),pose:d=>{pose=d;vider();},ouverte:()=>s.open(),close:()=>s.closed(),fermer:()=>{ferme=true;}};
}

/* ---------- affichage ---------- */
function div(css){const d=document.createElement("div");d.setAttribute("data-notr","");d.style.cssText=css;for(const ev of ["pointerdown","keydown","keyup"])d.addEventListener(ev,e=>e.stopPropagation());document.body.appendChild(d);return d;}
function bouton(txt,f){const b=document.createElement("button");b.textContent=txt;b.style.cssText="margin:8px 4px 0;padding:9px 16px;font-size:15px;border:0;border-radius:8px;background:#2f7de1;color:#fff;cursor:pointer";b.onclick=()=>{b.blur();f();};return b;}
function panneau(cle,texte,boutons){
  if(!boite)boite=div("position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:40;display:none;text-align:center;background:rgba(12,24,44,.9);color:#fff;border-radius:12px;padding:12px 16px;font:15px system-ui,sans-serif;max-width:90vw;white-space:pre-line");
  if(!cle){boite.style.display="none";boite.dataset.k="";return;}
  if(boite.dataset.k!==cle){boite.dataset.k=cle;boite.textContent="";boite.append(document.createElement("div"),...boutons.map(([t,f])=>bouton(t,f)));}
  boite.firstChild.textContent=texte;boite.style.display="";
}
function classement(){
  if(!tableau)tableau=div("position:fixed;right:8px;top:35%;z-index:19;display:none;background:rgba(12,24,44,.7);color:#fff;border-radius:10px;padding:8px 10px;font:13px system-ui,sans-serif;white-space:pre;pointer-events:none");
  if(!G||(G.phase!=="course"&&G.phase!=="decompte")||!G.peers.size){tableau.style.display="none";return;}
  const c=S_,S=c.S(),l=[{n:T("Toi"),T:S.done?S.t:0,f:c.frac()}];
  for(const p of G.peers.values())l.push({n:p.n,T:p.T,f:p.f,parti:p.parti});
  l.sort((a,b)=>a.T&&b.T?a.T-b.T:a.T?-1:b.T?1:b.f-a.f);
  const fmt=t=>Math.floor(t/60)+":"+(t%60).toFixed(1).padStart(4,"0");
  tableau.textContent=l.map((x,i)=>(i+1)+". "+x.n+"  "+(x.T?fmt(x.T):x.parti?T("abandon"):Math.round(100*x.f)+" %")).join("\n");tableau.style.display="";
}

/* ---------- surfeurs des autres ---------- */
function retirer(p){if(p.g&&p.g.parent)p.g.parent.remove(p.g);p.g=null;}
function creer(p,c){
  const THREE=c.THREE,boards=c.boards(),ch=SB.RIDERS.includes(p.c)?p.c:SB.RIDERS[0],bd=boards.includes(p.b)?p.b:boards[0];
  const RG=SB.makeRider(THREE,ch,bd),g=new THREE.Group();RG.root.rotation.y=-Math.PI/2;g.add(RG.root);
  if(SB.peers&&SB.peers.etiquette)g.add(SB.peers.etiquette(THREE,p.n));
  g.visible=false;c.world().add(g);p.g=g;p.R=RG;
}
function animer(p,now,dt,c){
  c=c||S_;const s=p.s;if(!s.length)return;
  const THREE=c.THREE,t=now-ARRIERE;while(s.length>2&&s[1].t<=t)s.shift();
  if(p.g&&p.g.parent!==c.world())p.g=null;
  if(!p.g)creer(p,c);
  const a=s[0],b=s[1]||a,t0=Math.max(a.t,b.t-200),k=b===a?1:Math.max(0,Math.min(1,(t-t0)/Math.max(1,b.t-t0))),A=a.d.v,B=b.d.v,L=i=>A[i]+(B[i]-A[i])*k;
  p.g.position.set(L(0),L(1),L(2));p.g.quaternion.set(A[3],A[4],A[5],A[6]).slerp(new THREE.Quaternion(B[3],B[4],B[5],B[6]),k);p.g.visible=true;
  poser(p.R,b.d,dt);
}
/* pose d'un surfeur distant : a pied (w) ou sur la planche (a : couches d'animation) */
function poser(R,d,dt){
  R.root.scale.z=d.v[7]<0?-1:1;if(R.inner)R.inner.rotation.y=d.v[8];
  const couches=Array.isArray(d.a)?d.a.slice(0,8).map(l=>({c:String(l[0]),t:+l[1]||0,w:+l[2]||0,loop:l[3]===1})):[];
  if(d.w){if(R.puppet)R.puppet({tau:d.w[3]==null?1:d.w[3],ph:d.w[0],amp:d.w[1],run:d.w[2],from:couches.length?couches:null,mix:d.w[3]==null?1:d.w[4],dt});R.aPied=true;return;}
  /* la marche tourne le personnage vers l'avant et lui met la planche sous le bras : on remet la position de glisse */
  R.root.rotation.y=-Math.PI/2;if(R.aPied){R.aPied=false;if(R.stand)R.stand();}
  if(couches.length)R.anim(couches,{roll:1,dt});
}
function maPose(){
  const c=S_,S=c.S(),R=c.R(),WK=c.WK(),p=c.rider.position,q=c.rider.quaternion;
  return {t:"p",pid,n:moi(),c:c.char(),b:c.board(),ready:G.phase!=="charge"?1:0,f:r3(c.frac()),T:S.done?r3(S.t):0,
    v:[r3(p.x),r3(p.y),r3(p.z),r3(q.x),r3(q.y),r3(q.z),r3(q.w),R.root.scale.z<0?-1:1,r3(R.inner?R.inner.rotation.y:0)],
    w:WK.st?[r3(WK.ph||0),r3(WK.amp||0),r3(WK.rb||0),r3(WK.st===2?1:WK.tau),r3(WK.st===2?1:WK.mix)]:null,
    a:WK.st===2?[]:(c.AN.last||[]).slice(0,8).map(l=>[l.c,r3(l.t),Math.round(l.w*100)/100,l.loop?1:0])};
}

/* ---------- deroulement ---------- */
function quitter(msg){
  if(!G)return;const g=G;G=null;SB.hold=false;
  if(g.room){g.room.ordre(g.hote&&g.phase!=="course"?{t:"cancel",pid}:{t:"bye",pid});g.room.fermer();}
  for(const p of g.peers.values())retirer(p);
  panneau(null);classement();if(msg)S_.toast(msg,2500);
}
function ouvrir(id,level,hote){
  G={id,level,hote,phase:hote?"invitation":"charge",peers:new Map(),places:{},debut:performance.now(),vuHote:performance.now(),tic:0,top:0,compte:0};
  if(hote)G.places[pid]=0;
  G.room=salle("c_"+id,m=>recevoir(m));
}
function recevoir(m){
  if(!G)return;const d=m.d;if(m.left||!d||typeof d.pid!=="string"||d.pid===pid)return;
  if(d.t==="p"||d.t==="hello"){   /* hello : joueur encore en train de charger la piste */
    const pose=d.t==="p";if(pose&&(!Array.isArray(d.v)||d.v.length!==9||!d.v.every(Number.isFinite)))return;
    let p=G.peers.get(d.pid);
    if(!p){if((G.hote&&(G.phase==="course"||G.phase==="decompte"))||G.peers.size>=15)return;
      p={n:String(d.n||"").slice(0,16),c:d.c,b:d.b,s:[],g:null,T:0,f:0,ready:false};G.peers.set(d.pid,p);
      if(G.hote){let i=1;const prises=Object.values(G.places);while(prises.includes(i))i++;G.places[d.pid]=i;G.tic=0;}}
    if(pose){p.s.push({t:performance.now(),d});if(p.s.length>12)p.s.shift();p.ready=!!d.ready;}p.T=+d.T||0;p.f=+d.f||0;p.vu=performance.now();p.parti=false;
    return;
  }
  if(d.t==="bye"){const p=G.peers.get(d.pid);
    if(!G.hote&&d.pid===G.pidHote&&G.phase!=="course"){quitter(T("Course en ligne annulee"));return;}
    if(p){retirer(p);p.s=[];p.parti=true;if(G.phase!=="course"){G.peers.delete(d.pid);delete G.places[d.pid];}}return;}
  if(G.hote)return;
  if(d.t==="cancel"){quitter(T("Course en ligne annulee"));return;}
  if(d.t==="grid"&&d.g){G.pidHote=d.pid;G.vuHote=performance.now();G.places=d.g;if(G.phase==="grille"&&G.places[pid]!==G.maPlace)aLaPlace();}
  if(d.t==="go"&&G.phase==="grille")depart();
}
function aLaPlace(){
  const c=S_,L=c.Lv(),i=G.places[pid]||0;G.maPlace=G.places[pid];
  const yaw=c.startYaw(),o=PLACES[i%PLACES.length];
  c.place(L.start[0]+Math.cos(yaw)*o,L.start[1]-Math.sin(yaw)*o,yaw,0);
}
function depart(){G.phase="decompte";G.compte=performance.now()+3000;S_.sansIA();}
/* invitation : lancee a chaque (re)depart d'une course quand quelqu'un d'autre est en ligne */
function inviter(){
  const c=S_,L=c.Lv();
  if(!L||L.lobby||SB.modes.get(L.id)!=="race"||!ann||!ann.ouverte()||accueil()||(window.__edit&&window.__edit.on))return;
  if(!SB.online||SB.online.count()<2)return;
  ouvrir(pid+Math.random().toString(36).slice(2,6),L.id,true);G.fin=performance.now()+INVITE;SB.hold=true;aLaPlace();
}
function accepter(){
  if(!invit||performance.now()>invit.fin||accueil())return false;
  const v=invit;invit=null;panneau(null);quitter();
  if(v.k==="concours"){if(SB.concours)SB.concours.rejoindre(v);return true;}
  ouvrir(v.r,v.level,false);G.pidHote=v.pid;SB.modes.set("race");S_.charger(v.level);return true;
}
function maintenance(){
  const now=performance.now();
  if(!S_)return;
  if(N.up===true&&(!ann||ann.close())&&now>=annRetry){annRetry=now+10000;ann=salle("course_annonces",annonce);}
  if(!G){
    if(invit){const reste=Math.ceil((invit.fin-now)/1000),L=S_.liste().find(l=>l[0]===invit.level);
      if(reste<=0||accueil()){panneau(null);invit=null;}
      else panneau("inv"+invit.r,invit.n+" "+T(invit.k==="concours"?"lance un concours freestyle sur":"lance une course sur")+" "+(L?L[1]:invit.level)+"\n"+T("Rejoindre ?")+" ("+reste+" s)\n"+T("Entree ou Start a la manette"),[[T("Rejoindre"),accepter],[T("Ignorer"),()=>{invit=null;panneau(null);}]]);}
    return;
  }
  const L=S_.Lv();
  if(G.hote){
    if(now>=G.tic){G.tic=now+1000;G.room.ordre({t:"grid",pid,g:G.places});
      if(G.phase==="invitation")ann.ordre({t:"inv",pid,r:G.id,level:G.level,n:moi(),ms:Math.max(0,Math.round(G.fin-now))});}
    if(G.phase!=="course"&&G.phase!=="decompte")for(const [id,p] of G.peers)if(now-p.vu>ATTENTE){retirer(p);G.peers.delete(id);delete G.places[id];}
    if(G.phase==="invitation"){
      if(now>=G.fin){if(!G.peers.size){quitter(T("Personne n'a rejoint : course contre l'IA"));return;}G.phase="attente";}
      else panneau("hote",T("En attente de joueurs...")+" ("+Math.ceil((G.fin-now)/1000)+" s)"+[...G.peers.values()].map(p=>"\n+ "+p.n).join(""),[[T("Partir maintenant"),()=>{if(G)G.fin=performance.now();}]]);
    }
    if(G.phase==="attente"){
      if(!G.peers.size){quitter(T("Personne n'a rejoint : course contre l'IA"));return;}
      if([...G.peers.values()].every(p=>p.ready)||now>G.fin+ATTENTE){G.room.ordre({t:"go",pid});depart();}
      else panneau("att",T("Chargement de la piste chez les autres joueurs..."),[[T("Annuler"),()=>quitter()]]);
    }
  }else{
    if(G.phase==="charge"){
      if(L&&L.id===G.level&&G.charge){G.phase="grille";SB.hold=true;S_.sansIA();aLaPlace();}
      else if(now-G.debut>ATTENTE){quitter(T("Course en ligne annulee"));return;}
      else if(!L||L.id!==G.level)S_.charger(G.level);
    }
    if(G.phase==="charge"&&now>=(G.salut||0)){G.salut=now+1000;G.room.ordre({t:"hello",pid,n:moi(),c:S_.char(),b:S_.board()});}
    if(G.phase==="grille")panneau("grille",T("Sur la ligne de depart, en attente du signal..."),[[T("Annuler"),()=>quitter()]]);
    if((G.phase==="charge"||G.phase==="grille")&&now-G.vuHote>ATTENTE){quitter(T("Course en ligne annulee"));return;}
  }
}
function annonce(m){
  const d=m.d;if(m.left||!d||(d.t!=="inv"&&d.t!=="invc")||typeof d.r!=="string"||!/^[a-z0-9]{1,30}$/.test(d.r)||d.pid===pid||!(d.ms>500))return;
  if(G&&G.id===d.r)return;if(!S_.liste().some(l=>l[0]===d.level))return;
  if(invit&&invit.r===d.r){invit.fin=performance.now()+Math.min(INVITE,d.ms);return;}
  if(vues.has(d.r))return;vues.add(d.r);
  invit={k:d.t==="invc"?"concours":"course",r:d.r,level:d.level,pid:d.pid,n:String(d.n||"").slice(0,16),fin:performance.now()+Math.min(INVITE,d.ms)};
}
let tPose=0;
SB.versus={
  poser,animer,abandonner:()=>quitter(),
  util:{pid,moi,accueil,salle,bouton,annoncer:d=>{if(ann)ann.ordre(d);},prete:()=>!!(ann&&ann.ouverte())},
  init(c){S_=c;setInterval(maintenance,250);},
  /* appele a la fin de chaque reset() du jeu (chargement d'une piste, touche R) */
  onReset(){
    const L=S_&&S_.Lv();if(!L)return;
    if(G&&G.phase==="charge"){if(L.id===G.level){G.charge=true;SB.hold=true;S_.sansIA();}return;}
    if(G)quitter();
    setTimeout(()=>{if(!G&&S_.Lv()===L)inviter();},0);
  },
  accept:accepter,
  liveRoom(){return G&&(G.phase==="course"||G.phase==="decompte")&&G.peers.size?"c_"+G.id:"";},   /* v230 : salle de la course en cours, annoncee a la presence (diffusion vers le lobby) */
  active(){return !!(G&&(G.phase==="course")&&G.peers.size);},
  times(){return G?[...G.peers.values()].map(p=>p.T).filter(t=>t>0):[];},
  count(){return G?G.peers.size:0;},
  state(){return G?{phase:G.phase,hote:G.hote,peers:[...G.peers.values()].map(p=>({n:p.n,f:p.f,T:p.T,vis:!!(p.g&&p.g.visible),pos:p.g&&p.g.position.toArray()}))}:{phase:null,invit:!!invit};},
  /* appele a chaque image par le jeu */
  tick(dt){
    classement();if(!G||!S_.R())return;
    const now=performance.now(),L=S_.Lv();
    if(G.phase!=="charge"&&(!L||L.id!==G.level)){quitter();return;}
    if(G.phase==="decompte"){const reste=Math.ceil((G.compte-now)/1000);
      if(reste>0)panneau("cpt",T("Depart dans")+" "+reste,[]);
      else{G.phase="course";SB.hold=false;S_.S().running=true;panneau(null);S_.toast(T("Partez !"),900);}}
    if(G.phase!=="charge"){
      if(now-tPose>=100){tPose=now;G.room.pose(maPose());}
      for(const p of G.peers.values())if(!p.parti){if(G.phase==="course"&&now-p.vu>15000){retirer(p);p.s=[];p.parti=true;}else animer(p,now,dt);}
      if(G.phase==="course"&&!S_.S().done&&!S_.S().winSnd&&SB.snd&&SB.snd.fx&&[...G.peers.values()].some(p=>p.T)){S_.S().winSnd=1;SB.snd.fx("fs_winner",1);}   /* v238 : premier arrive (adversaire en ligne) */
      if(G.phase==="course"&&!S_.S().done){const me=S_.frac();S_.S().rank=1+[...G.peers.values()].filter(p=>p.T||p.f>me).length;}
    }
  }
};
/* onglet masque : le jeu ne tourne plus, on continue de signaler sa presence dans la course */
setInterval(()=>{if(document.hidden&&G&&G.phase!=="charge"&&S_.R())G.room.pose(maPose());},1000);
addEventListener("keydown",e=>{if((e.code==="Enter"||e.code==="NumpadEnter")&&!e.repeat&&accepter()){e.preventDefault();e.stopImmediatePropagation();}},true);
SB.i18n&&SB.i18n.add("en",{"Toi":"You","abandon":"retired","lance une course sur":"is starting a race on","Rejoindre ?":"Join?","Rejoindre":"Join","Ignorer":"Ignore","Entree ou Start a la manette":"Enter or Start on a gamepad",
  "Course en ligne annulee":"Online race cancelled","Personne n'a rejoint : course contre l'IA":"Nobody joined: race against the AI","En attente de joueurs...":"Waiting for players...","Partir maintenant":"Start now","Annuler":"Cancel",
  "Chargement de la piste chez les autres joueurs...":"The other players are loading the track...","Sur la ligne de depart, en attente du signal...":"On the start line, waiting for the signal...","Depart dans":"Start in","Partez !":"Go!"});
})();
