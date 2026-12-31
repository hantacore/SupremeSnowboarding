/* sbsnd.js : sons d'origine (snd.zip) branches sur le jeu (v157). Donnees dans extras/snd/*.js (mu-law 8 bits embarque : marche en file://).
   Tables lues dans les configs d'origine (tools/build_snd.py) : MATERIAL_CONFIGS (sound_riding / canting / jump / landing + volume + frequence),
   Object_Classes (collision_sound_file par classe d'objet), speech_cfg.txt de chaque personnage (voix par evenement). */
(function(){const SB=window.SB=window.SB||{levels:{}};
const O=SB.snd={ctx:null,out:null,ready:false,voiceOk:{},char:null,on:true,loops:null,buf:{}};
let cd=0,lastStep=-1,lastHit=0,loadingCore=false;
function loadScript(src,cb){const e=document.createElement("script");e.src=src;e.onload=cb;e.onerror=()=>{};document.head.appendChild(e);}
const MU=new Float32Array(256);for(let i=0;i<256;i++){const u=~i&255,s=u&128?-1:1,e=(u>>4)&7,m=u&15;MU[i]=s*(((m<<3)+132<<e)-132)/32768;}
function buffer(name){
  if(O.buf[name]!==undefined)return O.buf[name];const d=SB.sndData&&SB.sndData[name];if(!d||!O.ctx)return O.buf[name]=null;
  const p=d.indexOf("|"),q=d.indexOf("|",p+1),rate=+d.slice(0,p),ch=+d.slice(p+1,q),bin=atob(d.slice(q+1)),n=Math.floor(bin.length/ch),b=O.ctx.createBuffer(ch,n,rate);
  for(let c=0;c<ch;c++){const a=b.getChannelData(c);for(let i=0;i<n;i++)a[i]=MU[bin.charCodeAt(i*ch+c)];}
  return O.buf[name]=b;}
function play(name,vol,rate,loop){
  if(!O.ready||!O.on||!(vol>0.001))return null;const b=buffer(name);if(!b)return null;
  const s=O.ctx.createBufferSource(),g=O.ctx.createGain();s.buffer=b;s.playbackRate.value=rate||1;s.loop=!!loop;g.gain.value=vol;s.connect(g);g.connect(O.out);s.start();return {s,g};}
const cfg=()=>SB.sndCfg||{mat:{},col:{},speech:{}};
const GROUP={snow:"snow00",powder:"powder00",ice:"ice00"};
O.init=function(ctx){
  O.ctx=ctx;O.out=ctx.createGain();O.out.gain.value=0.9;O.out.connect(ctx.destination);
  /* v230 : bus des sons 3D (helicoptere, drones, remontees, haut-parleurs, ecrans) : gain commun reglable + limiteur doux, pour un niveau percu coherent quelle que soit la distance */
  O.out3d=ctx.createGain();O.out3d.gain.value=O.vol3d();const cp=ctx.createDynamicsCompressor();cp.threshold.value=-14;cp.knee.value=14;cp.ratio.value=5;cp.attack.value=0.004;cp.release.value=0.3;O.out3d.connect(cp);cp.connect(O.out);
  if(!loadingCore&&!SB.sndCfg){loadingCore=true;loadScript("extras/snd/core.js",()=>{O.ready=true;mkLoops();if(O.char)O.setChar(O.char);loadScript("extras/snd/steps.js",()=>{});O.ambApply();});}
  else if(SB.sndCfg){O.ready=true;mkLoops();O.ambApply();}};
O.setChar=function(n){n=(n||"").toLowerCase();O.char=n;if(!n||O.voiceOk[n]||!O.ready)return;O.voiceOk[n]=1;loadScript("extras/snd/voice_"+n+".js",()=>{});};
/* v172 : file d'attente de voix (commentateur) : enchaine les echantillons sans chevauchement ; vol = volume ; retourne la duree totale prevue */
O.vol3d=function(v){if(v!==undefined){v=Math.max(0,Math.min(4,+v||0));O._v3=v;try{localStorage.setItem("sb_vol3d",String(v));}catch(e){}if(O.out3d)O.out3d.gain.setTargetAtTime(v,O.ctx.currentTime,0.05);return v;}
  if(O._v3==null){let q=NaN;try{q=parseFloat(localStorage.getItem("sb_vol3d"));}catch(e){}const m=/[?&]vol3d=([\d.]+)/.exec(location.search);O._v3=m?+m[1]:(q>=0?q:2.2);}return O._v3;};   /* x2,2 par defaut (+7 dB) ; ?vol3d=1 = ancien niveau */
O.speakersFn=null;   /* fourni par index.html : () => [{x,y,z}] des objets Speaker_Mid du niveau courant */
function speakers(){try{const l=O.speakersFn&&O.speakersFn();return l?l.filter(q=>q&&isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z)).slice(0,24):[];}catch(e){return [];}}
O.voice=function(names,vol){if(!O.ready||!O.on||!O.ctx)return 0;
  const now=O.ctx.currentTime;if(!O.vEnd||O.vEnd<now)O.vEnd=now+0.05;if(O.vEnd-now>6)return 0;   /* file trop longue : on abandonne la phrase */
  const SP=speakers();   /* v207 : haut-parleurs du niveau -> la voix sort uniquement de ces points 3D (tous, sommes) ; aucun -> sortie globale comme avant */
  let t=O.vEnd;for(const n of names){const b=buffer(n);if(!b)continue;const s=O.ctx.createBufferSource(),g=O.ctx.createGain();s.buffer=b;g.gain.value=vol||1;
    if(SP.length){const k=1/Math.sqrt(SP.length);for(const q of SP){const p=O.ctx.createPanner(),h=O.ctx.createGain();h.gain.value=q.vol||k;   /* v227 : l'ecran regarde par les spectateurs a son propre volume */p.panningModel="equalpower";p.distanceModel="inverse";p.refDistance=q.ref||6;p.rolloffFactor=0.9;p.maxDistance=1e5;p.positionX.value=q.x;p.positionY.value=q.y;p.positionZ.value=q.z;g.connect(h);h.connect(p);p.connect(O.out3d||O.out);}}
    else g.connect(O.out);
    s.connect(g);s.start(t);t+=b.duration+0.03;}
  const d=t-O.vEnd;O.vEnd=t+0.15;return d;};
function loop(name,rate0){if(!buffer(name))return null;const s=O.ctx.createBufferSource(),g=O.ctx.createGain();s.buffer=buffer(name);s.loop=true;s.playbackRate.value=rate0||1;g.gain.value=0;s.connect(g);g.connect(O.out);s.start();return {s,g};}
function mkLoops(){
  if(O.loops||!O.ctx)return;const L=O.loops={};
  for(const k in GROUP){const m=cfg().mat[GROUP[k]];if(!m)continue;L["r_"+k]=loop(m.riding[0]);L["c_"+k]=loop(m.canting[0]);}
  L.wh=loop("wind_humm");L.ww=loop("wind_whistle");}
const set=(l,v,r,t,tc)=>{if(!l)return;l.g.gain.setTargetAtTime(v,t,tc||0.06);if(r)l.s.playbackRate.setTargetAtTime(r,t,0.1);};
/* st : {sp, grounded, fall, skid, steer, mw:[neige,poudreuse,glace,roche,asphalte,beton], walking, wph, wamp} */
O.listen=function(c){if(!O.ctx||!c)return;const L=O.ctx.listener;if(L.positionX){L.positionX.value=c.x;L.positionY.value=c.y;L.positionZ.value=c.z;L.forwardX.value=c.fx;L.forwardY.value=c.fy;L.forwardZ.value=c.fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0;}};
O.update=function(dt,st){
  O.listen(st.cam);ambTick();if(!O.ready||!O.loops||!O.ctx)return;cd-=dt;const t=O.ctx.currentTime,L=O.loops,sp=st.sp,on=O.on&&!st.walking;
  const mw=st.mw||[1,0,0,0,0,0],w={snow:mw[0],powder:mw[1],ice:mw[2]+mw[3]+mw[4]+mw[5]},gr=st.grounded&&st.fall<=0&&on?1:0,M=cfg().mat;
  for(const k in GROUP){const m=M[GROUP[k]];if(!m)continue;
    const ride=gr*w[k]*m.riding[1]*3*Math.min(1,sp/14),cant=gr*w[k]*(m.canting[1]/1.5)*0.55*Math.min(1,sp/10)*Math.min(1,st.skid*0.8+Math.abs(st.steer)*0.45);
    set(L["r_"+k],ride,m.riding[2]*(0.7+0.55*Math.min(1,sp/30)),t);set(L["c_"+k],cant,m.canting[2]*(0.85+0.3*Math.min(1,sp/25)),t);}
  const wi=on?Math.min(1,sp/40):0;set(L.wh,wi*0.5,0.85+0.3*wi,t,0.15);set(L.ww,Math.pow(wi,2)*0.4,0.8+0.4*wi,t,0.15);
  if(st.walking&&st.wamp>0.15){const k=Math.floor(st.wph*2);if(lastStep>=0&&k!==lastStep)footstep(0.12*Math.min(1,st.wamp+0.3));lastStep=k;}else lastStep=-1;};
let lastSt=0;
function footstep(v){const have=[1,2,3].filter(i=>SB.sndData&&SB.sndData["step_"+i]);if(!have.length){play("snow_crunch",v*0.7,0.9+Math.random()*0.2);return;}
  let i;do{i=have[Math.floor(Math.random()*have.length)];}while(i===lastSt&&have.length>1);lastSt=i;play("step_"+i,v,0.94+Math.random()*0.12);}
/* ===== sons d'ambiance d'un niveau (level.json : ambiance:[{s:"ambiance1",v:0.5,f:0}]) : s = son, v = volume 0..1, f = frequence : 0 = en boucle continue, sinon intervalle moyen en secondes entre deux lectures (aleatoire +/- 50 %) ===== */
O.ambList=["ambiance1","ambiance2","ambiance3","ambiance4","moteur","remontee"];SB.sndAmb=SB.sndAmb||{};
let AMB=[],ambWant=null,ambBuf={},ambLoad={};
function ambBuffer(n,cb){if(ambBuf[n]){cb(ambBuf[n]);return;}if(ambBuf[n]===false)return;
  if(n==="moteur"&&O.ctx){const sr=O.ctx.sampleRate,len=sr*2,b=O.ctx.createBuffer(1,len,sr),d=b.getChannelData(0),T=2*Math.PI;   /* moteur de telesiege synthetique : boucle de 2 s (frequences entieres = raccord parfait) */
    for(let i=0;i<len;i++){const t=i/sr;d[i]=0.32*(Math.sin(T*31*t)*0.8+Math.sin(T*48*t)+0.5*Math.sin(T*96*t+1)+0.25*Math.sin(T*144*t+2)+0.12*Math.sin(T*240*t))*(0.85+0.15*Math.sin(T*4*t))+0.05*Math.sin(T*(1200+60*Math.sin(T*2*t))*t);}
    ambBuf[n]=b;cb(b);return;}
  const go=()=>{const d=SB.sndAmb[n];if(!d||!O.ctx){ambBuf[n]=false;return;}const bin=atob(d.slice(d.indexOf(",")+1)),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
    O.ctx.decodeAudioData(u.buffer,b=>{ambBuf[n]=b;cb(b);},()=>{ambBuf[n]=false;});};
  if(SB.sndAmb[n]){go();return;}if(ambLoad[n])return;ambLoad[n]=1;loadScript("extras/snd/amb_"+n+".js",go);}
/* v238 : sons de freestyle. O.fx(nom,vol,delai_s,cb) : voix/jingle global (hors haut-parleurs), charge a la demande ; cb(duree). O.crowd(on,vol) : foule en boucle d'ambiance (fondu). */
const fxW={};
function fxGet(n,cb){if(ambBuf[n]){cb(ambBuf[n]);return;}if(ambBuf[n]===false)return;(fxW[n]=fxW[n]||[]).push(cb);if(fxW[n].length>1)return;
  ambBuffer(n,b=>{const w=fxW[n]||[];fxW[n]=null;w.forEach(f=>f(b));});}
O.fx=function(n,vol,delay,cb){if(!O.ready||!O.ctx)return;if(n==="fs_winner")O.fx("fs_end",vol,delay);   /* v243 : « ending cheer » en meme temps que « we got a winner » */fxGet(n,b=>{if(!O.on)return;const s=O.ctx.createBufferSource(),g=O.ctx.createGain();s.buffer=b;g.gain.value=vol==null?1:vol;s.connect(g);g.connect(O.out);const t0=O.ctx.currentTime+(delay||0);
    if(/^fs_(cheer[123]|gasp)$/.test(n)){if(O._ch){try{O._ch.g.gain.setTargetAtTime(0,t0,0.25);O._ch.s.stop(t0+1.5);}catch(e){}}O._ch={s,g};s.onended=()=>{if(O._ch&&O._ch.s===s)O._ch=null;};}   /* v243 : une acclamation en remplace une autre (fondu), elles durent 8 a 22 s */
    s.start(t0);if(cb)cb(b.duration);});};
let crowd=null,crowdWant=0;
O.crowd=function(on,vol){crowdWant=on?(vol==null?0.5:vol):0;if(!O.ready||!O.ctx)return;
  if(crowd){crowd.g.gain.setTargetAtTime(O.on?crowdWant:0,O.ctx.currentTime,on?1.2:0.6);return;}
  if(!crowdWant)return;fxGet("cheers",b=>{if(crowd)return;const s=O.ctx.createBufferSource(),g=O.ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(O.out);s.start(0,Math.random()*b.duration);crowd={s,g};g.gain.setTargetAtTime(O.on?crowdWant:0,O.ctx.currentTime,1.2);});};
O.ambStop=function(){for(const a of AMB){a.dead=true;try{if(a.g){a.g.gain.setTargetAtTime(0,O.ctx.currentTime,0.3);[a.src,a.src2].forEach(x=>x&&x.stop(O.ctx.currentTime+1.5));}}catch(e){}}AMB=[];};
/* v225 : sources 3D mobiles en boucle (helicoptere, drones) : O.emit("drone",{v,r}) -> {pos(x,y,z),vol(v),kill()} ; null tant que le son n'est pas pret (reessayer au tick suivant) */
O.emit=function(name,o){if(!O.ready||!O.ctx)return null;o=o||{};
  const e={g:O.ctx.createGain(),p:O.ctx.createPanner(),src:null,v:0,dead:false,pending:true};e.g.gain.value=0;
  e.p.panningModel="equalpower";e.p.distanceModel="inverse";e.p.refDistance=Math.max(1,o.r||10);e.p.rolloffFactor=o.ro||0.8;e.p.maxDistance=1e5;e.p.connect(e.g);e.g.connect(O.out3d||O.out);
  e.pos=(x,y,z)=>{e.p.positionX.value=x;e.p.positionY.value=y;e.p.positionZ.value=z;};
  e.vol=v=>{e.v=v;if(!e.dead)e.g.gain.setTargetAtTime(O.on?Math.max(0,v):0,O.ctx.currentTime,0.25);};
  e.kill=()=>{e.dead=true;try{e.g.gain.setTargetAtTime(0,O.ctx.currentTime,0.1);if(e.src)e.src.stop(O.ctx.currentTime+0.6);}catch(x){}};
  ambBuffer(name,b=>{if(e.dead)return;const s=O.ctx.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=o.rate||1;s.connect(e.p);s.start(0,Math.random()*b.duration);e.src=s;e.pending=false;});
  return e;};
O.ambInfo=()=>AMB.map(a=>[a.e.s,!!a.b,!!a.src,+a.g.gain.value.toFixed(2)]);
let ambKey=null;
O.ambSet=function(list,force){const k=JSON.stringify(list||[]);if(k===ambKey&&!force)return;ambKey=k;ambWant=list&&list.length?list:[];O.ambApply();};
O.ambApply=function(){if(!O.ready||!O.ctx||ambWant===null)return;O.ambStop();
  for(const e of ambWant){if(!e||!e.s)continue;const a={e,g:O.ctx.createGain(),src:null,next:0,dead:false,b:null};a.g.gain.value=0;
    if(e.x!=null&&e.z!=null){const p=O.ctx.createPanner();p.panningModel="equalpower";p.distanceModel="inverse";p.refDistance=Math.max(1,e.r||10);p.rolloffFactor=0.8;p.maxDistance=1e5;p.positionX.value=e.x;p.positionY.value=e.y==null?0:e.y;p.positionZ.value=e.z;a.g.connect(p);p.connect(O.out3d||O.out);a.pan=p;}   /* son 3D : spatialise (volume = volume au rayon r) */
    else a.g.connect(O.out);AMB.push(a);
    ambBuffer(e.s,b=>{if(a.dead)return;a.b=b;const t=O.ctx.currentTime;
      if(!(e.f>0)){const s=O.ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(a.g);s.start();a.src=s;}
      else a.next=t+e.f*(0.15+0.6*Math.random());});}};
function ambTick(){if(!AMB.length||!O.ctx)return;const t=O.ctx.currentTime;
  for(const a of AMB){if(a.dead||!a.b)continue;const v=O.on?Math.max(0,Math.min(1,+a.e.v||0)):0;
    if(a.src){a.g.gain.setTargetAtTime(v,t,0.8);continue;}
    a.g.gain.setTargetAtTime(v,t,0.5);
    if(t>=a.next&&!(a.playing>t)){const s=O.ctx.createBufferSource();s.buffer=a.b;s.connect(a.g);s.start();a.playing=t+a.b.duration;a.src2=s;a.next=t+a.b.duration+a.e.f*(0.5+Math.random());}}}
const group=mw=>{mw=mw||[1,0,0,0,0,0];return mw[1]>0.5?"powder":(mw[2]+mw[3]+mw[4]+mw[5]>0.5?"ice":"snow");};
function say(ev,vol){const s=cfg().speech[O.char];if(!s)return;let f=s[ev];if(!f||f==="silence")return;play(f.replace(/^([a-z]+)\//,(m,c)=>c+"/"),(vol||1)*(s._vol||0.3)*2.2,1);}
const pick=(ev)=>ev+"_"+(1+Math.floor(Math.random()*3));
O.jump=function(mw,gf){const m=cfg().mat[GROUP[group(mw)]];if(m)play(m.jump[0],m.jump[1]*1.4*(0.6+0.6*(gf||0)),m.jump[2]);if(Math.random()<0.45)say(pick("easy_jump"));};
O.land=function(vn,mw){const m=cfg().mat[GROUP[group(mw)]];if(m)play(m.landing[0],Math.min(1.6,vn/9)*m.landing[1]*2,m.landing[2]*(0.9+Math.random()*0.2));if(vn>10)say(pick("hard_landing"));};
O.hop=function(){say(pick("hop"),0.8);};
O.hit=function(cls,vin){const t=performance.now();if(t-lastHit<250||vin<1.2)return;lastHit=t;play(cfg().col[cls]||"gen_coll",Math.min(1,vin/8)*0.8,0.95+Math.random()*0.1);};
O.crash=function(why,hit,sp){
  const cls=hit&&hit[3];let f=null;if(cls==="roche")f="rock";else if(cls&&cls!=="?")f=cfg().col[cls]||"gen_coll";
  if(f)play(f,1,0.95+Math.random()*0.1);
  if(sp>14||!f)play("falling2",Math.min(0.9,0.3+sp/40),1);
  say(sp>12?"hard_hit":"medium_hit");};
O.cp=function(){play("beep",0.35,1);};
O.finish=function(rank,n){say(rank===1||!n?pick("victory"):"yippee");};
O.yippee=function(){say("yippee");};
O.stop=function(){play("full_stop",0.5,1);};
O.mute=function(on){O.on=on;if(crowd)crowd.g.gain.setTargetAtTime(on?crowdWant:0,O.ctx.currentTime,0.1);if(!on&&O.loops)for(const k in O.loops)if(O.loops[k])O.loops[k].g.gain.value=0;};
})();
