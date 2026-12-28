/* Plein ecran (v204, extra) : bouton « plein ecran / ecran reduit » dans la barre du haut du jeu et sur l'ecran d'accueil.
   Utilise l'API Fullscreen du navigateur (absente sur iPhone : le bouton n'apparait pas). */
(function(){
const SB=window.SB=window.SB||{levels:{}},d=document,de=d.documentElement;
const ok=!!(d.fullscreenEnabled||d.webkitFullscreenEnabled),cur=()=>d.fullscreenElement||d.webkitFullscreenElement||null;
function toggle(){try{if(cur()){(d.exitFullscreen||d.webkitExitFullscreen).call(d);}else{const r=(de.requestFullscreen||de.webkitRequestFullscreen).call(de,{navigationUI:"hide"});if(r&&r.catch)r.catch(()=>{});}}catch(e){}}
const btns=[];
function paint(){const on=!!cur();for(const b of btns){b.textContent=on?"\u2921":"\u26F6";b.title=on?"Ecran reduit (Echap)":"Plein ecran";b.setAttribute("aria-label",on?"Ecran reduit":"Plein ecran");}}
function mount(parent,css){if(!ok||!parent)return null;const b=d.createElement("button");b.setAttribute("data-notr","");b.style.cssText=css||"";b.onclick=e=>{e.stopPropagation();toggle();b.blur();};parent.appendChild(b);btns.push(b);paint();return b;}
d.addEventListener("fullscreenchange",paint);d.addEventListener("webkitfullscreenchange",paint);
SB.fs={supported:ok,toggle,mount,active:()=>!!cur()};
function init(){const tb=d.getElementById("topbar");if(tb){const b=mount(tb,"font-size:20px");if(b)b.id="bfs";}}
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})();
