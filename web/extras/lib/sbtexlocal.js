/* Textures locales sans serveur (double-clic) : le navigateur interdit de lire textures/ depuis file://,
   alors on choisit le dossier a la main (bouton TEX) ; les images sont lues, memorisees dans IndexedDB
   et appliquees a chaque demarrage jusqu'a ce qu'on les retire (Alt + clic sur TEX). N'agit que si un dossier a ete choisi. */
(function(){
const SB=window.SB=window.SB||{levels:{}},DB="sb_tex_local",ST="s",KEY="textures";
const idb=()=>new Promise((ok,ko)=>{try{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);}catch(e){ko(e);}});
const get=async()=>{try{const d=await idb();return await new Promise((ok,ko)=>{const q=d.transaction(ST).objectStore(ST).get(KEY);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ko(q.error);});}catch(e){return null;}};
const put=async v=>{const d=await idb();return new Promise((ok,ko)=>{const t=d.transaction(ST,"readwrite"),s=t.objectStore(ST);v?s.put(v,KEY):s.delete(KEY);t.oncomplete=ok;t.onerror=()=>ko(t.error);});};
const rd=f=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ko(r.error);r.readAsDataURL(f);});
function apply(D){if(!D)return;SB.tex=SB.tex||{};SB.ptex=SB.ptex||{};
  for(const k in D.tex)SB.tex[k]=D.tex[k];for(const k in D.ptex)SB.ptex[k]=D.ptex[k];SB.bump=SB.bump||{};for(const k in (D.bump||{}))SB.bump[k]=D.bump[k];
  for(const k in D.boards)if(SB.boards&&SB.boards[k])SB.boards[k].tex=D.boards[k];
  if(D.sky&&Object.keys(D.sky).length){SB.skyExt=SB.skyExt||{};SB.skyOvData=D.sky;for(const w in D.sky)SB.skyExt[w]=D.sky[w];SB.extTex=true;}
  SB.texLocal=true;}
SB.texReady=get().then(D=>{SB.texData=D;});
SB.texApply=()=>{apply(SB.texData);};
SB.texPick=function(done){
  const i=document.createElement("input");i.type="file";i.multiple=true;i.setAttribute("webkitdirectory","");i.style.display="none";document.body.appendChild(i);
  i.onchange=async()=>{try{done&&done("Lecture des textures...");const fs=[...i.files],P=f=>f.webkitRelativePath||f.name,mf=fs.find(f=>/(^|\/)manifest\.json$/.test(P(f)));
    if(!mf){done&&done("manifest.json introuvable : choisissez le dossier textures/ (ou le dossier du jeu)");return;}
    const M=JSON.parse(await mf.text()),base=P(mf).replace(/manifest\.json$/,""),byPath=new Map(fs.map(f=>[P(f),f]));
    const find=r=>byPath.get(base+r)||fs.find(f=>P(f).endsWith("/"+r)||P(f)===r);
    const D={tex:{},ptex:{},boards:{},bump:{},sky:{}};let n=0,miss=0;
    const load=async(f,set)=>{const x=find(f);if(!x){miss++;return;}set(await rd(x));n++;};
    const jobs=[];
    for(const k in M.tex||{})jobs.push(load(M.tex[k].f,u=>D.tex[k]=u));
    for(const k in M.ptex||{})jobs.push(load(M.ptex[k].f,u=>D.ptex[k]=u));for(const k in M.bump||{})jobs.push(load(M.bump[k].f,u=>D.bump[k]=u));
    for(const k in M.boards||{})jobs.push(load(M.boards[k].f,u=>D.boards[k]=u));
    for(const w in M.sky||{}){D.sky[w]=[null,null,null,null,null,null];["pz","px","nx","nz","py","ny"].forEach((nm,j)=>{const e=M.sky[w][nm];if(e&&e.f)jobs.push(load(e.f,u=>D.sky[w][j]=u));});}
    await Promise.all(jobs);await put(D);done&&done(n+" textures lues"+(miss?" ("+miss+" absentes, gardees d'origine ; choisir le dossier du jeu pour inclure aussi les ciels)":"")+" - rechargement...",true);
  }catch(e){done&&done("echec : "+e);}i.remove();};
  i.click();};
SB.texClear=async()=>{await put(null);};
})();
