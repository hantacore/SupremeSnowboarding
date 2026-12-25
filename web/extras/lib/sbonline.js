/* sbonline.js : panneau "En ligne" (compte, joueurs connectes et leur piste). Ajout du projet, pas du jeu d'origine.
   La connexion s'ouvre au chargement ; si le serveur ne repond pas, le jeu n'est pas affecte. */
(function(){
const SB=window.SB;
if(!SB||!SB.net||!SB.net.enabled||window.top!==window)return;   /* pas dans la vitrine (iframe) */
const N=SB.net;let ws=null,players=[],you=-1,sent="",wait=2000,panel,btn,msg="";
const level=()=>SB.modes&&SB.modes.levelId;
const levelName=id=>{const L=SB.levels&&SB.levels[id];return L&&L.name?(SB.t?SB.t(L.name):L.name):id;};
const guest=()=>{try{return localStorage.getItem("sb_pseudo")||"";}catch(e){return "";}};
function hello(full){const l=level();if(!ws||ws.readyState!==1||!l)return;const d={level:l};
  if(full){const a=N.account();if(a)d.token=a.token;d.name=guest();}ws.send(JSON.stringify(d));sent=l;}
function connect(){
  ws=new WebSocket(N.url.replace(/^http/,"ws")+"/presence");sent="";
  ws.onopen=()=>{wait=2000;hello(true);};
  ws.onmessage=e=>{if(e.data==="pong")return;try{const d=JSON.parse(e.data);players=d.players;you=d.you;}catch(err){return;}render();};
  ws.onclose=()=>{players=[];render();setTimeout(connect,wait);wait=Math.min(60000,wait*2);};
}
setInterval(()=>{const l=level();if(l&&l!==sent)hello(!sent);},1000);
setInterval(()=>{if(ws&&ws.readyState===1)ws.send("ping");},30000);
const el=(tag,text,css)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(css)e.style.cssText=css;return e;};
function render(){
  if(!btn)return;btn.textContent="\u{1F465}"+(players.length||"");
  if(panel.style.display==="none")return;
  const list=panel.querySelector(".list");list.textContent="";
  if(!players.length)list.append(el("div","Hors ligne","opacity:.7"));
  players.forEach((p,i)=>{const row=el("div",null,"display:flex;justify-content:space-between;gap:12px;padding:2px 0");
    row.append(el("span","\u25CF "+p.name+(i===you?" (vous)":""),"color:"+(p.account?"#7ee08a":"#ddd")),el("span",levelName(p.level),"opacity:.75"));list.append(row);});
}
function account(){
  const box=panel.querySelector(".acc");box.textContent="";
  const a=N.account(),bs="margin:6px 6px 0 0;padding:5px 9px;border-radius:7px;cursor:pointer";
  if(a){const out=el("button","Se deconnecter",bs);out.onclick=()=>{N.logout();msg="";account();ws&&ws.close();};box.append(el("div","Connecte : "+a.name),out);return;}
  const form=el("form"),name=el("input"),pass=el("input"),is="display:block;width:100%;box-sizing:border-box;margin-top:5px;padding:5px";
  name.placeholder="Pseudo";name.maxLength=16;name.value=guest();name.autocomplete="username";name.style.cssText=is;
  pass.placeholder="Mot de passe (8 min.)";pass.type="password";pass.autocomplete="current-password";pass.style.cssText=is;
  const login=el("button","Connexion",bs),reg=el("button","Creer le compte",bs);login.type="submit";reg.type="button";
  const go=async what=>{msg="...";note.textContent=msg;
    try{await N.auth(what,name.value,pass.value);msg="";account();ws&&ws.close();}catch(e){msg=e.status?e.message:"Serveur injoignable";note.textContent=msg;}};
  form.onsubmit=e=>{e.preventDefault();go("login");};reg.onclick=()=>go("register");
  const note=el("div",msg,"color:#ffd24a;margin-top:5px");
  form.append(name,pass,login,reg,note,el("div","Choisissez un mot de passe propre au jeu : il ne peut pas etre recupere.","opacity:.6;font-size:11px;margin-top:5px"));box.append(form);
}
function init(){
  const bar=document.getElementById("topbar");if(!bar)return;
  btn=el("button","\u{1F465}");btn.title="Joueurs en ligne";btn.setAttribute("aria-label","Joueurs en ligne");bar.append(btn);
  panel=el("div",null,"display:none;position:fixed;left:8px;top:58px;z-index:22;width:260px;max-height:70vh;overflow:auto;background:rgba(10,20,34,.92);color:#fff;border-radius:10px;padding:10px 12px;font:13px system-ui,sans-serif");
  const list=el("div");list.className="list";const acc=el("div",null,"margin-top:8px;border-top:1px solid rgba(255,255,255,.2);padding-top:6px");acc.className="acc";
  panel.append(el("b","En ligne"),list,acc);document.body.append(panel);
  /* la saisie ne doit pas piloter le surfeur */
  ["keydown","keyup","pointerdown"].forEach(t=>panel.addEventListener(t,e=>{e.stopPropagation();if(t==="keydown"&&e.code==="Escape")panel.style.display="none";}));
  btn.onclick=()=>{btn.blur();const open=panel.style.display==="none";panel.style.display=open?"block":"none";if(open){account();render();}};
  connect();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
