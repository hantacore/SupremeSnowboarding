/* modes.js : modes de jeu (v168). Etat, disponibilite par niveau, regles et records. Voir docs/SCORING_ET_MODES.md.
   race  : course contre les rivaux, arriver premier (points de championnat)
   trial : contre-la-montre, seul, meilleur temps, ghost optionnel
   free  : freestyle, meilleur score (juge) en passant la ligne d'arrivee
   comp  : competition freestyle, meilleur score dans un temps limite, la premiere chute termine l'epreuve
   imp   : figure imposee (v186) : comme comp, mais une figure obligatoire (ex. 720) doit etre reussie au moins une fois, sinon le score est ramene a 0 */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const DEFS={
  race:{n:"Course",d:"Arriver premier",i:"R"},
  trial:{n:"Contre la montre",d:"Seul, meilleur temps (ghost)",i:"T"},
  free:{n:"Freestyle",d:"Meilleur score jusqu'a l'arrivee",i:"F"},
  comp:{n:"Competition",d:"Meilleur score en temps limite, sans chute",i:"C"},
  imp:{n:"Figure imposee",d:"Competition : la figure imposee doit etre reussie, sinon 0",i:"I"}};
const IDS=["race","trial","free","comp","imp"];
const M={IDS,DEFS,cur:"race",
  /* temps limite de la competition (secondes) par type de niveau ; surchargeable : SB.modes.limits.pipe=60 */
  limits:{descent:120,pipe:90,ramp:60},
  /* chute en competition : false = on garde le score des figures reussies avant la chute ; true = score annule */
  fallZero:false};
M.kind=function(id){const L0=window.SB&&SB.levels&&SB.levels[id];if(L0&&(L0.kind==="pipe"||L0.kind==="ramp"||L0.kind==="descent"))return L0.kind;   /* type fixe par le level.json (editeur) ; sinon deduit de l'identifiant */
  id=String(id||"").replace(/^n_/,"");return /_pipe$/.test(id)?"pipe":/_ramp$/.test(id)?"ramp":/^lobby/.test(id)?"lobby":"descent";};
M.avail=function(id){const k=M.kind(id);return k==="lobby"?[]:(k==="pipe"||k==="ramp")?["free","comp","imp"]:IDS.slice();};
/* figure imposee d'un niveau : level.json "imposed" {spin: degres minimum, flip: nombre de saltos minimum, grab: true | "nom", alley, switch, exact (egalite au lieu de "au moins"), noSketchy} ;
   defaut par type : half-pipe = 720, big air = 1 salto, descente = 360 */
M.imposed=function(id){const L0=window.SB&&SB.levels&&SB.levels[id],o=L0&&L0.imposed;if(o&&typeof o==="object"&&(o.spin||o.flip||o.grab||o.alley||o.switch))return o;
  const k=M.kind(id);return k==="pipe"?{spin:720}:k==="ramp"?{flip:1}:{spin:360};};
M.imposedLabel=function(o){const v=[];if(o.switch)v.push("Switch");if(o.alley)v.push("Alley Oop");if(o.spin)v.push((o.exact?"":">= ")+o.spin+"\u00b0");if(o.flip)v.push((o.exact?"":">= ")+o.flip+(o.flip>1?" saltos":" salto"));
  if(o.grab)v.push(typeof o.grab==="string"?"grab "+o.grab:"avec grab");if(o.noSketchy)v.push("sans sketchy");return v.join(" + ")||"figure libre";};
M.limit=function(id){return M.limits[M.kind(id)]||M.limits.descent;};
M.get=function(id){const a=M.avail(id||M.levelId);return a.indexOf(M.cur)>=0?M.cur:(a[0]||"race");};
M.set=function(m){if(IDS.indexOf(m)<0)return;M.cur=m;try{localStorage.setItem("sb_mode",m);}catch(e){}};
M.levelId=null;
try{const q=(location.search.match(/[?&]mode=(race|trial|free|comp|imp)/)||[])[1],s=localStorage.getItem("sb_mode");M.cur=q||(IDS.indexOf(s)>=0?s:"race");}catch(e){}
/* records : le temps de la course garde la cle historique */
const KEY={race:id=>"sb_best_"+id,trial:id=>"sb_trial_"+id,free:id=>"sb_free_"+id,comp:id=>"sb_comp_"+id,imp:id=>"sb_imp_"+id};
M.best=function(id,m){try{return +localStorage.getItem(KEY[m](id))||0;}catch(e){return 0;}};
/* enregistre si meilleur (temps : plus petit ; score : plus grand) ; rend true si nouveau record */
M.record=function(id,m,v){const b=M.best(id,m),better=(m==="race"||m==="trial")?(!b||v<b):(v>b);
  if(better)try{localStorage.setItem(KEY[m](id),String(v));}catch(e){}return better;};
M.isTime=m=>m==="race"||m==="trial";
M.fmtVal=function(m,v){if(!v)return "";return M.isTime(m)?Math.floor(v/60)+":"+(v%60).toFixed(1).padStart(4,"0"):Math.round(v)+" pts";};
SB.modes=M;
})();
