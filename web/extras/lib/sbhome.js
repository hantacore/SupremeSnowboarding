/* sbhome.js : ecran d'accueil (v144) : personnage, planche et pied avant par defaut (regular / goofy), avec apercu 3D. Valeurs gardees dans localStorage (sb_char, sb_board, sb_stance). */
(function(){
const SB=window.SB,TH=window.THREE;let shop=false,onCancel=null,ov=null,ren=null,scene=null,cam=null,grp=null,R=null,ci=0,bi=0,stance="regular",raf=0,onPlay=null,t0=0;
const CSS=`#home{position:fixed;inset:0;z-index:30;display:none;background:radial-gradient(ellipse at 50% 20%,#27456e 0%,#0c1624 70%);color:#fff;font:15px system-ui,sans-serif;align-items:flex-start;justify-content:center;overflow:auto}
#home .hb{display:flex;gap:40px;align-items:center;flex-wrap:wrap;justify-content:center;padding:20px;max-width:980px;margin:auto}
#home h1{margin:0 0 4px;font-size:34px;letter-spacing:.04em}#home .sub{opacity:.7;margin-bottom:18px}
#home canvas{height:min(420px,52vh);width:auto;aspect-ratio:680/840;max-width:80vw;border-radius:14px;background:rgba(255,255,255,.05)}
#home .row{display:flex;align-items:center;gap:10px;margin:10px 0}#home .row>b{width:96px;opacity:.75;font-weight:500}
#home .nm{flex:1;min-width:150px;text-align:center;font-size:17px}
#home button{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:8px 14px;cursor:pointer;font-size:15px}
#home button:hover{background:rgba(255,255,255,.22)}#home button.on{background:#2f7be5;border-color:#2f7be5}
#home .go{margin-top:18px;width:100%;padding:14px;font-size:19px;background:#2fae5f;border-color:#2fae5f}#home .go:hover{background:#38c46d}
#home .hint{font-size:12px;opacity:.6;margin-top:10px}
@media (max-width:760px){#home .hb{gap:6px;padding:8px 10px}#home canvas{height:33vh;max-width:70vw}#home .hb>div{min-width:0!important;width:100%}#home h1{font-size:22px;margin:0}#home .sub{margin-bottom:4px}#home .row{margin:5px 0;gap:6px}#home .row>b{width:78px;font-size:13px}#home .nm{min-width:0;font-size:15px}#home button{padding:6px 10px;font-size:14px}#home .go{margin-top:8px;padding:10px}#home .hint{display:none}}
@media (max-height:520px) and (orientation:landscape){#home canvas{height:78vh}#home .hb{flex-wrap:nowrap;gap:16px}}`;
function build(){
  const st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);
  ov=document.createElement("div");ov.id="home";
  ov.innerHTML='<div class="hb"><canvas width="680" height="840"></canvas><div style="min-width:320px"><h1>Supreme Snowboarding</h1><div class="sub">Choisissez votre rider</div>'+
   '<div class="row"><b>Personnage</b><button data-a="cp">&#9664;</button><div class="nm" id="hc"></div><button data-a="cn">&#9654;</button></div>'+
   '<div class="row" id="hsr"><b>Habillage</b><button data-a="kp">&#9664;</button><div class="nm" id="hsk"></div><button data-a="kn">&#9654;</button></div>'+
   '<div class="row" id="hgr"><b>Masque</b><button data-a="gp">&#9664;</button><div class="nm" id="hgg"></div><button data-a="gn">&#9654;</button></div>'+
   '<div class="row"><b>Planche</b><button data-a="bp">&#9664;</button><div class="nm" id="hbd"></div><button data-a="bn">&#9654;</button></div>'+
   '<div class="row"><b>Pied avant</b><button data-a="sr">Regular (gauche)</button><button data-a="sg">Goofy (droit)</button></div>'+
   '<button class="go" data-a="go">Jouer</button><button data-a="cancel" id="hcx" style="display:none;margin-top:8px;width:100%;padding:10px">Annuler</button><div class="hint">Les choix sont gardés pour la prochaine fois. En jeu : V change de personnage, K de planche, X change de pied.</div></div></div>';
  document.body.appendChild(ov);if(SB.i18n)SB.i18n.mountBtn(ov,"position:absolute;right:16px;top:14px;width:44px;height:36px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:rgba(12,22,36,.6);color:#fff;font:600 13px system-ui;cursor:pointer");if(SB.fs)SB.fs.mount(ov,"position:absolute;right:68px;top:14px;width:44px;height:36px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:rgba(12,22,36,.6);color:#fff;font:600 18px system-ui;cursor:pointer");
  ov.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.a,nb=SB.BOARDS.length;
    if(a==="cp")chr(-1);else if(a==="cn")chr(1);else if(a==="kp")skn(-1);else if(a==="kn")skn(1);else if(a==="gp")gog(-1);else if(a==="gn")gog(1);else if(a==="bp"){bi=(bi+nb-1)%nb;load();}else if(a==="bn"){bi=(bi+1)%nb;load();}
    else if(a==="sr"){stance="regular";ui();mirror();}else if(a==="sg"){stance="goofy";ui();mirror();}else if(a==="go")play();else if(a==="cancel")cancel();});
  addEventListener("keydown",e=>{if(!ov||ov.style.display==="none")return;if(e.code==="Escape"&&shop){e.preventDefault();cancel();return;}if(e.code==="Enter"||e.code==="Space"){e.preventDefault();if(e.repeat||performance.now()-t0<400)return;play();}else if(e.code==="ArrowLeft")chr(-1);else if(e.code==="ArrowRight")chr(1);else if(e.code==="ArrowUp")skn(-1);else if(e.code==="ArrowDown")skn(1);});
  const cv=ov.querySelector("canvas");ren=new TH.WebGLRenderer({canvas:cv,antialias:true,alpha:true});ren.setPixelRatio(1);ren.setSize(680,840,false);
  scene=new TH.Scene();cam=new TH.PerspectiveCamera(32,680/840,0.1,50);cam.position.set(0,1.15,4.3);cam.lookAt(0,0.9,0);
  scene.add(new TH.HemisphereLight(0xffffff,0x6677aa,1.0));const d=new TH.DirectionalLight(0xffffff,1.0);d.position.set(2,4,3);scene.add(d);
  grp=new TH.Group();scene.add(grp);
}
/* v195 : personnage (6) puis habillage dans ce personnage */
function rgrp(){const id=SB.RIDERS[ci];return SB.riderGroups.find(g=>g.list.includes(id))||SB.riderGroups[0];}
function chr(d){const G=SB.riderGroups,i=G.indexOf(rgrp()),n=G[(i+d+G.length)%G.length];ci=SB.RIDERS.indexOf(n.list[0]);load();}
function skn(d){const g=rgrp(),i=g.list.indexOf(SB.RIDERS[ci]);ci=SB.RIDERS.indexOf(g.list[(i+d+g.list.length)%g.list.length]);load();}
/* v209 : masque de ski (extras/lib/sbgog.js), independant du personnage et de l'habillage */
function gog(d){if(!SB.gog)return;const l=[""].concat(SB.gog.names()),i=Math.max(0,l.indexOf(SB.gog.pref()));SB.gog.set(l[(i+d+l.length)%l.length]);load();}
function ui(){const g=rgrp(),id=SB.RIDERS[ci],ix=g.list.indexOf(id);ov.querySelector("#hc").textContent=SB.riderName(g.base);
  ov.querySelector("#hsr").style.display=g.list.length>1?"":"none";ov.querySelector("#hsk").textContent=(ix===0?(SB.t?SB.t("Original"):"Original"):SB.riderName(id))+"  ("+(ix+1)+"/"+g.list.length+")";const B=SB.boards[SB.BOARDS[bi]];{const gr=ov.querySelector("#hgr");gr.style.display=SB.gog&&SB.gog.names().length?"":"none";const gv=SB.gog?SB.gog.pref():"";ov.querySelector("#hgg").textContent=gv?((SB.t?SB.t("Masque"):"Masque")+" "+gv.slice(1)+"  ("+gv.slice(1)+"/"+SB.gog.names().length+")"):(SB.t?SB.t("Aucun"):"Aucun");}ov.querySelector("#hbd").textContent=(B&&B.name)||SB.BOARDS[bi];
  ov.querySelector('[data-a="sr"]').classList.toggle("on",stance==="regular");ov.querySelector('[data-a="sg"]').classList.toggle("on",stance==="goofy");}
function mirror(){if(R)R.root.scale.z=stance==="goofy"?1:-1;}
function load(){if(R){grp.remove(R.root);R.dispose&&R.dispose();R=null;}
  try{R=SB.makeRider(TH,SB.RIDERS[ci],SB.BOARDS[bi],{goggles:SB.gog?SB.gog.pref():""});}catch(e){console.error(e);return;}
  if(R.hasAnim&&R.has&&R.has("stance_simple"))R.anim([{c:"stance_simple",t:0,w:1}]);else if(R.hasAnim&&R.has&&R.has("canting_down0"))R.anim([{c:"canting_down0",t:0.52,w:1}]);
  R.root.rotation.y=-Math.PI/2;grp.add(R.root);mirror();ui();}
function tick(now){raf=requestAnimationFrame(tick);if(!ov||ov.style.display==="none")return;grp.rotation.y=0.55+0.5*Math.sin((now-t0)/1800);if(R&&R.hairStep)R.hairStep();ren.render(scene,cam);}
function cancel(){const f=onCancel;close();if(f)f();}
function play(){try{localStorage.setItem("sb_char",SB.RIDERS[ci]);localStorage.setItem("sb_board",SB.BOARDS[bi]);localStorage.setItem("sb_stance",stance);}catch(e){}
  close();if(onPlay)onPlay(SB.RIDERS[ci],SB.BOARDS[bi],stance);}
function close(){if(ov)ov.style.display="none";cancelAnimationFrame(raf);if(R){grp.remove(R.root);R.dispose&&R.dispose();R=null;}}
/* v242 : open(cb,{shop:true,onCancel}) = meme ecran, ouvert depuis la boutique du lobby (bouton « Valider » + « Annuler », Echap annule) */
function open(cb,o){onPlay=cb;onCancel=o&&o.onCancel||null;shop=!!(o&&o.shop);if(!ov)build();
  const T=k=>SB.t?SB.t(k):k;ov.querySelector("h1").textContent=shop?T("Boutique de looks"):"Supreme Snowboarding";ov.querySelector(".sub").textContent=T(shop?"Changez le look de votre rider":"Choisissez votre rider");
  ov.querySelector(".go").textContent=T(shop?"Valider":"Jouer");ov.querySelector("#hcx").style.display=shop?"":"none";ov.querySelector("#hcx").textContent=T("Annuler");
  try{const c=localStorage.getItem("sb_char"),b=localStorage.getItem("sb_board"),s=localStorage.getItem("sb_stance");ci=Math.max(0,SB.RIDERS.indexOf(c));bi=Math.max(0,SB.BOARDS.indexOf(b));stance=s==="goofy"?"goofy":"regular";}catch(e){}
  ov.style.display="flex";t0=performance.now();load();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);}
SB.home={open,close,get shop(){return shop&&!!ov&&ov.style.display!=="none";},get stance(){try{return localStorage.getItem("sb_stance")==="goofy"?"goofy":"regular";}catch(e){return "regular";}}};
})();
