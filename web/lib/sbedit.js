/* sbedit.js : mode éditeur (vue libre) : déplacer, tourner, mettre à l'échelle, ajouter, supprimer des objets ;
   annuler/refaire, brouillon automatique dans le navigateur, export/import de niveau en zip.
   Commandes : Tab (ou bouton EDIT) entrer/sortir ; clic droit maintenu = regarder, Z Q S D (ou W A S D / flèches) = voler,
   Espace = monter, C = descendre, Maj = vite ; clic gauche = sélectionner ; G = déplacer ; molette = tourner (Maj = taille) ;
   Suppr = supprimer ; Entrée = dupliquer ; Ctrl+Z / Ctrl+Y = annuler / refaire ; Ctrl+S = exporter ; Échap = annuler / désélectionner. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const E=window.__edit={on:false};
const $=id=>document.getElementById(id);
let A=null,TH=null,curL=null,sel=null,grab=null,look=false,yaw=0,pitch=0,speed=40,dirty=false,lastSave=0,undo=[],redo=[],coal=null;
const K={},pos={x:0,y:0,z:0},ray=null;
let raycaster=null,outline=null,panel=null,mouse={x:0,y:0},locked=false,exported=true,draftInfo=null;

/* ---------- interface ---------- */
const CSS=`#edp{position:fixed;right:10px;top:58px;width:272px;max-height:calc(100vh - 80px);overflow:auto;z-index:25;background:rgba(10,20,40,.86);color:#fff;border-radius:10px;padding:10px 12px;font:13px/1.35 system-ui,sans-serif;display:none;backdrop-filter:blur(4px)}
#edp h4{margin:10px 0 5px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;opacity:.7}#edp h3{margin:0 0 4px;font-size:15px}
#edp button,#edp select,#edp input{font:inherit;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:3px 8px;margin:2px 2px 2px 0;cursor:pointer}
#edp button:hover{background:rgba(255,255,255,.28)}#edp button.warn{border-color:#ff8a7a}#edp select{max-width:100%;width:100%}#edp input[type=text]{width:100%;box-sizing:border-box;cursor:text}
#edp .k{opacity:.65;font-size:11.5px}#edp .row{display:flex;flex-wrap:wrap}#edp .sel{background:rgba(255,160,40,.18);border-radius:6px;padding:5px 7px;margin:3px 0}
#edx{position:fixed;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border:2px solid #ffb02e;border-radius:50%;z-index:24;display:none;pointer-events:none}
#edb{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:25;background:rgba(10,20,40,.86);color:#fff;border-radius:8px;padding:6px 12px;font:13px system-ui,sans-serif;display:none;pointer-events:none}
body.ed #topbar #bedit{background:#ffb02e;color:#111}`;
function ui(){
  if(panel)return;
  const st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);
  panel=document.createElement("div");panel.id="edp";document.body.appendChild(panel);
  const x=document.createElement("div");x.id="edx";document.body.appendChild(x);
  const b=document.createElement("div");b.id="edb";document.body.appendChild(b);
  panel.addEventListener("pointerdown",e=>e.stopPropagation());panel.addEventListener("wheel",e=>e.stopPropagation());
  panel.addEventListener("click",e=>{const t=e.target.closest("[data-a]");if(t)act(t.dataset.a,t,e);});
  panel.addEventListener("change",e=>{if(e.target.id==="edfile")importFile(e.target.files[0]);});
}
function f1(v){return (+v).toFixed(1);}
function render(){
  if(!panel||!E.on)return;const L=A.L,gen=(L._gen||[]).length,o=sel;
  let h=`<h3>Éditeur</h3><div class="k">${L.name||L.id} — ${L.objects.length} objets${gen?` + ${gen} générés (masqués)`:""}${dirty?" — modifié":""}</div>`;
  h+=`<h4>Sélection</h4>`;
  if(o)h+=`<div class="sel"><b>${o[0]}</b><br><span class="k">x ${f1(o[1])}  z ${f1(o[3])}  altitude ${(o[6]>=0?"+":"")+f1(o[6]||0)} m  échelle ${(+o[4]||1).toFixed(2)}${o[7]?"":"  rot "+Math.round(((o[5]%(2*Math.PI))+2*Math.PI)%(2*Math.PI)*180/Math.PI)+"°"}</span></div>
   <div class="row"><button data-a="grab">Déplacer (G)</button><button data-a="dup">Dupliquer (↵)</button><button data-a="del" class="warn">Supprimer</button></div>
   <div class="row"><button data-a="rotm">⟲</button><button data-a="rotp">⟳</button><button data-a="sm">Taille −</button><button data-a="sp">Taille +</button></div>
   <div class="row"><button data-a="up">▲ Monter (R)</button><button data-a="dn">▼ Descendre (F)</button><button data-a="alt0">Au sol</button></div>`;
  else h+=`<div class="k">Clic gauche sur un objet pour le sélectionner.</div>`;
  const names=A.obj.models().sort();
  h+=`<h4>Ajouter un objet</h4><select id="edcat">${names.map(n=>`<option${n===(E.cat||"Tree")?" selected":""}>${n}</option>`).join("")}</select><div class="row"><button data-a="add">Poser (clic pour placer, Maj = en série)</button></div>`;
  if(gen)h+=`<h4>Décor généré</h4><div class="k">${gen} objets (arbres, buissons, rochers) sont gérés par les cartes de densité : masqués dans l'éditeur, visibles en jeu.</div>`;
  h+=`<h4>Fichier</h4><input type="text" id="edname" value="${(E.name||L.id).replace(/"/g,"")}" title="Identifiant du niveau (lettres, chiffres, _)"><div class="row"><button data-a="export">Exporter (.zip)</button><button data-a="import">Importer…</button></div><input type="file" id="edfile" accept=".zip" style="display:none">`;
  h+=`<div class="k">Brouillon enregistré automatiquement dans ce navigateur${lastSave?" (à "+new Date(lastSave).toLocaleTimeString()+")":""}.</div>`;
  if(draftInfo)h+=`<div class="sel">Brouillon trouvé (${new Date(draftInfo.t).toLocaleString()}, ${draftInfo.n} objets)<div class="row"><button data-a="restore">Restaurer</button><button data-a="dropdraft">Ignorer</button></div></div>`;
  h+=`<h4>Jouer</h4><div class="row"><button data-a="play">Jouer ici</button><button data-a="quit">Quitter (Tab)</button></div>`;
  h+=`<h4>Aide</h4><div class="k">Clic droit maintenu : regarder. ZQSD : voler. Espace / C : monter / descendre. Maj : vite. Molette : tourner l'objet (Maj : taille). R / F ou PgUp / PgDn : monter / descendre l'objet (Maj : par 2 m). Suppr : supprimer. Ctrl+Z / Ctrl+Y : annuler / refaire. Ctrl+S : exporter.</div>`;
  const keepCat=$("edcat")&&$("edcat").value;panel.innerHTML=h;if(keepCat&&$("edcat"))$("edcat").value=keepCat;
  if($("edcat"))$("edcat").onchange=e=>{E.cat=e.target.value;};if($("edname"))$("edname").oninput=e=>{E.name=e.target.value;};
}
function bar(t){const b=$("edb");if(!b)return;b.style.display=t?"block":"none";if(t)b.textContent=t;}

/* ---------- état, brouillon ---------- */
const dkey=()=>"sbdraft_"+A.L.id;
function markDirty(){dirty=true;exported=false;}
function saveDraft(){try{const L=A.L;localStorage.setItem(dkey(),JSON.stringify({t:Date.now(),n:L.objects.length,objects:L.objects,noGen:!!L.noGen}));lastSave=Date.now();dirty=false;}catch(e){A.toast("Brouillon trop gros pour le navigateur : pensez à exporter",2500);dirty=false;}}
function findDraft(){draftInfo=null;try{const d=JSON.parse(localStorage.getItem(dkey())||"null");if(d&&d.objects)draftInfo={t:d.t,n:d.n,objects:d.objects,noGen:d.noGen};}catch(e){}}
function resetLevelState(){curL=A.L;sel=null;grab=null;undo=[];redo=[];dirty=false;exported=true;lastSave=0;findDraft();render();}

/* ---------- caméra libre ---------- */
function applyCam(){const c=A.camera;c.rotation.order="YXZ";c.rotation.set(pitch,yaw,0);c.position.set(pos.x,pos.y,pos.z);}
function enter(){
  A=window.__sb.ed;TH=A.THREE;ui();if(!raycaster)raycaster=new TH.Raycaster();raycaster.far=6000;
  const d=new TH.Vector3();A.camera.getWorldDirection(d);yaw=Math.atan2(-d.x,-d.z);pitch=Math.asin(Math.max(-1,Math.min(1,d.y)));
  pos.x=A.camera.position.x;pos.y=A.camera.position.y+8;pos.z=A.camera.position.z;
  E.on=true;window.__hold=true;document.body.classList.add("ed");panel.style.display="block";$("edx").style.display="block";
  const hp=$("help");if(hp){E._help=hp.style.display;hp.style.display="none";}
  if(!outline){outline=new TH.LineSegments(new TH.BufferGeometry().setAttribute("position",new TH.Float32BufferAttribute(new Float32Array(72),3)),new TH.LineBasicMaterial({color:0xffb02e,depthTest:false,transparent:true}));outline.frustumCulled=false;outline.renderOrder=50;}
  A.scene.add(outline);A.obj.setGenVisible(false);resetLevelState();applyCam();
}
function leave(){
  if(look)endLook();E.on=false;window.__hold=false;try{A.obj.setGenVisible(true);}catch(_){}document.body.classList.remove("ed");if(panel)panel.style.display="none";$("edx").style.display="none";bar("");
  if(outline)A.scene.remove(outline);const hp=$("help");if(hp&&E._help!==undefined)hp.style.display=E._help;grab=null;
}
function beginLook(){look=true;try{A.canvas.requestPointerLock();}catch(e){}}
function endLook(){look=false;try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
document.addEventListener("pointerlockchange",()=>{locked=!!document.pointerLockElement&&document.pointerLockElement===(A&&A.canvas);});

/* ---------- sélection, picking ---------- */
function setRay(){const r=A.canvas.getBoundingClientRect(),nx=locked?0:((mouse.x-r.left)/r.width)*2-1,ny=locked?0:-(((mouse.y-r.top)/r.height)*2-1);raycaster.setFromCamera({x:nx,y:ny},A.camera);}
function terrainHit(){setRay();const o=raycaster.ray.origin,d=raycaster.ray.direction;let t0=0,t1=-1;
  for(let t=1;t<5000;t+=Math.max(1.5,t*0.012)){const y=o.y+d.y*t,x=o.x+d.x*t,z=o.z+d.z*t;if(x<0||z<0||x>A.XMAX||z>A.ZMAX){t0=t;continue;}if(y<A.height(x,z)){t1=t;break;}t0=t;}
  if(t1<0)return null;for(let i=0;i<14;i++){const tm=(t0+t1)/2,y=o.y+d.y*tm;if(y<A.height(o.x+d.x*tm,o.z+d.z*tm))t1=tm;else t0=tm;}
  const t=(t0+t1)/2;return{x:o.x+d.x*t,z:o.z+d.z*t};}
function pickObj(){setRay();const h=A.obj.pick(raycaster);return h?h.o:null;}
function select(o){sel=o;render();}
function updateOutline(){
  if(!outline)return;const b=sel&&A.obj.box(sel);if(!b){outline.visible=false;return;}outline.visible=true;
  const mn=b.b.min,mx=b.b.max,c=[];for(let i=0;i<8;i++)c.push(new TH.Vector3(i&1?mx.x:mn.x,i&2?mx.y:mn.y,i&4?mx.z:mn.z).applyMatrix4(b.m));
  const E12=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],P=outline.geometry.attributes.position.array;
  E12.forEach((e,i)=>{P.set([c[e[0]].x,c[e[0]].y,c[e[0]].z,c[e[1]].x,c[e[1]].y,c[e[1]].z],i*6);});outline.geometry.attributes.position.needsUpdate=true;
}

/* ---------- opérations (avec annulation) ---------- */
const snap=o=>o.slice();
function setFrom(o,s){for(let i=0;i<Math.max(o.length,s.length);i++){if(i<s.length)o[i]=s[i];else delete o[i];}o.length=s.length;}
function push(rec){const now=performance.now();
  if(rec.type==="mod"&&coal&&coal.type==="mod"&&coal.o===rec.o&&now-coal.t<700&&rec.key===coal.key){coal.after=rec.after;coal.t=now;redo=[];markDirty();return;}
  rec.t=now;coal=rec;undo.push(rec);if(undo.length>300)undo.shift();redo=[];markDirty();}
function listAdd(o){if(!A.L.objects.includes(o))A.L.objects.push(o);}
function listDel(o){const i=A.L.objects.indexOf(o);if(i>=0)A.L.objects.splice(i,1);}
function doDelete(o){if(!o)return;if(o._g){return;}const rec={type:"del",o,at:A.L.objects.indexOf(o),s:snap(o)};A.obj.remove(o);listDel(o);if(sel===o)sel=null;push(rec);render();}
function modify(o,key,fn){if(o._g){return;}const before=snap(o);fn(o);A.obj.update(o);push({type:"mod",o,before,after:snap(o),key});render();}
function rotate(o,dr){modify(o,"rot",o=>{if(o[7]){const q=new TH.Quaternion(o[7][0],o[7][1],o[7][2],o[7][3]);q.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3(0,1,0),dr));o[7]=[q.x,q.y,q.z,q.w];}else o[5]=(o[5]||0)+dr;});}
const STEP=ev=>ev&&ev.shiftKey?2:0.25;
function lift(o,d,abs){modify(o,"alt",o=>{o[6]=abs?0:Math.round(((o[6]||0)+d)*100)/100;});}
function scale(o,f){modify(o,"sc",o=>{o[4]=Math.max(0.05,(o[4]||1)*f);});}
function startGrab(o,isNew){if(!o)return;if(o._g){return;}grab={o,before:snap(o),isNew:!!isNew};select(o);bar("Cliquer pour poser — molette : tourner — Échap : annuler");}
function endGrab(ok){if(!grab)return;const g=grab;grab=null;
  if(ok){A.obj.update(g.o,false);if(g.isNew)push({type:"add",o:g.o,s:snap(g.o)});else push({type:"mod",o:g.o,before:g.before,after:snap(g.o),key:"mv"+performance.now()});
    if(g.isNew&&E.series){const n=g.o.slice(0,7);n[5]=Math.random()*6.283;const c=n;listAdd(c);A.obj.add(c);startGrab(c,true);return;}}
  else{if(g.isNew){A.obj.remove(g.o);listDel(g.o);if(sel===g.o)sel=null;}else{setFrom(g.o,g.before);A.obj.update(g.o);}}
  bar("");render();}
function newObject(series){const name=E.cat||"Tree",o=[name,pos.x,0,pos.z,1,Math.random()*6.283,0];const h=terrainHit();if(h){o[1]=h.x;o[3]=h.z;}
  if(!A.obj.has(name)){A.toast("Modèle indisponible : "+name,1600);return;}listAdd(o);A.obj.add(o);E.series=!!series;startGrab(o,true);}
function dupObj(){if(!sel)return;if(sel._g){return;}const o=sel.slice(0,Math.max(7,sel.length));if(o[7])o[7]=o[7].slice();listAdd(o);A.obj.add(o);E.series=false;startGrab(o,true);}
function applyRec(r,dir){ // dir : -1 annuler, +1 refaire
  const L=A.L;
  if(r.type==="mod"){setFrom(r.o,dir<0?r.before:r.after);A.obj.update(r.o);}
  else if(r.type==="add"){if(dir<0){A.obj.remove(r.o);listDel(r.o);if(sel===r.o)sel=null;}else{setFrom(r.o,r.s);listAdd(r.o);A.obj.add(r.o);}}
  else if(r.type==="del"){if(dir<0){setFrom(r.o,r.s);if(r.at>=0&&r.at<=L.objects.length)L.objects.splice(r.at,0,r.o);else L.objects.push(r.o);A.obj.add(r.o);}else{A.obj.remove(r.o);listDel(r.o);if(sel===r.o)sel=null;}}
}
function doUndo(){if(grab){endGrab(false);return;}const r=undo.pop();if(!r){A.toast("Rien à annuler",900);return;}coal=null;applyRec(r,-1);redo.push(r);markDirty();render();}
function doRedo(){const r=redo.pop();if(!r){A.toast("Rien à refaire",900);return;}coal=null;applyRec(r,+1);undo.push(r);markDirty();render();}

/* ---------- fichier ---------- */
function slug(s){return (s||"").toLowerCase().normalize("NFD").replace(/[^a-z0-9_]+/g,"_").replace(/^_+|_+$/g,"")||"niveau";}
async function doExport(){
  try{const L=A.L,id=slug(E.name||L.id),Lx=Object.assign({},L,{id,name:(L.id===id?L.name:id)});
    const blob=await SB.io.exportZip(Lx),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=id+".zip";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
    exported=true;saveDraft();A.toast("Niveau exporté : "+id+".zip",2200);render();}
  catch(e){A.toast("Export impossible : "+e.message,3000);}
}
async function importFile(f){if(!f)return;try{const ab=await f.arrayBuffer();const L=await SB.io.importZip(ab);A.addLevel(L.id,L.name||L.id,L);leave();A.loadLevel(L.id);A.toast("Niveau importé : "+(L.name||L.id),2200);}catch(e){A.toast("Import impossible : "+e.message,3500);}}
function restore(){const d=draftInfo;if(!d)return;const L=A.L;L.objects=d.objects;L.noGen=d.noGen;draftInfo=null;const id=L.id;leave();A.loadLevel(id);setTimeout(()=>{if(!E.on)enter();markDirty();A.toast("Brouillon restauré",1600);},400);}

/* ---------- actions du panneau ---------- */
function act(a,t,ev){
  if(a==="grab")startGrab(sel);else if(a==="dup")dupObj();else if(a==="del")doDelete(sel);
  else if(a==="rotp"&&sel)rotate(sel,Math.PI/12);else if(a==="rotm"&&sel)rotate(sel,-Math.PI/12);
  else if(a==="up"&&sel)lift(sel,STEP(ev));else if(a==="dn"&&sel)lift(sel,-STEP(ev));else if(a==="alt0"&&sel)lift(sel,0,true);
  else if(a==="sp"&&sel)scale(sel,1.1);else if(a==="sm"&&sel)scale(sel,1/1.1);
  else if(a==="add")newObject(!!(ev&&ev.shiftKey));else if(a==="export")doExport();
  else if(a==="import")$("edfile").click();else if(a==="restore")restore();else if(a==="dropdraft"){try{localStorage.removeItem(dkey());}catch(e){}draftInfo=null;render();}
  else if(a==="quit")leave();else if(a==="play"){const d=new TH.Vector3();A.camera.getWorldDirection(d);const sy=Math.atan2(d.x,d.z);let p={x:pos.x,z:pos.z};const h=terrainHit();if(h)p=h;leave();A.place(p.x,p.z,sy,0);A.camYawSet(sy);}
}

/* ---------- entrées ---------- */
E.key=function(e){
  const tg=e.target&&e.target.tagName;if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"){if(e.code==="Escape")e.target.blur();return false;}
  if(e.code==="Tab"){e.preventDefault();if(!e.repeat)leave();return true;}
  if(e.ctrlKey||e.metaKey){
    if(e.code==="KeyZ"){e.preventDefault();if(!e.repeat)(e.shiftKey?doRedo():doUndo());return true;}
    if(e.code==="KeyY"){e.preventDefault();if(!e.repeat)doRedo();return true;}
    if(e.code==="KeyS"){e.preventDefault();if(!e.repeat)doExport();return true;}
    return false;}
  if(e.altKey||/^F\d+$/.test(e.code))return false;
  K[e.code]=true;
  if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Backspace"].includes(e.code))e.preventDefault();
  if((e.code==="KeyR"||e.code==="PageUp"||e.code==="KeyF"||e.code==="PageDown")&&sel){const up=e.code==="KeyR"||e.code==="PageUp";const d=(up?1:-1)*(e.shiftKey?2:0.25);if(grab){grab.o[6]=Math.round(((grab.o[6]||0)+d)*100)/100;A.obj.update(grab.o,true);}else lift(sel,d);return true;}
  if(e.repeat)return true;
  if(e.code==="Escape"){if(grab)endGrab(false);else if(sel)select(null);}
  else if(e.code==="KeyG")startGrab(sel);
  else if(e.code==="Delete"||e.code==="Backspace")doDelete(sel);
  else if(e.code==="Enter"||e.code==="NumpadEnter")dupObj();
  return true;
};
E.view=(x,y,z,yw,pt)=>{pos.x=x;pos.y=y;pos.z=z;yaw=yw;pitch=pt;applyCam();};E.state=()=>({sel:sel&&sel[0],n:A.L.objects.length,undo:undo.length,redo:redo.length,dirty,grab:!!grab,pos:{...pos}});
E.keyup=function(e){K[e.code]=false;return true;};
addEventListener("blur",()=>{for(const k in K)K[k]=false;});
addEventListener("keydown",e=>{if(e.code==="Tab"&&!E.on&&!e.ctrlKey&&!e.altKey&&!e.metaKey){const tg=e.target&&e.target.tagName;if(tg==="INPUT"||tg==="TEXTAREA")return;e.preventDefault();e.stopImmediatePropagation();if(window.__sb&&window.__sb.ed&&window.__sb.ed.L)enter();}},true);
window.addEventListener("load",()=>{const b=$("bedit");if(b)b.addEventListener("click",()=>{if(E.on)leave();else enter();});});
addEventListener("mousemove",e=>{mouse.x=e.clientX;mouse.y=e.clientY;if(!E.on||!look)return;yaw-=e.movementX*0.0024;pitch=Math.max(-1.55,Math.min(1.55,pitch-e.movementY*0.0024));});
addEventListener("mousedown",e=>{if(!E.on)return;if(e.target!==A.canvas)return;
  if(e.button===2){e.preventDefault();beginLook();}
  else if(e.button===0){mouse.x=e.clientX;mouse.y=e.clientY;if(grab){const s=E.series;endGrab(true);if(!s)E.series=false;}else{const o=pickObj();select(o);}}},true);
addEventListener("mouseup",e=>{if(E.on&&e.button===2&&look)endLook();});
addEventListener("contextmenu",e=>{if(E.on&&e.target===A.canvas)e.preventDefault();});
addEventListener("wheel",e=>{if(!E.on||e.target!==A.canvas)return;e.preventDefault();const dir=e.deltaY>0?-1:1;
  if(sel&&!sel._g){if(grab){const o=grab.o;if(e.shiftKey){o[4]=Math.max(0.05,(o[4]||1)*(dir>0?1.06:1/1.06));}else if(o[7]){const q=new TH.Quaternion(o[7][0],o[7][1],o[7][2],o[7][3]);q.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3(0,1,0),dir*Math.PI/12));o[7]=[q.x,q.y,q.z,q.w];}else o[5]=(o[5]||0)+dir*Math.PI/12;A.obj.update(o,true);}
    else if(e.shiftKey)scale(sel,dir>0?1.06:1/1.06);else rotate(sel,dir*Math.PI/12);}
  else{speed=Math.max(5,Math.min(400,speed*(dir>0?1.2:1/1.2)));A.toast("Vitesse : "+Math.round(speed)+" m/s",600);}
},{passive:false,capture:true});
addEventListener("beforeunload",e=>{if(E.on&&!exported&&A&&A.L&&(undo.length||redo.length||dirty)){e.preventDefault();e.returnValue="";}});

/* ---------- boucle ---------- */
E.frame=function(dt){
  if(!A)return;if(A.L!==curL)resetLevelState();
  const sp=speed*(K.ShiftLeft||K.ShiftRight?4:1),sy=Math.sin(yaw),cy=Math.cos(yaw),cp=Math.cos(pitch),sp2=Math.sin(pitch);
  let fx=0,fz=0,up=0;if(K.KeyW||K.KeyZ||K.ArrowUp)fx+=1;if(K.KeyS||K.ArrowDown)fx-=1;if(K.KeyA||K.KeyQ||K.ArrowLeft)fz-=1;if(K.KeyD||K.ArrowRight)fz+=1;if(K.Space||K.KeyE)up+=1;if(K.KeyC)up-=1;
  pos.x+=(-sy*cp*fx+cy*fz)*sp*dt;pos.z+=(-cy*cp*fx-sy*fz)*sp*dt;pos.y+=(sp2*fx+up)*sp*dt;
  const gx=Math.max(0,Math.min(A.XMAX,pos.x)),gz=Math.max(0,Math.min(A.ZMAX,pos.z));pos.y=Math.max(pos.y,A.height(gx,gz)+1.2);applyCam();
  if(grab){const h=terrainHit();if(h){grab.o[1]=h.x;grab.o[3]=h.z;A.obj.update(grab.o,true);}}
  updateOutline();
  const t=performance.now();if(dirty&&t-lastSave>8000){saveDraft();const ae=document.activeElement;if(!(ae&&panel.contains(ae)&&/INPUT|SELECT/.test(ae.tagName)))render();}
};
})();
