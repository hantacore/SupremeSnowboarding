/* sblobby.js : niveau "lobby" (v149). On y est toujours a pied (impossible de chausser). Une "ski map" (panneau de pistes) permet de
   choisir la piste : s'en approcher + SAUT (ou Entree) -> la camera se colle a sa face avant, le personnage disparait et reste fige ;
   fleches / stick / souris pour choisir un pictogramme, SAUT / Entree / clic pour partir, Echap pour revenir.
   Les autres elements interactifs (personnage, planche) viendront plus tard. Module du projet (extras), pas du jeu d'origine. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const BIOMES=[["alpine","ALPINE","#3d7fc4"],["forest","FOREST","#3f9a52"],["village","VILLAGE","#c98a3a"]];
const KINDS=[["easy","Facile"],["medium","Moyen"],["hard","Difficile"],["pipe","Half-pipe"],["ramp","Tremplin"]];
const CW=1280,CH=864;let screen=null;
let C=null,grp=null,face=null,cv=null,cx=null,tex=null,faceL=null,cvL=null,cxL=null,texL=null,hint=null,pos=null,yaw=0;
const LW=640,ROWS=7,LP={c:[-1.353,1.681,-0.001],w:0.996,h:1.351};   /* ecran vertical isole a gauche du panneau : niveaux extra (v171) */
let PL=[],CUR=null,LVL=null,WORLD=null,SIG="",sigT=0;   /* v261 : un panneau par objet Ski_Map (chacun avec son ecran de replays), le plus proche du surfeur est le panneau actif */
function usePanel(P){CUR=P;grp=P.grp;face=P.face;faceL=P.faceL;cx=P.cx;cv=P.cv;tex=P.tex;cxL=P.cxL;cvL=P.cvL;texL=P.texL;screen=P.screen;pos=P.pos;yaw=P.yaw;O.dist=P.dist;O.span=P.span;}
const sigOf=L=>((L&&L.objects)||[]).filter(v=>v[0]==="Ski_Map").map(v=>[v[1],v[3],v[4],v[5],v[6]].join(",")).join(";");
let SHOPS=[];   /* v242 : boutiques de look (objets Boutique_Look du niveau) : [{x,z,yaw,hw,zf}] */
let WD=null;   /* v175 : cible de focus "grand ecran" (Billboard_Wide) : {p,yaw,w,h,dist} */
const O={wide:false,tw:0,off:0,active:false,t:0,sel:[0,0],near:false,pj:false,rep:0,lastFy:0,lastSt:0,going:0,stage:0,msel:0,avail:[]};   /* stage 0 : choix de la piste ; stage 1 : choix du mode de jeu (v168) */
O.get=()=>O;O.count=()=>PL.length;
SB.lobby=O;

function bestOf(id){try{return +localStorage.getItem("sb_best_"+id)||0;}catch(e){return 0;}}
const fmt=t=>Math.floor(t/60)+":"+(t%60).toFixed(1).padStart(4,"0");
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function icon(g,kind,x,y,s){   /* pictogrammes : code des pistes de ski (cercle vert, carre bleu, losange noir) + U (half-pipe) + tremplin */
  g.save();g.translate(x,y);g.lineWidth=s*0.09;
  if(kind==="easy"){g.fillStyle="#2fae5f";g.beginPath();g.arc(0,0,s/2,0,7);g.fill();g.strokeStyle="#fff";g.stroke();}
  else if(kind==="medium"){g.fillStyle="#2a6fd6";rr(g,-s/2,-s/2,s,s,s*0.1);g.fill();g.strokeStyle="#fff";g.stroke();}
  else if(kind==="hard"){g.fillStyle="#15171c";g.beginPath();g.moveTo(0,-s*0.62);g.lineTo(s*0.62,0);g.lineTo(0,s*0.62);g.lineTo(-s*0.62,0);g.closePath();g.fill();g.strokeStyle="#fff";g.stroke();}
  else if(kind==="pipe"){g.fillStyle="#1d3556";g.beginPath();g.arc(0,0,s/2,0,7);g.fill();g.strokeStyle="#9fd3ff";g.lineWidth=s*0.12;g.beginPath();g.moveTo(-s*0.3,-s*0.28);g.quadraticCurveTo(-s*0.3,s*0.3,0,s*0.3);g.quadraticCurveTo(s*0.3,s*0.3,s*0.3,-s*0.28);g.stroke();}
  else if(kind==="misc"){g.fillStyle="#7b5fc4";rr(g,-s/2,-s/2,s,s,s*0.3);g.fill();g.strokeStyle="#fff";g.stroke();g.fillStyle="#fff";g.font="800 "+Math.round(s*0.6)+"px system-ui,sans-serif";g.textAlign="center";g.fillText("+",0,s*0.21);}
  else{g.fillStyle="#7a3b1f";g.beginPath();g.arc(0,0,s/2,0,7);g.fill();g.fillStyle="#f2d9b0";g.beginPath();g.moveTo(-s*0.34,s*0.22);g.lineTo(s*0.34,s*0.22);g.lineTo(s*0.34,-s*0.22);g.closePath();g.fill();}
  g.restore();
}
const GRID=new Set(BIOMES.flatMap(b=>KINDS.map(k=>b[0]+"_"+k[0])));
function extras(){return((C&&C.list&&C.list())||[]).filter(l=>!GRID.has(l[0])&&!/lobby/.test(l[0]));}
const levelId=()=>O.sel[0]<0?(extras()[O.sel[1]]||["practice"])[0]:BIOMES[O.sel[0]][0]+"_"+KINDS[O.sel[1]][0];
const levelName=()=>O.sel[0]<0?SB.t((extras()[O.sel[1]]||["","?"])[1]):BIOMES[O.sel[0]][1]+" - "+SB.t(KINDS[O.sel[1]][1]);
const kindIcon=id=>{const m=/_(easy|medium|hard|pipe|ramp)$/.exec(id);return m&&!/^(special|alpine_test)/.test(id)?m[1]:"misc";};
function drawExtras(){
  const g=cxL,W=LW,H=CH,L=extras();
  const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#1c2f4a");bg.addColorStop(1,"#0b1727");g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.textAlign="center";g.fillStyle="#7b5fc4";rr(g,14,62,W-28,34,8);g.fill();g.fillStyle="#fff";g.font="700 22px system-ui,sans-serif";g.fillText("EXTRA",W/2,86);
  g.font="700 36px system-ui,sans-serif";g.fillText(SB.t("NIVEAUX EXTRA"),W/2,46);
  const top=92,rh=(H-top-44)/ROWS;
  if(O.sel[0]<0)O.off=Math.max(0,Math.min(Math.max(0,L.length-ROWS),Math.max(O.off,O.sel[1]-ROWS+1),O.sel[1]));
  O.off=Math.max(0,Math.min(Math.max(0,L.length-ROWS),O.off));
  for(let r=0;r<ROWS;r++){const j=O.off+r;if(j>=L.length)break;const id=L[j][0],y=top+8+r*rh,sel=O.sel[0]<0&&O.sel[1]===j;
    g.fillStyle=sel?"rgba(255,225,120,.28)":"rgba(255,255,255,.08)";rr(g,14,y,W-28,rh-10,12);g.fill();
    if(sel){g.strokeStyle="#ffd84a";g.lineWidth=5;rr(g,14,y,W-28,rh-10,12);g.stroke();}
    icon(g,kindIcon(id),70,y+(rh-10)/2,60);
    g.textAlign="left";g.fillStyle="#fff";g.font="600 24px system-ui,sans-serif";
    let nm=SB.t(L[j][1]);while(g.measureText(nm).width>W-170&&nm.length>6)nm=nm.slice(0,-2);if(nm!==SB.t(L[j][1]))nm+="...";
    g.fillText(nm,120,y+(rh-10)/2-4);
    const bt=bestOf(id);g.fillStyle=bt?"#ffe27a":"rgba(255,255,255,.45)";g.font="20px system-ui,sans-serif";g.fillText(bt?SB.t("Record")+" "+fmt(bt):SB.t("Pas encore couru"),120,y+(rh-10)/2+26);g.textAlign="center";}
  g.fillStyle="rgba(255,255,255,.6)";g.font="20px system-ui,sans-serif";
  g.fillText((O.off>0?"^  ":"")+(L.length?(O.off+1)+"-"+Math.min(L.length,O.off+ROWS)+" / "+L.length:"")+(O.off+ROWS<L.length?"  v":""),W/2,H-14);
  if(texL)texL.needsUpdate=true;
}
function tileAtL(u,v){const L=extras(),x=u*LW,y=v*CH,top=92,rh=(CH-top-44)/ROWS,r=Math.floor((y-top-8)/rh);
  if(r<0||r>=ROWS||x<14||x>LW-14||y-(top+8+r*rh)>rh-10||O.off+r>=L.length)return null;return[-1,O.off+r];}
function navSel(mv){   /* deplacement au clavier / manette dans la carte : colonne -1 = ecran extra (a gauche) */
  const n=extras().length;let c=O.sel[0],r=O.sel[1];
  if(c<0){if(mv[0]>0){c=0;r=Math.min(r,KINDS.length-1);}else r=Math.max(0,Math.min(n-1,r+mv[1]));}
  else if(mv[0]<0&&c===0&&n){c=-1;r=Math.min(r,n-1);}
  else{c=(c+mv[0]+3)%3;r=Math.max(0,Math.min(KINDS.length-1,r+mv[1]));}
  return[c,r];}
function drawModes(){
  const g=cx,W=CW,H=CH,M=SB.modes,id=levelId(),ex=O.sel[0]<0,b=ex?[0,"EXTRA","#7b5fc4"]:BIOMES[O.sel[0]],k=ex?[kindIcon(id),SB.t((extras()[O.sel[1]]||[0,""])[1])]:KINDS[O.sel[1]];
  const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#16314f");bg.addColorStop(1,"#0b1727");g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.textAlign="center";g.fillStyle=b[2];rr(g,W/2-260,30,520,44,10);g.fill();g.fillStyle="#fff";g.font="700 26px system-ui,sans-serif";g.fillText(ex?k[1]:b[1]+" - "+SB.t(k[1]),W/2,62);
  icon(g,k[0],W/2-310,52,56);
  g.font="700 40px system-ui,sans-serif";g.fillText(SB.t("MODE DE JEU"),W/2,130);
  const n=O.avail.length,top=170,rh=(H-top-70)/Math.max(n,2);
  O.avail.forEach((m,j)=>{const y=top+j*rh,sel=O.msel===j,d=M.DEFS[m];
    g.fillStyle=sel?"rgba(255,225,120,.28)":"rgba(255,255,255,.08)";rr(g,80,y,W-160,rh-14,14);g.fill();
    if(sel){g.strokeStyle="#ffd84a";g.lineWidth=5;rr(g,80,y,W-160,rh-14,14);g.stroke();}
    g.fillStyle=sel?"#ffd84a":"#3d6fa5";g.beginPath();g.arc(150,y+(rh-14)/2,34,0,7);g.fill();g.fillStyle="#10202f";g.font="800 34px system-ui,sans-serif";g.fillText(d.i,150,y+(rh-14)/2+12);
    g.textAlign="left";g.fillStyle="#fff";g.font="700 34px system-ui,sans-serif";g.fillText(SB.t(d.n),210,y+(rh-14)/2-6);
    g.font="22px system-ui,sans-serif";g.fillStyle="rgba(255,255,255,.7)";g.fillText(SB.t(d.d)+(m==="comp"?" ("+M.limit(id)+" s)":m==="imp"?" ("+M.limit(id)+" s) : "+M.imposedLabel(M.imposed(id)):""),210,y+(rh-14)/2+28);
    const bv=M.best(id,m);g.textAlign="right";g.fillStyle=bv?"#ffe27a":"rgba(255,255,255,.4)";g.font="24px system-ui,sans-serif";g.fillText(bv?SB.t("Record")+" "+M.fmtVal(m,bv):SB.t("Pas encore couru"),W-110,y+(rh-14)/2+8);g.textAlign="center";});
  if(tex)tex.needsUpdate=true;
}
function draw(){
  if(cxL)drawExtras();
  if(O.stage===1){drawModes();return;}
  const g=cx,W=CW,H=CH;
  const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#16314f");bg.addColorStop(1,"#0b1727");g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.fillStyle="rgba(255,255,255,.07)";g.beginPath();g.moveTo(0,200);for(let i=0;i<=16;i++)g.lineTo(i*W/16,120+((i*37)%5)*26+(i%2?22:0));g.lineTo(W,200);g.lineTo(W,0);g.lineTo(0,0);g.fill();   /* silhouette de montagne */
  g.fillStyle="#fff";g.font="700 46px system-ui,sans-serif";g.textAlign="center";g.fillText(SB.t("CARTE DES PISTES"),W/2,60);
  const cw=W/3,top=92,rh=(H-top-20)/KINDS.length;
  BIOMES.forEach((b,i)=>{
    const x0=i*cw+14;g.fillStyle=b[2];rr(g,x0,top-30,cw-28,34,8);g.fill();g.fillStyle="#fff";g.font="700 22px system-ui,sans-serif";g.fillText(b[1],x0+(cw-28)/2,top-6);
    KINDS.forEach((k,j)=>{
      const id=b[0]+"_"+k[0],y=top+8+j*rh,sel=O.sel[0]===i&&O.sel[1]===j;
      g.fillStyle=sel?"rgba(255,225,120,.28)":"rgba(255,255,255,.08)";rr(g,x0,y,cw-28,rh-10,12);g.fill();
      if(sel){g.strokeStyle="#ffd84a";g.lineWidth=5;rr(g,x0,y,cw-28,rh-10,12);g.stroke();}
      icon(g,k[0],x0+56,y+(rh-10)/2,60);
      g.textAlign="left";g.fillStyle="#fff";g.font="600 28px system-ui,sans-serif";g.fillText(SB.t(k[1]),x0+110,y+(rh-10)/2-2);
      const bt=bestOf(id);g.fillStyle=bt?"#ffe27a":"rgba(255,255,255,.45)";g.font="20px system-ui,sans-serif";g.fillText(bt?SB.t("Record")+" "+fmt(bt):SB.t("Pas encore couru"),x0+110,y+(rh-10)/2+28);g.textAlign="center";
    });
  });
  if(tex)tex.needsUpdate=true;
}
function tileAt(u,v){   /* u,v : 0..1 sur la face de la carte (v vers le bas) -> [colonne, ligne] ou null */
  const W=CW,H=CH,x=u*W,y=v*H,cw=W/3,top=92,rh=(H-top-20)/KINDS.length;
  if(O.stage===1){const n=O.avail.length,t2=170,r2=(H-t2-70)/Math.max(n,2),j=Math.floor((y-t2)/r2);return(x>80&&x<W-80&&j>=0&&j<n&&y-t2-j*r2<r2-14)?[0,j]:null;}
  const i=Math.floor(x/cw),j=Math.floor((y-top-8)/rh);
  if(i<0||i>2||j<0||j>=KINDS.length)return null;
  const x0=i*cw+14;if(x<x0||x>x0+cw-28)return null;
  const yy=y-(top+8+j*rh);if(yy<0||yy>rh-10)return null;return [i,j];
}
function build(world,m,mo,s0){
  const THREE=C.THREE;grp=new THREE.Group();
  cv=document.createElement("canvas");cv.width=CW;cv.height=CH;cx=cv.getContext("2d");
  tex=new THREE.CanvasTexture(cv);tex.anisotropy=8;
  const PN=(mo&&mo.panel)||{c:[0,3.5,0],w:2,h:2*CH/CW,z:0},k=s0||1;
  const fw=PN.w*k,fh=fw*CH/CW;
  /* le panneau est l'objet de decor "Ski_Map" (modele FBX, deplacable dans l'editeur) ; on y pose le canvas par-dessus la face du bas a droite */
  face=new THREE.Mesh(new THREE.PlaneGeometry(fw,fh),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
  face.position.set(PN.c[0]*k,PN.c[1]*k,PN.z*k+0.03);grp.add(face);
  const LQ=PN.left||LP;faceL=null;cxL=null;texL=null;
  if(PN.top){cvL=document.createElement("canvas");cvL.width=LW;cvL.height=CH;cxL=cvL.getContext("2d");texL=new THREE.CanvasTexture(cvL);texL.anisotropy=8;
    const lh=LQ.w*k*CH/LW;faceL=new THREE.Mesh(new THREE.PlaneGeometry(LQ.w*k,lh),new THREE.MeshBasicMaterial({map:texL,toneMapped:false}));faceL.position.set(LQ.c[0]*k,LQ.c[1]*k,LQ.z*k+0.03);grp.add(faceL);}
  if(PN.top){   /* ecran du haut : replays de pistes tirees au hasard (iframe "vitrine" invisible dont l'image est copiee ici) */
    const tex2=SB.vit.tex(THREE);
    screen=new THREE.Mesh(new THREE.PlaneGeometry(PN.top.w*k,PN.top.h*k),new THREE.MeshBasicMaterial({map:tex2,toneMapped:false}));screen.position.set(PN.top.c[0]*k,PN.top.c[1]*k,PN.top.z*k+0.03);grp.add(screen);SB.vit.use("lobby",true,VLV);}
  grp.position.set(m[0],C.height(m[0],m[1])+(m[3]||0),m[1]);grp.rotation.y=m[2];
  world.add(grp);grp.updateMatrixWorld(true);pos=face.getWorldPosition(new THREE.Vector3());yaw=m[2];O.dist=Math.max(3,fh*0.5/Math.tan(20*Math.PI/180)*1.35);O.span=faceL?[faceL.position.x-LQ.w*k/2,face.position.x+fw/2]:null;
  draw();PL.push({grp,face,faceL,cx,cv,tex,cxL,cvL,texL,screen,pos,yaw,dist:O.dist,span:O.span});CUR=PL[PL.length-1];
}
const VLV=["alpine","forest","village"].flatMap(w=>["easy","medium","hard"].map(k=>w+"_"+k));
O.init=function(ctx){
  C=ctx;
  hint=document.createElement("div");hint.className="hud";hint.style.cssText="left:50%;bottom:11%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;background:rgba(10,20,34,.72);color:#fff;font:600 17px system-ui,sans-serif;display:none;text-align:center;white-space:pre-line";document.body.appendChild(hint);
  const st=document.createElement("style");st.textContent="body.lobby #rank,body.lobby #time,body.lobby #speed,body.lobby #mini,body.lobby #gauges,body.lobby #sw{display:none!important}body.lobmap #help,body.lobmap #title,body.lobmap #modes,body.lobmap #topbar{display:none!important}#blobby{position:fixed;left:50%;top:58%;transform:translateX(-50%);z-index:12;display:none;padding:14px 26px;font:700 22px system-ui,sans-serif;color:#fff;background:#2f7be5;border:2px solid #fff;border-radius:12px;cursor:pointer}#blobby:hover{background:#4a91f5}";document.head.appendChild(st);
  const el=C.renderer.domElement;
  const pick=e=>{if(!O.active||!face)return null;const r=el.getBoundingClientRect(),nx=((e.clientX-r.left)/r.width)*2-1,ny=-((e.clientY-r.top)/r.height)*2+1,rc=new C.THREE.Raycaster();rc.setFromCamera({x:nx,y:ny},C.camera);const h=rc.intersectObject(face)[0];if(h&&h.uv)return tileAt(h.uv.x,1-h.uv.y);const h2=faceL?rc.intersectObject(faceL)[0]:null;return h2&&h2.uv?tileAtL(h2.uv.x,1-h2.uv.y):null;};
  el.addEventListener("pointermove",e=>{const t=pick(e);if(O.stage===1){if(t&&t[1]!==O.msel){O.msel=t[1];draw();}}else if(t&&(t[0]!==O.sel[0]||t[1]!==O.sel[1])){O.sel=t;draw();}el.style.cursor=t?"pointer":"";});
  el.addEventListener("pointerdown",e=>{if(!O.active)return;const t=pick(e);if(t){if(O.stage===1)O.msel=t[1];else O.sel=t;draw();O.go();}});
  addEventListener("keydown",e=>{if(O.wide&&e.code==="Escape"){O.closeWide();e.preventDefault();return;}if(!O.active)return;if(e.code==="Escape"){if(O.stage===1){O.stage=0;draw();}else O.close();e.preventDefault();}else if(e.code==="Enter"||e.code==="NumpadEnter"){O.go();e.preventDefault();}});
};
O.shop=false;
/* v242 : boutique de look. Marche pour chaque objet « Boutique_Look » du niveau, ou qu'il soit place/oriente : zone devant la facade (repere local de l'objet, +z = devant) ; saut = ecran d'accueil (personnage, habillage, masque, planche, pied) ; Valider applique, Annuler/Echap revient. */
function shopTick(jp){
  if(O.shop){if(!(SB.home&&SB.home.shop))O.shop=false;else return true;}
  if(!SHOPS.length||O.active||O.wide||O.going)return false;const S=C.S;
  for(const h of SHOPS){const dx=S.p.x-h.x,dz=S.p.z-h.z,c=Math.cos(h.yaw),s=Math.sin(h.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;   /* meme convention que la carte : +z = devant */
    if(Math.abs(lx)<h.hw+3&&lz>h.zf-0.5&&lz<h.zf+7){hint.textContent=SB.t?SB.t("Saut : changer de look"):"Saut : changer de look";hint.style.display="block";
      if(jp&&SB.home&&SB.applyLook){O.shop=true;hint.style.display="none";SB.home.open((c,b,st)=>{O.shop=false;SB.applyLook(c,b,st);},{shop:true,onCancel:()=>{O.shop=false;}});}
      return true;}}
  return false;}
O.onLevel=function(L,world){
  SB.vit.use("lobby",false);screen=null;for(const P of PL)if(P.grp&&P.grp.parent)P.grp.parent.remove(P.grp);if(grp&&grp.parent)grp.parent.remove(grp);PL=[];CUR=null;grp=face=faceL=cxL=texL=null;LVL=L||null;WORLD=world;SIG=sigOf(L);O.active=false;document.body.classList.remove("lobmap");O.t=0;O.near=false;O.going=0;
  document.body.classList.toggle("lobby",!!(L&&L.lobby));if(hint)hint.style.display="none";
  WD=null;O.wide=false;O.tw=0;SHOPS=[];O.shop=false;
  if(!(L&&L.lobby))return;
  {const bm=SB.models&&SB.models.Boutique_Look,sh=bm&&bm.shop;if(sh)for(const bo of(L.objects||[])){if(bo[0]!=="Boutique_Look")continue;const k=bo[4]||1;SHOPS.push({x:bo[1],z:bo[3],yaw:bo[5]||0,hw:sh.halfW*k,zf:sh.zFront*k});}}
  {const bo=(L.objects||[]).find(v=>v[0]==="Billboard_Wide"),bm=SB.models&&SB.models.Billboard_Wide,sc=bm&&bm.screens&&bm.screens[0];
   if(bo&&sc){const k=bo[4]||1,yw=bo[5]||0,V=C.THREE,y0=C.height(bo[1],bo[3])+(bo[6]||0);
     const lx=sc.c[0]*k,lz=sc.c[2]*k,cs=Math.cos(yw),sn=Math.sin(yw);
     const w=sc.w*k,h=sc.h*k,t20=Math.tan(20*Math.PI/180);
     WD={p:new V.Vector3(bo[1]+lx*cs+lz*sn,y0+sc.c[1]*k,bo[3]-lx*sn+lz*cs),yaw:yw,w,h,dist:Math.max(h*1.15/(2*t20),4)};}}
  const sms=(L.objects||[]).filter(v=>v[0]==="Ski_Map"),mo=SB.models&&SB.models.Ski_Map;
  if(sms.length&&mo){for(const o of sms)build(world,[o[1],o[3],o[5]||0,o[6]||0],mo,o[4]||1);usePanel(PL[0]);}
  else{const m=L.lobby.map;build(world,[m[0],m[1],m[2],0],mo,2.2);}   /* sans objet place : panneau virtuel a la position L.lobby.map */
};
O.open=function(){if(O.active||!grp)return;O.stage=0;O.active=true;O.pj=true;O.rep=0;draw();if(C.rider)C.rider.visible=false;};
O.wd=()=>WD;
O.openWide=function(){if(O.wide||O.active||!WD)return;O.wide=true;if(C.rider)C.rider.visible=false;};
O.closeWide=function(){if(!O.wide)return;O.wide=false;if(C.rider)C.rider.visible=true;};
O.close=function(){if(!O.active)return;O.active=false;if(C.rider)C.rider.visible=true;C.renderer.domElement.style.cursor="";};
O.go=function(){
  const M=SB.modes;
  if(O.stage===0&&M){const a=M.avail(levelId());if(a.length){O.avail=a;O.msel=Math.max(0,a.indexOf(M.get(levelId())));O.stage=1;O.rep=0.35;draw();return;}}
  if(O.stage===1&&M){M.set(O.avail[O.msel]);}
  const id=levelId();O.stage=0;O.active=false;O.going=1;
  if(C.rider)C.rider.visible=true;C.renderer.domElement.style.cursor="";
  C.toast(levelName(),900);setTimeout(()=>{O.going=0;C.load(id);},350);
};
/* appele a chaque image dans le lobby (apres la physique) */
O.update=function(dt){
  const S=C.S,INP=C.INP;
  const jp=INP.jump&&!O.pj;O.pj=INP.jump;
  if(shopTick(jp))return;
  if(LVL&&LVL.lobby&&!O.active&&!O.going&&!O.wide){   /* v261 : plans ajoutes / deplaces dans l'editeur : reconstruction ; panneau actif = le plus proche */
    sigT-=dt;if(sigT<=0){sigT=0.5;if(sigOf(LVL)!==SIG){O.onLevel(LVL,WORLD);return;}}
    if(PL.length>1){let b=null,bd=1e18;for(const P of PL){const d=(S.p.x-P.pos.x)**2+(S.p.z-P.pos.z)**2;if(d<bd){bd=d;b=P;}}if(b&&b!==CUR){usePanel(b);draw();}}}
  if(!grp&&!WD){if(hint)hint.style.display="none";return;}
  /* grand ecran de replays : meme principe que la carte (saut devant l'ecran = vue de face, saut / frein / Echap = retour) */
  O.tw+=((O.wide?1:0)-O.tw)*Math.min(1,dt*5);if(!O.wide&&O.tw<0.003)O.tw=0;
  if(WD&&!O.active){
    const dx=S.p.x-WD.p.x,dz=S.p.z-WD.p.z,c=Math.cos(WD.yaw),sn=Math.sin(WD.yaw),lx=dx*c-dz*sn,lz=dx*sn+dz*c;
    const nearW=!O.going&&Math.abs(lx)<WD.w*0.5+WD.dist*0.3&&lz>0.3&&lz<WD.dist+3;
    if(O.wide){hint.textContent="Saut / frein / Echap : retour";hint.style.display="block";
      if(jp||(INP.brake&&!O.bkw)){O.closeWide();}O.bkw=INP.brake;
      document.body.classList.add("lobmap");return;}
    O.bkw=INP.brake;
    if(nearW&&!(grp&&O.near)){hint.textContent="Saut : regarder les replays";hint.style.display="block";if(jp){O.openWide();return;}}
  }
  if(!grp){if(O.tw<=0.05)document.body.classList.remove("lobmap");return;}
  document.body.classList.toggle("lobmap",O.active||O.t>0.05||O.tw>0.05);
  O.t+=((O.active?1:0)-O.t)*Math.min(1,dt*5);if(!O.active&&O.t<0.003)O.t=0;
  /* proximite : devant la carte */
  const dx=S.p.x-pos.x,dz=S.p.z-pos.z,c=Math.cos(yaw),s=Math.sin(yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;   /* repere de la carte : +z = devant */
  O.near=!O.going&&Math.abs(lx)<5+O.dist*0.3&&lz>0.3&&lz<O.dist+3;
  if(O.active){
    hint.textContent=O.stage===1?"Haut / bas : choisir le mode   -   Saut / Entree / clic : partir   -   Echap : retour aux pistes":"Fleches / stick : choisir   -   Saut / Entree / clic : continuer   -   Echap : retour";hint.style.display="block";
    O.rep-=dt;const st=INP.steer,fy=INP.fy;let mv=null;
    const dirx=Math.abs(st)>0.55?Math.sign(st):0,diry=Math.abs(fy)>0.55?-Math.sign(fy):0;
    if((dirx||diry)&&O.rep<=0){mv=[dirx,diry];O.rep=(O.lastDir&&O.lastDir[0]===dirx&&O.lastDir[1]===diry)?0.18:0.35;O.lastDir=[dirx,diry];}
    if(!dirx&&!diry){O.rep=0;O.lastDir=null;}
    if(mv){if(O.stage===1){O.msel=Math.max(0,Math.min(O.avail.length-1,O.msel+(mv[1]||mv[0])));draw();}else{O.sel=navSel(mv);draw();}}
    if(jp)O.go();
    if(INP.brake&&!O.bk){if(O.stage===1){O.stage=0;draw();}else O.close();}O.bk=INP.brake;
  }else if(O.near&&!O.going){hint.textContent="Saut : consulter la carte des pistes";hint.style.display="block";if(jp)O.open();}
  else if(!O.going&&!(WD&&O.tw>0))hint.style.display="none";
};
/* apres updateCamera : fondu de la camera de jeu vers la vue de face de la carte */
O.post=function(dt){
  if(WD&&O.tw>0.002&&!(O.active||O.t>0.002)){const THREE=C.THREE,cam=C.camera,e=O.tw*O.tw*(3-2*O.tw),asp=cam.aspect||1.78,t20=Math.tan(20*Math.PI/180);
    const dist=Math.max(WD.dist,WD.w*1.06/(2*t20*asp)),fx=Math.sin(WD.yaw),fz=Math.cos(WD.yaw);
    O._p=O._p||new THREE.Vector3();O._q=O._q||new THREE.Quaternion();O._m=O._m||new THREE.Matrix4();O._d=O._d||new THREE.Object3D();
    O._p.set(WD.p.x+fx*dist,WD.p.y,WD.p.z+fz*dist);O._m.lookAt(O._p,WD.p,O._d.up.set(0,1,0));O._q.setFromRotationMatrix(O._m);
    cam.position.lerp(O._p,e);cam.quaternion.slerp(O._q,e);const f=cam.fov+(40-cam.fov)*e;if(Math.abs(f-cam.fov)>0.01){cam.fov=f;cam.updateProjectionMatrix();}return;}
  if(!grp||O.t<=0.002)return;const THREE=C.THREE,cam=C.camera,e=O.t*O.t*(3-2*O.t);
  const fx=Math.sin(yaw),fz=Math.cos(yaw);let dist=O.dist||7.2,tp=pos;
  if(O.span&&faceL){const sh=(O.span[0]+O.span[1])/2-face.position.x,wd=O.span[1]-O.span[0],asp=cam.aspect||1.78,need=wd*1.08/(2*Math.tan(20*Math.PI/180)*asp);   /* cadre aussi l'ecran extra a gauche */
    O._t=O._t||new THREE.Vector3();O._t.set(pos.x+Math.cos(yaw)*sh,pos.y,pos.z-Math.sin(yaw)*sh);tp=O._t;dist=Math.max(dist,need);}
  O._p=O._p||new THREE.Vector3();O._q=O._q||new THREE.Quaternion();O._m=O._m||new THREE.Matrix4();O._d=O._d||new THREE.Object3D();
  O._p.set(tp.x+fx*dist,tp.y,tp.z+fz*dist);O._m.lookAt(O._p,tp,O._d.up.set(0,1,0));O._q.setFromRotationMatrix(O._m);
  cam.position.lerp(O._p,e);cam.quaternion.slerp(O._q,e);
  const f=cam.fov+(40-cam.fov)*e;if(Math.abs(f-cam.fov)>0.01){cam.fov=f;cam.updateProjectionMatrix();}
};
})();
