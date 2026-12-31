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
let mode="obj",TB={tool:"up",size:24,force:3,mforce:5,mat:"neige"},TR={tool:"path",sel:null,drag:null,width:14,auto:true,g:null,edited:false,tex:null},trkDirty=false,popDirty=false,showPw=true,DN={layer:0,tool:"paint",val:100,decor:true,map:true},stroke=null,ov=null,GD=null,GD0=null;
let raycaster=null,outline=null,panel=null,mouse={x:0,y:0},locked=false,exported=true,draftInfo=null;

/* ---------- interface ---------- */
const CSS=`#edp{position:fixed;right:10px;top:58px;width:272px;max-height:calc(100vh - 80px);overflow:auto;z-index:25;background:rgba(10,20,40,.86);color:#fff;border-radius:10px;padding:10px 12px;font:13px/1.35 system-ui,sans-serif;display:none;backdrop-filter:blur(4px)}
#edp h4{margin:10px 0 5px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;opacity:.7}#edp h3{margin:0 0 4px;font-size:15px}
#edp button,#edp select,#edp input{font:inherit;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:3px 8px;margin:2px 2px 2px 0;cursor:pointer}
#edp button:hover{background:rgba(255,255,255,.28)}#edp button.warn{border-color:#ff8a7a}#edp select{max-width:100%;width:100%;background:#22314f;color:#fff}#edp option{background:#1b2740;color:#fff}#edpv{width:100%;height:130px;border-radius:6px;background:rgba(255,255,255,.06);margin:4px 0;overflow:hidden;position:relative}#edpv canvas{width:100%;height:100%;display:block}#edpv .n{position:absolute;left:6px;bottom:3px;font-size:11px;opacity:.75}#edp input[type=text]{width:100%;box-sizing:border-box;cursor:text}
#edp .k{opacity:.65;font-size:11.5px}#edp .row{display:flex;flex-wrap:wrap}#edp .sel{background:rgba(255,160,40,.18);border-radius:6px;padding:5px 7px;margin:3px 0}
#edp input[type=range]{width:100%;padding:0;margin:3px 0;cursor:pointer}#edp button.on{background:#ffb02e;color:#111;border-color:#ffb02e}#edp .tabs button{flex:1;padding:6px 0;font-weight:600}#edp .v{float:right;opacity:.8}#edp .mats{display:grid;grid-template-columns:1fr 1fr;gap:3px}#edp .mats button{text-align:left;margin:0}#edp .mats i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;border:1px solid rgba(255,255,255,.5);vertical-align:-1px}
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
  panel.addEventListener("change",e=>{if(e.target.id==="edyaw"&&TR.yb){trkRec(TR.yb);TR.yb=null;render();return;}sndChange(e.target);if(e.target.id==="edfl")TB.cut=+e.target.value||0;if(e.target.id==="edlb"){if(e.target.checked)A.L.lobby=true;else delete A.L.lobby;markDirty();}if(e.target.id==="edrg"){if(e.target.checked)delete A.L.rings;else A.L.rings=false;markDirty();if(window.__sb&&__sb.ringsApply)__sb.ringsApply(A.L);}if(e.target.id==="edtr"){if(e.target.checked)delete A.L.trace;else A.L.trace=false;markDirty();}if(e.target.id==="edgt"){if(e.target.checked)delete A.L.gates;else A.L.gates=false;markDirty();if(window.__sb&&__sb.gatesApply)__sb.gatesApply(A.L);}});panel.addEventListener("input",e=>{if(e.target.dataset&&e.target.dataset.sa&&e.target.type==="range")sndChange(e.target,true);});
  panel.addEventListener("input",e=>{const t=e.target;if(t.id==="edsz"){TB.size=+t.value;$("edszv").textContent=Math.round(TB.size)+" m";}else if(t.id==="edde"){DN.val=+t.value;$("eddv").textContent=DN.val+" %";}else if(t.id==="edyaw"){if(!TR.yb)TR.yb=tsnap();A.L.startYaw=+t.value*Math.PI/180;TR.edited=true;markDirty();trkRefresh();const v=$("edyv");if(v)v.textContent=t.value+"°";}else if(t.id==="edw"){TR.width=+t.value;$("edwv").textContent=TR.width+" m";}else if(t.id==="edlsp"){$("edlspv").textContent=t.value+" m";}else if(t.id==="edlsd"){$("edlsdv").textContent=t.value+" m/s";}else if(t.id==="edlgp"){$("edlgpv").textContent=t.value+" m";}else if(t.id==="edfo"){TB[mode==="ter"?"force":"mforce"]=+t.value;$("edfov").textContent=(+t.value).toFixed(1);}});
  panel.addEventListener("input",e=>{const t=e.target;if(t.dataset&&t.dataset.sh){SH[t.dataset.sh]=+t.value;const v=$(t.id+"v");if(v)v.textContent=t.value+" m";}else if(t.id==="edch"){CM.hgt=+t.value;$("edchv").textContent=t.value+" m";}else if(t.id==="edcf"){CM.fov=+t.value;$("edcfv").textContent=t.value+"°";}});
  panel.addEventListener("input",e=>{const t=e.target;if(t.dataset&&t.dataset.fn){const v=$(t.id+"v");if(v)v.textContent=(+t.value).toFixed(2);}});
  panel.addEventListener("change",e=>{const t=e.target;if(t.dataset&&t.dataset.fn)fnParam(t.dataset.fn,+t.value);else if(t.id==="edfnt"){const f=(A.L.fences||[])[FN.sel];if(f){const ni=f.i&&f.i.length>1?[+t.value].concat(f.i.slice(1)):[+t.value];fnParam("i",ni);}}else if(t.id==="edfnp"){const ni=t.value.split(/[,\s]+/).map(Number).filter(n=>Number.isFinite(n)&&(window.SB.models||{})["FM"+n]);if(ni.length)fnParam("i",ni);else{A.toast("Motif invalide",1400);render();}}});
  panel.addEventListener("change",e=>{if(e.target.id==="edns"&&sel)noSlope(sel,e.target.checked);if(e.target.id==="edspk"&&sel)spkObj(sel,e.target.checked);if(e.target.id==="edpw"){showPw=e.target.checked;A.mat.heatPw(showPw);}if(e.target.id==="eddec"){DN.decor=e.target.checked;A.obj.setGenVisible(DN.decor);}if(e.target.id==="eddmap"){DN.map=e.target.checked;heatShow();}if(e.target.id==="edw"&&TR.auto)genPiste();if(e.target.id==="edauto"){TR.auto=e.target.checked;if(TR.auto)genPiste();}if(e.target.id==="edfile")importFile(e.target.files[0]);if(e.target.id==="edlsp")lfParam("sp",+e.target.value);if(e.target.id==="edlsd")lfParam("speed",+e.target.value);if(e.target.id==="edlgp")lfParam("gap",+e.target.value);});
}
function f1(v){return (+v).toFixed(1);}
function render(){
  if(!panel||!E.on)return;setTimeout(brushDraw,0);const L=A.L,gen=(L._gen||[]).length,o=sel;
  let h=`<h3>Éditeur</h3><div class="k">${L.name||L.id} — ${L.objects.length} objets${gen?` + ${gen} générés (masqués)`:""}${dirty?" — modifié":""}</div>`;
  h+=`<div class="row tabs"><button data-a="m_obj" class="${mode==="obj"?"on":""}">Objets</button><button data-a="m_ter" class="${mode==="ter"?"on":""}">Relief</button><button data-a="m_mat" class="${mode==="mat"?"on":""}">Sol</button><button data-a="m_trk" class="${mode==="trk"?"on":""}">Piste</button><button data-a="m_dens" class="${mode==="dens"?"on":""}">Décor</button><button data-a="m_lft" class="${mode==="lft"?"on":""}">Télésiège</button><button data-a="m_shp" class="${mode==="shp"?"on":""}">Formes</button><button data-a="m_cam" class="${mode==="cam"?"on":""}">Caméras</button><button data-a="m_fnc" class="${mode==="fnc"?"on":""}">Clôtures</button><button data-a="m_snd" class="${mode==="snd"?"on":""}">Sons</button></div>`;
  if(mode==="dens"){const P=A.L.pop;
    if(!P)h+=`<h4>Cartes de densité</h4><div class="k">Ce niveau utilise les règles automatiques de peuplement (pente, distance à la piste). Pour peindre le décor, ces règles sont converties en cartes de densité modifiables : une carte par famille (sapins, buissons, rochers). Le placement exact des arbres sera tiré à nouveau, avec une répartition équivalente.</div><div class="row"><button data-a="d_conv">Activer les cartes de densité</button></div>`;
    else{const ly=P.layers;if(DN.layer>=ly.length)DN.layer=0;
      h+=`<h4>Famille</h4><div class="mats">${ly.map((l,i)=>`<button data-a="dl_${i}" class="${DN.layer===i?"on":""}"><i style="background:#${dcol(i).toString(16).padStart(6,"0")}"></i>${l.name}</button>`).join("")}</div>
      <h4>Pinceau de densité</h4><div class="row tabs"><button data-a="dt_paint" class="${DN.tool==="paint"?"on":""}">Peindre</button><button data-a="dt_erase" class="${DN.tool==="erase"?"on":""}">Effacer</button><button data-a="dt_smooth" class="${DN.tool==="smooth"?"on":""}">Lisser</button></div>
      <div>Taille <span class="v" id="edszv">${Math.round(TB.size)} m</span></div><input type="range" id="edsz" min="2" max="120" step="1" value="${TB.size}">${brushHtml()}
      <div>Force <span class="v" id="edfov">${(+TB.mforce).toFixed(1)}</span></div><input type="range" id="edfo" min="0.5" max="20" step="0.1" value="${TB.mforce}">
      <div>Densité visée <span class="v" id="eddv">${DN.val} %</span></div><input type="range" id="edde" min="5" max="100" step="5" value="${DN.val}">
      <div class="row"><label style="cursor:pointer"><input type="checkbox" id="eddec" ${DN.decor?"checked":""}> Voir le décor généré</label></div><div class="row"><label style="cursor:pointer"><input type="checkbox" id="eddmap" ${DN.map?"checked":""}> Voir la carte de densité</label></div>
      <div class="k">100 % = densité maximale, soit deux fois la densité standard ; 50 % = densité standard. Taille des arbres et buissons : 0,7x à 1,3x.</div>
      <div class="k">${(A.L._gen||[]).length} objets générés au total. Le décor se met à jour pendant que vous peignez ; l'arrangement exact est fixé par la carte et le niveau (même carte = même décor). Les objets posés à la main sont respectés. Le niveau est reconstruit en quittant l'éditeur.</div>`;}
  } else if(mode==="shp"){h+=shHtml();
  } else if(mode==="snd"){h+=sndHtml();
  } else if(mode==="cam"){h+=camHtml();
  } else if(mode==="fnc"){h+=fnHtml();
  } else if(mode==="lft"){const ls=A.L.lifts||[],cur=LF.sel&&ls[LF.sel.i];
    h+=`<h4>Remontées mécaniques</h4><div class="row"><button data-a="lfk_chair" class="${LF.kind!=="gondola"?"on":""}">Télésiège</button><button data-a="lfk_gondola" class="${LF.kind==="gondola"?"on":""}">Télécabine</button></div><div class="k">Type posé au prochain clic : <b>${LF.kind==="gondola"?"télécabine (poteaux plus hauts, cabines)":"télésiège"}</b>. ${ls.length} ligne${ls.length>1?"s":""}. Clic sur le sol : poser le départ, puis un second clic : poser l'arrivée (80 m minimum). Glisser un marqueur (vert = départ, rouge = arrivée) : le déplacer ; Suppr : supprimer la ligne sélectionnée. Le moteur place les poteaux en ligne droite, cale un poteau sur chaque sommet, ajuste leur hauteur au relief et fait circuler les sièges.${LF.pend?" <b>Départ posé : cliquez pour l'arrivée.</b>":""}</div>`;
    if(ls.length)h+=`<div class="mats">${ls.map((d,i)=>{const l=Math.round(Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]));return `<button data-a="lf_${i}" class="${LF.sel&&LF.sel.i===i?"on":""}">${d.kind==="gondola"?"Télécabine":"Télésiège"} ${i+1} — ${l} m</button>`;}).join("")}</div>`;
    if(cur){const pl=A.liftPlan(cur);h+=`<h4>${cur.kind==="gondola"?"Télécabine":"Télésiège"} ${LF.sel.i+1}</h4><div class="k">${pl?pl.nseg-1+" poteaux, "+pl.N+(cur.kind==="gondola"?" cabines":" sièges")+", boucle de "+Math.round(pl.Ll)+" m":"ligne trop courte"}</div>
    <div>Écart entre poteaux <span class="v" id="edlspv">${cur.sp||40} m</span></div><input type="range" id="edlsp" min="25" max="80" step="1" value="${cur.sp||40}">
    <div>Vitesse <span class="v" id="edlsdv">${cur.speed||5} m/s</span></div><input type="range" id="edlsd" min="1" max="10" step="0.5" value="${cur.speed||5}">
    <div>Écart entre ${cur.kind==="gondola"?"cabines":"sièges"} <span class="v" id="edlgpv">${cur.gap||(cur.kind==="gondola"?24:12)} m</span></div><input type="range" id="edlgp" min="6" max="60" step="1" value="${cur.gap||(cur.kind==="gondola"?24:12)}">
    <div class="row"><button data-a="lf_del" class="warn">Supprimer la ligne</button></div>`;}
  } else if(mode==="trk"){const c=ctrlOf(),n=c.length;let len=0;for(let i=1;i<n;i++)len+=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);
    h+=`<h4>Piste</h4><div class="row tabs"><button data-a="k_path" class="${TR.tool==="path"?"on":""}">Tracé</button><button data-a="k_cp" class="${TR.tool==="cp"?"on":""}">Checkpoints</button></div>
    <h4>Type de niveau</h4><div class="row tabs"><button data-a="kd_auto" class="${!A.L.kind?"on":""}">Auto</button><button data-a="kd_descent" class="${A.L.kind==="descent"?"on":""}">Descente</button><button data-a="kd_pipe" class="${A.L.kind==="pipe"?"on":""}">Half-pipe</button><button data-a="kd_ramp" class="${A.L.kind==="ramp"?"on":""}">Big air</button></div>
    <div class="k">Descente : course, essai, freestyle et compétition (score de figures dans les modes freestyle). Half-pipe / Big air : freestyle et compétition seulement, notation de pipe ou de big air, commentateur.${!A.L.kind?" Auto : déduit de l'identifiant (_pipe, _ramp) ; sinon descente.":""}</div>
    <div class="row"><label><input type="checkbox" id="edgt" ${A.L.gates===false?"":"checked"}> Portiques de départ / arrivée (barres du prototype)</label></div>
    <div class="row"><label><input type="checkbox" id="edlb" ${A.L.lobby?"checked":""}> Niveau « lobby » (à pied, radio dans les haut-parleurs)</label></div>
    <div class="row"><label><input type="checkbox" id="edrg" ${A.L.rings===false?"":"checked"}> Checkpoints (anneaux verts et compteur)</label></div>
    <div class="row"><label><input type="checkbox" id="edtr" ${A.L.trace===false?"":"checked"}> Tracé de la piste (peinture sur la neige en jeu)</label></div>
    <div class="row tabs"><button data-a="k_start" class="${TR.tool==="start"?"on":""}">Départ</button><button data-a="k_end" class="${TR.tool==="end"?"on":""}">Arrivée</button></div>
    ${TR.tool==="start"?`<div>Orientation du départ <span class="v" id="edyv">${yawDeg()}°</span> ${A.L.startYaw==null?"(auto : suit le tracé)":""}</div><input type="range" id="edyaw" min="0" max="359" step="1" value="${yawDeg()}"><div class="row"><button data-a="k_yauto">Auto (suivre le tracé)</button></div>`:""}
    <div class="k">${n} points de contrôle — ${(len/1000).toFixed(2)} km — ${(A.L.checkpoints||[]).length} checkpoints</div>
    <div class="k">${TR.tool==="path"?"Clic : ajouter un point à la suite de la piste ; Maj+clic : insérer sur le tracé ; glisser un point : le déplacer ; Suppr : supprimer le point sélectionné.":TR.tool==="cp"?"Clic : poser un checkpoint ; glisser : le déplacer ; Suppr : supprimer le checkpoint sélectionné.":TR.tool==="start"?"Clic sur le sol : placer le point de départ (début de la piste) ; Maj+clic : orienter le départ vers le point cliqué ; curseur : régler l'angle. La flèche verte montre la direction du joueur au départ.":"Clic sur le sol : placer le point d'arrivée (fin de la piste)."}</div>
    <h4>Carte de piste (surcouche)</h4><div>Largeur <span class="v" id="edwv">${TR.width} m</span></div><input type="range" id="edw" min="4" max="40" step="1" value="${TR.width}">
    <div class="row"><label style="cursor:pointer"><input type="checkbox" id="edauto" ${TR.auto?"checked":""}> Piste auto (suit le tracé)</label></div><div class="row"><button data-a="k_gen">Régénérer depuis le tracé</button><button data-a="k_clr" class="warn">Effacer</button></div>
    <div class="k">La carte de piste est une image (piste.png) posée légèrement par-dessus les matériaux du sol ; elle peut aussi se peindre à la main avec le pinceau de l'onglet Sol. Les anneaux de checkpoints se mettent à jour en quittant l'onglet.</div>`;
  } else if(mode==="mat"){
    h+=`<h4>Pinceau de matériau</h4><div class="mats">${MATS.map((m,i)=>`<button data-a="mt_${m.id}" class="${TB.mat===m.id?"on":""}" title="touche ${i+1}"><i style="background:#${m.col.toString(16).padStart(6,"0")}"></i>${m.name}</button>`).join("")}</div>
    <div>Taille <span class="v" id="edszv">${Math.round(TB.size)} m</span></div><input type="range" id="edsz" min="2" max="120" step="1" value="${TB.size}">${brushHtml()}
    <div>Force <span class="v" id="edfov">${(+TB.mforce).toFixed(1)}</span></div><input type="range" id="edfo" min="0.5" max="20" step="0.1" value="${TB.mforce}">
    <div class="row"><label style="cursor:pointer"><input type="checkbox" id="edpw" ${showPw?"checked":""}> Voir la poudreuse (éditeur seulement)</label></div>
    <div class="k">Même pinceau rond estompé que le relief. Clic gauche maintenu : peindre ; touches 1 à 9 : choisir le matériau. « Auto » rend le sol à la règle automatique (selon la pente). Les matériaux agissent aussi sur le jeu (adhérence, glace, poudreuse).</div>`;
  } else if(mode==="ter"){
    h+=`<h4>Pinceau de relief</h4><div class="row tabs"><button data-a="t_up" class="${TB.tool==="up"?"on":""}" title="touche +">▲ Lever</button><button data-a="t_dn" class="${TB.tool==="dn"?"on":""}" title="touche −">▼ Baisser</button><button data-a="t_sm" class="${TB.tool==="sm"?"on":""}" title="touche L">≈ Lisser</button><button data-a="t_fl" class="${TB.tool==="fl"?"on":""}" title="touche F : amène le relief à l'altitude choisie (abaisse ou relève)">▬ Aplatir</button></div>
    <div>Taille <span class="v" id="edszv">${Math.round(TB.size)} m</span></div><input type="range" id="edsz" min="2" max="120" step="1" value="${TB.size}">${brushHtml()}
    <div>Force <span class="v" id="edfov">${(+TB.force).toFixed(1)}</span></div><input type="range" id="edfo" min="0.2" max="20" step="0.1" value="${TB.force}">${TB.tool==="fl"?`<div class="k">Aplatir à l'altitude (m)</div><div class="row"><input type="number" id="edfl" step="1" value="${Math.round(TB.cut==null?0:TB.cut)}" style="width:90px"><button data-a="fl_pick" title="prend l'altitude du terrain sous le dernier point survolé">Prendre sous le curseur</button></div><div class="k">Le relief est abaissé ou relevé jusqu'à cette altitude (surface plate ; bords estompés, force = vitesse).</div>`:""}
    <div class="k">Pinceau rond, bords estompés. Clic gauche maintenu : peindre. + / − : lever / baisser, L : lisser. Molette : taille (Maj : force). Ctrl+Z annule le dernier trait.</div>`;
  } else {
  h+=`<h4>Sélection</h4>`;
  if(o)h+=`<div class="sel"><b>${o[0]}</b><br><span class="k">x ${f1(o[1])}  z ${f1(o[3])}  altitude ${(DY(o)>=0?"+":"")+f1(DY(o))} m  échelle ${(+o[4]||1).toFixed(2)}${o[7]?"":"  rot "+Math.round(((o[5]%(2*Math.PI))+2*Math.PI)%(2*Math.PI)*180/Math.PI)+"°"}</span></div>
   <div class="row"><button data-a="grab">Déplacer (G)</button><button data-a="dup">Dupliquer (↵)</button><button data-a="del" class="warn">Supprimer</button></div>
   <div class="row"><button data-a="rotm">⟲</button><button data-a="rotp">⟳</button><button data-a="sm">Taille −</button><button data-a="sp">Taille +</button></div>
   <div class="row"><button data-a="rxm" title="incliner autour de l'axe X">Axe X ⟲</button><button data-a="rxp">Axe X ⟳</button><button data-a="rzm" title="incliner autour de l'axe Z">Axe Z ⟲</button><button data-a="rzp">Axe Z ⟳</button></div>
   <div class="row"><label style="cursor:pointer"><input type="checkbox" id="edns" ${o[9]&&o[9][2]===(ROCKRE.test(o[0])?1:2)?"checked":""}> ${ROCKRE.test(o[0])?"Ignorer la pente":"Suivre la pente"}</label><button data-a="rflat">Remettre droit</button></div>
   ${o[0]==="Projecteur"?`<div class="row"><label style="cursor:pointer" title="Les voix de l'annonceur (et le son de l'écran) sortent aussi de ce projecteur"><input type="checkbox" id="edspk" ${o[9]&&o[9][3]===1?"checked":""}> Haut-parleur (bloc de lampes)</label></div>`:""}
   <div class="row"><button data-a="up">▲ Monter (R)</button><button data-a="dn">▼ Descendre (F)</button><button data-a="alt0">Au sol</button></div>`;
  else h+=`<div class="k">Clic gauche sur un objet pour le sélectionner.</div>`;
  const names=A.obj.models().sort();
  h+=`<h4>Ajouter un objet</h4><div id="edpv"></div><div class="row"><button data-a="cprev">◀</button><button data-a="cnext">▶</button></div><select id="edcat">${names.map(n=>`<option${n===(E.cat||"Tree")?" selected":""}>${n}</option>`).join("")}</select><div class="row"><button data-a="add">Poser (clic pour placer, Maj = en série)</button></div>`;
  {const sg=A.sunGet?A.sunGet():null;if(sg)h+=`<h4>Soleil / lune (ambiance : ${({day:"jour",sunset:"coucher",night:"nuit",cloudy:"nuageux"})[sg.mood]||sg.mood})</h4><div class="k">Direction de la lumière : les ombres portées des objets et du relief sont recalculées automatiquement (ambiance courante : touches 1–4 en jeu).</div><div class="row">Azimut <input type="range" id="edsa" min="0" max="360" step="1" value="${Math.round(sg.az)}" style="flex:1"><span id="edsav">${Math.round(sg.az)}°</span></div><div class="row">Hauteur <input type="range" id="edse" min="5" max="85" step="1" value="${Math.max(5,Math.min(85,Math.round(sg.el)))}" style="flex:1"><span id="edsev">${Math.round(sg.el)}°</span></div>`;}
  if(gen)h+=`<h4>Décor généré</h4><div class="k">${gen} objets (arbres, buissons, rochers) sont gérés par les cartes de densité : masqués dans l'éditeur, visibles en jeu.</div>`;
  }
  h+=`<h4>Fichier</h4><input type="text" id="edname" value="${(E.name||L.id).replace(/"/g,"")}" title="Identifiant du niveau (lettres, chiffres, _)"><div class="row"><button data-a="export">Exporter (.zip)</button><button data-a="import">Importer…</button></div><div class="row"><button data-a="nw_open" class="${E.dlg==="new"?"on":""}">Nouveau niveau…</button><button data-a="sz_open" class="${E.dlg==="size"?"on":""}">Taille de la grille…</button></div>${dlgHtml()}<div class="row"><button data-a="savelocal" title="Enregistre le niveau dans ce navigateur (en plus de l'enregistrement automatique)">Sauvegarder (navigateur)</button><button data-a="servrev" title="Supprime le brouillon local et recharge le niveau tel que fourni par le serveur">Version serveur</button></div><input type="file" id="edfile" accept=".zip" style="display:none">`;
  h+=`<div class="k">Brouillon enregistré automatiquement dans ce navigateur${lastSave?" (à "+new Date(lastSave).toLocaleTimeString()+")":""}.</div>`;
  if(draftInfo)h+=`<div class="sel">Brouillon trouvé (${new Date(draftInfo.t).toLocaleString()}, ${draftInfo.n} objets)<div class="row"><button data-a="restore">Restaurer</button><button data-a="dropdraft">Ignorer</button></div></div>`;
  h+=`<h4>Jouer</h4><div class="row"><button data-a="play">Jouer ici</button><button data-a="quit">Quitter (Tab)</button></div>`;
  h+=`<h4>Aide</h4><div class="k">Clic droit maintenu : regarder. ZQSD : voler. Espace / C : monter / descendre. Maj : vite. Molette : tourner l'objet (Maj : taille). R / F ou PgUp / PgDn : monter / descendre l'objet (Maj : par 2 m). Suppr : supprimer. Ctrl+Z / Ctrl+Y : annuler / refaire. Ctrl+S : exporter.</div>`;
  const keepCat=$("edcat")&&$("edcat").value;panel.innerHTML=h;if(keepCat&&$("edcat"))$("edcat").value=keepCat;
  if($("edcat"))$("edcat").onchange=e=>{E.cat=e.target.value;prevCls=null;swapGrab();E.pvCat=true;};attachPreview();if($("edname"))$("edname").oninput=e=>{E.name=e.target.value;};
  if($("edsa")){const up=()=>{$("edsav").textContent=$("edsa").value+"°";$("edsev").textContent=$("edse").value+"°";A.sunSet(+$("edsa").value,+$("edse").value);};$("edsa").oninput=up;$("edse").oninput=up;}
}
function bar(t){const b=$("edb");if(!b)return;b.style.display=t?"block":"none";if(t)b.textContent=t;}

/* ---------- apercu 3D de l'objet (second rendu, petit) ---------- */
let pv=null,prevCls=null;
function attachPreview(){const box=$("edpv");if(!box||mode!=="obj")return;
  if(!pv){const r=new TH.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(1);r.setSize(272,130,false);
    const sc=new TH.Scene();sc.add(new TH.AmbientLight(0xffffff,0.75));const dl=new TH.DirectionalLight(0xffffff,0.9);dl.position.set(2,4,3);sc.add(dl);
    pv={r,sc,cam:new TH.PerspectiveCamera(35,272/130,0.01,1000),mesh:null,t:0,lbl:document.createElement("div")};pv.lbl.className="n";}
  box.appendChild(pv.r.domElement);box.appendChild(pv.lbl);prevCls=null;}
function previewTick(dt){if(!pv||!E.on||mode!=="obj"||!$("edpv"))return;
  const cls=(sel&&!E.pvCat)?sel[0]:(E.cat||"Tree");   /* E.pvCat : l'utilisateur parcourt le catalogue, l'apercu suit le catalogue meme si un objet pose reste selectionne */
  if(cls!==prevCls){prevCls=cls;if(pv.mesh){pv.sc.remove(pv.mesh);pv.mesh=null;}const a=A.obj.asset(cls);pv.lbl.textContent=cls;
    if(a){const m=new TH.Mesh(a.geo,a.mat);m.frustumCulled=false;pv.mesh=m;pv.sc.add(m);a.geo.computeBoundingBox();const b=a.geo.boundingBox,sz=b.getSize(new TH.Vector3()),c=b.getCenter(new TH.Vector3());
      m.position.set(-c.x,-c.y,-c.z);const g=new TH.Group();g.add(m);pv.sc.add(g);pv.sc.remove(m);pv.mesh=g;pv.rad=Math.max(sz.x,sz.y,sz.z)*0.5+1e-3;pv.cam.position.set(0,pv.rad*0.5,pv.rad*3.1);pv.cam.lookAt(0,0,0);}}
  if(pv.mesh){pv.mesh.rotation.y+=dt*0.8;pv.r.render(pv.sc,pv.cam);}}
/* ---------- état, brouillon ---------- */
const dkey=()=>"sbdraft_"+A.L.id;
function markDirty(){dirty=true;exported=false;}
const b64=u=>{const b=new Uint8Array(u.buffer,u.byteOffset,u.byteLength);let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s);};
const unb64=t=>{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;};
function terDiff(){const L=A.L;if(!L.hm)return null;const idx=[],val=[];for(let i=0;i<L.hm.length;i++)if(L.hm[i]!==L.hm0[i]){idx.push(i);val.push(L.hm[i]);}
  return idx.length?{n:idx.length,i:b64(new Int32Array(idx)),v:b64(new Float32Array(val))}:null;}
function dlgHtml(){const L=A.L;
  if(E.dlg==="new")return `<div class="sel"><b>Nouveau niveau vierge</b> (grille de 1 m, relief en pente régulière, matériaux automatiques, aucun objet)
    <div>Nom <input type="text" id="nwname" value="mon_niveau" style="width:60%"></div>
    <div>Type <select id="nwkind"><option value="descent">Descente</option><option value="pipe">Half-pipe</option><option value="ramp">Big air</option></select></div>
    <div>Largeur (m) <input type="number" id="nww" value="400" min="64" max="4096" step="16" style="width:5em"> Longueur (m) <input type="number" id="nwh" value="1200" min="64" max="4096" step="16" style="width:5em"></div>
    <div>Pente (%) <input type="number" id="nwsl" value="12" min="0" max="60" step="1" style="width:4em"> 0 = plat</div>
    <div class="row"><button data-a="nw_ok">Créer</button><button data-a="dlg_x">Annuler</button></div>
    <div class="k">Le niveau courant n'est pas modifié : pense à l'exporter avant si besoin. Le départ est en haut, l'arrivée en bas ; ajuste le tracé dans l'onglet Piste.</div></div>`;
  if(E.dlg==="size"){const M=L.meta,c=M.cell||1;return `<div class="sel"><b>Taille de la grille</b> : actuellement ${M.w} × ${M.h} cases (${Math.round(M.w*c)} × ${Math.round(M.h*c)} m)
    <div class="k">Nombre de cases à ajouter (+) ou à retirer (−) de chaque côté. Le relief et les matériaux sont prolongés par le bord ; objets, tracé, clôtures… sont décalés pour rester à leur place.</div>
    <div>Gauche <input type="number" id="szl" value="0" step="16" style="width:4.5em"> Droite <input type="number" id="szr" value="0" step="16" style="width:4.5em"></div>
    <div>Haut (début) <input type="number" id="szt" value="0" step="16" style="width:4.5em"> Bas (fin) <input type="number" id="szb" value="0" step="16" style="width:4.5em"></div>
    <div class="row"><button data-a="sz_ok">Appliquer</button><button data-a="dlg_x">Annuler</button></div>
    <div class="k">Les modifications en cours sont conservées ; le niveau redimensionné reste en mémoire : exporte-le ensuite (le brouillon automatique est réinitialisé).</div></div>`;}
  return "";}
async function newLevelOk(){try{const g=id=>$(id);const name=(g("nwname").value||"").trim()||"mon_niveau",id=slug(name);
    const L=await SB.io.blankLevel({id,name,kind:g("nwkind").value,w:+g("nww").value,h:+g("nwh").value,slope:+g("nwsl").value});
    E.dlg=null;A.addLevel(L.id,L.name,L);leave(true);A.loadLevel(L.id);A.toast("Niveau créé : "+L.name+" — Tab pour l'éditer",3200);}
  catch(e){console.error("create",e&&e.stack);A.toast("Création impossible : "+e.message,3500);}}
async function sizeOk(){try{const g=id=>Math.round(+$(id).value||0),o={l:g("szl"),r:g("szr"),t:g("szt"),b:g("szb")};
    if(!o.l&&!o.r&&!o.t&&!o.b){A.toast("Rien à changer",1200);return;}
    A.ter.finalize();const L0=A.L,id=L0.id,L=await SB.io.resizeLevel(L0,o);
    try{localStorage.removeItem(dkey());}catch(_){}E.dlg=null;A.addLevel(id,L.name||id,L);leave(true);A.loadLevel(id);A.toast("Grille redimensionnée : "+L.meta.w+" × "+L.meta.h+" — pense à exporter",3500);}
  catch(e){console.error("resize",e&&e.stack);A.toast("Redimensionnement impossible : "+e.message,3500);}}
function saveDraft(){try{const L=A.L;localStorage.setItem(dkey(),JSON.stringify({t:Date.now(),n:L.objects.length,objects:L.objects,lifts:L.lifts||[],cams:L.cams||[],shapes:L.shapes||[],noGen:!!L.noGen,kind:L.kind||null,amb:L.ambiance||null,ter:terDiff(),mat:matDiff(),trk:TR.edited?tsnap():null,dens:densDiff()}));lastSave=Date.now();dirty=false;}catch(e){A.toast("Brouillon trop gros pour le navigateur : pensez à exporter",2500);dirty=false;}}
function findDraft(){draftInfo=null;try{const d=JSON.parse(localStorage.getItem(dkey())||"null");if(d&&d.objects)draftInfo={t:d.t,n:d.n,objects:d.objects,lifts:d.lifts,cams:d.cams,shapes:d.shapes,noGen:d.noGen,kind:d.kind,amb:d.amb,ter:d.ter,mat:d.mat,trk:d.trk,dens:d.dens};}catch(e){}}
function resetLevelState(){curL=A.L;LF.sel=null;LF.pend=null;sel=null;grab=null;undo=[];redo=[];dirty=false;exported=true;lastSave=0;findDraft();render();}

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
function leave(skip){
  if(stroke)endStroke();if(look)endLook();E.on=false;window.__hold=false;try{A.obj.setGenVisible(true);}catch(_){}document.body.classList.remove("ed");if(panel)panel.style.display="none";$("edx").style.display="none";bar("");
  if(outline)A.scene.remove(outline);const hp=$("help");if(hp&&E._help!==undefined)hp.style.display=E._help;grab=null;if(ov)A.scene.remove(ov.g),A.scene.remove(ov.l);
  if(mode==="trk")trkHide();if(mode==="lft")lfHide();if(mode==="shp")shHide();if(mode==="cam")camHide();if(mode==="fnc"){fnHide();FN.drag=null;FN.adding=false;}A.mat.heatK(0);mode="obj";if(!skip&&A.ter&&(A.ter.dirty||trkDirty||popDirty)){trkDirty=false;popDirty=false;A.mat.heatK(0);A.ter.finalize();A.ter.dirty=false;A.loadLevel(A.L.id);A.mat.pisteK(1);return true;}   // le relief a change : reconstruction complete (piste, anneaux, decor regenere)
  return false;
}
function beginLook(){look=true;try{A.canvas.requestPointerLock();}catch(e){}}
function endLook(){look=false;try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
document.addEventListener("pointerlockchange",()=>{locked=!!document.pointerLockElement&&document.pointerLockElement===(A&&A.canvas);});

/* ---------- sélection, picking ---------- */
function setRay(){const r=A.canvas.getBoundingClientRect(),nx=locked?0:((mouse.x-r.left)/r.width)*2-1,ny=locked?0:-(((mouse.y-r.top)/r.height)*2-1);raycaster.setFromCamera({x:nx,y:ny},A.camera);}
function terrainHit(fb){setRay();const o=raycaster.ray.origin,d=raycaster.ray.direction;let t0=0,t1=-1;
  for(let t=1;t<5000;t+=Math.max(1.5,t*0.012)){const y=o.y+d.y*t,x=o.x+d.x*t,z=o.z+d.z*t;if(x<0||z<0||x>A.XMAX||z>A.ZMAX){t0=t;continue;}if(y<A.height(x,z)){t1=t;break;}t0=t;}
  if(t1<0){if(!fb)return null;const x=o.x+d.x*80,z=o.z+d.z*80;return{x:Math.max(0,Math.min(A.XMAX,x)),z:Math.max(0,Math.min(A.ZMAX,z)),far:true};}   /* le rayon ne touche pas le sol (visee presque a l'horizontale vers le bas de la pente) : repli sur le point a 80 m dans l'axe du viseur */
  for(let i=0;i<14;i++){const tm=(t0+t1)/2,y=o.y+d.y*tm;if(y<A.height(o.x+d.x*tm,o.z+d.z*tm))t1=tm;else t0=tm;}
  const t=(t0+t1)/2;return{x:o.x+d.x*t,z:o.z+d.z*t};}
function pickObj(){setRay();const h=A.obj.pick(raycaster);return h?h.o:null;}
function select(o){sel=o;if(o)E.pvCat=false;render();}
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
function tiltObj(o,ax,d){modify(o,"tilt",o=>{if(o[7]){const q=new TH.Quaternion(o[7][0],o[7][1],o[7][2],o[7][3]);q.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3(ax===0?1:0,0,ax===1?1:0),d));o[7]=[q.x,q.y,q.z,q.w];}else{const e=(o[9]||[0,0,0]).slice();e[ax]=(e[ax]||0)+d;o[9]=e;if(o[7]===undefined)o[7]=0;if(o[8]===undefined)o[8]=null;}});}
function spkObj(o,v){modify(o,"tilt",o=>{const e=(o[9]||[0,0,0]).slice();while(e.length<3)e.push(0);e[3]=v?1:0;o[9]=e;if(o[7]===undefined)o[7]=0;if(o[8]===undefined)o[8]=null;});}   /* v240 : Projecteur haut-parleur (o[9][3]) */
function flatObj(o){modify(o,"tilt",o=>{if(o[9]){const e=o[9].slice();e[0]=e[1]=0;o[9]=e;}});}
const ROCKRE=/^(Rock_[0-9]|Boulder|Rock_Wall)/;
function noSlope(o,v){modify(o,"tilt",o=>{const e=(o[9]||[0,0,0]).slice();e[2]=v?(ROCKRE.test(o[0])?1:2):0;o[9]=e;if(o[7]===undefined)o[7]=0;if(o[8]===undefined)o[8]=null;});}
function rotate(o,dr){modify(o,"rot",o=>{if(o[7]){const q=new TH.Quaternion(o[7][0],o[7][1],o[7][2],o[7][3]);q.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3(0,1,0),dr));o[7]=[q.x,q.y,q.z,q.w];}else o[5]=(o[5]||0)+dr;});}
const STEP=ev=>ev&&ev.shiftKey?2:0.25;
const DY=o=>SB.dyOf?SB.dyOf(o,SB.edClass?SB.edClass(o):o[0]):(o[6]||0);
function lift(o,d,abs){modify(o,"alt",o=>{o[6]=abs?0:Math.round((DY(o)+d)*100)/100;});}
function scale(o,f){modify(o,"sc",o=>{o[4]=Math.max(0.05,(o[4]||1)*f);});}
function startGrab(o,isNew){if(!o)return;if(o._g){return;}grab={o,before:snap(o),isNew:!!isNew};select(o);bar("Cliquer pour poser — molette : tourner — clic droit ou Échap : annuler");}
function endGrab(ok){if(!grab)return;const g=grab;grab=null;
  if(ok){A.obj.update(g.o,false);if(g.isNew)push({type:"add",o:g.o,s:snap(g.o)});else push({type:"mod",o:g.o,before:g.before,after:snap(g.o),key:"mv"+performance.now()});
    if(g.isNew&&E.series){const n=g.o.slice(0,9);n[5]=Math.random()*6.283;const c=n;listAdd(c);A.obj.add(c);startGrab(c,true);return;}}
  else{if(g.isNew){A.obj.remove(g.o);listDel(g.o);if(sel===g.o)sel=null;}else{setFrom(g.o,g.before);A.obj.update(g.o);}}
  bar("");render();}
/* changement d'objet pendant la pose : l'objet en cours est remplace par un de la nouvelle classe (meme position / rotation) */
function swapGrab(){if(!grab||!grab.isNew)return;const old=grab.o,name=E.cat||"Tree";if(old[0]===name||!A.obj.has(name))return;const o=[name,old[1],old[2],old[3],old[4],old[5],0,0,0];A.obj.remove(old);listDel(old);listAdd(o);A.obj.add(o);grab={o,before:snap(o),isNew:true};select(o);}
function newObject(series){const name=E.cat||"Tree",o=[name,pos.x,0,pos.z,1,Math.random()*6.283,0,0,0];   /* v176 : pose au niveau du sol (decalage et enfoncement de classe a 0 ; o[2] = relief pour les classes flottantes) */
  const h=terrainHit();if(h){o[1]=h.x;o[3]=h.z;}o[2]=+A.height(o[1],o[3]).toFixed(2);
  if(!A.obj.has(name)){A.toast("Modèle indisponible : "+name,1600);return;}listAdd(o);A.obj.add(o);E.series=!!series;startGrab(o,true);}
function dupObj(){if(!sel)return;if(sel._g){return;}const o=sel.slice(0,Math.max(7,sel.length));if(o[7])o[7]=o[7].slice();listAdd(o);A.obj.add(o);E.series=false;startGrab(o,true);}
function reseat(x0,z0,x1,z1){const p=2*A.ter.C+2;for(const o of A.L.objects)if(o[1]>=x0-p&&o[1]<=x1+p&&o[3]>=z0-p&&o[3]<=z1+p)A.obj.update(o);}
function applyRec(r,dir){ // dir : -1 annuler, +1 refaire
  const L=A.L;
  if(r.type==="dens"){const l=A.L.pop&&A.L.pop.layers[r.layer];if(l){dprep(l);const a=dir<0?r.before:r.after;for(let k=0;k<r.idx.length;k++){const i=r.idx[k];l.data[i]=a[k];l.hd[i*4]=l.hd[i*4+1]=l.hd[i*4+2]=a[k];}popDirty=true;A.mat.heatTouch();if(mode==="dens")genShow();}return;}
  if(r.type==="fnc"){A.L.fences=JSON.parse(dir<0?r.before:r.after);FN.sel=-1;FN.pt=-1;FN.adding=false;A.fencesRebuild();if(mode==="fnc"){fnRefresh();render();}return;}
  if(r.type==="cam"){A.L.cams=JSON.parse(dir<0?r.before:r.after);CM.sel=-1;if(mode==="cam"){camRefresh();render();}return;}
  if(r.type==="shp"){applyRec({type:"ter",idx:r.idx,before:r.before,after:r.after},dir);A.L.shapes=JSON.parse(dir<0?r.s0:r.s1);SH.sel=-1;A.shapesRebuild();if(mode==="shp")render();return;}
  if(r.type==="lft"){A.L.lifts=JSON.parse(dir<0?r.before:r.after);LF.sel=null;LF.pend=null;A.liftsRebuild();if(mode==="lft"){lfRefresh();render();}return;}
  if(r.type==="trk"){tset(dir<0?r.before:r.after);TR.sel=null;if(mode==="trk")render();return;}
  if(r.type==="mat"){for(const m of r.maps){const a=dir<0?m.before:m.after,tg=m.k==="piste"?A.L.pisteMap:GD[m.k];for(let k=0;k<m.idx.length;k++)tg.v[m.idx[k]]=a[k];}A.mat.touch();A.mat.pisteTouch();return;}
  if(r.type==="ter"){const T=A.ter,arr=dir<0?r.before:r.after;T.init();let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
    for(let k=0;k<r.idx.length;k++){const i=r.idx[k];T.write(i,arr[k]);const c=i%T.W,rw=(i-c)/T.W;x0=Math.min(x0,c*T.C);x1=Math.max(x1,c*T.C);z0=Math.min(z0,rw*T.C);z1=Math.max(z1,rw*T.C);}
    T.refresh(x0,z0,x1,z1);reseat(x0,z0,x1,z1);return;}
  if(r.type==="mod"){setFrom(r.o,dir<0?r.before:r.after);A.obj.update(r.o);}
  else if(r.type==="add"){if(dir<0){A.obj.remove(r.o);listDel(r.o);if(sel===r.o)sel=null;}else{setFrom(r.o,r.s);listAdd(r.o);A.obj.add(r.o);}}
  else if(r.type==="del"){if(dir<0){setFrom(r.o,r.s);if(r.at>=0&&r.at<=L.objects.length)L.objects.splice(r.at,0,r.o);else L.objects.push(r.o);A.obj.add(r.o);}else{A.obj.remove(r.o);listDel(r.o);if(sel===r.o)sel=null;}}
}
function doUndo(){if(grab){endGrab(false);return;}const r=undo.pop();if(!r){A.toast("Rien à annuler",900);return;}coal=null;applyRec(r,-1);redo.push(r);markDirty();render();}
function doRedo(){const r=redo.pop();if(!r){A.toast("Rien à refaire",900);return;}coal=null;applyRec(r,+1);undo.push(r);markDirty();render();}

/* ---------- fichier ---------- */
function slug(s){return (s||"").toLowerCase().normalize("NFD").replace(/[^a-z0-9_]+/g,"_").replace(/^_+|_+$/g,"")||"niveau";}
async function doExport(){
  try{A.ter.finalize();const L=A.L,id=slug(E.name||L.id),Lx=Object.assign({},L,{id,name:(L.id===id?L.name:id)});
    const blob=await SB.io.exportZip(Lx),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=id+".zip";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
    exported=true;saveDraft();A.toast("Niveau exporté : "+id+".zip",2200);render();}
  catch(e){A.toast("Export impossible : "+e.message,3000);}
}
async function importFile(f){if(!f)return;try{const ab=await f.arrayBuffer();const L=await SB.io.importZip(ab);A.addLevel(L.id,L.name||L.id,L);leave(true);A.loadLevel(L.id);A.toast("Niveau importé : "+(L.name||L.id),2200);}catch(e){A.toast("Import impossible : "+e.message,3500);}}
async function restore(){const d=draftInfo;if(!d)return;const L=A.L;L.objects=d.objects;if(d.lifts)L.lifts=d.lifts;if(d.cams)L.cams=d.cams;if(d.shapes)L.shapes=d.shapes;L.noGen=d.noGen;if(d.kind)L.kind=d.kind;if(d.amb)L.ambiance=d.amb;draftInfo=null;const id=L.id;
  if(d.ter&&A.ter.init()){const ix=new Int32Array(unb64(d.ter.i)),vl=new Float32Array(unb64(d.ter.v));for(let k=0;k<ix.length;k++)A.ter.write(ix[k],vl[k]);}
  if(d.mat)await applyMatDiff(d.mat);
  if(d.trk){tset(d.trk);}
  if(d.dens)applyDens(d.dens);
  const rebuilt=leave();if(!rebuilt)A.loadLevel(id);setTimeout(()=>{if(!E.on)enter();markDirty();A.toast("Brouillon restauré",1600);},400);}

/* ---------- sol : materiaux ---------- */
const MATS=[{id:"neige",name:"Neige",col:0xf2f6ff,sp:[0,0,0],pw:0},{id:"roche",name:"Roche",col:0x8a7a68,sp:[255,0,0],pw:0},{id:"glace",name:"Glace",col:0x6ec8ff,sp:[0,255,0],pw:0},
  {id:"dure",name:"Neige tassée",col:0xb9c4d8,sp:[0,0,255],pw:0},{id:"poudre",name:"Poudreuse profonde",col:0xffffff,sp:[0,0,0],pw:255},{id:"poudre1",name:"Poudreuse légère",col:0xdde8ff,sp:[0,0,0],pw:128},{id:"auto",name:"Auto (pente)",col:0xff9f43,auto:1},{id:"asph",name:"Route (asphalte)",col:0x555560,urb:[255,0,0],sp:[0,0,0],pw:0},{id:"conc0",name:"Béton / pavés 00",col:0xa8a8a0,urb:[0,255,0],sp:[0,0,0],pw:0},{id:"conc1",name:"Béton / pavés 01",col:0x9a8e80,urb:[0,0,255],sp:[0,0,0],pw:0},{id:"piste",name:"Surcouche piste",col:0x5ac8fa,piste:1},{id:"piste0",name:"Effacer piste",col:0x8899aa,piste:-1}];
const rgbaOf=d=>{const n=d.w*d.h,o=new Uint8Array(n*4);for(let i=0;i<n;i++){if(d.ch===3){o[i*4]=d.data[i*3];o[i*4+1]=d.data[i*3+1];o[i*4+2]=d.data[i*3+2];}else if(d.ch===4){for(let k=0;k<4;k++)o[i*4+k]=d.data[i*4+k];}else{o[i*4]=o[i*4+1]=o[i*4+2]=d.data[i];}o[i*4+3]=255;}return {w:d.w,h:d.h,d:o};};
function resample(q,nw,nh,bil){if(q.w===nw&&q.h===nh)return q;const o=new Uint8Array(nw*nh*4);
  for(let y=0;y<nh;y++){const fy=(y+0.5)*q.h/nh-0.5,y0=Math.max(0,Math.min(q.h-1,Math.floor(fy))),y1=Math.min(q.h-1,y0+1),ty=fy-Math.floor(fy);
    for(let x=0;x<nw;x++){const fx=(x+0.5)*q.w/nw-0.5,x0=Math.max(0,Math.min(q.w-1,Math.floor(fx))),x1=Math.min(q.w-1,x0+1),tx=fx-Math.floor(fx),j=(y*nw+x)*4;
      if(!bil){const sx=Math.min(q.w-1,Math.floor((x+0.5)*q.w/nw)),sy=Math.min(q.h-1,Math.floor((y+0.5)*q.h/nh)),s=(sy*q.w+sx)*4;for(let k=0;k<4;k++)o[j+k]=q.d[s+k];}
      else for(let k=0;k<4;k++){const a=q.d[(y0*q.w+x0)*4+k],b=q.d[(y0*q.w+x1)*4+k],c=q.d[(y1*q.w+x0)*4+k],d=q.d[(y1*q.w+x1)*4+k];o[j+k]=Math.round((a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+d*tx)*ty);}}}
  return {w:nw,h:nh,d:o};}
const fetchPng=async u=>SB.io.decodePNG(new Uint8Array(await (await fetch(u)).arrayBuffer()));
const mk32=q=>{q.v=new Uint32Array(q.d.buffer);return q;};
async function matInit(){const L=A.L;if(L.gd){GD=L.gd;return true;}
  A.toast("Préparation des cartes de sol…",2500);
  try{const T=A.ter,spanX=T.W*T.C,spanZ=T.H*T.C;let sp,mk,pw,nw,nh;const G=L.ground;
    if(G&&G.splat&&G.mask&&!/^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6/.test(G.splat)){sp=rgbaOf(await fetchPng(G.splat));mk=rgbaOf(await fetchPng(G.mask));pw=G.pw?rgbaOf(await fetchPng(G.pw)):null;
      const f=Math.max(1,Math.ceil(spanX/sp.w/4));nw=sp.w*f;nh=sp.h*f;sp=resample(sp,nw,nh,true);mk=resample(mk,nw,nh,false);pw=pw?resample(pw,nw,nh,true):{w:nw,h:nh,d:(()=>{const a=new Uint8Array(nw*nh*4);for(let i=3;i<a.length;i+=4)a[i]=255;return a;})()};}
    else{nw=Math.ceil(spanX/2);nh=Math.ceil(spanZ/2);const z=()=>{const a=new Uint8Array(nw*nh*4);for(let i=3;i<a.length;i+=4)a[i]=255;return {w:nw,h:nh,d:a};};sp=z();mk=z();pw=z();}
    let ub;if(G&&G.urban&&!/^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6/.test(G.urban)){ub=resample(rgbaOf(await fetchPng(G.urban)),nw,nh,false);}else{const a=new Uint8Array(nw*nh*4);for(let i=3;i<a.length;i+=4)a[i]=255;ub={w:nw,h:nh,d:a};}
    GD={w:nw,h:nh,splat:mk32(sp),mask:mk32(mk),pw:mk32(pw),urban:mk32(ub)};
    GD0={splat:GD.splat.d.slice(),mask:GD.mask.d.slice(),pw:GD.pw.d.slice(),urban:GD.urban.d.slice()};L.gd0=GD0;
    if(A.ter.dirty){A.ter.finalize();A.ter.dirty=false;}
    const need=A.mat.install(GD);if(need){A.loadLevel(L.id);A.obj.setGenVisible(false);}
    if(!A.mat.ready){A.toast("Textures de sol indisponibles : matériaux non éditables sur ce niveau",3500);L.gd=null;GD=null;return false;}
    return true;}
  catch(err){A.toast("Matériaux : "+err.message,3500);GD=null;return false;}}
function matDiff(){const L=A.L,g=L.gd,g0=L.gd0;const out={};let any=false;
  if(g&&g0)for(const k of ["splat","mask","pw","urban"]){if(!g[k]||!g0[k])continue;const v=g[k].v,o=new Uint32Array(g0[k].buffer),idx=[],val=[];for(let i=0;i<v.length;i++)if(v[i]!==o[i]){idx.push(i);val.push(v[i]);}
    if(idx.length){any=true;out[k]={i:b64(new Int32Array(idx)),v:b64(new Uint32Array(val))};}}
  const pm=L.pisteMap;if(pm&&L.pisteMap0){const o=new Uint32Array(L.pisteMap0.buffer),idx=[],val=[];for(let i=0;i<pm.v.length;i++)if(pm.v[i]!==o[i]){idx.push(i);val.push(pm.v[i]);}if(idx.length){any=true;out.piste={i:b64(new Int32Array(idx)),v:b64(new Uint32Array(val)),w:pm.w,h:pm.h};}}
  return any?out:null;}
async function applyMatDiff(m){if(!m)return;if(m.piste){ensurePiste();const ix=new Int32Array(unb64(m.piste.i)),vl=new Uint32Array(unb64(m.piste.v));for(let j=0;j<ix.length;j++)A.L.pisteMap.v[ix[j]]=vl[j];A.mat.pisteTouch();}if(!await matInit())return;for(const k in m){if(k==="piste")continue;const ix=new Int32Array(unb64(m[k].i)),vl=new Uint32Array(unb64(m[k].v));for(let j=0;j<ix.length;j++)GD[k].v[ix[j]]=vl[j];}A.mat.touch();}
function paintMat(dt){
  const mm=MATS.find(q=>q.id===TB.mat);if(mm.piste)return paintPiste(dt,mm.piste<0);
  const h=terrainHit();if(!h||!stroke||!GD)return;const R=TB.size,T=A.ter,spanX=T.W*T.C,spanZ=T.H*T.C,gw=GD.w,gh=GD.h,sx=spanX/gw,sz=spanZ/gh;
  const m=MATS.find(q=>q.id===TB.mat),rate=TB.mforce*0.6,c0=Math.max(0,Math.floor((h.x-R)/sx)),c1=Math.min(gw-1,Math.ceil((h.x+R)/sx)),r0=Math.max(0,Math.floor((h.z-R)/sz)),r1=Math.min(gh-1,Math.ceil((h.z+R)/sz));
  const S=stroke.m,keys=["splat","mask","pw","urban"];
  const mv=(b,t,a)=>{const d=(t-b)*a;return Math.abs(d)<0.5?b:Math.max(0,Math.min(255,Math.round(b+d)));};
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const w=BRW((c+0.5)*sx-h.x,(r+0.5)*sz-h.z,R);if(w<=0)continue;const a=Math.min(1,rate*dt*w);if(a<=0)continue;const i=r*gw+c;
    const t=m.auto?[null,0]:[m.sp,255];
    for(const k of keys){const q=GD[k];let rec=S[k];if(!rec.has(i))rec.set(i,q.v[i]);}
    const mk=GD.mask.d,j=i*4;mk[j]=mk[j+1]=mk[j+2]=mv(mk[j],m.auto?0:255,a);
    const ur=GD.urban.d;if(m.urb){ur[j]=mv(ur[j],m.urb[0],a);ur[j+1]=mv(ur[j+1],m.urb[1],a);ur[j+2]=mv(ur[j+2],m.urb[2],a);}else{ur[j]=mv(ur[j],0,a);ur[j+1]=mv(ur[j+1],0,a);ur[j+2]=mv(ur[j+2],0,a);}   /* routes / beton : carte urbaine (R asphalte, V beton 00, B beton 01) ; toute autre matiere l'efface */
    if(!m.auto){const sp=GD.splat.d;sp[j]=mv(sp[j],m.sp[0],a);sp[j+1]=mv(sp[j+1],m.sp[1],a);sp[j+2]=mv(sp[j+2],m.sp[2],a);const pw=GD.pw.d;pw[j]=pw[j+1]=pw[j+2]=mv(pw[j],m.pw,a);}}
  A.mat.touch();}
function endStrokeMat(S){const maps=[];for(const k of ["splat","mask","pw","urban","piste"]){const mp=S.m[k];if(!mp.size)continue;const n=mp.size,idx=new Int32Array(n),bf=new Uint32Array(n),af=new Uint32Array(n),src=k==="piste"?A.L.pisteMap:GD[k];let q=0;mp.forEach((v,i)=>{idx[q]=i;bf[q]=v;af[q]=src.v[i];q++;});maps.push({k,idx,before:bf,after:af});}
  if(maps.length){push({type:"mat",maps});render();}}

/* ---------- piste : trace, checkpoints, depart, arrivee, carte de piste ---------- */
function ctrlOf(){const L=A.L;if(!L._ctrl){const P=L.path||[],c=[];let last=null;for(let i=0;i<P.length;i++){const p=P[i];if(!last||Math.hypot(p[0]-last[0],p[1]-last[1])>=24||i===P.length-1){if(last&&Math.hypot(p[0]-last[0],p[1]-last[1])<1)continue;c.push([p[0],p[1]]);last=p;}}
  if(c.length<2&&L.start)c.push([L.start[0],L.start[1]+50]);L._ctrl=c;}return L._ctrl;}
function spline(c){const n=c.length;if(n<2)return c.map(p=>[p[0],p[1]]);const pts=[],g=i=>c[Math.max(0,Math.min(n-1,i))];
  for(let i=0;i<n-1;i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2),len=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),m=Math.max(2,Math.ceil(len/2));
    for(let k=0;k<m;k++){const t=k/m,t2=t*t,t3=t2*t,f=(a,b,c2,d)=>0.5*((2*b)+(-a+c2)*t+(2*a-5*b+4*c2-d)*t2+(-a+3*b-3*c2+d)*t3);pts.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
  pts.push([c[n-1][0],c[n-1][1]]);
  const out=[pts[0]];let acc=0;for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc+=d;if(acc>=8){out.push(pts[i]);acc=0;}}
  const l=pts[pts.length-1];if(Math.hypot(l[0]-out[out.length-1][0],l[1]-out[out.length-1][1])>1)out.push(l);return out;}
const tsnap=()=>({ctrl:ctrlOf().map(p=>p.slice()),cps:(A.L.checkpoints||[]).map(p=>p.slice()),yaw:A.L.startYaw});
function tset(s){const L=A.L;L._ctrl=s.ctrl.map(p=>p.slice());L.checkpoints=s.cps.map(p=>p.slice());if(s.yaw==null)delete L.startYaw;else L.startYaw=s.yaw;commitTrack(false);}
function commitTrack(regen){const L=A.L,c=ctrlOf();if(c.length>=2){L.path=spline(c);}L.start=[c[0][0],c[0][1]];TR.edited=true;trkDirty=true;markDirty();trkRefresh();if(regen&&TR.auto)genPiste();render();}
const yawDeg=()=>{const L=A.L,c=ctrlOf();let y=L.startYaw;if(y==null){const a=L.path&&L.path[0],b=L.path&&L.path[Math.min(4,L.path.length-1)];y=a&&b?Math.atan2(b[0]-a[0],b[1]-a[1]):0;}return Math.round(((y*180/Math.PI)%360+360)%360);};
function setYaw(deg,rec){const before=tsnap();if(deg==null)delete A.L.startYaw;else A.L.startYaw=deg*Math.PI/180;if(rec)trkRec(before);TR.edited=true;markDirty();trkRefresh();render();}
function trkRec(before){push({type:"trk",before,after:tsnap()});}
const CIRC=()=>{if(TR.tex)return TR.tex;const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d");x.beginPath();x.arc(16,16,14,0,6.2832);x.fillStyle="#fff";x.fill();x.lineWidth=3;x.strokeStyle="#000";x.stroke();return TR.tex=new TH.CanvasTexture(c);};
function mkPts(arr,cols,size){const g=new TH.BufferGeometry(),P=new Float32Array(arr.length*3),C=new Float32Array(arr.length*3);arr.forEach((p,i)=>{P[i*3]=p[0];P[i*3+1]=p[1];P[i*3+2]=p[2];C[i*3]=cols[i][0];C[i*3+1]=cols[i][1];C[i*3+2]=cols[i][2];});
  g.setAttribute("position",new TH.BufferAttribute(P,3));g.setAttribute("color",new TH.BufferAttribute(C,3));
  const o=new TH.Points(g,new TH.PointsMaterial({size,sizeAttenuation:false,vertexColors:true,map:CIRC(),alphaTest:0.4,transparent:true,depthTest:false}));o.frustumCulled=false;o.renderOrder=60;return o;}
function trkRefresh(){
  if(!TR.g){TR.g=new TH.Group();}if(!TR.g.parent)A.scene.add(TR.g);
  while(TR.g.children.length){const o=TR.g.children.pop();o.geometry.dispose();}
  const L=A.L,c=ctrlOf(),dense=(L.path&&L.path.length>1?L.path:c),hy=(x,z)=>A.height(x,z)+0.8,lp=[];
  for(const p of dense)lp.push(p[0],hy(p[0],p[1]),p[1]);
  const lg=new TH.BufferGeometry();lg.setAttribute("position",new TH.Float32BufferAttribute(lp,3));
  const ln=new TH.Line(lg,new TH.LineBasicMaterial({color:0xffa030,depthTest:false,transparent:true,opacity:0.95}));ln.frustumCulled=false;ln.renderOrder=58;TR.g.add(ln);
  const sel=TR.sel,pts=[],cols=[];c.forEach((p,i)=>{pts.push([p[0],hy(p[0],p[1])+0.5,p[1]]);cols.push(sel&&sel.k==="ctrl"&&sel.i===i?[1,1,0.2]:i===0?[0.2,1,0.3]:i===c.length-1?[1,0.25,0.25]:[1,1,1]);});
  TR.g.add(mkPts(pts,cols,TR.tool==="path"?13:9));
  {const y=yawDeg()*Math.PI/180,sx=Math.sin(y),sz=Math.cos(y),p0=c[0],y0=hy(p0[0],p0[1])+1.5,e=[p0[0]+sx*14,p0[1]+sz*14],hd=[[e[0]-sx*4-sz*2.2,e[1]-sz*4+sx*2.2],[e[0]-sx*4+sz*2.2,e[1]-sz*4-sx*2.2]],ap=[p0[0],y0,p0[1],e[0],hy(e[0],e[1])+1.5,e[1]];for(const h of hd)ap.push(e[0],hy(e[0],e[1])+1.5,e[1],h[0],hy(h[0],h[1])+1.5,h[1]);
   const ag=new TH.BufferGeometry();ag.setAttribute("position",new TH.Float32BufferAttribute(ap,3));const al=new TH.LineSegments(ag,new TH.LineBasicMaterial({color:0x40ff70,depthTest:false,transparent:true}));al.frustumCulled=false;al.renderOrder=59;TR.g.add(al);}   /* fleche d'orientation du depart */
  const cp=(L.checkpoints||[]),cpp=[],cpc=[],pl=[];cp.forEach((p,i)=>{const y=hy(p[0],p[1]);cpp.push([p[0],y+10,p[1]]);cpc.push(sel&&sel.k==="cp"&&sel.i===i?[1,1,0.2]:[0.35,0.7,1]);pl.push(p[0],y,p[1],p[0],y+10,p[1]);});
  if(cp.length){TR.g.add(mkPts(cpp,cpc,TR.tool==="cp"?18:13));const pg=new TH.BufferGeometry();pg.setAttribute("position",new TH.Float32BufferAttribute(pl,3));const ps=new TH.LineSegments(pg,new TH.LineBasicMaterial({color:0x59b4ff,depthTest:false,transparent:true}));ps.frustumCulled=false;ps.renderOrder=58;TR.g.add(ps);}
}
function trkHide(){if(TR.g&&TR.g.parent)A.scene.remove(TR.g);}
function trkPick(){const cam=A.camera,r=A.canvas.getBoundingClientRect(),mx=locked?r.left+r.width/2:mouse.x,my=locked?r.top+r.height/2:mouse.y;let best=null,bd=18;
  const test=(x,y,z,k,i)=>{const v=new TH.Vector3(x,y,z).project(cam);if(v.z>1)return;const sx=(v.x+1)/2*r.width+r.left,sy=(1-v.y)/2*r.height+r.top,d=Math.hypot(sx-mx,sy-my);if(d<bd){bd=d;best={k,i};}};
  const c=ctrlOf(),hy=(x,z)=>A.height(x,z)+1.3;
  if(TR.tool==="path")c.forEach((p,i)=>test(p[0],hy(p[0],p[1]),p[1],"ctrl",i));
  else if(TR.tool==="start")test(c[0][0],hy(c[0][0],c[0][1]),c[0][1],"ctrl",0);
  else if(TR.tool==="end")test(c[c.length-1][0],hy(c[c.length-1][0],c[c.length-1][1]),c[c.length-1][1],"ctrl",c.length-1);
  else if(TR.tool==="cp")(A.L.checkpoints||[]).forEach((p,i)=>test(p[0],hy(p[0],p[1])+10,p[1],"cp",i));
  return best;}
function nearestSeg(x,z){const c=ctrlOf();let bi=0,bd=1e30;for(let i=0;i<c.length-1;i++){const ax=c[i][0],az=c[i][1],bx=c[i+1][0],bz=c[i+1][1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-(ax+t*dx),z-(az+t*dz));if(d<bd){bd=d;bi=i;}}return bi;}
function trkDown(){const h=terrainHit(),hit=trkPick(),before=tsnap(),c=ctrlOf(),L=A.L;
  if(hit){TR.sel=hit;TR.drag={before,moved:false};trkRefresh();render();return;}
  if(!h)return;
  if(TR.tool==="path"){ if(shiftDown){const i=nearestSeg(h.x,h.z);c.splice(i+1,0,[h.x,h.z]);TR.sel={k:"ctrl",i:i+1};}else{c.push([h.x,h.z]);TR.sel={k:"ctrl",i:c.length-1};}trkRec(before);commitTrack(true);}
  else if(TR.tool==="cp"){L.checkpoints=L.checkpoints||[];L.checkpoints.push([h.x,h.z]);TR.sel={k:"cp",i:L.checkpoints.length-1};trkRec(before);commitTrack(false);}
  else if(TR.tool==="start"&&shiftDown){const d=Math.atan2(h.x-c[0][0],h.z-c[0][1])*180/Math.PI;setYaw(d,true);}
  else if(TR.tool==="start"){c[0]=[h.x,h.z];TR.sel={k:"ctrl",i:0};trkRec(before);commitTrack(true);}
  else if(TR.tool==="end"){c[c.length-1]=[h.x,h.z];TR.sel={k:"ctrl",i:c.length-1};trkRec(before);commitTrack(true);}}
function trkMove(){const d=TR.drag,s=TR.sel;if(!d||!s)return;const h=terrainHit();if(!h)return;const L=A.L,p=s.k==="ctrl"?ctrlOf()[s.i]:L.checkpoints[s.i];if(!p||(p[0]===h.x&&p[1]===h.z))return;p[0]=h.x;p[1]=h.z;d.moved=true;
  if(s.k==="ctrl"){const c=ctrlOf();if(c.length>=2)L.path=spline(c);L.start=[c[0][0],c[0][1]];}trkRefresh();}
function trkUp(){const d=TR.drag;TR.drag=null;if(!d||!d.moved)return;trkRec(d.before);commitTrack(true);}
function trkDelete(){const s=TR.sel;if(!s)return;const before=tsnap(),L=A.L;
  if(s.k==="ctrl"){const c=ctrlOf();if(c.length<=2){A.toast("Il faut au moins deux points de piste",1500);return;}c.splice(s.i,1);}else L.checkpoints.splice(s.i,1);
  TR.sel=null;trkRec(before);commitTrack(true);}
/* ---------- telesieges : deux extremites deplacables, poteaux/cable/sieges generes par le moteur (level.json : lifts:[{a,b,sp,speed,gap}]) ---------- */
const LF={sel:null,drag:null,pend:null,g:null,kind:"chair"};
const lfSnap=()=>JSON.stringify(A.L.lifts||[]);
function lfRec(before){const after=lfSnap();if(before!==after){push({type:"lft",before,after});markDirty();}}
function lfRebuild(){A.liftsRebuild();lfRefresh();}
function lfHide(){if(LF.g&&LF.g.parent)A.scene.remove(LF.g);}
function lfRefresh(){
  if(!LF.g)LF.g=new TH.Group();if(!LF.g.parent)A.scene.add(LF.g);
  while(LF.g.children.length){const o=LF.g.children.pop();o.geometry.dispose();}
  const L=A.L,hy=(x,z)=>A.height(x,z)+1.5,pts=[],cols=[],lp=[];
  (L.lifts||[]).forEach((d,i)=>{const s=LF.sel&&LF.sel.i===i;
    for(const k of ["a","b"]){const p=d[k];pts.push([p[0],hy(p[0],p[1])+0.5,p[1]]);cols.push(s&&LF.sel.k===k?[1,1,0.2]:k==="a"?[0.2,1,0.3]:[1,0.25,0.25]);}
    lp.push(d.a[0],hy(d.a[0],d.a[1]),d.a[1],d.b[0],hy(d.b[0],d.b[1]),d.b[1]);
    const pl=A.liftPlan(d);if(pl)for(let q=1;q<pl.nseg;q++){const x=pl.px(q),z=pl.pz(q);pts.push([x,A.height(x,z)+3,z]);cols.push([0.8,0.8,1]);}});
  if(LF.pend){pts.push([LF.pend[0],hy(LF.pend[0],LF.pend[1])+0.5,LF.pend[1]]);cols.push([0.2,1,0.3]);}
  if(lp.length){const lg=new TH.BufferGeometry();lg.setAttribute("position",new TH.Float32BufferAttribute(lp,3));const ln=new TH.LineSegments(lg,new TH.LineBasicMaterial({color:0xffd24a,depthTest:false,transparent:true,opacity:0.95}));ln.frustumCulled=false;ln.renderOrder=58;LF.g.add(ln);}
  if(pts.length)LF.g.add(mkPts(pts,cols,12));
}
function lfPick(){const cam=A.camera,r=A.canvas.getBoundingClientRect(),mx=locked?r.left+r.width/2:mouse.x,my=locked?r.top+r.height/2:mouse.y;let best=null,bd=18;
  (A.L.lifts||[]).forEach((d,i)=>{for(const k of ["a","b"]){const p=d[k],v=new TH.Vector3(p[0],A.height(p[0],p[1])+2,p[1]).project(cam);if(v.z>1)continue;const sx=(v.x+1)/2*r.width+r.left,sy=(1-v.y)/2*r.height+r.top,q=Math.hypot(sx-mx,sy-my);if(q<bd){bd=q;best={i,k};}}});return best;}
function lftDown(){const h=terrainHit(),hit=lfPick(),before=lfSnap();
  if(hit){LF.sel=hit;LF.pend=null;LF.drag={before,moved:false};lfRefresh();render();return;}
  if(!h)return;
  if(LF.pend){if(Math.hypot(h.x-LF.pend[0],h.z-LF.pend[1])<80){A.toast("Ligne trop courte (80 m minimum)",1500);return;}
    (A.L.lifts=A.L.lifts||[]).push(LF.kind==="gondola"?{a:LF.pend,b:[h.x,h.z],sp:50,speed:5,gap:24,kind:"gondola"}:{a:LF.pend,b:[h.x,h.z],sp:40,speed:5,gap:12});LF.pend=null;LF.sel={i:A.L.lifts.length-1,k:"b"};lfRec(before);lfRebuild();render();}
  else{LF.pend=[h.x,h.z];LF.sel=null;A.toast("Départ posé : cliquez sur le sol pour poser l'arrivée",2200);lfRefresh();render();}}
function lftMove(){const d=LF.drag,s=LF.sel;if(!d||!s)return;const h=terrainHit();if(!h)return;const L=(A.L.lifts||[])[s.i];if(!L)return;const p=L[s.k];if(p[0]===h.x&&p[1]===h.z)return;p[0]=h.x;p[1]=h.z;d.moved=true;lfRefresh();}
function lftUp(){const d=LF.drag;LF.drag=null;if(!d||!d.moved)return;lfRec(d.before);lfRebuild();render();}
function lfDelete(){if(LF.pend){LF.pend=null;lfRefresh();render();return;}const s=LF.sel;if(!s)return;const before=lfSnap();A.L.lifts.splice(s.i,1);LF.sel=null;lfRec(before);lfRebuild();render();}
function lfParam(key,v){const s=LF.sel,d=s&&(A.L.lifts||[])[s.i];if(!d)return;const before=lfSnap();d[key]=v;lfRec(before);lfRebuild();render();}
/* ---------- clotures (v143) : polylignes de pieces Fence_Mesh deformees le long d'une B-spline (level.json : fences:[{h,w,d,safe:0,i:[idx...],p:[[x,z]...]}]) ----------
   i = indices de Fence_Mesh repris en boucle (motif) ; h / w / d = facteurs de hauteur, de longueur et de profondeur. Le moteur reconstruit rendu et collisions a chaud. */
const FNN={0:"Vieux bois",1:"Vieux bois (poteau)",2:"Grillage de sécurité",3:"Fil de fer",4:"Fil de fer 2",5:"Filet",6:"Filet (poteau)",7:"Fil de fer (poteau)",8:"Grotte",9:"Rails",10:"Forêt (rideau d'arbres)",11:"Forêt 2",12:"Forêt 3",13:"Tunnel ferroviaire",14:"Tunnel (entrée)",15:"Tunnel (sortie)",16:"Tunnel ferroviaire 2",17:"Mur de roche 1",18:"Mur de roche 2",19:"Mur de roche (début)",20:"Mur de roche (fin)",21:"Grotte 2",22:"Poteau de remontée",23:"Câble de remontée",24:"Poteau électrique",25:"Poteau électrique + câble",27:"Banderole",28:"Mur de pierre",29:"Mur de pierre (début)",30:"Mur de pierre (fin)",31:"Route",32:"Escalier",33:"Rail",34:"Béton",35:"Béton (début)",36:"Béton (fin)",37:"Mur 1",38:"Mur 2",39:"Mur 3",40:"Rail de parc",41:"Bord de route",42:"Grillage de sécurité 2",50:"Maison",51:"Bureau",52:"Hôtel",54:"Poteau téléphonique",60:"Banderole Jansport",61:"Banderole Original Sin",62:"Banderole Rossignol",63:"Banderole Salomon",64:"Banderole Arbor",65:"Banderole Nidecker",66:"Banderole Nidecker 2",67:"Banderole Bonfire",68:"Banderole HMG",69:"Banderole Infogrames",70:"Banderole Arnette",71:"Banderole Nokia 1",72:"Banderole Nokia 2",73:"Banderole Nokia 3",74:"Banderole Nokia 4",75:"Banderole A-Snowboards"};
const FN={sel:-1,pt:-1,drag:null,adding:false,g:null};
const fnSnap=()=>JSON.stringify(A.L.fences||[]);
const fnIdx=()=>Object.keys(window.SB.models||{}).filter(k=>/^FM\d+$/.test(k)).map(k=>+k.slice(2)).sort((a,b)=>a-b);
function fnRec(before){const after=fnSnap();if(before!==after){push({type:"fnc",before,after});markDirty();}}
function fnHide(){if(FN.g&&FN.g.parent)A.scene.remove(FN.g);}
function fnRebuild(){A.fencesRebuild();fnRefresh();}
function fnRefresh(){
  if(!FN.g)FN.g=new TH.Group();if(!FN.g.parent)A.scene.add(FN.g);
  while(FN.g.children.length){const o=FN.g.children.pop();o.geometry.dispose();}
  const hy=(x,z)=>A.height(x,z)+1.2,pts=[],cols=[],lp=[];
  (A.L.fences||[]).forEach((f,i)=>{if(f.safe||!f.p)return;const s=FN.sel===i;
    f.p.forEach((q,k)=>{pts.push([q[0],hy(q[0],q[1])+0.4,q[1]]);cols.push(s&&FN.pt===k?[1,1,0.2]:s?[0.3,0.9,1]:[0.6,0.6,0.75]);if(k)lp.push(f.p[k-1][0],hy(f.p[k-1][0],f.p[k-1][1]),f.p[k-1][1],q[0],hy(q[0],q[1]),q[1]);});});
  if(lp.length){const lg=new TH.BufferGeometry();lg.setAttribute("position",new TH.Float32BufferAttribute(lp,3));const ln=new TH.LineSegments(lg,new TH.LineBasicMaterial({color:0x4ad2ff,depthTest:false,transparent:true,opacity:0.8}));ln.frustumCulled=false;ln.renderOrder=58;FN.g.add(ln);}
  if(pts.length)FN.g.add(mkPts(pts,cols,10));
}
function fnPick(){const cam=A.camera,r=A.canvas.getBoundingClientRect(),mx=locked?r.left+r.width/2:mouse.x,my=locked?r.top+r.height/2:mouse.y;let best=null,bd=16;
  (A.L.fences||[]).forEach((f,i)=>{if(f.safe||!f.p)return;f.p.forEach((p,k)=>{const v=new TH.Vector3(p[0],A.height(p[0],p[1])+1.6,p[1]).project(cam);if(v.z>1)return;const sx=(v.x+1)/2*r.width+r.left,sy=(1-v.y)/2*r.height+r.top,q=Math.hypot(sx-mx,sy-my);if(q<bd){bd=q;best={i,k};}});});return best;}
function fnDown(){if(locked&&!document.pointerLockElement)locked=false;const h=terrainHit(true),hit=fnPick(),before=fnSnap();
  if(hit){FN.sel=hit.i;FN.pt=hit.k;FN.drag={before,moved:false};fnRefresh();render();return;}
  if(!h)return;const f=(A.L.fences||[])[FN.sel];
  if(!f&&!FN.adding){FN.sel=-1;FN.pt=-1;fnRefresh();render();return;}
  if(FN.adding&&f){if(f.p.length<2||!(K.ShiftLeft||K.ShiftRight))f.p.push([h.x,h.z]);else{let bi=0,bd=1e18;for(let k=0;k<f.p.length-1;k++){const a=f.p[k],b=f.p[k+1],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((h.x-a[0])*dx+(h.z-a[1])*dz)/L2)),d=Math.hypot(h.x-a[0]-dx*t,h.z-a[1]-dz*t);if(d<bd){bd=d;bi=k;}}f.p.splice(bi+1,0,[h.x,h.z]);}
    FN.pt=f.p.length-1;fnRec(FN.start||before);FN.start=null;fnRebuild();render();return;}
  FN.sel=-1;FN.pt=-1;fnRefresh();render();}
function fnMove(){const d=FN.drag,f=(A.L.fences||[])[FN.sel];if(!d||!f||FN.pt<0)return;const h=terrainHit(true);if(!h)return;const p=f.p[FN.pt];if(p[0]===h.x&&p[1]===h.z)return;p[0]=h.x;p[1]=h.z;d.moved=true;fnRefresh();}
function fnUp(){const d=FN.drag;FN.drag=null;if(!d||!d.moved)return;fnRec(d.before);fnRebuild();render();}
function fnNew(){const before=fnSnap(),L=A.L;(L.fences=L.fences||[]).push({h:1,w:1,d:1,safe:0,i:[FN.type||2],p:[]});FN.sel=L.fences.length-1;FN.pt=-1;FN.adding=true;FN.start=before;A.toast("Cliquez sur le sol pour poser les points de la clôture (Maj+clic : insérer sur le tracé)",2600);fnRefresh();render();}
function fnDelete(whole){const f=(A.L.fences||[])[FN.sel];if(!f)return;const before=fnSnap();
  if(whole||FN.pt<0||f.p.length<=2){A.L.fences.splice(FN.sel,1);FN.sel=-1;FN.adding=false;}else f.p.splice(FN.pt,1);FN.pt=-1;fnRec(before);fnRebuild();render();}
function fnParam(key,v){const f=(A.L.fences||[])[FN.sel];if(!f)return;const before=fnSnap();f[key]=v;fnRec(before);fnRebuild();render();}
function fnHtml(){const L=A.L,fs=(L.fences||[]).map((f,i)=>[f,i]).filter(([f])=>!f.safe),f=(L.fences||[])[FN.sel],idx=fnIdx(),
  nm=i=>FNN[i]||("Modèle "+i);
  let h=`<h4>Clôtures</h4><div class="k">${fs.length} clôtures. Une clôture est une ligne de pièces (poteaux, grillages, murs, banderoles, tunnels…) déformées le long de la courbe. Cliquer un point pour le sélectionner, le glisser pour le déplacer, Suppr pour l'enlever.</div>
  <div class="row"><button data-a="fn_new">+ Nouvelle clôture</button>${FN.adding?`<button data-a="fn_end" class="on">Terminer</button>`:""}${f&&!FN.adding?`<button data-a="fn_add">+ Ajouter des points</button>`:""}${f?`<button data-a="fn_del" class="warn">Supprimer la clôture</button>`:""}</div>
  <div class="mats" style="max-height:150px;overflow:auto">${fs.map(([q,i])=>`<button data-a="fn_s${i}" class="${FN.sel===i?"on":""}">#${i} ${nm(q.i&&q.i[0])} · ${q.p?q.p.length:0} pts</button>`).join("")}</div>`;
  if(f){const cur=(f.i||[])[0];
    h+=`<h4>Clôture #${FN.sel}</h4><div class="k">Type (première pièce du motif)</div><select id="edfnt" data-fnsel="1" style="width:100%">${idx.map(i=>`<option value="${i}" ${i===cur?"selected":""}>${i} — ${nm(i)}</option>`).join("")}</select>
    <div class="k">Motif complet (indices séparés par des virgules, répété le long de la clôture)</div><input type="text" id="edfnp" value="${(f.i||[]).join(",")}" style="width:100%">
    <div>Hauteur <span class="v" id="edfhv">${(+f.h).toFixed(2)}</span></div><input type="range" id="edfh" data-fn="h" min="0.2" max="6" step="0.05" value="${f.h}">
    <div>Longueur des pièces <span class="v" id="edfwv">${(+f.w).toFixed(2)}</span></div><input type="range" id="edfw" data-fn="w" min="0.2" max="6" step="0.05" value="${f.w}">
    <div>Profondeur <span class="v" id="edfdv">${(+f.d).toFixed(2)}</span></div><input type="range" id="edfd" data-fn="d" min="0.2" max="6" step="0.05" value="${f.d}">`;}
  return h;}
function fnAct(a){
  if(a==="m_fnc"){setMode("fnc");return;}
  if(a==="fn_new")fnNew();else if(a==="fn_add"){FN.adding=true;FN.start=fnSnap();A.toast("Cliquez sur le sol pour ajouter des points à la fin (Maj+clic : insérer sur le tracé)",2600);render();}else if(a==="fn_end"){FN.adding=false;FN.start=null;render();}else if(a==="fn_del")fnDelete(true);
  else if(a.startsWith("fn_s")){FN.sel=+a.slice(4);FN.pt=-1;FN.adding=false;fnRefresh();render();}}
/* ---------- cameras : poser / deplacer / supprimer (L.cams = [type, x, y(jeu : vers le bas), z, champ, cible, roulis]) ----------
   type 1 = suit le joueur (l'orientation n'a pas de sens) ; type 2 = vue fixe : on tire depuis la camera vers le point vise */
const CM={sel:-1,drag:null,g:null,type:1,hgt:3,fov:80};
const camSnap=()=>JSON.stringify(A.L.cams||[]);
function camRec(before){const after=camSnap();if(before!==after){push({type:"cam",before,after});markDirty();}}
function camHide(){if(CM.g&&CM.g.parent)A.scene.remove(CM.g);}
function camRefresh(){
  if(!CM.g)CM.g=new TH.Group();if(!CM.g.parent)A.scene.add(CM.g);
  while(CM.g.children.length){const o=CM.g.children.pop();o.geometry.dispose();}
  const pts=[],cols=[],lp=[];
  (A.L.cams||[]).forEach((c,i)=>{const p=[c[1],-c[2],c[3]];pts.push(p);cols.push(i===CM.sel?[1,1,0.2]:c[0]===1?[0.3,0.9,1]:c[0]===2?[1,0.65,0.2]:[0.65,0.65,0.65]);
    const gy=A.height(p[0],p[2]);lp.push(p[0],gy,p[2],p[0],p[1],p[2]);
    if(c[0]!==1&&c[5]){const t=c[5],l=Math.hypot(t[0],t[1],t[2])||1,k=Math.min(l,14)/l;lp.push(p[0],p[1],p[2],p[0]+t[0]*k,p[1]-t[1]*k,p[2]+t[2]*k);}});
  if(lp.length){const lg=new TH.BufferGeometry();lg.setAttribute("position",new TH.Float32BufferAttribute(lp,3));const ln=new TH.LineSegments(lg,new TH.LineBasicMaterial({color:0xffd24a,depthTest:false,transparent:true,opacity:0.8}));ln.frustumCulled=false;ln.renderOrder=58;CM.g.add(ln);}
  if(pts.length)CM.g.add(mkPts(pts,cols,10));
}
function camPick(){const cam=A.camera,r=A.canvas.getBoundingClientRect(),mx=locked?r.left+r.width/2:mouse.x,my=locked?r.top+r.height/2:mouse.y;let best=-1,bd=16;
  (A.L.cams||[]).forEach((c,i)=>{const v=new TH.Vector3(c[1],-c[2],c[3]).project(cam);if(v.z>1)return;const q=Math.hypot((v.x+1)/2*r.width+r.left-mx,(1-v.y)/2*r.height+r.top-my);if(q<bd){bd=q;best=i;}});return best;}
function camDown(){const h=terrainHit(),hit=camPick(),before=camSnap();
  if(hit>=0){CM.sel=hit;const c=A.L.cams[hit];CM.drag={before,moved:false,above:-c[2]-A.height(c[1],c[3])};camRefresh();render();return;}
  if(!h)return;const L=A.L;L.cams=L.cams||[];const gy=A.height(h.x,h.z);
  L.cams.push([CM.type,+h.x.toFixed(2),+(-(gy+CM.hgt)).toFixed(2),+h.z.toFixed(2),CM.fov,CM.type===2?[0,0,1]:[0,0,0],[0,0,0]]);
  CM.sel=L.cams.length-1;CM.drag={before,moved:false,aim:CM.type===2,above:CM.hgt};camRefresh();render();}
function camMove(){const d=CM.drag,c=A.L.cams&&A.L.cams[CM.sel];if(!d||!c)return;const h=terrainHit();if(!h)return;
  if(d.aim){const t=[h.x-c[1],-(A.height(h.x,h.z)+1-(-c[2])),h.z-c[3]];if(Math.hypot(t[0],t[2])>1.5){c[5]=t.map(v=>+v.toFixed(2));d.moved=true;}}
  else{c[1]=+h.x.toFixed(2);c[3]=+h.z.toFixed(2);c[2]=+(-(A.height(h.x,h.z)+d.above)).toFixed(2);d.moved=true;}
  camRefresh();}
function camUp(){const d=CM.drag;CM.drag=null;if(!d)return;if(d.moved||d.aim){camRec(d.before);}render();}
function camDelete(){const i=CM.sel;if(i<0||!A.L.cams||!A.L.cams[i])return;const before=camSnap();A.L.cams.splice(i,1);CM.sel=-1;camRec(before);camRefresh();render();}
/* sons d'ambiance du niveau : L.ambiance = [{s:son, v:volume 0..1, f:frequence}] ; f = 0 : boucle continue, sinon secondes moyennes entre deux lectures */
function sndHtml(){const L=A.L,am=L.ambiance||[],names=(SB.snd&&SB.snd.ambList)||["ambiance1","ambiance2","ambiance3","ambiance4"];
  let h=`<h4>Sons d'ambiance</h4><div class="k">Joués pendant le niveau (le son du jeu doit être actif). Fréquence : 0 = en boucle continue ; sinon intervalle moyen en secondes entre deux lectures (tirage aléatoire ±50 %). Enregistré dans le niveau (level.json, champ « ambiance »).</div>`;
  am.forEach((e,i)=>{h+=`<div class="row" style="border-top:1px solid #fff2;padding-top:5px"><select data-sa="${i}:s" style="flex:1">${names.map(n=>`<option value="${n}"${e.s===n?" selected":""}>${n}</option>`).join("")}</select><button data-a="sa_del${i}" title="Supprimer">✕</button></div>
    <div class="k">Volume <span class="v" id="sav${i}">${Math.round((e.v==null?0.5:e.v)*100)} %</span></div><input type="range" min="0" max="1" step="0.05" value="${e.v==null?0.5:e.v}" data-sa="${i}:v" id="sav_r${i}">
    <div class="k">Fréquence (s, 0 = boucle) <input type="number" min="0" max="900" step="5" value="${e.f||0}" data-sa="${i}:f" style="width:70px;float:right"></div>
    ${e.x!=null?`<div class="k">Son 3D en x ${Math.round(e.x)} z ${Math.round(e.z)} — rayon (m) <input type="number" min="1" max="500" step="1" value="${e.r||10}" data-sa="${i}:r" style="width:60px;float:right"></div><div class="row"><button data-a="sa_pos${i}">Replacer sur l'objet sélectionné</button><button data-a="sa_glob${i}">Global</button></div>`:`<div class="row"><button data-a="sa_pos${i}" title="le son devient spatialisé : plus fort près de l'objet">Spatialiser sur l'objet sélectionné</button></div>`}`;});
  h+=`<div class="row"><button data-a="sa_add">+ Ajouter un son d'ambiance</button></div><div class="row"><button data-a="sa_add3" title="sélectionne d'abord un objet (onglet Objets) : le son est spatialisé en 3D à son emplacement">+ Son 3D sur l'objet sélectionné</button></div><div class="k">Les remontées mécaniques ont automatiquement un moteur (son 3D à la gare de départ).</div><div class="row"><button data-a="sa_play">▶ Réappliquer / écouter</button></div>`;return h;}
function sndChange(t,live){if(!t.dataset||!t.dataset.sa)return;const [i,k]=t.dataset.sa.split(":"),e=(A.L.ambiance||[])[+i];if(!e)return;
  if(k==="s")e.s=t.value;else if(k==="v"){e.v=+t.value;const sp=$("sav"+i);if(sp)sp.textContent=Math.round(e.v*100)+" %";}else if(k==="f")e.f=Math.max(0,+t.value||0);else if(k==="r")e.r=Math.max(1,+t.value||10);
  markDirty();if(!live&&SB.snd)SB.snd.ambSet(A.L.ambiance,true);}
function camHtml(){const cs=A.L.cams||[],c=cs[CM.sel],n1=cs.filter(q=>q[0]===1).length,n2=cs.filter(q=>q[0]===2).length;
  let h=`<h4>Caméras de piste</h4><div class="k">${cs.length} caméras (${n1} suivent le joueur, ${n2} vues fixes). Clic sur le sol : poser une caméra ; glisser un marqueur : la déplacer ; Suppr : la supprimer. En jeu, la touche C (dernière vue) choisit la caméra la plus proche. <b>Suit le joueur</b> : l'orientation n'a pas de sens (elle vise le pilote). <b>Vue fixe</b> : tirer depuis la caméra jusqu'au point à viser (utile devant un kicker) ; elle n'est choisie que si le pilote est à moins de 80 m.</div>
  <div class="mats"><button data-a="cm_t1" class="${CM.type===1?"on":""}">Suit le joueur</button><button data-a="cm_t2" class="${CM.type===2?"on":""}">Vue fixe</button></div>
  <div>Hauteur au-dessus du sol <span class="v" id="edchv">${CM.hgt} m</span></div><input type="range" id="edch" min="1" max="40" step="0.5" value="${CM.hgt}">
  <div>Champ de vision (horizontal) <span class="v" id="edcfv">${CM.fov}°</span></div><input type="range" id="edcf" min="30" max="100" step="1" value="${CM.fov}">`;
  if(c)h+=`<div class="k">Caméra ${CM.sel+1} sélectionnée (type ${c[0]}) — appliquer la hauteur et le champ ci-dessus : <button data-a="cm_apply">Appliquer</button> <button data-a="cm_del" class="warn">Supprimer</button></div>`;
  return h;}
function camApply(){const c=A.L.cams&&A.L.cams[CM.sel];if(!c)return;const before=camSnap();c[4]=CM.fov;c[2]=+(-(A.height(c[1],c[3])+CM.hgt)).toFixed(2);camRec(before);camRefresh();render();}

/* ---------- formes : half-pipe, quarter-pipe, kicker (sculptent le relief ; les murs de tricks sont dans L.shapes) ---------- */
const SH={tool:"pipe",w:14,h:5,r:5,side:1,drag:null,sel:-1,g:null,pv:null};
const shSnap=()=>JSON.stringify(A.L.shapes||[]);
function shHide(){if(SH.g&&SH.g.parent)A.scene.remove(SH.g);if(SH.pv&&SH.pv.parent)A.scene.remove(SH.pv);A.shapeVis(false);}
function shMk(a,b){const s={t:SH.tool,a:[+a[0].toFixed(1),+a[1].toFixed(1)],b:[+b[0].toFixed(1),+b[1].toFixed(1)],w:SH.w,h:SH.h,r:SH.tool==="kicker"?0:Math.min(SH.r,Math.max(SH.h,0.5)*4),side:SH.side};
  s.y0=A.height(a[0],a[1]);s.y1=A.height(b[0],b[1]);if(s.t==="kicker"){s.y0=s.y1=0;}return s;}
/* emprise de la forme (polygone au sol) pour l'apercu et pour la sculpture */
function shExtent(s){const f=SH_.frame(s),C=A.ter.C,m=Math.max(1.5*C,3),qt=SH_.qTop(SH_.R_(s),s.h);
  if(s.t==="pipe")return {u0:-(s.w/2+qt+4),u1:s.w/2+qt+4,m};
  if(s.t==="quarter"){const sg=s.side||1,a=-s.w,b=qt+4;return sg>0?{u0:a,u1:b,m}:{u0:-b,u1:-a,m};}
  return {u0:-s.w/2,u1:s.w/2,m};}
const SH_=window.SB.shape;
function shPreview(s){
  if(!SH.pv){SH.pv=new TH.Group();}if(!SH.pv.parent)A.scene.add(SH.pv);
  while(SH.pv.children.length){const o=SH.pv.children.pop();o.geometry.dispose();}
  const f=SH_.frame(s),e=shExtent(s),n=Math.max(2,Math.ceil(f.len/2)),lp=[],P=(t,u)=>{const x=s.a[0]+f.tx*t+f.nx*u,z=s.a[1]+f.tz*t+f.nz*u;return [x,A.height(x,z)+0.6,z];};
  const loop=[];for(let k=0;k<=n;k++)loop.push(P(f.len*k/n,e.u0));for(let k=n;k>=0;k--)loop.push(P(f.len*k/n,e.u1));loop.push(loop[0]);
  for(let i=0;i+1<loop.length;i++)lp.push(...loop[i],...loop[i+1]);
  for(let k=0;k<=n;k++){const t=f.len*k/n;lp.push(...P(t,0),...P(Math.min(f.len,t+f.len/n),0));}
  const lg=new TH.BufferGeometry();lg.setAttribute("position",new TH.Float32BufferAttribute(lp,3));
  const ln=new TH.LineSegments(lg,new TH.LineBasicMaterial({color:s.t==="kicker"?0xffa94d:0x4db8ff,depthTest:false,transparent:true,opacity:0.95}));ln.frustumCulled=false;ln.renderOrder=58;SH.pv.add(ln);
  if(s.t!=="kicker"){const wp=SH_.walls(Object.assign({},s,{y0:s.y0,y1:s.y1}));const w=[];for(const side of wp)for(const q of side)w.push([q[0],q[4]+0.5,q[1]]);if(w.length)SH.pv.add(mkPts(w,w.map(()=>[0.3,0.65,1]),7));}}
function shDown(){const h=terrainHit();if(!h)return;if(!A.ter.init())return;SH.drag={a:[h.x,h.z],b:[h.x,h.z]};}
function shMove(){const d=SH.drag;if(!d)return;const h=terrainHit();if(!h)return;d.b=[h.x,h.z];if(Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1])>2)shPreview(shMk(d.a,d.b));}
function shUp(){const d=SH.drag;SH.drag=null;if(SH.pv&&SH.pv.parent)SH.pv.parent.remove(SH.pv);if(!d)return;
  const len=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]),C=A.ter.C;if(len<Math.max(8,3*C)){A.toast("Trop court : tirer sur au moins "+Math.max(8,3*C)+" m",1600);return;}
  shApply(shMk(d.a,d.b));}
/* sculpte le relief autour de l'axe a->b puis enregistre la forme (annulation : un seul Ctrl+Z) */
function shApply(s){
  const T=A.ter;if(!T.init())return;const hm=T.hm,W=T.W,H=T.H,C=T.C,f=SH_.frame(s),e=shExtent(s),m=e.m,L=A.L,before=shSnap(),bf=new Map();
  const ext=Math.max(Math.abs(e.u0),Math.abs(e.u1))+m,x0=Math.min(s.a[0],s.b[0])-ext-m,x1=Math.max(s.a[0],s.b[0])+ext+m,z0=Math.min(s.a[1],s.b[1])-ext-m,z1=Math.max(s.a[1],s.b[1])+ext+m;
  const c0=Math.max(0,Math.floor(x0/C)),c1=Math.min(W-1,Math.ceil(x1/C)),r0=Math.max(0,Math.floor(z0/C)),r1=Math.min(H-1,Math.ceil(z1/C)),sm=SH_.sm;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const px=c*C-s.a[0],pz=r*C-s.a[1],t=px*f.tx+pz*f.tz,u=px*f.nx+pz*f.nz;
    const wl=u<e.u0?sm(1-(e.u0-u)/m):u>e.u1?sm(1-(u-e.u1)/m):1;
    const em=s.t==="kicker"?C:m*2,wt=t<0?sm(1-(-t)/em):t>f.len?sm(1-(t-f.len)/em):1,w=wl*wt;if(w<=0)continue;
    const i=r*W+c,o=hm[i];let nv;
    if(s.t==="kicker"){const k=Math.max(0,Math.min(1,t/f.len));nv=o+s.h*Math.pow(k,1.8)*w;}
    else{const tg=SH_.base(s,Math.max(0,Math.min(f.len,t)))+SH_.lat(s,u);nv=o+(tg-o)*w;}
    if(Math.abs(nv-o)<1e-4)continue;if(!bf.has(i))bf.set(i,o);T.write(i,nv);}
  if(!bf.size){A.toast("Rien à sculpter ici",1400);return;}
  const n=bf.size,idx=new Int32Array(n),b=new Float32Array(n),a=new Float32Array(n);let k=0;bf.forEach((v,i)=>{idx[k]=i;b[k]=v;a[k]=hm[i];k++;});
  (L.shapes=L.shapes||[]).push(s);T.refresh(c0*C,z0,c1*C,r0*C+(r1-r0)*C);reseat(c0*C,r0*C,c1*C,r1*C);
  push({type:"shp",idx,before:b,after:a,s0:before,s1:shSnap()});markDirty();SH.sel=L.shapes.length-1;A.shapesRebuild();render();
  A.toast((s.t==="pipe"?"Half-pipe":s.t==="quarter"?"Quarter-pipe":"Kicker")+" posé ("+n+" cases modifiées)",1800);}
function shDelete(){const L=A.L,i=SH.sel;if(i<0||!L.shapes||!L.shapes[i])return;const before=shSnap();L.shapes.splice(i,1);SH.sel=-1;push({type:"shp",idx:new Int32Array(0),before:new Float32Array(0),after:new Float32Array(0),s0:before,s1:shSnap()});markDirty();A.shapesRebuild();render();A.toast("Murs supprimés (le relief reste : Ctrl+Z pour tout annuler)",2200);}
function shHtml(){const L=A.L,ss=L.shapes||[],C=A.ter.C,nm={pipe:"Half-pipe",quarter:"Quarter-pipe",kicker:"Kicker"},p=SH.tool;
  let h=`<h4>Formes</h4><div class="k">Glisser sur le sol de <b>A vers B</b> : B donne l'axe (pour un kicker : le sens de la descente). La forme sculpte le relief (résolution ${C} m : visez des dimensions d'au moins ${3*C} m) ; les murs invisibles de tricks apparaissent en <b style="color:#4da6ff">bleu</b> (touche B en jeu). Un seul Ctrl+Z défait forme + relief.</div>
  <div class="mats"><button data-a="sh_pipe" class="${p==="pipe"?"on":""}">Half-pipe</button><button data-a="sh_quarter" class="${p==="quarter"?"on":""}">Quarter-pipe</button><button data-a="sh_kicker" class="${p==="kicker"?"on":""}">Kicker</button></div>
  <div>${p==="kicker"?"Largeur":p==="quarter"?"Largeur du fond":"Largeur du fond"} <span class="v" id="edswv">${SH.w} m</span></div><input type="range" id="edsw" data-sh="w" min="3" max="${p==="kicker"?30:60}" step="1" value="${SH.w}">
  <div>Hauteur <span class="v" id="edshv">${SH.h} m</span></div><input type="range" id="edsh" data-sh="h" min="1" max="15" step="0.5" value="${SH.h}">`;
  if(p!=="kicker")h+=`<div>Rayon de la courbe <span class="v" id="edsrv">${SH.r} m</span></div><input type="range" id="edsr" data-sh="r" min="2" max="20" step="0.5" value="${SH.r}">`;
  if(p==="quarter")h+=`<div class="mats"><button data-a="sh_sl" class="${SH.side<0?"on":""}">Mur à gauche de A→B</button><button data-a="sh_sr" class="${SH.side>0?"on":""}">Mur à droite de A→B</button></div>`;
  if(ss.length)h+=`<div class="mats">${ss.map((s,i)=>`<button data-a="shs_${i}" class="${SH.sel===i?"on":""}">${nm[s.t]} ${i+1} — ${Math.round(Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]))} m</button>`).join("")}</div>`;
  if(SH.sel>=0&&ss[SH.sel])h+=`<div class="row"><button data-a="sh_del" class="warn">Supprimer les murs de la forme ${SH.sel+1}</button></div>`;
  return h;}
let shiftDown=false;
addEventListener("keydown",ev=>{if(ev.key==="Shift")shiftDown=true;},true);addEventListener("keyup",ev=>{if(ev.key==="Shift")shiftDown=false;},true);
/* carte de piste : image a 2 m/pixel (8 bits, canal R), posee en surcouche legere */
function ensurePiste(){const L=A.L,T=A.ter;if(L.pisteMap&&L._autoPiste){L._autoPiste=false;}if(L.pisteMap){if(!L.pisteMap0)L.pisteMap0=L.pisteMap.d.slice();return true;}
  const w=Math.ceil(T.W*T.C/2),h=Math.ceil(T.H*T.C/2),d=new Uint8Array(w*h*4);for(let i=3;i<d.length;i+=4)d[i]=255;
  const pm={w,h,d,v:new Uint32Array(d.buffer)};L.pisteMap0=d.slice();const need=A.mat.piste(pm);if(need){rebuildNow();}return true;}
function genPiste(){if(!ensurePiste())return;const L=A.L,T=A.ter,pm=L.pisteMap,sx=T.W*T.C/pm.w,sz=T.H*T.C/pm.h,Wd=TR.width/2,R=Wd*1.25;const d=pm.d;
  for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=0;}
  const P=L.path||[];const dense=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5));for(let k=0;k<n;k++)dense.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}if(P.length)dense.push(P[P.length-1]);
  for(const p of dense){const c0=Math.max(0,Math.floor((p[0]-R)/sx)),c1=Math.min(pm.w-1,Math.ceil((p[0]+R)/sx)),r0=Math.max(0,Math.floor((p[1]-R)/sz)),r1=Math.min(pm.h-1,Math.ceil((p[1]+R)/sz));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const dd=Math.hypot((c+0.5)*sx-p[0],(r+0.5)*sz-p[1]);if(dd>=R)continue;const t=dd/R,w=t<0.6?1:Math.pow(1-(t-0.6)/0.4,2)*(3-2*(1-(t-0.6)/0.4)),v=Math.round(255*w),j=(r*pm.w+c)*4;if(v>d[j])d[j]=d[j+1]=d[j+2]=v;}}
  A.mat.pisteTouch();markDirty();}
function clrPiste(){const pm=A.L.pisteMap;if(!pm)return;for(let i=0;i<pm.d.length;i+=4)pm.d[i]=pm.d[i+1]=pm.d[i+2]=0;A.mat.pisteTouch();markDirty();}
function rebuildNow(){if(A.ter.dirty){A.ter.finalize();A.ter.dirty=false;}A.loadLevel(A.L.id);A.obj.setGenVisible(mode==="dens"&&DN.decor);trkDirty=false;if(mode==="trk")trkRefresh();}
function paintPiste(dt,erase){
  const h=terrainHit();if(!h||!stroke)return;const pm=A.L.pisteMap,T=A.ter,sx=T.W*T.C/pm.w,sz=T.H*T.C/pm.h,R=TB.size,rate=TB.mforce*0.6;
  const c0=Math.max(0,Math.floor((h.x-R)/sx)),c1=Math.min(pm.w-1,Math.ceil((h.x+R)/sx)),r0=Math.max(0,Math.floor((h.z-R)/sz)),r1=Math.min(pm.h-1,Math.ceil((h.z+R)/sz)),rec=stroke.m.piste;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const a=Math.min(1,rate*dt*BRW((c+0.5)*sx-h.x,(r+0.5)*sz-h.z,R));if(a<=0)continue;const i=r*pm.w+c,j=i*4,b=pm.d[j],t=erase?0:255,df=(t-b)*a;if(Math.abs(df)<0.5)continue;
    if(!rec.has(i))rec.set(i,pm.v[i]);pm.d[j]=pm.d[j+1]=pm.d[j+2]=Math.max(0,Math.min(255,Math.round(b+df)));}
  A.mat.pisteTouch();}

/* ---------- decor : cartes de densite ---------- */
const DCOL={Sapins:0x3ddc84,Buissons:0xd6e84a,Rochers:0xc9a27a};const dcol=i=>{const l=A.L.pop&&A.L.pop.layers[i];return (l&&DCOL[l.name])||[0xff6ec7,0x6ea8ff,0xffa94d,0x9d8cff][i%4];};
function dlayer(){const P=A.L.pop;return P&&P.layers[Math.min(DN.layer,P.layers.length-1)];}
function dprep(l){if(!l.data0)l.data0=l.data.slice();if(!l.hd){l.hd=new Uint8Array(l.mw*l.mh*4);for(let i=0;i<l.data.length;i++){l.hd[i*4]=l.hd[i*4+1]=l.hd[i*4+2]=l.data[i];l.hd[i*4+3]=255;}}}
function heatShow(){const l=dlayer();if(!l){A.mat.heatK(0);return;}dprep(l);A.mat.heat({w:l.mw,h:l.mh,d:l.hd},dcol(DN.layer),DN.map?1:0);}
function genShow(full){const t0=performance.now();A.obj.regen();DN.gap=Math.max(0.1,3*(performance.now()-t0)/1000);if(full||!DN.decor)A.obj.setGenVisible(DN.decor);}
function convPop(){const L=A.L;if(L.pop)return;L.pop=SB.pop.autoMaps(L,window.__sb.popEnv(L));L.popConv=true;for(const l of L.pop.layers)dprep(l);popDirty=true;markDirty();}
let dtimer=0;
function paintDens(dt){const h=terrainHit(),l=dlayer();if(!h||!stroke||!l)return;dprep(l);const T=A.ter,sx=T.W*T.C/(l.mw-1),sz=T.H*T.C/(l.mh-1),R=TB.size,rate=TB.mforce*1.2,gw=l.mw,gh=l.mh;
  const c0=Math.max(0,Math.floor((h.x-R)/sx)),c1=Math.min(gw-1,Math.ceil((h.x+R)/sx)),r0=Math.max(0,Math.floor((h.z-R)/sz)),r1=Math.min(gh-1,Math.ceil((h.z+R)/sz)),S=stroke.d,tgt=DN.tool==="paint"?Math.round(DN.val*2.55):0,tmp=[],smooth=DN.tool==="smooth";
  if(smooth)for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){let a=0,n=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=Math.max(0,Math.min(gh-1,r+dr)),cc=Math.max(0,Math.min(gw-1,c+dc)),wt=dr||dc?1:2;a+=l.data[rr*gw+cc]*wt;n+=wt;}tmp.push(a/n);}
  let k=0;for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++,k++){const a=Math.min(1,rate*dt*BRW(c*sx-h.x,r*sz-h.z,R));if(a<=0)continue;const i=r*gw+c,b=l.data[i],t=smooth?tmp[k]:tgt;let df=(t-b)*a;
    if(a>0.01&&Math.abs(df)<1)df=Math.sign(t-b)*Math.min(Math.abs(t-b),1);   // pas minimal : la densite atteint bien la valeur visee
    if(Math.abs(df)<0.5)continue;const nv=Math.max(0,Math.min(255,Math.round(b+df)));if(nv===b)continue;if(!S.has(i))S.set(i,b);l.data[i]=nv;l.hd[i*4]=l.hd[i*4+1]=l.hd[i*4+2]=nv;}
  A.mat.heatTouch();stroke.t+=dt;if(stroke.t>(DN.gap||0.15)){stroke.t=0;genShow();}}
function endStrokeDens(S){const l=dlayer();if(!l||!S.d.size){return;}const n=S.d.size,idx=new Int32Array(n),bf=new Uint8Array(n),af=new Uint8Array(n);let q=0;S.d.forEach((v,i)=>{idx[q]=i;bf[q]=v;af[q]=l.data[i];q++;});
  push({type:"dens",layer:DN.layer,idx,before:bf,after:af});popDirty=true;genShow();render();}
function densDiff(){const P=A.L.pop;if(!P)return null;const out=[];let any=!!A.L.popConv;P.layers.forEach((l,li)=>{if(!l.data0)return;const idx=[],val=[];for(let i=0;i<l.data.length;i++)if(l.data[i]!==l.data0[i]){idx.push(i);val.push(l.data[i]);}if(idx.length){any=true;out.push({li,i:b64(new Int32Array(idx)),v:b64(new Uint8Array(val))});}});
  return any?{conv:!!A.L.popConv,layers:out}:null;}
function applyDens(d){if(!d)return;if(d.conv&&!A.L.pop)convPop();const P=A.L.pop;if(!P)return;for(const q of d.layers){const l=P.layers[q.li];if(!l)continue;dprep(l);const ix=new Int32Array(unb64(q.i)),vl=new Uint8Array(unb64(q.v));for(let j=0;j<ix.length;j++){l.data[ix[j]]=vl[j];l.hd[ix[j]*4]=l.hd[ix[j]*4+1]=l.hd[ix[j]*4+2]=vl[j];}}popDirty=true;}

/* ---------- relief : pinceau rond, bords estompes ---------- */
const RATE=f=>0.55*Math.pow(f,1.6);   // force non lineaire : au maximum (20) ~ 66 m/s au centre contre ~3 m/s a 3
const FALL=t=>{const s=Math.max(0,1-t);return s*s*(3-2*s);};   // 1 au centre, 0 au bord (lissage de type smoothstep)
/* pinceaux : TB.br = 0 (rond estompe) ou index dans SB.brushes (masques 64x64 du jeu d'origine) ; BRW = poids (0..1) a (dx,dz) metres du centre, rayon R */
let BRM=null;function brMask(){const B=SB.brushes;if(!B||!TB.br||!B[TB.br-1])return null;const b=B[TB.br-1];if(!b._m){const t=atob(b.d),u=new Uint8Array(t.length);for(let i=0;i<u.length;i++)u[i]=t.charCodeAt(i);b._m=u;}return b._m;}
function BRW(dx,dz,R){const m=brMask();if(!m){const d=Math.hypot(dx,dz);return d>=R?0:FALL(d/R);}
  const fx=(dx/R+1)*0.5*63,fz=(dz/R+1)*0.5*63;if(fx<0||fz<0||fx>=63||fz>=63)return 0;const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*64+i;
  return ((m[k]*(1-tx)+m[k+1]*tx)*(1-tz)+(m[k+64]*(1-tx)+m[k+65]*tx)*tz)/255;}
function brushHtml(){const B=SB.brushes||[];if(!B.length)return "";const th=i=>{const b=B[i-1],t=atob(b.d);return "";};
  return `<div class="k">Pinceau</div><div class="row" style="flex-wrap:wrap;gap:4px"><button data-a="br_0" class="${!TB.br?"on":""}" title="Rond estompé">●</button>${B.map((b,i)=>`<button data-a="br_${i+1}" class="${TB.br===i+1?"on":""}" title="${b.n}" style="padding:0;width:34px;height:34px"><canvas width="32" height="32" data-br="${i+1}" style="width:30px;height:30px"></canvas></button>`).join("")}</div>`;}
function brushDraw(){if(!panel)return;panel.querySelectorAll("canvas[data-br]").forEach(cv=>{const b=(SB.brushes||[])[+cv.dataset.br-1];if(!b)return;const t=atob(b.d),cx=cv.getContext("2d"),im=cx.createImageData(32,32);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const v=t.charCodeAt((y*2)*64+x*2);const o=(y*32+x)*4;im.data[o]=im.data[o+1]=im.data[o+2]=255;im.data[o+3]=v;}cx.putImageData(im,0,0);});}
const TCOL={up:0x4dff88,dn:0xff7a4d,sm:0x4db8ff,fl:0xffd24d};
function mkOverlay(){ // calque pose sur le sol : disque a bord estompe + cercle ; reutilisable par le pinceau de materiau
  const seg=48,rings=16,nv=1+rings*seg,al=new Float32Array(nv),P=new Float32Array(nv*3),idx=[];
  al[0]=1;for(let r=1;r<=rings;r++)for(let k=0;k<seg;k++)al[1+(r-1)*seg+k]=FALL(r/rings);
  for(let k=0;k<seg;k++)idx.push(0,1+k,1+(k+1)%seg);
  for(let r=1;r<rings;r++)for(let k=0;k<seg;k++){const a=1+(r-1)*seg+k,b=1+(r-1)*seg+(k+1)%seg,c=a+seg,d=b+seg;idx.push(a,c,b,b,c,d);}
  const g=new TH.BufferGeometry();g.setAttribute("position",new TH.BufferAttribute(P,3));g.setAttribute("aA",new TH.BufferAttribute(al,1));g.setIndex(idx);
  const mat=new TH.ShaderMaterial({transparent:true,depthWrite:false,side:TH.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uC:{value:new TH.Color(0x4dff88)},uK:{value:0.5}},
    vertexShader:"attribute float aA;varying float vA;void main(){vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform vec3 uC;uniform float uK;varying float vA;void main(){gl_FragColor=vec4(uC,vA*uK);}"});
  const m=new TH.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=40;
  const N=128,LP=new Float32Array(N*3),lg=new TH.BufferGeometry();lg.setAttribute("position",new TH.BufferAttribute(LP,3));
  const l=new TH.LineLoop(lg,new TH.LineBasicMaterial({color:0x4dff88,transparent:true,opacity:0.95}));l.frustumCulled=false;l.renderOrder=41;
  return {g:m,l,P,LP,seg,rings,N};}
function setOverlay(x,z,R,color){
  if(!ov)ov=mkOverlay();if(!ov.g.parent){A.scene.add(ov.g);A.scene.add(ov.l);}
  const {P,LP,seg,rings,N}=ov;let y=A.height(x,z)+0.35;P[0]=x;P[1]=y;P[2]=z;
  for(let r=1;r<=rings;r++){const rad=R*r/rings;for(let k=0;k<seg;k++){const a=k/seg*6.2832,px=x+Math.cos(a)*rad,pz=z+Math.sin(a)*rad,i=(1+(r-1)*seg+k)*3;P[i]=px;P[i+1]=A.height(px,pz)+0.35;P[i+2]=pz;}}
  for(let k=0;k<N;k++){const a=k/N*6.2832,px=x+Math.cos(a)*R,pz=z+Math.sin(a)*R;LP[k*3]=px;LP[k*3+1]=A.height(px,pz)+0.45;LP[k*3+2]=pz;}
  ov.g.geometry.attributes.position.needsUpdate=true;ov.l.geometry.attributes.position.needsUpdate=true;ov.g.material.uniforms.uC.value.setHex(color);ov.l.material.color.setHex(color);ov.g.visible=ov.l.visible=true;}
function hideOverlay(){if(ov)ov.g.visible=ov.l.visible=false;}
function startStroke(){if(mode==="dens"){if(!dlayer())return;stroke={dens:true,d:new Map(),t:0};return;}if(mode==="mat"){if(!GD)return;stroke={mat:true,m:{splat:new Map(),mask:new Map(),pw:new Map(),urban:new Map(),piste:new Map()}};return;}if(!A.ter.init())return;stroke={before:new Map(),x0:1e9,z0:1e9,x1:-1e9,z1:-1e9};}
function terLast(){const h=terrainHit();if(h&&A.ter&&A.ter.hm){const T=A.ter,c=Math.max(0,Math.min(T.W-1,Math.round(h.x/T.C))),r=Math.max(0,Math.min(T.H-1,Math.round(h.z/T.C)));TB.last=T.hm[r*T.W+c];}}
function paint(dt){
  const h=terrainHit();if(!h||!stroke)return;const T=A.ter,hm=T.hm,W=T.W,H=T.H,C=T.C,R=TB.size;
  const c0=Math.max(0,Math.floor((h.x-R)/C)),c1=Math.min(W-1,Math.ceil((h.x+R)/C)),r0=Math.max(0,Math.floor((h.z-R)/C)),r1=Math.min(H-1,Math.ceil((h.z+R)/C));
  const tmp=[];let smooth=TB.tool==="sm";
  if(smooth){for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){let a=0,n=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=Math.max(0,Math.min(H-1,r+dr)),cc=Math.max(0,Math.min(W-1,c+dc));a+=hm[rr*W+cc]*(dr||dc?1:2);n+=dr||dc?1:2;}tmp.push(a/n);}}
  let k=0;const dir=TB.tool==="dn"?-1:1,nc=c1-c0+1;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++,k++){const w=BRW(c*C-h.x,r*C-h.z,R);if(w<=0)continue;const i=r*W+c;
    const nv=smooth?hm[i]+(tmp[k]-hm[i])*Math.min(1,TB.force*0.8*dt*w):TB.tool==="fl"?(hm[i]+(TB.cut-hm[i])*Math.min(1,TB.force*0.8*dt*w)):hm[i]+dir*RATE(TB.force)*dt*w;
    if(nv===hm[i])continue;if(!stroke.before.has(i))stroke.before.set(i,hm[i]);T.write(i,nv);}
  const x0=c0*C,x1=c1*C,z0=r0*C,z1=r1*C;stroke.x0=Math.min(stroke.x0,x0);stroke.x1=Math.max(stroke.x1,x1);stroke.z0=Math.min(stroke.z0,z0);stroke.z1=Math.max(stroke.z1,z1);
  T.refresh(x0,z0,x1,z1);}
function endStroke(){const S=stroke;stroke=null;if(S&&S.mat){endStrokeMat(S);return;}if(S&&S.dens){endStrokeDens(S);return;}if(!S||!S.before.size)return;const T=A.ter,n=S.before.size,idx=new Int32Array(n),bf=new Float32Array(n),af=new Float32Array(n);let k=0;
  S.before.forEach((v,i)=>{idx[k]=i;bf[k]=v;af[k]=T.hm[i];k++;});push({type:"ter",idx,before:bf,after:af});reseat(S.x0,S.z0,S.x1,S.z1);render();}
function setMode(m){if(mode===m)return;if(stroke)endStroke();if(mode==="trk"){trkHide();TR.drag=null;if(trkDirty)rebuildNow();A.mat.pisteK(1);}if(mode==="mat")A.mat.heatK(0);if(mode==="lft"){lfHide();LF.drag=null;LF.pend=null;}if(mode==="shp"){shHide();SH.drag=null;}if(mode==="cam"){camHide();CM.drag=null;}if(mode==="fnc"){fnHide();FN.drag=null;FN.adding=false;}if(mode==="dens"){A.mat.heatK(0);A.obj.setGenVisible(false);}mode=m;if(m==="shp"){SH.sel=-1;select(null);A.shapeVis(true);}if(m==="cam"){CM.sel=-1;camRefresh();select(null);}if(m==="fnc"){FN.sel=-1;FN.pt=-1;FN.adding=false;fnRefresh();select(null);}if(m==="lft"){LF.sel=null;LF.pend=null;lfRefresh();select(null);}if(m==="dens"){select(null);if(A.L.pop){genShow(true);heatShow();}}if(m==="trk"){trkRefresh();A.mat.pisteK(1.8);select(null);}if(m==="ter"||m==="mat"){grab=null;bar("");select(null);}if(m!=="ter"&&m!=="mat")hideOverlay();render();
  if(m==="mat")matInit().then(ok=>{if(!ok&&mode==="mat")setMode("obj");else{if(ok&&mode==="mat")A.mat.heatPw(showPw);render();}});}

/* ---------- actions du panneau ---------- */
function act(a,t,ev){
  if(a==='m_fnc'||a.startsWith('fn_')){fnAct(a);return;}
  if(a==="cprev"||a==="cnext"){const n=A.obj.models().sort(),i=Math.max(0,n.indexOf(E.cat||"Tree"))+(a==="cnext"?1:-1);E.cat=n[(i+n.length)%n.length];if($("edcat"))$("edcat").value=E.cat;prevCls=null;swapGrab();E.pvCat=true;return;}
  if(a.startsWith("br_")){TB.br=+a.slice(3);render();}else if(a==="m_snd")setMode("snd");else if(a==="sa_add3"){if(!sel){A.toast("Sélectionne d'abord un objet",1800);}else{(A.L.ambiance=A.L.ambiance||[]).push({s:"moteur",v:0.6,f:0,x:sel[1],z:sel[3],r:12});markDirty();if(SB.snd)SB.snd.ambSet(A.L.ambiance,true);render();}}else if(a.startsWith("sa_pos")){const e=(A.L.ambiance||[])[+a.slice(6)];if(e&&sel){e.x=sel[1];e.z=sel[3];delete e.y;e.r=e.r||12;markDirty();if(SB.snd)SB.snd.ambSet(A.L.ambiance,true);render();}else A.toast("Sélectionne d'abord un objet",1800);}else if(a.startsWith("sa_glob")){const e=(A.L.ambiance||[])[+a.slice(7)];if(e){delete e.x;delete e.z;delete e.y;markDirty();if(SB.snd)SB.snd.ambSet(A.L.ambiance,true);render();}}
  else if(a==="sa_add"){(A.L.ambiance=A.L.ambiance||[]).push({s:"ambiance1",v:0.5,f:0});markDirty();if(SB.snd)SB.snd.ambSet(A.L.ambiance,true);render();}else if(a.startsWith("sa_del")){(A.L.ambiance||[]).splice(+a.slice(6),1);markDirty();if(SB.snd)SB.snd.ambSet(A.L.ambiance,true);render();}else if(a==="sa_play"){if(SB.snd)SB.snd.ambSet(A.L.ambiance,true);}else if(a==="m_obj")setMode("obj");else if(a==="m_ter")setMode("ter");else if(a==="m_mat")setMode("mat");else if(a==="m_trk")setMode("trk");else if(a.startsWith("mt_")){TB.mat=a.slice(3);if(a==="mt_piste"||a==="mt_piste0")ensurePiste();render();}
  else if(a==="m_shp")setMode("shp");else if(a==="m_cam")setMode("cam");else if(a==="cm_t1"){CM.type=1;render();}else if(a==="cm_t2"){CM.type=2;render();}else if(a==="cm_del")camDelete();else if(a==="cm_apply")camApply();
  else if(a==="sh_pipe"||a==="sh_quarter"||a==="sh_kicker"){SH.tool=a.slice(3);render();}else if(a==="sh_sl"){SH.side=-1;render();}else if(a==="sh_sr"){SH.side=1;render();}else if(a==="sh_del")shDelete();else if(a.startsWith("shs_")){SH.sel=+a.slice(4);render();}
  else if(a==="m_lft")setMode("lft");else if(a==="lf_del")lfDelete();else if(a==="lfk_chair"||a==="lfk_gondola"){LF.kind=a==="lfk_gondola"?"gondola":"chair";render();}else if(a.startsWith("lf_")&&a!=="lf_del"){LF.sel={i:+a.slice(3),k:"b"};LF.pend=null;lfRefresh();render();}
  else if(a==="m_dens")setMode("dens");else if(a==="d_conv"){convPop();genShow(true);heatShow();render();}else if(a.startsWith("dl_")){DN.layer=+a.slice(3);heatShow();render();}else if(a.startsWith("dt_")){DN.tool=a.slice(3);render();}
  else if(a.startsWith("kd_")){const k=a.slice(3);if(k==="auto")delete A.L.kind;else A.L.kind=k;markDirty();if(window.__sb&&__sb.modeUi)__sb.modeUi(A.L.id);A.toast(k==="auto"?"Type : automatique":"Type de niveau : "+(k==="descent"?"descente":k==="pipe"?"half-pipe":"big air")+" (pris en compte en quittant l'éditeur)",2200);render();}
  else if(a.startsWith("k_")){const k=a.slice(2);if(k==="gen"){genPiste();A.toast("Piste régénérée",1200);}else if(k==="clr"){clrPiste();}else if(k==="yauto"){setYaw(null,true);}else{TR.tool=k;TR.sel=null;trkRefresh();render();}}else if(a==="t_up"||a==="t_dn"||a==="t_sm"||a==="t_fl"){TB.tool=a.slice(2);if(TB.tool==="fl"&&TB.cut==null)TB.cut=TB.last==null?0:TB.last;render();}else if(a==="fl_pick"){if(TB.last!=null){TB.cut=TB.last;render();}}
  else if(a==="grab")startGrab(sel);else if(a==="dup")dupObj();else if(a==="del")doDelete(sel);
  else if(a==="rxm"&&sel)tiltObj(sel,0,-Math.PI/12);else if(a==="rxp"&&sel)tiltObj(sel,0,Math.PI/12);else if(a==="rzm"&&sel)tiltObj(sel,1,-Math.PI/12);else if(a==="rzp"&&sel)tiltObj(sel,1,Math.PI/12);else if(a==="rflat"&&sel)flatObj(sel);
  else if(a==="rotp"&&sel)rotate(sel,Math.PI/12);else if(a==="rotm"&&sel)rotate(sel,-Math.PI/12);
  else if(a==="up"&&sel)lift(sel,STEP(ev));else if(a==="dn"&&sel)lift(sel,-STEP(ev));else if(a==="alt0"&&sel)lift(sel,0,true);
  else if(a==="sp"&&sel)scale(sel,1.1);else if(a==="sm"&&sel)scale(sel,1/1.1);
  else if(a==="add")newObject(!!(ev&&ev.shiftKey));else if(a==="export")doExport();else if(a==="nw_open"){E.dlg=E.dlg==="new"?null:"new";render();}else if(a==="sz_open"){E.dlg=E.dlg==="size"?null:"size";render();}else if(a==="dlg_x"){E.dlg=null;render();}else if(a==="nw_ok")newLevelOk();else if(a==="sz_ok")sizeOk();
  else if(a==="import")$("edfile").click();else if(a==="restore")restore();else if(a==="savelocal"){saveDraft();exported=true;A.toast("Niveau sauvegardé dans le navigateur ("+A.L.objects.length+" objets)",1800);render();}else if(a==="servrev"){if(!confirm("Revenir à la version serveur de ce niveau ? Le brouillon enregistré dans le navigateur et les modifications en cours seront perdus."))return;try{localStorage.removeItem(dkey());}catch(e){}dirty=false;exported=true;draftInfo=null;location.reload();}else if(a==="dropdraft"){try{localStorage.removeItem(dkey());}catch(e){}draftInfo=null;render();}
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
  if(mode==="fnc"&&(e.code==="Delete"||e.code==="Backspace")){if(!e.repeat)fnDelete(false);return true;}
  if(mode==="trk"&&(e.code==="Delete"||e.code==="Backspace")){if(!e.repeat)trkDelete();return true;}
  if(mode==="cam"&&(e.code==="Delete"||e.code==="Backspace")){if(!e.repeat)camDelete();return true;}
  if(mode==="shp"&&(e.code==="Delete"||e.code==="Backspace")){if(!e.repeat)shDelete();return true;}
  if(mode==="lft"&&(e.code==="Delete"||e.code==="Backspace")){if(!e.repeat)lfDelete();return true;}
  if(mode==="mat"&&/^Digit[1-9]$/.test(e.code)){TB.mat=MATS[+e.code[5]-1].id;if(!e.repeat)render();return true;}
  if(mode==="ter"){if(e.key==="+"||e.key==="="||e.code==="NumpadAdd"){TB.tool="up";if(!e.repeat)render();return true;}if(e.key==="-"||e.code==="NumpadSubtract"){TB.tool="dn";if(!e.repeat)render();return true;}if(e.code==="KeyL"){TB.tool="sm";if(!e.repeat)render();return true;}if(e.code==="KeyF"){TB.tool="fl";if(TB.cut==null)TB.cut=TB.last==null?0:TB.last;if(!e.repeat)render();return true;}}
  if(mode==="obj"&&(e.code==="KeyR"||e.code==="PageUp"||e.code==="KeyF"||e.code==="PageDown")&&sel){const up=e.code==="KeyR"||e.code==="PageUp";const d=(up?1:-1)*(e.shiftKey?2:0.25);if(grab){grab.o[6]=Math.round(((grab.o[6]||0)+d)*100)/100;A.obj.update(grab.o,true);}else lift(sel,d);return true;}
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
let rmove=0;
addEventListener("mousemove",e=>{mouse.x=e.clientX;mouse.y=e.clientY;if(!E.on||!look)return;yaw-=e.movementX*0.0024;pitch=Math.max(-1.55,Math.min(1.55,pitch-e.movementY*0.0024));rmove+=Math.abs(e.movementX)+Math.abs(e.movementY);});
addEventListener("mousedown",e=>{if(!E.on)return;if(e.target!==A.canvas)return;
  if(e.button===0&&locked&&!look){try{if(document.pointerLockElement)document.exitPointerLock();}catch(_){}locked=false;}   /* verrou de souris reste actif (clic droit relache hors de la fenetre) : le viseur serait fige au centre de l'ecran, plus de selection ni de pose de points */
  if(e.button===2){e.preventDefault();rmove=0;beginLook();}
  else if(e.button===0&&mode==="trk"){mouse.x=e.clientX;mouse.y=e.clientY;trkDown();}
  else if(e.button===0&&mode==="lft"){mouse.x=e.clientX;mouse.y=e.clientY;lftDown();}
  else if(e.button===0&&mode==="cam"){mouse.x=e.clientX;mouse.y=e.clientY;camDown();}
  else if(e.button===0&&mode==="fnc"){mouse.x=e.clientX;mouse.y=e.clientY;fnDown();}
  else if(e.button===0&&mode==="shp"){mouse.x=e.clientX;mouse.y=e.clientY;shDown();}
  else if(e.button===0&&(mode==="ter"||mode==="mat"||mode==="dens")){mouse.x=e.clientX;mouse.y=e.clientY;startStroke();}
  else if(e.button===0){mouse.x=e.clientX;mouse.y=e.clientY;if(grab){const s=E.series;endGrab(true);if(!s)E.series=false;}else{const o=pickObj();select(o);}}},true);
addEventListener("mouseup",e=>{if(E.on&&e.button===2&&look){endLook();if(grab&&rmove<6){endGrab(false);}}   /* clic droit simple (sans glisser) pendant la pose : annule l'ajout */
  if(E.on&&e.button===0&&stroke)endStroke();if(E.on&&e.button===0&&TR.drag)trkUp();if(E.on&&e.button===0&&LF.drag)lftUp();if(E.on&&e.button===0&&CM.drag)camUp();if(E.on&&e.button===0&&FN.drag)fnUp();if(E.on&&e.button===0&&SH.drag)shUp();});
addEventListener("contextmenu",e=>{if(E.on&&e.target===A.canvas)e.preventDefault();});
addEventListener("wheel",e=>{if(!E.on||e.target!==A.canvas)return;e.preventDefault();const dir=e.deltaY>0?-1:1;
  if(mode==="ter"||mode==="mat"||mode==="dens"){const fk=mode==="ter"?"force":"mforce";if(e.shiftKey){TB[fk]=Math.max(0.2,Math.min(20,TB[fk]*(dir>0?1.12:1/1.12)));if($("edfo")){$("edfo").value=TB[fk];$("edfov").textContent=TB[fk].toFixed(1);}}else{TB.size=Math.max(2,Math.min(120,TB.size*(dir>0?1.1:1/1.1)));if($("edsz")){$("edsz").value=TB.size;$("edszv").textContent=Math.round(TB.size)+" m";}}}
  else if(sel&&!sel._g){if(grab){const o=grab.o;if(e.shiftKey){o[4]=Math.max(0.05,(o[4]||1)*(dir>0?1.06:1/1.06));}else if(o[7]){const q=new TH.Quaternion(o[7][0],o[7][1],o[7][2],o[7][3]);q.premultiply(new TH.Quaternion().setFromAxisAngle(new TH.Vector3(0,1,0),dir*Math.PI/12));o[7]=[q.x,q.y,q.z,q.w];}else o[5]=(o[5]||0)+dir*Math.PI/12;A.obj.update(o,true);}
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
  if(grab){const h=terrainHit();if(h){grab.o[1]=h.x;grab.o[3]=h.z;if(grab.isNew)grab.o[2]=+A.height(h.x,h.z).toFixed(2);A.obj.update(grab.o,true);}}
  if(mode==="ter")terLast();
  if(mode==="ter"||mode==="mat"||mode==="dens"){const h=(sel=null,terrainHit());if(h){const col=mode==="mat"?MATS.find(q=>q.id===TB.mat).col:mode==="dens"?dcol(DN.layer):TCOL[TB.tool];setOverlay(h.x,h.z,TB.size,col);if(stroke)(mode==="mat"?paintMat:mode==="dens"?paintDens:paint)(Math.min(dt,0.05));}else hideOverlay();if(outline)outline.visible=false;}
  else if(mode==="trk"){if(outline)outline.visible=false;if(TR.drag)trkMove();}
  else if(mode==="lft"){if(outline)outline.visible=false;if(LF.drag)lftMove();}
  else if(mode==="cam"){if(outline)outline.visible=false;if(CM.drag)camMove();}
  else if(mode==="fnc"){if(outline)outline.visible=false;if(FN.drag)fnMove();}
  else if(mode==="shp"){if(outline)outline.visible=false;if(SH.drag)shMove();}
  else updateOutline();
  previewTick(dt);
  const t=performance.now();if(dirty&&t-lastSave>8000){saveDraft();const ae=document.activeElement;if(!(ae&&panel.contains(ae)&&/INPUT|SELECT/.test(ae.tagName)))render();}
};
})();
