/* sblive.js : parties en cours retransmises sur les ecrans du lobby (v230). Ajout du projet, pas du jeu d'origine.
   Tourne uniquement dans la vitrine (iframe ?showcase=1) : se connecte en SPECTATEUR a la salle relais d'une course ("c_...") ou d'un concours ("k_...")
   (lecture seule : le serveur ne relaie rien de ce que le spectateur envoie, et ne l'annonce pas aux joueurs), affiche les surfeurs avec ~200 ms de retard, interpoles,
   et indique la position du surfeur suivi (la camera de piste du niveau le filme). Sans serveur a jour (?spec ignore), la salle compterait un joueur de plus : sans effet sur le jeu. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
if(!/[?&]showcase=1/.test(location.search))return;
const O=SB.live={},ARRIERE=220,SILENCE=4000;
let room=null,N=null,ctx=null,peers=new Map(),suivi=null,tSuivi=0,dernier=0,nmsg=0;
const q1=[],q2=[];
function retirer(p){if(p.g&&p.g.parent)p.g.parent.remove(p.g);p.g=null;}
function recevoir(m){
  if(m.left){const p=peers.get(m.id);if(p){retirer(p);peers.delete(m.id);if(suivi===m.id)suivi=null;}return;}
  const d=m.d;if(!d||d.t!=="p"||typeof d.pid!=="string"||!Array.isArray(d.v)||d.v.length!==9||!d.v.every(Number.isFinite))return;
  let p=peers.get(d.pid);
  if(!p){if(peers.size>=12)return;p={n:String(d.n||"").slice(0,16),c:d.c,b:d.b,s:[],g:null,R:null,f:0};peers.set(d.pid,p);}
  p.s.push({t:performance.now(),d});if(p.s.length>12)p.s.shift();p.f=+d.f||0;dernier=performance.now();nmsg++;
}
function creer(p){
  const {THREE,world,boards}=ctx,ch=SB.RIDERS.includes(p.c)?p.c:SB.RIDERS[0],bd=boards.includes(p.b)?p.b:boards[0];
  const R=SB.makeRider(THREE,ch,bd),g=new THREE.Group();R.root.rotation.y=-Math.PI/2;g.add(R.root);g.visible=false;world.add(g);p.g=g;p.R=R;
}
function poser(R,d,dt){   /* meme lecture que sbversus.poser */
  R.root.scale.z=d.v[7]<0?-1:1;if(R.inner)R.inner.rotation.y=d.v[8];
  const couches=Array.isArray(d.a)?d.a.slice(0,8).map(l=>({c:String(l[0]),t:+l[1]||0,w:+l[2]||0,loop:l[3]===1})):[];
  if(d.w){if(R.puppet)R.puppet({tau:d.w[3]==null?1:d.w[3],ph:d.w[0],amp:d.w[1],run:d.w[2],from:couches.length?couches:null,mix:d.w[3]==null?1:d.w[4],dt});R.aPied=true;return;}
  R.root.rotation.y=-Math.PI/2;if(R.aPied){R.aPied=false;if(R.stand)R.stand();}
  if(couches.length)R.anim(couches,{roll:1,dt});
}
function afficher(p,now,dt){
  const s=p.s;if(!s.length)return false;
  const t=now-ARRIERE;while(s.length>2&&s[1].t<=t)s.shift();
  if(now-s[s.length-1].t>SILENCE){if(p.g)p.g.visible=false;return false;}
  if(!p.g)creer(p);
  const THREE=ctx.THREE,a=s[0],b=s[1]||a,t0=Math.max(a.t,b.t-200),k=b===a?1:Math.max(0,Math.min(1,(t-t0)/Math.max(1,b.t-t0))),A=a.d.v,B=b.d.v,L=i=>A[i]+(B[i]-A[i])*k;
  p.g.position.set(L(0),L(1),L(2));q1[0]=q1[0]||new THREE.Quaternion();q2[0]=q2[0]||new THREE.Quaternion();
  q1[0].set(A[3],A[4],A[5],A[6]);q2[0].set(B[3],B[4],B[5],B[6]);if(q1[0].dot(q2[0])<0){q2[0].x*=-1;q2[0].y*=-1;q2[0].z*=-1;q2[0].w*=-1;}
  p.g.quaternion.copy(q1[0].slerp(q2[0],k));p.g.visible=true;poser(p.R,b.d,dt);return true;
}
O.start=function(r,c){O.stop();room=r;ctx=c;peers=new Map();suivi=null;dernier=performance.now();nmsg=0;N=SB.net;
  if(!N||!N.enabled){O.err="hors ligne";return;}
  const go=()=>{if(room!==r)return;O.err="";O.ws=N.join(r,m=>{try{recevoir(m);}catch(e){console.error("sblive",e);}},{spec:true});};
  if(N.up===true)go();else Promise.resolve(N.check()).then(up=>{if(up)go();else O.err="hors ligne";});};   /* dans l'iframe le reseau n'est pas verifie au chargement */
O.stop=function(){if(O.ws){O.ws.close();O.ws=null;}for(const p of peers.values())retirer(p);peers=new Map();suivi=null;room=null;};
/* a chaque image : renvoie {x,y,z,vx,vz} du surfeur suivi (le plus avance parmi ceux qui bougent, avec hysteresis), ou null */
O.tick=function(dt){
  if(!room||!ctx)return null;const now=performance.now();let vus=[];
  for(const [id,p] of peers)if(afficher(p,now,dt))vus.push([id,p]);
  if(!vus.length)return null;
  if(!suivi||!vus.some(v=>v[0]===suivi)||(now-tSuivi>6000)){
    const best=vus.slice().sort((a,b)=>b[1].f-a[1].f)[0];
    const cur=vus.find(v=>v[0]===suivi);if(!cur||(best[0]!==suivi&&best[1].f>cur[1].f+0.04)||(now-tSuivi>6000&&!cur)){suivi=best[0];}tSuivi=now;}
  const p=peers.get(suivi);if(!p||!p.g)return null;
  const s=p.s,a=s[Math.max(0,s.length-2)].d.v,b=s[s.length-1].d.v,dtm=Math.max(0.05,(s[s.length-1].t-s[Math.max(0,s.length-2)].t)/1000);
  return {x:p.g.position.x,y:p.g.position.y,z:p.g.position.z,vx:(b[0]-a[0])/dtm,vz:(b[2]-a[2])/dtm,n:p.n,who:vus.map(v=>v[1].n)};};
O.idle=()=>performance.now()-dernier;   /* ms depuis le dernier message recu */
O.state=()=>({room,peers:peers.size,msgs:nmsg,err:O.err||""});
})();
