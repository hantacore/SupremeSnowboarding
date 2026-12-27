/* sbpeers.js : voir les autres joueurs dans le lobby (preuve de concept). Ajout du projet, pas du jeu d'origine.
   Chacun envoie sa position et sa phase de marche a la salle du lobby (10 Hz en mouvement, 1 Hz a l'arret) ;
   les autres sont affiches avec environ 150 ms de retard, interpoles. Sans serveur, rien ne change pour le jeu. */
(function(){
const SB=window.SB;
if(!SB||!SB.net||!SB.net.enabled||window.top!==window)return;
const N=SB.net,DELAI=150,PERDU=10000,peers=new Map();
let salle=null,grp=null,dernier="",envoye=null,tSend=0,tRetry=0,ctx=null,recus=0,erreur="";
const nom=()=>{const a=N.account();if(a)return a.name;try{return localStorage.getItem("sb_pseudo")||"";}catch(e){return "";}};
function retirer(id){const p=peers.get(id);if(!p)return;peers.delete(id);if(grp)grp.remove(p.g);if(p.tag){p.tag.material.map.dispose();p.tag.material.dispose();}}
function vider(){for(const id of [...peers.keys()])retirer(id);}
function quitter(){if(salle){salle.close();salle=null;}vider();if(grp&&grp.parent)grp.parent.remove(grp);grp=null;}
function recevoir(m){
  try{traiter(m);}catch(e){erreur=String(e&&e.message||e).slice(0,120);console.error("sbpeers",e);}
}
function traiter(m){
  if(m.left){retirer(m.id);return;}
  recus++;
  const d=m.d;if(!d||!Array.isArray(d.p)||d.p.length!==12||!d.p.every(Number.isFinite)||!(d.p[0]||d.p[1]||d.p[2])||!ctx||!grp)return;
  let p=peers.get(m.id);const look=d.c+"|"+d.b+"|"+d.n;
  if(p&&p.look!==look){retirer(m.id);p=null;}
  if(!p){if(peers.size>=15)return;p=creer(d);p.look=look;peers.set(m.id,p);}
  p.s.push({t:performance.now(),v:d.p});if(p.s.length>12)p.s.shift();
}
function etiquette(THREE,text){
  const c=document.createElement("canvas");c.width=256;c.height=64;const x=c.getContext("2d");
  x.font="600 30px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.lineWidth=6;x.strokeStyle="rgba(0,0,0,.75)";x.fillStyle="#fff";
  x.strokeText(text,128,32);x.fillText(text,128,32);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,depthWrite:false,fog:false}));s.renderOrder=999;s.scale.set(2,.5,1);s.position.y=2.1;return s;
}
function creer(d){
  const {THREE,boards}=ctx,ch=SB.RIDERS.includes(d.c)?d.c:SB.RIDERS[0],bd=boards.includes(d.b)?d.b:boards[0];
  const R=SB.makeRider(THREE,ch,bd),g=new THREE.Group();R.root.rotation.y=-Math.PI/2;g.add(R.root);
  const tag=etiquette(THREE,String(d.n||(SB.t?SB.t("Invite"):"Invite")).slice(0,16));g.add(tag);g.visible=false;grp.add(g);
  return {g,R,tag,s:[]};
}
function afficher(p,now,dt){
  const s=p.s;if(!s.length)return;
  const t=now-DELAI;while(s.length>2&&s[1].t<=t)s.shift();
  const a=s[0],b=s[1]||a,t0=Math.max(a.t,b.t-200),k=b===a?1:Math.max(0,Math.min(1,(t-t0)/Math.max(1,b.t-t0)));
  const A=a.v,B=b.v,L=i=>A[i]+(B[i]-A[i])*k,{THREE}=ctx;
  p.g.position.set(L(0),L(1),L(2));
  p.g.quaternion.set(A[3],A[4],A[5],A[6]).slerp(new THREE.Quaternion(B[3],B[4],B[5],B[6]),k);p.g.visible=true;
  const R=p.R;R.root.scale.z=B[7]<0?-1:1;
  let ph=B[9]-A[9];ph-=Math.round(ph);   /* phase de marche cyclique (0..1) */
  if(R.puppet)R.puppet({tau:1,ph:((A[9]+ph*k)%1+1)%1,amp:L(10),run:L(11),mix:1,dt});
  if(R.inner)R.inner.rotation.y=B[8];
}
/* onglet masque : le jeu ne tourne plus, on signale quand meme sa presence pour ne pas disparaitre chez les autres */
setInterval(()=>{if(document.hidden&&salle&&envoye)salle.send(envoye);},2000);
/* appele a chaque image par le jeu */
function tick(dt,c){
  ctx=c;
  if(!c.lobby||N.up!==true){quitter();return;}
  const now=performance.now();
  if(!grp||grp.parent!==c.world){quitter();grp=new c.THREE.Group();c.world.add(grp);}
  if((!salle||salle.closed())&&now>=tRetry){if(salle)vider();tRetry=now+10000;salle=N.join("lobby",recevoir);}
  if(salle&&now-tSend>=100){
    const q=c.rider.quaternion,p=c.rider.position,r=v=>Math.round(v*1000)/1000;
    const msg={c:c.char,b:c.board,n:nom(),p:[r(p.x),r(p.y),r(p.z),r(q.x),r(q.y),r(q.z),r(q.w),c.R.root.scale.z<0?-1:1,r(c.R.inner?c.R.inner.rotation.y:0),r(c.WK.ph||0),r(c.WK.amp||0),r(c.WK.rb||0)]};
    const txt=JSON.stringify(msg);
    if(txt!==dernier||now-tSend>=1000){if(salle.send(msg)){envoye=msg;dernier=txt;tSend=now;}}
  }
  for(const [id,p] of peers){if(p.s.length&&now-p.s[p.s.length-1].t>PERDU)retirer(id);else afficher(p,now,dt);}
}
/* diagnostic affiche dans le panneau en ligne */
function diag(){const T=s=>SB.t?SB.t(s):s;
  if(!ctx||!ctx.lobby)return T("Surfeurs du lobby : vous n'etes pas dans le lobby");
  const etat=salle&&salle.open()?T("salle connectee"):T("salle non connectee");
  return T("Surfeurs du lobby")+" : "+etat+", "+T("messages recus")+" "+recus+", "+T("affiches")+" "+peers.size+(erreur?" - "+erreur:"");}
SB.peers={etiquette,diag,tick,get count(){return peers.size;},list:()=>[...peers.values()]};
})();
