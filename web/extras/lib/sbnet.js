/* sbnet.js : client du serveur en ligne (dossier cloud/). Ajout du projet, pas du jeu d'origine.
   Tant que URL est vide, ou si le serveur ne repond pas, le jeu solo n'est pas affecte. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const URL_SERVEUR="";   /* ex. "https://supreme-snowboarding.<compte>.workers.dev" */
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
SB.net=N;
})();
