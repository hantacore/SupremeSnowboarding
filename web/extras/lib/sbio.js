/* sbio.js : lecture/écriture des niveaux au format dossier (level.json + PNG), PNG gris 8/16 bits, zip minimal.
   Un niveau = levels/<id>/level.json + height.png (gris 16 bits, hauteur = hmin + v*(hmax-hmin)/65535)
   + splat/mask/pw/sh/shc.png (carte de matériaux et ombres) + ice.png/snowpw.png (qualité de neige, gris 8 bits).
   Nécessite DecompressionStream/CompressionStream (Chrome 80+, Firefox 113+, Safari 16.4+) et un serveur http. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u8,c=0){c=~c>>>0;for(let i=0;i<u8.length;i++)c=CRC[(c^u8[i])&255]^(c>>>8);return ~c>>>0;}
async function pipe(u8,stream){const s=new Blob([u8]).stream().pipeThrough(stream);return new Uint8Array(await new Response(s).arrayBuffer());}
const inflate=(u8,raw)=>pipe(u8,new DecompressionStream(raw?"deflate-raw":"deflate"));
const deflate=u8=>pipe(u8,new CompressionStream("deflate"));
const be32=(u,o)=>((u[o]<<24)|(u[o+1]<<16)|(u[o+2]<<8)|u[o+3])>>>0;

/* ---- PNG gris 8/16 bits ---- */
async function decodePNG(buf){
  const u=buf instanceof Uint8Array?buf:new Uint8Array(buf);
  if(be32(u,0)!==0x89504E47)throw new Error("PNG invalide");
  let o=8,w=0,h=0,depth=0,ct=0,idat=[];
  while(o<u.length){const n=be32(u,o),t=String.fromCharCode(u[o+4],u[o+5],u[o+6],u[o+7]),d=u.subarray(o+8,o+8+n);
    if(t==="IHDR"){w=be32(d,0);h=be32(d,4);depth=d[8];ct=d[9];if(d[12])throw new Error("PNG entrelacé non géré");}
    else if(t==="IDAT")idat.push(d);else if(t==="IEND")break;o+=12+n;}
  const nch=ct===0?1:ct===2?3:ct===6?4:0;if(!nch||(depth!==8&&depth!==16)||(depth===16&&nch!==1))throw new Error("PNG gris 8/16 bits, RVB ou RVBA 8 bits attendu");
  const tot=idat.reduce((s,a)=>s+a.length,0),z=new Uint8Array(tot);let p=0;for(const a of idat){z.set(a,p);p+=a.length;}
  const raw=await inflate(z),bpp=(depth>>3)*nch,rb=w*bpp,out=new Uint8Array(h*rb);
  for(let r=0;r<h;r++){const f=raw[r*(rb+1)],src=r*(rb+1)+1,dst=r*rb,prev=dst-rb;
    for(let i=0;i<rb;i++){const x=raw[src+i],a=i>=bpp?out[dst+i-bpp]:0,b=r?out[prev+i]:0,c=(r&&i>=bpp)?out[prev+i-bpp]:0;let v;
      switch(f){case 0:v=x;break;case 1:v=x+a;break;case 2:v=x+b;break;case 3:v=x+((a+b)>>1);break;
        default:{const pp=a+b-c,pa=Math.abs(pp-a),pb=Math.abs(pp-b),pc=Math.abs(pp-c);v=x+((pa<=pb&&pa<=pc)?a:(pb<=pc?b:c));}}
      out[dst+i]=v&255;}}
  if(depth===8)return{w,h,depth,ch:nch,data:out};
  const d16=new Uint16Array(w*h);for(let i=0;i<d16.length;i++)d16[i]=(out[2*i]<<8)|out[2*i+1];
  return{w,h,depth,ch:1,data:d16};
}
async function encodePNG(data,w,h,depth,nc){
  nc=nc||1;const bpp=(depth>>3)*nc,rb=w*bpp,raw=new Uint8Array(h*(rb+1));
  const line=new Uint8Array(rb);
  for(let r=0;r<h;r++){
    if(depth===8)line.set(data.subarray(r*w*nc,(r+1)*w*nc));else for(let i=0;i<w;i++){const v=data[r*w+i];line[2*i]=v>>8;line[2*i+1]=v&255;}
    raw[r*(rb+1)]=1;for(let i=0;i<rb;i++)raw[r*(rb+1)+1+i]=(line[i]-(i>=bpp?line[i-bpp]:0))&255;}
  const z=await deflate(raw),ch=(t,d)=>{const b=new Uint8Array(12+d.length),v=new DataView(b.buffer);v.setUint32(0,d.length);for(let i=0;i<4;i++)b[4+i]=t.charCodeAt(i);b.set(d,8);v.setUint32(8+d.length,crc32(b.subarray(4,8+d.length)));return b;};
  const ih=new Uint8Array(13),iv=new DataView(ih.buffer);iv.setUint32(0,w);iv.setUint32(4,h);ih[8]=depth;ih[9]=nc===1?0:nc===3?2:6;
  const parts=[Uint8Array.of(0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A),ch("IHDR",ih),ch("IDAT",z),ch("IEND",new Uint8Array(0))];
  const out=new Uint8Array(parts.reduce((s,a)=>s+a.length,0));let p=0;for(const a of parts){out.set(a,p);p+=a.length;}return out;
}

/* ---- zip (méthodes 0 et 8) ---- */
function zipWrite(files){ // files: {nom: Uint8Array}
  const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  for(const [name,d] of Object.entries(files)){
    const nb=enc.encode(name),c=crc32(d),lh=new Uint8Array(30+nb.length),v=new DataView(lh.buffer);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint32(14,c,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,nb.length,true);lh.set(nb,30);
    const ce=new Uint8Array(46+nb.length),w=new DataView(ce.buffer);
    w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x0800,true);w.setUint32(16,c,true);w.setUint32(20,d.length,true);w.setUint32(24,d.length,true);w.setUint16(28,nb.length,true);w.setUint32(42,off,true);ce.set(nb,46);
    parts.push(lh,d);cd.push(ce);off+=lh.length+d.length;}
  const cdl=cd.reduce((s,a)=>s+a.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,cd.length,true);e.setUint16(10,cd.length,true);e.setUint32(12,cdl,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cd,end],{type:"application/zip"});
}
async function zipRead(buf){
  const u=new Uint8Array(buf),v=new DataView(u.buffer,u.byteOffset,u.byteLength),dec=new TextDecoder(),files={};
  let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("zip invalide");
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);
  for(let i=0;i<n;i++){const meth=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+nl));
    const lnl=v.getUint16(lo+26,true),lxl=v.getUint16(lo+28,true),d=u.subarray(lo+30+lnl+lxl,lo+30+lnl+lxl+cs);
    if(!name.endsWith("/"))files[name.split("/").pop()]=meth===0?d.slice():await inflate(d,true);
    p+=46+nl+xl+cl;}
  return files;
}

/* ---- niveaux ---- */
const GROUND_KEYS=["splat","mask","pw","sh","shc","urban","fr"];
/* noms de fichiers lisibles (anciens noms acceptes a la lecture : height, splat, mask, pw, sh, shc, ice, snowpw, pop_*) */
const NAMES={height:"relief.png",splat:"sol_materiaux.png",mask:"sol_zone_materiaux.png",pw:"sol_poudreuse.png",sh:"ombres_jour_coucher_nuit.png",shc:"ombres_nuageux.png",ice:"jeu_glace.png",snowpw:"jeu_poudreuse.png",piste:"piste.png",urban:"sol_urbain.png",fr:"sol_friction.png"};
async function fetchBytes(url){const r=await fetch(url);if(!r.ok)throw new Error(url+" : "+r.status);return new Uint8Array(await r.arrayBuffer());}
/* Construit l'objet niveau utilisé par le jeu à partir de level.json et d'un lecteur de fichiers (nom -> Uint8Array) */
async function build(J,read,urlOf){
  const L=J,M=L.meta,h=await decodePNG(await read(NAMES.height).catch(()=>read("height.png")));
  if(h.depth!==16||h.w!==M.w||h.h!==M.h)throw new Error("relief.png : dimensions ou profondeur inattendues");
  L.hq=h.data;
  if(L.snow){const a=await decodePNG(await read(L.snow.ice)),b=await decodePNG(await read(L.snow.pw));L.snow={w:L.snow.w,h:L.snow.h,cell:L.snow.cell,files:{ice:L.snow.ice,pw:L.snow.pw},ice:a.data,pw:b.data};}
  if(L.pop&&L.pop.layers)for(const l of L.pop.layers)if(l.map){const m=await decodePNG(await read(l.map));if(m.depth!==8)throw new Error(l.map+" : gris 8 bits attendu");l.data=m.data;l.mw=m.w;l.mh=m.h;}
  if(L.piste){const q=await decodePNG(await read(L.piste.file));const d=new Uint8Array(q.w*q.h*4);for(let i=0;i<q.w*q.h;i++){d[i*4]=d[i*4+1]=d[i*4+2]=q.data[i];d[i*4+3]=255;}L.pisteMap={w:q.w,h:q.h,d,v:new Uint32Array(d.buffer)};}
  if(L.ground){const g={cw:L.ground.cw,ch:L.ground.ch,files:L.ground.files,mats:L.ground.mats};for(const k of GROUND_KEYS)if(g.files[k])g[k]=urlOf(g.files[k]);L.ground=g;}
  return L;
}
const b64=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u;};
/* En file:// (double-clic), fetch() est interdit : on lit levels/<id>/level.js (JSON + PNG en base64, généré par pack_levels_js.py) */
function loadPack(id,base){
  return new Promise((ok,ko)=>{
    const done=()=>{const P=SB.pack&&SB.pack[id];if(!P)return ko(new Error("level.js sans données"));
      ok(build(P.json,async n=>b64(P.files[n]),n=>"data:image/png;base64,"+P.files[n]));};
    if(SB.pack&&SB.pack[id])return done();
    const s=document.createElement("script");s.src=base+"level.js";s.onload=done;s.onerror=()=>ko(new Error(base+"level.js introuvable (lancer pack_levels_js.py)"));document.head.appendChild(s);});
}
async function loadFolder(id,base){
  base=(base||"levels/")+id+"/";
  if(location.protocol!=="file:"){
    try{const r=await fetch(base+"level.json");if(r.ok){const J=await r.json();return build(J,n=>fetchBytes(base+n),n=>base+n);}}catch(e){}
  }
  return loadPack(id,base);
}
async function importZip(buf){
  const f=await zipRead(buf);if(!f["level.json"])throw new Error("level.json absent du zip");
  const J=JSON.parse(new TextDecoder().decode(f["level.json"])),urls={};
  const urlOf=n=>urls[n]||(urls[n]=URL.createObjectURL(new Blob([f[n]],{type:"image/png"})));
  return build(J,async n=>{if(!f[n])throw new Error(n+" absent du zip");return f[n];},urlOf);
}
const KEEP=["format","id","name","noGen","meta","objects","fences","checkpoints","start","startYaw","kind","imposed","path","rivals","aiTimes","light","lights","lifts","cams","shapes","hpWalls","lobby","ambiance","gates","rings","trace"];
async function exportZip(L){
  const files={},J={};for(const k of KEEP)if(L[k]!==undefined)J[k]=L[k];if(L.objBase)J.objects=L.objBase;J.format=L.format||2;
  files[NAMES.height]=await encodePNG(L.hq,L.meta.w,L.meta.h,16);
  if(L.snow){J.snow={w:L.snow.w,h:L.snow.h,cell:L.snow.cell,ice:NAMES.ice,pw:NAMES.snowpw};
    files[NAMES.ice]=await encodePNG(L.snow.ice,L.snow.w,L.snow.h,8);files[NAMES.snowpw]=await encodePNG(L.snow.pw,L.snow.w,L.snow.h,8);}
  if(L.pop){J.pop={v:L.pop.v,seed:L.pop.seed,layers:[]};for(const l of L.pop.layers){const o={};for(const k in l)if(k!=="data"&&k!=="mw"&&k!=="mh"&&k!=="data0"&&k!=="hd")o[k]=l[k];J.pop.layers.push(o);if(l.data&&l.map)files[l.map]=await encodePNG(l.data,l.mw,l.mh,8);}}
  if(L.ground){J.ground={cw:L.ground.cw,ch:L.ground.ch,files:{}};if(L.ground.mats&&!L.ground.frStale)J.ground.mats=L.ground.mats;
    const gd=L.gd;if(gd){J.ground.cw=gd.w;J.ground.ch=gd.h;}
    for(const k of GROUND_KEYS)if((L.ground[k]||(gd&&gd[k]))&&!(k==="fr"&&(L.ground.frStale||!L.ground.mats))){const n=NAMES[k];J.ground.files[k]=n;
      if(gd&&gd[k]){const q=gd[k],g=new Uint8Array(q.w*q.h*(k==="splat"||k==="urban"?3:1));if(k==="splat"||k==="urban")for(let i=0,j=0;i<q.w*q.h;i++){g[j++]=q.d[i*4];g[j++]=q.d[i*4+1];g[j++]=q.d[i*4+2];}else for(let i=0;i<q.w*q.h;i++)g[i]=q.d[i*4];
        files[n]=await encodePNG(g,q.w,q.h,8,k==="splat"||k==="urban"?3:1);}
      else files[n]=await fetchBytes(L.ground[k]);}}
  if(L.pisteMap&&!L._autoPiste){const pm=L.pisteMap,g=new Uint8Array(pm.w*pm.h);for(let i=0;i<g.length;i++)g[i]=pm.d[i*4];let any=0;for(let i=0;i<g.length;i++)if(g[i]){any=1;break;}
    if(any){J.piste={w:pm.w,h:pm.h,file:NAMES.piste};files[NAMES.piste]=await encodePNG(g,pm.w,pm.h,8);}}
  files["level.json"]=new TextEncoder().encode(JSON.stringify(J));
  // level.js : meme niveau pour le double-clic (file://), PNG en base64
  const b64s=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);},pf={};
  for(const n in files)if(n.endsWith(".png"))pf[n]=b64s(files[n]);
  files["level.js"]=new TextEncoder().encode("(window.SB=window.SB||{levels:{}}).pack=window.SB.pack||{};SB.pack["+JSON.stringify(J.id)+"]={json:"+JSON.stringify(J)+",files:"+JSON.stringify(pf)+"};");
  return zipWrite(files);
}

/* ---- nouveau niveau vierge / redimensionnement de la grille (format normalise 3 : 1 texel = 1 m) ---- */
const BLANK_LIGHT={"day":{"amb":[0.35,0.5,0.6],"ambI":1.0,"sun":[0.9,0.65,1.0],"sunI":1.25,"dir":[0.5,0.8,-0.25]},"sunset":{"amb":[0.25,0.25,0.35],"ambI":0.5,"sun":[1.0,0.35,0.1],"sunI":0.5,"dir":[0.65,0.85,0.2]},"night":{"amb":[0.05,0.1,0.3],"ambI":0.75,"sun":[0.2,0.4,0.6],"sunI":1.2,"dir":[0.5,0.55,0.0]},"cloudy":{"amb":[0.55,0.6,0.65],"ambI":1.0,"sun":[0.5,0.42,0.5],"sunI":1.0,"dir":[0.5,1.0,-0.25]}};
const BLANK_MATS=[[1.0,1.0,1.2,0.0],[2.0,1.0,2.0,1.0],[0.3,0.3,0.3,0.0],[1.0,1.0,1.0,0.0],[3.0,3.0,1.2,0.0],[1.0,1.0,1.2,0.0]];
const MAXCELLS=16e6;
async function blankLevel(o){
  const w=Math.round(o.w),h=Math.round(o.h);
  if(!(w>=64&&h>=64&&w<=4096&&h<=4096&&w*h<=MAXCELLS))throw new Error("taille hors limites (64 a 4096 m par cote, 16 millions de cases au plus)");
  const id=o.id,kind=o.kind||"descent",slope=Math.max(0,Math.min(60,+o.slope||0))/100,base=-100;
  const rel=new Uint16Array(w*h);
  for(let r=0;r<h;r++){const v=Math.max(0,Math.min(65535,Math.round((base-slope*r+2048)*16)));for(let c=0;c<w;c++)rel[r*w+c]=v;}
  const fill=(nc,vals)=>{const a=new Uint8Array(w*h*nc);for(let i=0;i<w*h;i++)for(let c=0;c<nc;c++)a[i*nc+c]=vals[c];return a;};
  const F={};
  F[NAMES.height]=await encodePNG(rel,w,h,16);
  F[NAMES.splat]=await encodePNG(fill(3,[0,0,0]),w,h,8,3);
  F[NAMES.mask]=await encodePNG(fill(1,[0]),w,h,8,1);
  F[NAMES.pw]=await encodePNG(fill(1,[0]),w,h,8,1);
  F[NAMES.sh]=await encodePNG(fill(3,[0,0,0]),w,h,8,3);
  F[NAMES.shc]=await encodePNG(fill(1,[0]),w,h,8,1);
  F[NAMES.fr]=await encodePNG(fill(3,[0,0,255]),w,h,8,3);
  const x=Math.round(w/2),z0=40,z1=h-40,path=[];for(let z=z0;z<z1;z+=8)path.push([x,z]);path.push([x,z1]);
  const J={id,name:o.name||id,meta:{w,h,cell:1.0,hmin:-2048.0,hmax:2047.9375,norm:1,edge_walls:false,mirrored:true,gsh:[-0.5,0.5]},
    objects:[],fences:[],checkpoints:[],start:[x,z0],path,rivals:[],aiTimes:[],light:BLANK_LIGHT,lights:[],cams:[],noGen:true,format:3,kind,
    ground:{cw:w,ch:h,files:{splat:NAMES.splat,mask:NAMES.mask,pw:NAMES.pw,sh:NAMES.sh,shc:NAMES.shc,fr:NAMES.fr},mats:BLANK_MATS}};
  const urls={},urlOf=n=>urls[n]||(urls[n]=URL.createObjectURL(new Blob([F[n]],{type:"image/png"})));
  return build(J,async n=>F[n],urlOf);
}
/* o={l,r,t,b} en cases (meta.cell) : positif = ajoute, negatif = rogne ; les coordonnees du niveau sont decalees de l (x) et t (z) */
async function resizeLevel(L,o){
  if(L.snow||L.pop)throw new Error("ce niveau a des cartes de neige ou de densite : redimensionnement non pris en charge");
  const M=L.meta,W0=M.w,H0=M.h,cell=M.cell||1,W1=W0+o.l+o.r,H1=H0+o.t+o.b;
  if(!(W1>=64&&H1>=64&&W1<=4096&&H1<=4096&&W1*H1<=MAXCELLS))throw new Error("taille finale hors limites (64 a 4096 cases par cote)");
  const blob=await exportZip(Object.assign({},L)),files=await zipRead(await blob.arrayBuffer()),dec=new TextDecoder();
  const J=JSON.parse(dec.decode(files["level.json"])),F={};
  for(const n in files){if(n==="level.json"||n==="level.js")continue;if(!n.endsWith(".png")){F[n]=files[n];continue;}
    const im=await decodePNG(files[n]),sx=im.w/W0,sy=im.h/H0,nw=Math.max(1,Math.round(W1*sx)),nh=Math.max(1,Math.round(H1*sy)),dx=Math.round(o.l*sx),dy=Math.round(o.t*sy),nc=im.ch;
    const dst=new im.data.constructor(nw*nh*nc);
    for(let y=0;y<nh;y++){const yy=Math.min(im.h-1,Math.max(0,y-dy));for(let x=0;x<nw;x++){const xx=Math.min(im.w-1,Math.max(0,x-dx)),si=(yy*im.w+xx)*nc,di=(y*nw+x)*nc;for(let c=0;c<nc;c++)dst[di+c]=im.data[si+c];}}
    F[n]=await encodePNG(dst,nw,nh,im.depth,nc);
    if(J.ground&&J.ground.files&&Object.values(J.ground.files).includes(n)){J.ground.cw=nw;J.ground.ch=nh;}
    if(J.piste&&J.piste.file===n){J.piste.w=nw;J.piste.h=nh;}}
  J.meta.w=W1;J.meta.h=H1;
  const ox=o.l*cell,oz=o.t*cell;
  if(ox||oz){const P=a=>{if(a&&a.length>1){a[0]+=ox;a[1]+=oz;}},P2=a=>{if(a)for(const p of a)P(p);};
    for(const q of J.objects||[]){q[1]+=ox;q[3]+=oz;}
    for(const f of J.fences||[])P2(f.p);P2(J.checkpoints);P(J.start);P2(J.path);
    for(const r of J.rivals||[])if(r.p)for(let i=0;i+1<r.p.length;i+=2){r.p[i]+=ox;r.p[i+1]+=oz;}
    for(const q of J.lights||[]){q[1]+=ox;q[2]+=oz;}
    for(const q of J.cams||[]){q[1]+=ox;q[3]+=oz;}
    for(const l of J.lifts||[]){P(l.a);P(l.b);}
    for(const s of J.shapes||[]){P(s.a);P(s.b);}
    for(const q of J.hpWalls||[]){q[0]+=ox;q[1]+=oz;q[2]+=ox;q[3]+=oz;}}
  const urls={},urlOf=n=>urls[n]||(urls[n]=URL.createObjectURL(new Blob([F[n]],{type:"image/png"})));
  return build(J,async n=>{if(!F[n])throw new Error(n+" absent");return F[n];},urlOf);
}
SB.io={blankLevel,resizeLevel,NAMES,crc32,decodePNG,encodePNG,zipRead,zipWrite,loadFolder,importZip,exportZip};
})();
