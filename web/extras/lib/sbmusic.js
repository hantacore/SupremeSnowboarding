/* sbmusic.js : radios du lobby (v228). Ajout du projet, pas du jeu d'origine.
   Les morceaux sont classes en "radios" (un dossier de music_src/ = une radio de quelques morceaux d'un meme style ; voir tools/build_music.py).
   Dans le lobby, la radio choisie tourne en boucle (morceau suivant a la fin) : sortie par les haut-parleurs du decor (classe Speaker_Mid, sources 3D) ;
   sans haut-parleur, musique d'ambiance (non spatialisee). Reglages (bouton ♪) : musique oui / non, volume, radio, morceau suivant ; memorises (localStorage "sb_music").
   La touche M (son coupe) coupe aussi la musique. Ne fait rien dans la vitrine (iframe) ni hors du lobby. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
if(window.top!==window)return;
const KEY="sb_music",T=(s,v)=>SB.t?SB.t(s,v):s;
const st={on:true,vol:0.6,station:""};
try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||"{}"));}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}};
const M=SB.music={st,lobby:false};M._dbg=()=>({cur:!!cur,bus:!!bus,nodes:nodes.length,src:!!(cur&&cur.src),title});
if(SB.i18n)SB.i18n.add("en",{"Musique":"Music","Volume":"Volume","Radio":"Radio","Morceau suivant":"Next track","En lecture :":"Now playing:","Musique du lobby (haut-parleurs du decor ; sans haut-parleur : musique d'ambiance)":"Lobby music (speakers in the scenery; without speakers: ambient music)","Aucune musique installee":"No music installed","Musique : ":"Music: "});
const list=()=>SB.musicList||[];
const station=()=>list().find(s=>s.id===st.station)||list()[0]||null;
let cur=null,bus=null,lim=null,gn={},nodes=[],sig="",buf={},loading={},order=[],pos=0,title="",ui=null,wantSt="";
const ctx=()=>SB.snd&&SB.snd.ready&&SB.snd.ctx||null;
function norm(b){try{const x=b.getChannelData(0);let ss=0,pk=0,n=0;for(let i=0;i<x.length;i+=3){const v=x[i];ss+=v*v;n++;if(v>pk)pk=v;else if(-v>pk)pk=-v;}const r=Math.sqrt(ss/Math.max(1,n));return Math.max(0.5,Math.min(4,0.26/Math.max(r,1e-4),0.98/Math.max(pk,1e-4)));}catch(e){return 1;}}   /* v261 : niveau moyen des morceaux ramene a ~ -12 dBFS (le morceau fourni etait ~ -16 dBFS : trop discret, surtout avec la distance aux haut-parleurs) */
function load(tr,cb){
  if(buf[tr.key]){cb(buf[tr.key]);return;}if(buf[tr.key]===false)return;
  const dec=()=>{const d=SB.musicData&&SB.musicData[tr.key],c=ctx();if(!d||!c){buf[tr.key]=false;return;}
    const bin=atob(d.slice(d.indexOf(",")+1)),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
    c.decodeAudioData(u.buffer,b=>{buf[tr.key]=b;gn[tr.key]=norm(b);cb(b);},()=>{buf[tr.key]=false;});};
  if(SB.musicData&&SB.musicData[tr.key]){dec();return;}if(loading[tr.key])return;loading[tr.key]=1;
  const s=document.createElement("script");s.src=tr.file;s.onload=()=>{loading[tr.key]=0;dec();};s.onerror=()=>{loading[tr.key]=0;buf[tr.key]=false;};document.head.appendChild(s);}
function speakers(){try{const l=SB.snd&&SB.snd.speakersFn&&SB.snd.speakersFn();return l?l.filter(q=>q&&isFinite(q.x)&&isFinite(q.y)&&isFinite(q.z)).slice(0,24):[];}catch(e){return [];}}   /* v230 : positions non finies (haut-parleur pose dans l'editeur) ecartees : un panneur 3D lance une exception sinon */
function route(c){try{route0(c);}catch(e){try{lim.disconnect();}catch(_){}for(const n of nodes){try{n.disconnect();}catch(_){}}nodes=[];sig="";try{lim.connect(SB.snd.out);}catch(_){}}}   /* v230 : jamais d'exception ici (la radio resterait figee) : repli sur la sortie globale */
function route0(c){   /* bus -> haut-parleurs (panneurs 3D) ou sortie globale */
  const sp=speakers(),s=JSON.stringify(sp.map(q=>[Math.round(q.x),Math.round(q.y),Math.round(q.z)]));
  if(s===sig&&nodes.length)return;sig=s;
  try{lim.disconnect();}catch(e){}for(const n of nodes){try{n.disconnect();}catch(e){}}nodes=[];
  if(!sp.length){lim.connect(SB.snd.out);return;}
  const k=1/Math.sqrt(sp.length);
  for(const q of sp){const p=c.createPanner(),g=c.createGain();g.gain.value=k;p.panningModel="equalpower";p.distanceModel="inverse";p.refDistance=q.ref||14;p.rolloffFactor=0.6;p.maxDistance=1e5;
    p.positionX.value=q.x;p.positionY.value=q.y;p.positionZ.value=q.z;lim.connect(g);g.connect(p);p.connect(SB.snd.out3d||SB.snd.out);nodes.push(g,p);}}
function playNext(){
  const c=ctx(),S=station();if(!c||!S||!S.tracks.length||!cur)return;
  if(!order.length||wantSt!==S.id){wantSt=S.id;order=S.tracks.map((t,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}pos=0;}
  const tr=S.tracks[order[pos%order.length]];pos++;const me=cur;me.t0=performance.now();
  load(tr,b=>{if(cur!==me||!cur)return;const s=c.createBufferSource();s.buffer=b;const sg=c.createGain();sg.gain.value=gn[tr.key]||1;s.connect(sg);sg.connect(bus);me.src=s;me.t0=performance.now();title=tr.title;s.onended=()=>{if(cur===me&&me.src===s){me.src=null;playNext();}};s.start();render();});}
function start(){const c=ctx();if(!c||cur)return;bus=c.createGain();bus.gain.value=0;lim=c.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=8;lim.ratio.value=10;lim.attack.value=0.003;lim.release.value=0.25;bus.connect(lim);sig="";cur={src:null,t0:performance.now()};route(c);playNext();}
function stop(){if(!cur)return;const c=ctx(),me=cur;cur=null;try{bus.gain.setTargetAtTime(0,c.currentTime,0.25);const s=me.src;me.src=null;if(s){s.onended=null;s.stop(c.currentTime+1.2);}}catch(e){}
  const b=bus,l2=lim;setTimeout(()=>{try{b.disconnect();}catch(e){}try{l2.disconnect();}catch(e){}},1500);bus=null;lim=null;nodes=[];sig="";title="";render();}
function hasSpk(){const L=M.lv;if(!L||!L.objects)return false;for(const o of L.objects)if(o[0]==="Speaker_Mid"||(o[0]==="Projecteur"&&o[9]&&o[9][3]===1))return true;return false;}
function tick(){
  const c=ctx(),want=(M.lobby||hasSpk())&&st.on&&!!c&&!!station();
  if(cur&&want&&!cur.src&&performance.now()-cur.t0>12000){stop();return;}   /* v230 : surveillance : radio sans morceau en cours depuis 12 s (chargement echoue, niveau recharge...) -> redemarrage au tick suivant */
  if(want&&!cur)start();else if(!want&&cur)stop();
  if(cur&&bus&&c){route(c);const on=SB.snd.on!==false;bus.gain.setTargetAtTime(on?Math.pow(st.vol,1.3)*1.8:0,c.currentTime,0.2);if(c.state==="suspended")c.resume&&c.resume();}}
function diag(){const c=ctx();return (c?"audio "+c.state:"audio non demarre")+" · "+speakers().length+" HP · "+(!M.lobby&&!hasSpk()?"niveau sans radio":cur?(cur.src?"piste en lecture":"chargement de la piste"):"arret")+(st.on?"":" · musique coupee")+(SB.snd&&SB.snd.on===false?" · son coupe (M)":"");}
function diagUp(){if(ui&&ui._d&&ui.style.display!=="none")ui._d.textContent=diag();}
setInterval(()=>{tick();diagUp();},600);
M.onLevel=Lv=>{M.lobby=!!(Lv&&Lv.lobby);M.lv=Lv||null;tick();};   /* v242 : un niveau avec haut-parleurs (importe d'un zip, cree dans l'editeur : pas de drapeau lobby) diffuse aussi la radio */
M.next=()=>{if(!cur)return;const s=cur.src;if(s){s.onended=null;try{s.stop();}catch(e){}cur.src=null;}playNext();};
M.set=(k,v)=>{st[k]=v;save();if(k==="station"&&cur){const s=cur.src;if(s){s.onended=null;try{s.stop();}catch(e){}cur.src=null;}wantSt="";playNext();}tick();render();};
/* ---- menu ---- */
function build(){
  const b=document.getElementById("bmus");if(!b||ui)return;
  ui=document.createElement("div");ui.id="musui";ui.style.cssText="position:fixed;left:8px;top:58px;z-index:30;display:none;min-width:250px;padding:12px 14px;border-radius:12px;background:rgba(12,22,36,.92);border:1px solid rgba(255,255,255,.3);color:#fff;font:14px system-ui,sans-serif;backdrop-filter:blur(4px)";
  document.body.appendChild(ui);
  b.onclick=()=>{ui.style.display=ui.style.display==="none"?"block":"none";render();b.blur();};
  addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.style.display!=="none")ui.style.display="none";});
}
const el=(tag,css,text)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(text!=null)e.textContent=text;return e;};
function render(){
  const b=document.getElementById("bmus");if(b){b.classList.toggle("on",!!st.on);b.style.opacity=st.on?"":".6";}
  if(!ui||ui.style.display==="none")return;ui.textContent="";
  const L=list();
  const h=el("label","display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer"),cb=el("input");cb.type="checkbox";cb.checked=!!st.on;cb.onchange=()=>M.set("on",cb.checked);h.append(cb,T("Musique"));ui.append(h);
  const vr=el("div","display:flex;align-items:center;gap:8px;margin-top:10px");const sl=el("input","flex:1");sl.type="range";sl.min=0;sl.max=100;sl.value=Math.round(st.vol*100);const vl=el("span","width:34px;text-align:right",Math.round(st.vol*100)+"%");
  sl.oninput=()=>{st.vol=sl.value/100;vl.textContent=sl.value+"%";save();tick();};vr.append(T("Volume"),sl,vl);ui.append(vr);
  const v3=el("div","display:flex;align-items:center;gap:8px;margin-top:10px"),s3=el("input","flex:1"),n3=el("span","width:34px;text-align:right");s3.type="range";s3.min=0;s3.max=200;s3.value=Math.round((SB.snd.vol3d?SB.snd.vol3d():2.2)/2.2*100);n3.textContent=s3.value+"%";
  s3.oninput=()=>{n3.textContent=s3.value+"%";if(SB.snd.vol3d)SB.snd.vol3d(s3.value/100*2.2);};v3.append(T("Sons 3D"),s3,n3);ui.append(v3);   /* v230 : niveau global des sons spatialises (100 % = reglage par defaut) */
  if(!L.length){ui.append(el("div","margin-top:10px;opacity:.7",T("Aucune musique installee")));return;}
  const rr=el("div","display:flex;align-items:center;gap:8px;margin-top:10px"),se=el("select","flex:1;padding:3px;border-radius:6px");
  for(const s of L){const o=el("option",null,s.name+" ("+s.tracks.length+")");o.value=s.id;if(s.id===(station()||{}).id)o.selected=true;se.append(o);}
  se.onchange=()=>M.set("station",se.value);rr.append(T("Radio"),se);ui.append(rr);
  const np=el("div","display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px"),tt=el("span","flex:1;opacity:.85",title?T("En lecture :")+" "+title:"");tt.setAttribute("data-notr","");
  const nx=el("button","padding:4px 9px;border-radius:7px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);color:#fff;cursor:pointer","\u23ED");nx.title=T("Morceau suivant");nx.onclick=()=>M.next();np.append(tt,nx);ui.append(np);
  ui._d=el("div","margin-top:8px;font-size:11px;opacity:.7",diag());ui._d.setAttribute("data-notr","");ui.append(ui._d);   /* v260 : diagnostic (audio, haut-parleurs, piste) */
  ui.append(el("div","margin-top:8px;font-size:11px;opacity:.55",T("Musique du lobby (haut-parleurs du decor ; sans haut-parleur : musique d'ambiance)")));
}
M.ui=()=>{build();render();};
if(document.readyState!=="loading")M.ui();else addEventListener("DOMContentLoaded",M.ui);
})();
