/* Traduction (v153) : anglais par defaut, francais si le navigateur est en francais (navigator.languages) ; ?lang=fr|en force, memorise (localStorage sb_lang).
   Les textes du jeu sont ecrits en francais dans le code : la langue "fr" les laisse tels quels ; les autres langues passent par un dictionnaire
   (extras/lib/i18n_<lang>.js, cle = texte francais exact) applique :
   - aux noeuds texte et attributs (title, placeholder, aria-label, alt) du DOM, existants ET crees plus tard (MutationObserver), donc a tous les menus / panneaux / HUD ;
   - a alert / confirm / prompt ;
   - a SB.t("texte francais", {var}) pour les textes dessines (canvas, 3D) ou construits en JS : SB.t renvoie le texte du dictionnaire (ou le texte francais) et remplace {var}.
   Regles a motif (regex) pour les textes avec nombres. Ajouter une langue = un fichier i18n_xx.js appelant SB.i18n.add("xx",{...},[[/regex/,"remplacement $1"]]).
   ?i18nlog=1 : SB.i18n.missing() liste les textes vus sans traduction (outil de controle). */
(function(){
const SB=window.SB=window.SB||{levels:{}},I=SB.i18n={dict:{},rules:{},seen:new Set(),log:/[?&]i18nlog=1/.test(location.search)};
function detect(){let q=null;try{q=new URLSearchParams(location.search).get("lang");}catch(e){}
  if(q){try{localStorage.setItem("sb_lang",q);}catch(e){}return q;}
  try{const v=localStorage.getItem("sb_lang");if(v)return v;}catch(e){}
  const ls=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||"en"]);
  for(const l of ls){const c=String(l).toLowerCase().slice(0,2);if(c==="fr")return "fr";if(c==="en")return "en";}
  return "en";}
I.lang=detect();SB.lang=I.lang;
I.add=function(lang,d,rules){const D=I.dict[lang]=I.dict[lang]||new Map();for(const k in d)D.set(k.replace(/\s+/g," ").trim(),d[k]);if(rules)(I.rules[lang]=I.rules[lang]||[]).push(...rules);if(lang===I.lang&&I.ready)I.apply(document.documentElement);};
I.other=()=>I.lang==="fr"?"en":"fr";
I.toggle=()=>I.set(I.other());
I.set=function(l){try{localStorage.setItem("sb_lang",l);}catch(e){}location.reload();};
const off=()=>I.lang==="fr";
function tx(s){
  if(off()||typeof s!=="string"||s.length<2)return s;
  const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),core=m[2].replace(/\s+/g," ");if(core.length<2)return s;
  const D=I.dict[I.lang];let r=D&&D.get(core);
  if(r===undefined&&D&&/\d/.test(core)){const ns=[],k=core.replace(/\d+(?:[.,]\d+)?/g,x=>{ns.push(x);return "{n}";}),v=D.get(k);if(v!==undefined){let i=0;r=v.replace(/\{n\}/g,()=>ns[i++]);}}   // les nombres sont des jokers : "{n} objets" couvre "12 objets"
  if(r===undefined){const R=I.rules[I.lang];if(R)for(const q of R){const mm=q[0].exec(core);if(mm){r=typeof q[1]==="function"?q[1](mm,tx):core.replace(q[0],q[1]);break;}}}
  if(r===undefined){if(I.log&&/[A-Za-z]{3}/.test(core))I.seen.add(core);return s;}
  return m[1]+r+m[3];}
I.tx=tx;
SB.t=function(s,v){let r=tx(s);if(v)r=r.replace(/\{(\w+)\}/g,(a,k)=>k in v?v[k]:a);return r;};
I.missing=()=>Array.from(I.seen).filter(s=>!(I.dict[I.lang]&&I.dict[I.lang].has(s)));
const ATT=["title","placeholder","aria-label","alt","data-tip"],SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,CODE:0};
function node(n){
  if(n.nodeType===3){const v=n.nodeValue;if(n.__tr===v)return;const p=n.parentNode;if(p&&(SKIP[p.nodeName]||p.closest&&p.closest("[data-notr]")))return;const r=tx(v);if(r!==v){n.nodeValue=r;}n.__tr=n.nodeValue;return;}
  if(n.nodeType!==1||SKIP[n.nodeName]||n.hasAttribute&&n.hasAttribute("data-notr"))return;
  for(const a of ATT){const v=n.getAttribute(a);if(v){const r=tx(v);if(r!==v)n.setAttribute(a,r);}}
  if(n.nodeName==="INPUT"&&(n.type==="button"||n.type==="submit")){const r=tx(n.value);if(r!==n.value)n.value=r;}
  for(let c=n.firstChild;c;c=c.nextSibling)node(c);}
I.apply=function(root){if(off())return;try{node(root);}catch(e){}};
let obs=null,q=[],sch=false;
function flush(){sch=false;const l=q;q=[];obs&&obs.disconnect();try{for(const x of l)if(x.isConnected!==false)node(x);}catch(e){}start();}
function start(){if(obs)obs.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATT});}
function langBtn(){const b=document.getElementById("blang");if(b){b.textContent=I.other().toUpperCase();b.onclick=I.toggle;}
  for(const h of document.querySelectorAll("[data-langbtn]")){h.textContent=I.other().toUpperCase();h.onclick=I.toggle;}}
function init(){langBtn();if(off())return;I.ready=true;node(document.documentElement);
  obs=new MutationObserver(ms=>{for(const m of ms){if(m.type==="childList"){for(const a of m.addedNodes)q.push(a);}else q.push(m.target);}if(!sch){sch=true;queueMicrotask(flush);}});start();
  document.documentElement.lang=I.lang;if(document.title)document.title=tx(document.title);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
if(!off()){for(const f of ["alert","confirm","prompt"]){const o=window[f];window[f]=function(m,...r){return o.call(window,tx(String(m)),...r);};}}
else I.ready=true;
I.mountBtn=function(parent,css){const b=document.createElement("button");b.setAttribute("data-langbtn","");b.setAttribute("data-notr","");b.title="Language / Langue";b.style.cssText=css||"";b.textContent=I.other().toUpperCase();b.onclick=I.toggle;parent.appendChild(b);return b;};
})();
