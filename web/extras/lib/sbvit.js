/* Vitrine : replays de pistes (demo auto) affiches sur des ecrans du decor.
   Une page `index.html?showcase=1` tourne dans une iframe invisible et renvoie son image (postMessage / ImageBitmap) ; ici elle est copiee dans UN canvas partage
   (SB.vit.tex) que tous les ecrans utilisent : ecran du haut du panneau des pistes (lobby) et objets Billboard (3 ecrans).
   Dans le lobby : pistes tirees au hasard ; ailleurs : replay aleatoire du niveau en cours. Desactivable : localStorage.sb_vit="0". */
(function(){
const SB=window.SB=window.SB||{levels:{}},O=SB.vit={},VW=592,VH=400,SHOW=/[?&]showcase=1/.test(location.search);
let cur={},smart=false,topCache={},cv=null,cx=null,tex=null,frame=null,id="",on=false,levels=[],users={},THREE=null,world=null,L=null,height=null,groups=[],sig="";
const NAMES={alpine:"Alpine",forest:"Forest",village:"Village"},KIND={easy:"Facile",medium:"Moyen",hard:"Difficile",pipe:"Half-pipe",ramp:"Tremplin"};
function ensure(T){THREE=T;if(cv)return;cv=document.createElement("canvas");cv.width=VW;cv.height=VH;cx=cv.getContext("2d");cx.fillStyle="#0c1622";cx.fillRect(0,0,VW,VH);cx.fillStyle="#9fb4c8";cx.font="600 26px system-ui,sans-serif";cx.textAlign="center";cx.fillText(SB.t("Replay en chargement..."),VW/2,VH/2);tex=new T.CanvasTexture(cv);tex.anisotropy=4;}
O.tex=function(T){ensure(T);return tex;};
O.VW=VW;O.VH=VH;
const pick=()=>{if(!levels.length)return "";let q;do{q=levels[Math.floor(Math.random()*levels.length)];}while(q===id&&levels.length>1);return q;};
/* v228 : dans le lobby, source des ecrans : 1) pistes ou des joueurs jouent en ce moment ; 2) a defaut, replays des meilleurs scores des pipes / tremplins (hall of fame) ; 3) demo auto d'une piste au hasard.
   Les pistes a score (pipe, tremplin) rejouent le ghost du meilleur score ; les autres, une demo sur la piste. */
const OKID=/^(n_)?(alpine|forest|village)_(easy|medium|hard|pipe|ramp)$/;
const scored=()=>["alpine","forest","village"].flatMap(w=>["pipe","ramp"].map(k=>w+"_"+k)).concat((SB.NORM_LEVELS||[]).map(l=>l[0]).filter(k=>/_(pipe|ramp)$/.test(k)&&OKID.test(k)));
async function best(lv){
  const N=SB.net,c=topCache[lv];if(c&&performance.now()-c.t<600000)return c.v;
  let v=null;
  try{if(N&&N.enabled&&N.up===true){let e=null,mode="";for(const m of ["comp","free"]){const top=await N.top(lv,m);if(top&&top[0]&&(!e||top[0].value>e.value)){e=top[0];mode=m;}}
      if(e){const g=await N.replay(e.id);if(g&&Array.isArray(g.f)&&g.f.length>10)v={ghost:g,who:e.name,value:e.value,mode};}}}catch(err){v=null;}
  topCache[lv]={t:performance.now(),v};return v;}
const rnd=a=>a[Math.floor(Math.random()*a.length)];
async function source(){
  /* v230 : 0) une course / un concours en cours (salle de la partie annoncee par la presence) : retransmission en direct (spectateur) */
  try{const ls=(SB.online&&SB.online.lives?SB.online.lives():[]).filter(l=>OKID.test(l.level)||/_(pipe|ramp|easy|medium|hard)$/.test(l.level));
    if(ls.length){const e=rnd(ls.filter(l=>l.room!==cur.room).length?ls.filter(l=>l.room!==cur.room):ls);return {id:e.level,live:true,direct:true,room:e.room,n:e.n,who:e.names.join(", ")};}}catch(err){}
  const live=Array.from(new Set((SB.online&&SB.online.levels?SB.online.levels():[]).filter(l=>OKID.test(l)))),other=l=>l!==cur.id;
  if(live.length){const l=rnd(live.filter(other).length?live.filter(other):live),b=/_(pipe|ramp)$/.test(l)?await best(l):null;
    return {id:l,live:true,n:SB.online.levels().filter(x=>x===l).length,ghost:b&&b.ghost,who:b&&b.who,value:b&&b.value};}
  if(SB.net&&SB.net.up===true){const c=scored().filter(other).sort(()=>Math.random()-0.5);
    for(const l of c){const b=await best(l);if(b)return {id:l,ghost:b.ghost,who:b.who,value:b.value};}}
  return {id:pick()};}
O._source=()=>source();O._dbg=()=>({smart,cur:Object.assign({},cur,{ghost:!!cur.ghost}),id,on,levels});
async function next(){if(!smart){id=pick();cur={id};if(frame&&frame.contentWindow)frame.contentWindow.postMessage({sb:"vit-load",id},"*");return;}
  const fr=frame,s=await source();if(!on||frame!==fr||!fr)return;id=s.id;cur=s;if(fr.contentWindow)fr.contentWindow.postMessage({sb:"vit-load",id,ghost:s.ghost||null,room:s.room||null},"*");}
function start(){stop();if(SHOW||!levels.length)return;try{if(localStorage.getItem("sb_vit")==="0")return;}catch(e){}
  id=pick();frame=document.createElement("iframe");frame.src="index.html?showcase=1&nohome=1&lv="+id;frame.style.cssText="position:fixed;left:0;bottom:0;width:"+VW+"px;height:"+VH+"px;border:0;opacity:0.01;pointer-events:none;z-index:-1";frame.setAttribute("aria-hidden","true");document.body.appendChild(frame);on=true;}
function stop(){on=false;if(frame&&frame.parentNode)frame.parentNode.removeChild(frame);frame=null;}
/* qui a besoin de la vitrine : use(cle, true, [ids de pistes possibles]) */
O.use=function(key,flag,lv){if(flag)users[key]=lv||[];else delete users[key];const ks=Object.keys(users);if(!ks.length){stop();levels=[];return;}
  const all=[].concat(...ks.map(k=>users[k]));const nl=Array.from(new Set(all)).join();if(!on||nl!==levels.join()){levels=Array.from(new Set(all));start();}};
addEventListener("message",e=>{const d=e.data;if(!d||!on||!frame||e.source!==frame.contentWindow)return;
  if(d.sb==="vit-ready"){if(smart)next();else{cur={id};frame.contentWindow.postMessage({sb:"vit-load",id},"*");}}
  else if(d.sb==="vit-done")next();
  else if(d.sb==="vit-frame"&&cx&&d.bm){cx.drawImage(d.bm,0,0,VW,VH);try{d.bm.close();}catch(_){}
    const q=id.replace(/^n_/,"").split("_"),nm=(NAMES[q[0]]||id)+(KIND[q[1]]?" - "+SB.t(KIND[q[1]]):""),lab=cur.direct?SB.t("EN DIRECT")+"  "+nm+(cur.n>1?" ("+cur.n+")":""):cur.live&&!cur.ghost?SB.t("EN COURS")+"  "+nm+(cur.n>1?" ("+cur.n+")":""):cur.ghost?"REPLAY  "+nm+"  "+cur.who+" "+Math.round(cur.value)+" pts":"REPLAY  "+nm;cx.fillStyle="rgba(0,0,0,.5)";cx.fillRect(0,VH-34,Math.max(250,lab.length*11+20),34);cx.fillStyle="#fff";cx.font="600 17px system-ui,sans-serif";cx.textAlign="left";cx.fillText(lab,10,VH-11);
    if(tex)tex.needsUpdate=true;}});
/* ---- objets Billboard : 3 ecrans par panneau (decrits dans SB.models.Billboard.screens), recrees quand la liste des objets change (editeur) ---- */
function clear(){for(const g of groups){if(g.parent)g.parent.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();});}groups=[];}
const bbs=()=>(L.objects||[]).filter(o=>SB.models&&SB.models[o[0]]&&SB.models[o[0]].screens);
function build(){
  smart=false;clear();if(!SB.models||!L||!THREE||!world)return;
  const objs=bbs();sig=JSON.stringify(objs);
  if(SHOW||!objs.length){O.use("billboard",false);return;}
  ensure(THREE);
  for(const o of objs){const s=o[4]||1,g=new THREE.Group();g.position.set(o[1],height(o[1],o[3])+(o[6]||0),o[3]);g.rotation.y=o[5]||0;g.scale.setScalar(s);
    const M=SB.models[o[0]];for(const sc of M.screens){if(sc.p){   // ecran en maillage (panneaux incurves) : positions en cm, UV deja recadrees
        const n=sc.n,pp=new Int16Array(Uint8Array.from(atob(sc.p),c=>c.charCodeAt(0)).buffer),uu=new Int16Array(Uint8Array.from(atob(sc.uv),c=>c.charCodeAt(0)).buffer),P=new Float32Array(n*9),UV=new Float32Array(n*6);
        for(let i=0;i<n*9;i++)P[i]=pp[i]/100;for(let i=0;i<n*6;i++)UV[i]=uu[i]/(sc.us||4096);
        const g2=new THREE.BufferGeometry();g2.setAttribute("position",new THREE.BufferAttribute(P,3));g2.setAttribute("uv",new THREE.BufferAttribute(UV,2));
        g.add(new THREE.Mesh(g2,new THREE.MeshBasicMaterial({map:tex,toneMapped:false})));continue;}
      const geo=new THREE.PlaneGeometry(sc.w,sc.h),f=(VW/VH)/(sc.w/sc.h),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,(1-f)/2+uv.getY(i)*f);   // recadrage au centre (ecran plus large que l'image)
      const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));const n=new THREE.Vector3(sc.n[0],sc.n[1],sc.n[2]);m.position.set(sc.c[0],sc.c[1],sc.c[2]).addScaledVector(n,0.015);m.lookAt(m.position.clone().add(n));g.add(m);}
    world.add(g);groups.push(g);}
  /* ids de pistes : dans le lobby, toutes les pistes ; sinon le niveau en cours */
  const lv=L.lobby?["alpine","forest","village"].flatMap(w=>["easy","medium","hard"].map(k=>w+"_"+k)):[L.id];smart=!!L.lobby;O.use("billboard",true,lv);
}
O.onLevel=function(Lv,w,h,T){THREE=T||THREE;L=Lv;world=w;height=h;sig="";build();};
O.init=function(T,h){THREE=T;ensure(T);height=h||height;};
setInterval(()=>{if(!L||SHOW)return;const s=JSON.stringify(bbs());if(s!==sig){build();}},700);
O.stopAll=function(){users={};stop();levels=[];};
})();
