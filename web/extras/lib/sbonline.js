/* sbonline.js : panneau "En ligne" (compte, joueurs connectes et leur piste). Ajout du projet, pas du jeu d'origine.
   La connexion s'ouvre au chargement ; si le serveur ne repond pas, le jeu n'est pas affecte. */
(function(){
const SB=window.SB;
if(!SB||!SB.net||!SB.net.enabled||window.top!==window)return;   /* pas dans la vitrine (iframe) */
const N=SB.net;let ws=null,players=[],you=-1,sent="",wait=2000,panel,btn,msg="",creer=false;
const T=(s,v)=>SB.t?SB.t(s,v):s;
/* anglais (source : francais), messages du serveur compris. Les pseudos sont marques data-notr : jamais traduits. */
if(SB.i18n)SB.i18n.add("en",{
"En ligne":"Online","Surfeurs du lobby : vous n'etes pas dans le lobby":"Lobby riders: you are not in the lobby","Surfeurs du lobby":"Lobby riders","salle connectee":"room connected","salle non connectee":"room not connected","messages recus":"messages received","affiches":"shown","Connexion au serveur...":"Connecting to the server...","Hors ligne : le jeu reste jouable":"Offline: the game is still playable",
"Serveur indisponible : le jeu reste jouable":"Server unavailable: the game is still playable","Serveur indisponible : score non envoye au hall of fame":"Server unavailable: score not sent to the hall of fame",
"Hors ligne : score non envoye au hall of fame":"Offline: score not sent to the hall of fame","Joueurs en ligne":"Players online","(vous)":"(you)","Invite":"Guest","Connecte :":"Signed in:",
"Pseudo":"Nickname","Mot de passe (8 min.)":"Password (8 min.)","Confirmer le mot de passe":"Confirm password",
"Connexion":"Sign in","Creer un compte":"Create an account","Creer le compte":"Create account","J'ai deja un compte":"I already have an account","Se deconnecter":"Sign out",
"Les deux mots de passe sont differents":"The two passwords do not match",
"Choisissez un mot de passe propre au jeu : il ne peut pas etre recupere.":"Use a password just for this game: it cannot be recovered.",
"Serveur injoignable":"Server unreachable","Hall of fame injoignable":"Hall of fame unreachable",
"Pseudo reserve : connectez-vous (bouton en haut a gauche)":"Reserved nickname: sign in (top left button)",
"Pseudo pour le hall of fame en ligne (Annuler : ne pas envoyer)":"Nickname for the online hall of fame (Cancel: do not send)",
"Hall of fame : {n}er":"Hall of fame: #{n}","Hall of fame : {n}e":"Hall of fame: #{n}",
"requete invalide":"invalid request","pseudo : 2 a 16 lettres, chiffres, espaces . _ -":"nickname: 2 to 16 letters, digits, spaces . _ -",
"mot de passe : 8 caracteres minimum":"password: at least 8 characters","pseudo deja reserve":"nickname already taken","pseudo reserve":"reserved nickname",
"inscriptions fermees":"sign-up is closed","trop d'essais, reessayer dans 15 minutes":"too many attempts, try again in 15 minutes","pseudo ou mot de passe incorrect":"wrong nickname or password"});
const level=()=>SB.modes&&SB.modes.levelId;
const levelName=id=>{const L=SB.levels&&SB.levels[id];return L&&L.name?(SB.t?SB.t(L.name):L.name):id;};
const guest=()=>{try{return localStorage.getItem("sb_pseudo")||"";}catch(e){return "";}};
const live=()=>{try{return (SB.versus&&SB.versus.liveRoom&&SB.versus.liveRoom())||(SB.concours&&SB.concours.liveRoom&&SB.concours.liveRoom())||"";}catch(e){return "";}};
let sentLive="";
function hello(full){const l=level();if(!ws||ws.readyState!==1||!l)return;const d={level:l};
  if(full){const a=N.account();if(a)d.token=a.token;d.name=guest();}sentLive=live();if(sentLive)d.live=sentLive;ws.send(JSON.stringify(d));sent=l;}   /* v230 : d.live = salle de la partie en cours (le lobby peut la regarder) */
let attente=0,pingSansReponse=false;
function couper(){clearTimeout(attente);if(!ws)return;ws.onopen=ws.onmessage=ws.onclose=null;try{ws.close();}catch(e){}ws=null;players=[];sent="";render();}
function connect(){
  couper();if(N.up!==true)return;pingSansReponse=false;
  ws=new WebSocket(N.url.replace(/^http/,"ws")+"/presence");sent="";
  ws.onopen=()=>{wait=2000;hello(true);};
  ws.onmessage=e=>{if(e.data==="pong"){pingSansReponse=false;return;}try{const d=JSON.parse(e.data);players=d.players;you=d.you;}catch(err){return;}render();};
  ws.onclose=()=>{players=[];render();N.check();attente=setTimeout(connect,wait);wait=Math.min(60000,wait*2);};
}
setInterval(()=>{const l=level();if(l&&(l!==sent||live()!==sentLive))hello(!sent);},1000);
/* coupure silencieuse (wifi sans internet) : pas de reponse au ping precedent = on reprend la connexion */
setInterval(()=>{if(!ws||ws.readyState!==1)return;if(pingSansReponse){N.check();connect();return;}pingSansReponse=true;ws.send("ping");},30000);
const el=(tag,text,css)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(css)e.style.cssText=css;return e;};
function render(){
  if(!btn)return;btn.textContent="\u{1F465}"+(players.length||"");btn.style.opacity=N.up===false?".45":"";
  if(panel.style.display==="none")return;
  diagnostic();
  const list=panel.querySelector(".list");list.textContent="";
  if(!players.length)list.append(el("div",T(N.up!==false?"Connexion au serveur...":navigator.onLine===false?"Hors ligne : le jeu reste jouable":"Serveur indisponible : le jeu reste jouable"),"opacity:.7"));
  players.forEach((p,i)=>{const row=el("div",null,"display:flex;justify-content:space-between;gap:12px;padding:2px 0");
    const who=el("span",null,"color:"+(p.account?"#7ee08a":"#ddd"));
    const nom=el("span",!p.account&&p.name==="Invite"?T("Invite"):p.name);nom.setAttribute("data-notr","");
    who.append("\u25CF ",nom,i===you?" "+T("(vous)"):"");row.append(who,el("span",levelName(p.level),"opacity:.75"));list.append(row);});
}
function diagnostic(){const d=panel.querySelector(".diag");d.textContent=(SB.peers?SB.peers.diag():"")+" \u00b7 v"+(SB.version||"?");}
setInterval(()=>{if(panel&&panel.style.display!=="none")diagnostic();},1000);
SB.online={lives:()=>{const m=new Map();players.forEach((p,i)=>{if(i!==you&&p.live&&/^[ck]_[a-z0-9]{4,40}$/i.test(p.live)&&p.level&&!m.has(p.live))m.set(p.live,{room:p.live,level:p.level,n:0,names:[]});const e=p.live&&m.get(p.live);if(e){e.n++;e.names.push(p.name);}});return [...m.values()];},   /* v230 : parties en cours (course / concours) a regarder */
  count:()=>players.length,levels:()=>players.filter((p,i)=>i!==you&&p.level&&!/lobby/.test(p.level)).map(p=>p.level)};   /* v228 : pistes ou d'autres joueurs jouent en ce moment (vitrine du lobby) */
function account(){
  const box=panel.querySelector(".acc");box.textContent="";
  const a=N.account(),bs="margin:6px 6px 0 0;padding:5px 9px;border-radius:7px;cursor:pointer";
  if(a){const out=el("button",T("Se deconnecter"),bs);out.onclick=()=>{N.logout();msg="";account();ws&&ws.close();};
    const who=el("div"),nom=el("b",a.name);nom.setAttribute("data-notr","");who.append(T("Connecte :")+" ",nom);box.append(who,out);return;}
  if(N.up===false)return;   /* sans serveur, pas de formulaire de connexion */
  const form=el("form"),is="display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:5px";
  const champ=(type,ph,auto)=>{const i=el("input");i.type=type;i.placeholder=T(ph);i.autocomplete=auto;i.style.cssText=is;return i;};
  const name=champ("text","Pseudo","username"),pass=champ("password","Mot de passe (8 min.)",creer?"new-password":"current-password"),pass2=champ("password","Confirmer le mot de passe","new-password");
  name.maxLength=16;name.value=guest();
  const ok=el("button",T(creer?"Creer le compte":"Connexion"),bs),other=el("button",T(creer?"J'ai deja un compte":"Creer un compte"),bs);ok.type="submit";other.type="button";
  const note=el("div",T(msg),"color:#ffd24a;margin-top:5px");
  other.onclick=()=>{creer=!creer;msg="";const n=name.value;account();panel.querySelector(".acc input").value=n;};
  form.onsubmit=async e=>{e.preventDefault();
    if(creer&&pass.value!==pass2.value){note.textContent=T("Les deux mots de passe sont differents");return;}
    note.textContent="...";
    try{await N.auth(creer?"register":"login",name.value,pass.value);msg="";creer=false;account();ws&&ws.close();}
    catch(err){msg=err.status?err.message:"Serveur injoignable";note.textContent=T(msg);}};
  form.append(name,pass);if(creer)form.append(pass2);
  form.append(ok,other,note);if(creer)form.append(el("div",T("Choisissez un mot de passe propre au jeu : il ne peut pas etre recupere."),"opacity:.6;font-size:11px;margin-top:5px"));box.append(form);
}
function init(){
  const bar=document.getElementById("topbar");if(!bar)return;
  btn=el("button","\u{1F465}");btn.title="Joueurs en ligne";btn.setAttribute("aria-label","Joueurs en ligne");bar.append(btn);
  panel=el("div",null,"display:none;position:fixed;left:8px;top:58px;z-index:22;width:260px;max-height:70vh;overflow:auto;background:rgba(10,20,34,.92);color:#fff;border-radius:10px;padding:10px 12px;font:13px system-ui,sans-serif");
  const list=el("div");list.className="list";const acc=el("div",null,"margin-top:8px;border-top:1px solid rgba(255,255,255,.2);padding-top:6px");acc.className="acc";
  const diag=el("div",null,"margin-top:8px;font-size:11px;opacity:.65");diag.className="diag";diag.setAttribute("data-notr","");
  panel.append(el("b","En ligne"),list,acc,diag);document.body.append(panel);
  /* la saisie ne doit pas piloter le surfeur */
  ["keydown","keyup","pointerdown"].forEach(t=>panel.addEventListener(t,e=>{e.stopPropagation();if(t==="keydown"&&e.code==="Escape")panel.style.display="none";}));
  btn.onclick=()=>{btn.blur();const open=panel.style.display==="none";panel.style.display=open?"block":"none";if(open){account();render();}};
  N.onState(up=>{if(up){wait=2000;connect();}else couper();if(panel.style.display!=="none")account();render();});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
