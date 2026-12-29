/* sbnet.js : client du serveur en ligne (dossier cloud/). Ajout du projet, pas du jeu d'origine.
   Tant que URL est vide, ou si le serveur ne repond pas, le jeu solo n'est pas affecte. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const URL_SERVEUR="https://supreme-snowboarding.hantacore-21a.workers.dev";
const N={url:URL_SERVEUR,get enabled(){return !!N.url;}};
const qs=o=>new URLSearchParams(o).toString();
const pipe=(data,T)=>new Response(new Blob([data]).stream().pipeThrough(new T("gzip")));
/* disponibilite du reseau : N.up = true (serveur joignable), false (hors ligne), null (pas encore verifie).
   navigator.onLine ne voit que la carte reseau : on interroge donc aussi le serveur. Pas de sondage tant que tout va bien (quota),
   nouvelles tentatives de plus en plus espacees (5 a 60 s) tant que ca ne va pas. */
const ecoutes=[];let enCours=null,retard=5000,minuterie=0;
N.up=null;
N.onState=fn=>{ecoutes.push(fn);if(N.up!==null)fn(N.up);};
function etat(up){clearTimeout(minuterie);
  if(up)retard=5000;else if(navigator.onLine){minuterie=setTimeout(N.check,retard);retard=Math.min(60000,retard*2);}   /* carte coupee : on attend l'evenement "online" */
  if(up===N.up)return;N.up=up;for(const fn of ecoutes){try{fn(up);}catch(e){console.error("sbnet",e);}}}
const delai=ms=>{const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal;};
N.check=()=>{
  if(!N.enabled||navigator.onLine===false){etat(false);return Promise.resolve(false);}
  return enCours||(enCours=fetch(N.url+"/api/scores?level=n_lobby&mode=race",{cache:"no-store",signal:delai(5000)}).then(r=>r.ok,()=>false).then(up=>{enCours=null;up=up&&navigator.onLine!==false;etat(up);return up;}));};
addEventListener("online",()=>{retard=5000;N.check();});
addEventListener("offline",()=>etat(false));
async function api(path,opt){let r;try{r=await fetch(N.url+path,Object.assign({signal:delai(20000)},opt));}catch(e){N.check();throw e;}if(!r.ok){let m="";try{m=(await r.json()).error;}catch(e){}const err=new Error(m||"serveur "+r.status);err.status=r.status;throw err;}return r;}
/* compte : {name,token} garde dans le navigateur (le mot de passe n'est jamais garde) */
N.account=()=>{try{return JSON.parse(localStorage.getItem("sb_account")||"null");}catch(e){return null;}};
N.logout=()=>{try{localStorage.removeItem("sb_account");}catch(e){}};
N.auth=async(what,name,password)=>{const a=await (await api("/api/"+(what==="register"?"register":"login"),{method:"POST",body:JSON.stringify({name,password})})).json();
  localStorage.setItem("sb_account",JSON.stringify(a));return a;};
N.top=async(level,mode)=>(await api("/api/scores?"+qs({level,mode}))).json();
/* ghost : objet au format sb_ghosts_<niveau> */
N.submit=async(level,mode,name,value,ghost)=>{const body=await pipe(JSON.stringify(ghost),CompressionStream).arrayBuffer();
  return (await api("/api/scores?"+qs({level,mode,name,value}),{method:"POST",headers:Object.assign({"Content-Type":"application/gzip"},N.account()?{Authorization:"Bearer "+N.account().token}:{}),body})).json();};
N.replay=async id=>{const buf=await (await api("/api/replays/"+encodeURIComponent(id))).arrayBuffer();return pipe(buf,DecompressionStream).json();};
/* temps reel : onMsg({id,d}) ou onMsg({id,left:true}) ; envoyer au plus 10 fois par seconde */
N.join=(level,onMsg,opt)=>{const ws=new WebSocket(N.url.replace(/^http/,"ws")+"/salle/"+encodeURIComponent(level)+(opt&&opt.spec?"?spec=1":""));let last=0;
  ws.onmessage=e=>{try{onMsg(JSON.parse(e.data));}catch(err){console.error("sbnet",err);}};
  return{send(d){const t=performance.now();if(ws.readyState!==1||t-last<90)return false;last=t;ws.send(JSON.stringify(d));return true;},closed:()=>ws.readyState>1,open:()=>ws.readyState===1,close(){ws.onmessage=null;ws.close();}};};
/* pseudo demande une seule fois ; annuler = ne plus envoyer. ?pseudo=xxx dans l'adresse pour le changer */
N.pseudo=()=>{try{const q=new URLSearchParams(location.search).get("pseudo");if(q)localStorage.setItem("sb_pseudo",q.slice(0,16));
  let p=localStorage.getItem("sb_pseudo");if(p===null){p=(prompt(SB.t?SB.t("Pseudo pour le hall of fame en ligne (Annuler : ne pas envoyer)"):"Pseudo ?")||"").trim().slice(0,16);localStorage.setItem("sb_pseudo",p);}return p;}catch(e){return "";}};
/* fin d'epreuve : envoi differe (laisse l'ecran d'arrivee s'afficher) ; une panne du serveur est sans effet sur le jeu */
N.arrivee=(level,mode,value,ghost,toast)=>{const time=mode==="race"||mode==="trial";if(!N.enabled||value<(time?10:1))return;
  setTimeout(async()=>{
    if(!await N.check()){let connu=!!N.account();try{connu=connu||!!localStorage.getItem("sb_pseudo");}catch(e){}   /* hors ligne : ni question ni attente */
      if(connu&&toast)toast(navigator.onLine===false?"Hors ligne : score non envoye au hall of fame":"Serveur indisponible : score non envoye au hall of fame",3500);return;}
    const a=N.account(),name=a?a.name:N.pseudo();if(!name)return;
    try{const r=await N.submit(level,mode,name,value,ghost);const i=r.top?r.top.findIndex(s=>s.id===r.id):-1;if(i>=0&&toast)toast("Hall of fame : "+(i+1)+(i?"e":"er"),3500);}
    catch(e){console.warn("sbnet",e);if(e.status===403&&a)N.logout();if(toast)toast(e.status===403?"Pseudo reserve : connectez-vous (bouton en haut a gauche)":"Hall of fame injoignable",3500);}},2500);};
SB.net=N;
if(window.top===window)N.check();
})();
