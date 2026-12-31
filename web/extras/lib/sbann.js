/* sbann.js : commentateur d'origine (snd/announcer + lines.txt, v172). Les phrases suivent la grammaire de lines.txt (SB.annRules,
   extras/snd/announcer.js, genere par tools/build_announcer.py) : regles a alternatives ponderees, mots-cles redefinissables
   CHARACTER_NAME / TRICK_NAME / EVENT_NAME. Comme dans l'original, seuls les niveaux half-pipe et tremplin ont un "Speaker".
   Evenements de la DLL : END_normal / END_technical / END_high (atterrissage), falling (chute apres figure), pipe_success /
   pipe_failure / big_air_success / big_air_failure (note du juge), welcome_to + next_up (presentation de l'epreuve). */
(function(){
const SB=window.SB=window.SB||{levels:{}},O=SB.ann={on:true,loaded:0,q:[]};
const CHARS=["vincent","ulrika","keith","karl","akiko","mike"];
const FEMMES=["ulrika","akiko"];
function load(cb){if(SB.annRules){cb();return;}O.q.push(cb);if(O.loaded)return;O.loaded=1;
  const e=document.createElement("script");e.src="extras/snd/announcer.js";e.onload=()=>{O.q.splice(0).forEach(f=>f());};e.onerror=()=>{O.loaded=0;O.q.length=0;};document.head.appendChild(e);}
function pick(alts){let t=0;for(const a of alts)t+=a[0];if(t<=0)return alts[0];let r=Math.random()*t;for(const a of alts){r-=a[0];if(r<0)return a;}return alts[alts.length-1];}
function expand(sym,vars,out,d){if(d>12)return;
  if(sym[0]==="@"){out.push("announcer/"+sym.slice(1));return;}
  const alts=vars[sym]||SB.annRules[sym];if(!alts||!alts.length)return;
  const a=pick(alts);for(const t of a[1])expand(t,vars,out,d+1);}
/* nom de figure du juge ("Fs Alley Oop 360 *Indy To Fakie") -> mots du commentateur ; le mot marque "*" (le grab) prend la variante END_ en fin de phrase */
O.words=function(raw){const R=SB.annRules||{},w=String(raw||"").split(/\s+/).filter(Boolean),out=[];
  for(let i=0;i<w.length;i++){let star=w[i][0]==="*",a=w[i].replace(/^\*/,"").toLowerCase(),tok=a;
    if(i+1<w.length){const two=a+"_"+w[i+1].toLowerCase();if(R[two]){tok=two;i++;}}
    if(!R[tok])continue;out.push({tok,star});}
  if(out.length&&out[out.length-1].star&&R["END_"+out[out.length-1].tok])out[out.length-1].tok="END_"+out[out.length-1].tok;
  return out.map(o=>o.tok);};
/* dit un evenement. o : {raw (figure), char, event (big_air | half_pipe)} */
O.say=function(ev,o){o=o||{};if(!O.on||!SB.snd||!SB.snd.ready)return;
  load(()=>{const vars={},mp=!!(SB.concours&&SB.concours.state().phase),ch=mp?"":String(o.char||SB.snd.char||"").toLowerCase();   /* v243 : en multijoueur, jamais de nom de personnage */
    vars.CHARACTER_NAME=CHARS.indexOf(ch)>=0?[[1,[ch]]]:[[1,[]]];
    vars.TRICK_NAME=[[1,O.words(o.raw)]];
    if(o.event)vars.EVENT_NAME=[[1,[o.event]]];
    const out=[];expand(ev,vars,out,0);
    /* 13dwdg1 = "She's got to do better next time!" : seule replique genree ; pour un surfeur, "Better luck next time!" */
    if(FEMMES.indexOf(ch)<0)for(let i=0;i<out.length;i++)if(out[i]==="announcer/13dwdg1")out[i]="announcer/13dwcc1";
    if(out.length)SB.snd.voice(out,1);});};
O.load=load;
/* niveau : seuls half-pipe et tremplin ont un commentateur */
O.active=id=>{const k=SB.modes?SB.modes.kind(id):"";return k==="pipe"||k==="ramp";};
O.intro=function(id){if(!O.active(id)||(SB.concours&&SB.concours.state().phase))return;   /* en concours, c'est le surfeur qui passe qui est annonce */const ev=SB.modes.kind(id)==="pipe"?"half_pipe":"big_air";
  O.say("welcome_to",{event:ev});O.say("next_up",{});};
})();
