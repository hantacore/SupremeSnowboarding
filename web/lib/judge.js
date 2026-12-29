/* judge.js : "juge" de figures, port fidele du juge d'origine (Supreme_Game.dll, classe du Trick snooper : FUN_100aa260 decollage,
   FUN_100aa650 image en l'air, FUN_100aa870 atterrissage, FUN_100ac460 chute, FUN_100ac5b0 note half-pipe, FUN_100aca60 note big air,
   FUN_100ac9e0 score d'une figure). Module sans dependance : recoit des mesures (pas d'objets du moteur) et rend noms et scores.
   Voir docs/SCORING_ET_MODES.md. Constantes de la DLL : pas 0,01 s, vol minimal 0,5 s, "technical" a partir de 171 images (1,71 s). */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const DT=0.01,MIN_AIR=0.5,TECH_FRAMES=0xab,FALL_BIG=2.0,FALL_PIPE=5.0,SPIN_TURN=0.15915493667125702;   /* 1/(2*pi) */
/* valeurs par defaut de la DLL (FUN_100a9a80 : categories ; FUN_100a9cf0 : amplitudes ; racine : misc) */
const CAT0={landing:0,offset:0,p180:1,alley_oop:1,flip:1,grab:1,to_fakie:0,clamp:10};
const AMP0={max_height:15,height_offset:0,max_points:10};
const MISC0={fall_point_factor:0.25,min_rot_hits:5,min_non_rot_hits:1};
function mk(o0,o){const r=Object.assign({},o0);if(o)for(const k in o)r[k]=o[k];return r;}
function buildCfg(raw){raw=raw||{};const m=mk(MISC0,raw.Misc);
  return {rot:mk(CAT0,raw.Rotation),non:mk(CAT0,raw.Non_Rotation),big:mk(CAT0,raw.Bigair),ampBig:mk(AMP0,raw.Bigair_Amplitude),ampPipe:mk(AMP0,raw.Pipe_Amplitude),
    pipeFall:m.pipe_fall_point_factor!=null?m.pipe_fall_point_factor:m.fall_point_factor,bigFall:m.bigair_fall_point_factor!=null?m.bigair_fall_point_factor:m.fall_point_factor,
    minRot:m.min_rot_hits,minNon:m.min_non_rot_hits};}
/* quelle config pour quel niveau : judge.txt du niveau s'il existe (pipe/ramp), sinon celui de la piste d'entrainement */
function cfgFor(id){const C=SB.judgeCfg||{};id=String(id||"");const b=id.replace(/^n_/,"");return buildCfg(C[id]||C[b]||C.practice);}

/* nombre de demi-tours (FUN_100ab4d0 / 100ab520 / 100ab560) : `even` -> tour entier le plus proche x2 ; sinon tours entiers (par defaut) x2 + 1 */
function halfTurns(spin,even){const t=Math.abs(spin)*SPIN_TURN;let n=even?Math.floor(t+0.5)*2:Math.floor(t)*2+1;return spin<=0?-n:n;}
/* score d'une figure (FUN_100ac9e0) */
function trickPts(c,t){let v=c.landing*t.landing+c.grab*t.grabRatio+Math.abs(t.ht)*c.p180+Math.abs(t.flips)*c.flip+c.offset;
  if(t.alley)v+=c.alley_oop;if(t.rev)v+=c.to_fakie;return Math.min(v,c.clamp);}
/* amplitude (FUN_100ab000) : (hauteur + decalage) / hauteur_max, bornee a [0,1], fois max_points */
function ampPts(a,h){let f=(a.height_offset+h)/a.max_height;if(f>1)return a.max_points;if(f<0)f=0;return f*a.max_points;}
/* figure sans rotation ni salto (FUN_100a95b0) */
const nonRot=t=>t.flips===0&&Math.abs(t.ht)<2;

const J={cfg:buildCfg(),id:"practice",tricks:[],cur:null,timer:0,air:0,prevHd:false,grabName:"",grabList:null,lastName:"",
  grabSticky:true,   /* comportement d'origine : une fois un grab pris, le compteur de grab continue jusqu'a l'atterrissage (la DLL ne remet jamais le nom a vide) */
  halfTurns,trickPts,ampPts,nonRot,buildCfg,cfgFor};
J.init=function(id){J.id=id||"practice";J.cfg=cfgFor(J.id);J.reset();};
J.ptsScale=50;   /* points de jeu par point de juge (figure + amplitude : 0..20) */
J.idle=function(){if(J.timer>=0)J.timer+=DT;};   /* minuteur au sol (fenetre de chute apres la figure) */
J.reset=function(){J.tricks=[];J.cur=null;J.timer=0;J.air=0;J.prevHd=false;J.grabName="";J.grabList=null;J.lastName="";};

/* decollage (FUN_100aa260) : type 0 = big air / piste, 1 ou 2 = mur gauche/droit du half-pipe ; flipped = position du surfeur (goofy) ;
   fwd = vitesse dans le sens de la planche ; flipIn = entree de salto (signe) au saut, seuil 2 dans la DLL (ici 0,5 sur un joystick -1..1) */
J.takeoff=function(o){if(J.timer<0)return null;
  const t={type:o.type|0,flipped:!!o.flipped,fwd:!!o.fwd,flipType:0,frames:1,grabFrames:0,fell:false,maxH:0,hd:0,spin:0,grabs:[],
    landing:0,grabRatio:0,flips:0,ht:0,alley:false,sw:!!o.sw,rev:false,name:"",done:false};
  if(o.flipType!=null)t.flipType=o.flipType;   /* le port connait le sens physique du salto : 1 = vers l'avant, 2 = vers l'arriere */
  else if(Math.abs(o.flipIn||0)>0.5){let b=(o.flipIn||0)<0;if(t.flipped)b=!b;t.flipType=b?1:2;}   /* !b + 1 */
  J.cur=t;J.tricks.push(t);J.timer=-1;J.air=0;J.prevHd=false;J.grabName="";return t;};

/* image en l'air (FUN_100aa650) : appelee a chaque pas de 10 ms. o = {height, headDown, dspin, grab} (grab = nom ou "") */
J.tick=function(o){const t=J.cur;if(!t)return;
  if(J.timer>=0){J.timer+=DT;return;}
  const g=o.grab||"";
  if(g!==J.grabName&&g!==""){J.grabName=g;t.grabs.push({n:g,c:0});}   /* la DLL ne met a jour le nom courant que s'il est non vide */
  else if(g===""&&!J.grabSticky)J.grabName="";
  if(J.grabName!==""){t.grabs[t.grabs.length-1].c++;t.grabFrames++;}
  t.frames++;
  if(!J.prevHd&&o.headDown)t.hd++;J.prevHd=!!o.headDown;
  if(o.height>t.maxH)t.maxH=o.height;
  t.spin+=o.dspin||0;J.air+=DT;};

/* noms (FUN_100aa870 : choix de la branche, 100ab6e0 combos, 100abfa0 salto, 100abd50 grab, 100ab590 / 100ac240 rotation) */
function fsbs(t){return t.ht<0?"Bs":"Fs";}
function flipNames(t,v){const n=Math.abs(t.flips);if(n>=3)v.push("Triple");else if(n===2)v.push("Double");v.push(t.flips<0?"Backflip":"Frontflip");}
function grabName(t,v,air){if(!t.grabs.length){if(air)v.push("*Air");return;}
  let b=t.grabs[0];for(const g of t.grabs)if(g.c>b.c)b=g;v.push("*"+b.n);}
function comboNames(t,v){const ht=t.ht,fl=t.flips,pipe=t.type!==0,deg=Math.abs(ht)*180;
  if(fl===-1&&ht===-1&&!pipe){v.push("Ninety Roll");return;}
  if(fl<0&&ht===4&&pipe){if(!t.sw)v.push("Fs");v.push("Haakon Flip");return;}
  if(ht<-2&&fl>0){if(t.alley)v.push("Alley Oop");
    if(ht===-5&&pipe)v.push("Wetcat");else{if(ht!==-3)v.push(String(deg));v.push(pipe?"Mctwist":"Misty Flip");}return;}
  if(fl<0){v.push(ht<0?"Bs":"Fs");if(t.alley)v.push("Alley Oop");v.push(String(deg));v.push("Rodeo");return;}
  v.push(fsbs(t));if(t.alley)v.push("Alley Oop");v.push(String(deg));flipNames(t,v);}
const sk=t=>t.sketchy?0.5:1;   /* Sketchy : points divises par 2 (v174) */
const SKETCHY_COS=Math.cos(45*Math.PI/180);
const TILT_COS=Math.cos(25*Math.PI/180);   /* v233 : ecart d'angle entre la planche et la pente au contact (nez / talon / carre qui accroche) : au-dela de 25 degres = sketchy ; la vitesse verticale n'y entre pas */   /* v202 : 45 degres (etait 20) ; t.landing = |cos| donc identique dans les deux sens de glisse */
function rawOf(t,switchNow){const v=[];let air=false;const ht=t.ht,fl=t.flips,pipe=t.type!==0,ab=Math.abs(ht);
  if(t.sw)v.push("Switch");
  if(ht===0&&fl!==0){flipNames(t,v);}
  else if(pipe&&ab===1&&fl!==0){v.push(fsbs(t));flipNames(t,v);}
  else if(ht===0||fl===0){
    if(!pipe||ab>1){
      if(ht!==0&&fl===0){v.push(fsbs(t));if(t.alley)v.push("Alley Oop");v.push(String(ab*180));if(t.flipType!==0)v.push("Corkscrew");}
      else air=true;}
    else{
      if(t.rev){grabName(t,v,true);v.push("To Fakie");return v.join(" ");}
      else{v.push(fsbs(t));if(t.alley)v.push("Alley Oop");air=true;}}}
  else comboNames(t,v);
  grabName(t,v,air);
  return v.join(" ");}
function nameOf(t,sw){return rawOf(t,sw).replace(/\*/g,"");}   /* rawOf garde le "*" devant le grab : mot du commentateur qui prend la variante END_ en fin de phrase */

/* atterrissage (FUN_100aa870). o = {landing (cosinus planche/vitesse, signe = sens), sw (true = roule dans le sens oppose a son pied de depart), kind: "pipe"|"big"} */
J.land=function(o){const t=J.cur;if(!t||J.air<MIN_AIR||J.timer>=0)return null;
  t.rev=(o.landing>0)!==t.fwd;t.landing=Math.abs(o.landing);J.timer=0;
  t.flips=t.flipType===2?-t.hd:t.hd;
  let ht=halfTurns(t.spin,t.type===0?!t.rev:t.rev);if(!t.flipped)ht=-ht;t.ht=ht;
  if(t.type!==0){let c=t.flipped;if(t.type!==1)c=!c;t.alley=false;if(ht!==0){if(ht>0)c=!c;t.alley=c;}}
  t.grabRatio=t.grabFrames/t.frames;t.done=true;
  t.tilt=o.tilt==null?1:Math.abs(o.tilt);t.sketchy=t.landing<SKETCHY_COS||t.tilt<TILT_COS;   /* ajout hors DLL (v173) : planche desalignee de plus de 45 degres de la direction de glisse (avant ou arriere) a la reception */
  t.raw=rawOf(t,o.sw)||"";if(t.sketchy)t.raw="Sketchy "+t.raw;t.name=t.raw.replace(/\*/g,"");t.high=t.type!==0&&ampPts(J.cfg.ampPipe,t.maxH)>8;   /* END_high : half-pipe et amplitude > 8 points (DAT_10163a6c) */
  t.tech=t.frames>=TECH_FRAMES&&t.landing>0.7&&t.grabRatio>0.7;
  return J.score(t);};

/* figure imposee (v186) : la figure t (retour de J.land) respecte-t-elle la contrainte spec ? {spin degres, flip saltos, grab true|"nom", alley, switch, exact, noSketchy} ; une figure ratee (chute) ne compte jamais */
J.meets=function(t,s){if(!t||!t.done||t.fell||!s)return false;
  const deg=Math.abs(t.ht)*180,fl=Math.abs(t.flips),ge=(v,n)=>s.exact?v===n:v>=n;
  if(s.spin&&!ge(deg,s.spin))return false;if(s.flip&&!ge(fl,s.flip))return false;
  if(s.grab){if(!t.grabs.length)return false;if(typeof s.grab==="string"&&!t.grabs.some(g=>String(g.n).toLowerCase()===s.grab.toLowerCase()))return false;}
  if(s.alley&&!t.alley)return false;if(s.switch&&!t.sw)return false;if(s.noSketchy&&t.sketchy)return false;return true;};
/* score d'une figure : categorie (rotation / sans rotation / big air), amplitude, facteur de chute */
J.score=function(t){const c=J.cfg,pipe=t.type!==0,f=(t.fell?(pipe?c.pipeFall:c.bigFall):1)*sk(t);
  const cat=pipe?(nonRot(t)?c.non:c.rot):c.big,trick=trickPts(cat,t)*f,amp=ampPts(pipe?c.ampPipe:c.ampBig,t.maxH)*f;
  return {name:t.name,raw:t.raw,end:t.high?"END_high":t.tech?"END_technical":"END_normal",trick,amp,total:trick+amp,rot:!nonRot(t),pipe,fell:t.fell,t};};
/* chute (FUN_100ac460) : dans les 2 s (big air) ou 5 s (pipe) suivant la figure, ou en l'air */
J.fall=function(){const t=J.cur;if(!t||t.fell)return false;const lim=t.type===0?FALL_BIG:FALL_PIPE;if(J.timer<lim){t.fell=true;J.timer=Math.max(J.timer,0);return true;}return false;};
J.abort=function(){/* chute en l'air : la figure reste dans la liste (marquee tombee), on peut repartir ; retourne true si le commentateur doit dire "falling" */const f=J.fall();J.timer=0;J.air=0;J.cur=null;return f;};

/* note de l'epreuve : half-pipe (FUN_100ac5b0) = 4 composantes sur 10, seuils 20 / 31 ; big air (FUN_100aca60) = figure la plus longue + amplitude, seuils 12 / 18 */
J.evaluate=function(kind){const c=J.cfg;
  if(kind==="big"){let b=null;for(const t of J.tricks)if(!b||t.frames>b.frames)b=t;let tr=0,am=0;
    if(b){const f=(b.fell?c.bigFall:1)*sk(b);am=c.ampBig.max_points*Math.min(1,Math.max(0,(c.ampBig.height_offset+b.maxH)/c.ampBig.max_height))*f;tr=trickPts(c.big,b)*f;}
    const s=tr+am;return {kind,trick:tr,amp:am,sum:s,max:20,verdict:s<12?"failure":s>18?"success":"normal"};}
  let rot=0,non=0,rotN=0,nonN=0,tot=0,amp=0,ampN=0;
  for(const t of J.tricks){if(t.type===0)continue;const f=(t.fell?c.pipeFall:1)*sk(t);let sn=0,sr=0;
    if(nonRot(t)){sn=trickPts(c.non,t)*f;if(sn>0){tot+=sn;nonN++;}}else{sr=trickPts(c.rot,t)*f;if(sr>0){tot+=sr;rotN++;}}
    amp+=ampPts(c.ampPipe,t.maxH)*f;ampN++;non+=sn;rot+=sr;}
  const den=Math.max(c.minRot,rotN)+Math.max(c.minNon,nonN),a=den>0?tot/den:0;
  const r={kind:"pipe",nonRot:nonN?non/nonN:0,rot:rotN?rot/rotN:0,amp:ampN?amp/ampN:0,hits:a};r.sum=r.nonRot+r.rot+r.amp+r.hits;r.max=40;
  r.verdict=r.sum<20?"failure":r.sum>31?"success":"normal";return r;};
SB.judge=J;
})();
