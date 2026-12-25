/* sbnet.js : client du serveur en ligne (dossier cloud/). Ajout du projet, pas du jeu d'origine.
   Tant que URL est vide, ou si le serveur ne repond pas, le jeu solo n'est pas affecte. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const URL_SERVEUR="https://supreme-snowboarding.hantacore-21a.workers.dev";
const N={url:URL_SERVEUR,get enabled(){return !!N.url;}};
const qs=o=>new URLSearchParams(o).toString();
const pipe=(data,T)=>new Response(new Blob([data]).stream().pipeThrough(new T("gzip")));
async function api(path,opt){const r=await fetch(N.url+path,opt);if(!r.ok)throw new Error("serveur "+r.status);return r;}
N.top=async(level,mode)=>(await api("/api/scores?"+qs({level,mode}))).json();
/* ghost : objet au format sb_ghosts_<niveau> */
N.submit=async(level,mode,name,value,ghost)=>{const body=await pipe(JSON.stringify(ghost),CompressionStream).arrayBuffer();
  return (await api("/api/scores?"+qs({level,mode,name,value}),{method:"POST",headers:{"Content-Type":"application/gzip"},body})).json();};
N.replay=async id=>{const buf=await (await api("/api/replays/"+encodeURIComponent(id))).arrayBuffer();return pipe(buf,DecompressionStream).json();};
/* temps reel : onMsg({id,d}) ou onMsg({id,left:true}) ; envoyer au plus 10 fois par seconde */
N.join=(level,onMsg)=>{const ws=new WebSocket(N.url.replace(/^http/,"ws")+"/salle/"+encodeURIComponent(level));let last=0;
  ws.onmessage=e=>{try{onMsg(JSON.parse(e.data));}catch(err){console.error("sbnet",err);}};
  return{send(d){const t=performance.now();if(ws.readyState===1&&t-last>=100){last=t;ws.send(JSON.stringify(d));}},close(){ws.close();}};};
/* pseudo demande une seule fois ; annuler = ne plus envoyer. ?pseudo=xxx dans l'adresse pour le changer */
N.pseudo=()=>{try{const q=new URLSearchParams(location.search).get("pseudo");if(q)localStorage.setItem("sb_pseudo",q.slice(0,16));
  let p=localStorage.getItem("sb_pseudo");if(p===null){p=(prompt(SB.t?SB.t("Pseudo pour le hall of fame en ligne (Annuler : ne pas envoyer)"):"Pseudo ?")||"").trim().slice(0,16);localStorage.setItem("sb_pseudo",p);}return p;}catch(e){return "";}};
/* fin d'epreuve : envoi differe (laisse l'ecran d'arrivee s'afficher) ; une panne du serveur est sans effet sur le jeu */
N.arrivee=(level,mode,value,ghost,toast)=>{const time=mode==="race"||mode==="trial";if(!N.enabled||value<(time?10:1))return;
  setTimeout(async()=>{const name=N.pseudo();if(!name)return;
    try{const r=await N.submit(level,mode,name,value,ghost);const i=r.top?r.top.findIndex(s=>s.id===r.id):-1;if(i>=0&&toast)toast("Hall of fame : "+(i+1)+(i?"e":"er"),3500);}
    catch(e){console.warn("sbnet",e);if(toast)toast("Hall of fame injoignable",2500);}},2500);};
SB.net=N;
})();
