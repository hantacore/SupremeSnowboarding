/* sbpop.js : peuplement d'un niveau par cartes de densité (une image par famille d'objets).
   Dans level.json :  "pop":{"seed":1,"layers":[{"name":"Sapins","map":"densite_sapins.png","cell":9,"p":0.3,"minDist":3.5,"minNy":0.62,"clear":null,"models":[["Tree",1,0.9,1.5],...]}]}
   - map : image grise 8 bits plaquée sur toute la carte (pixel = une case de la heightmap, de 0 = rien à 255 = densité maximale).
     On peut la peindre dans n'importe quel logiciel d'image ; sans map, la densité est uniforme.
   - cell : pas de la grille de tirage en mètres ; p : probabilité de poser un objet par case quand la carte vaut 255 ;
     minDist : distance minimale à tout objet déjà posé ; minNy : pente maximale (composante verticale de la normale) ;
     clear : distance minimale à la piste (par défaut celle du jeu) ; models : [nom, poids, échelle min, échelle max].
   Version 2 ("v":2) : valeur 255 = deux fois la densité standard (127 = standard).
   Les couches sont traitées dans l'ordre : une couche évite les objets des précédentes. Résultat déterministe (seed). */
(function(){
const SB=window.SB=window.SB||{levels:{}};
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function sample(l,x,z,XMAX,ZMAX){ // interpolation bilinéaire de la carte (0..1) ; sans carte : 1
  if(!l.data)return 1;const u=x/XMAX*(l.mw-1),v=z/ZMAX*(l.mh-1);
  if(u<0||v<0||u>l.mw-1||v>l.mh-1)return 0;
  const c=Math.min(l.mw-2,Math.floor(u)),r=Math.min(l.mh-2,Math.floor(v)),fu=u-c,fv=v-r,w=l.mw,D=l.data,i=r*w+c;
  return((D[i]*(1-fu)+D[i+1]*fu)*(1-fv)+(D[i+w]*(1-fu)+D[i+w+1]*fu)*fv)/255;
}
const rescale=l=>(l||[]).map(m=>[m[0],m[1],.7,1.3]);   // arbres et buissons : taille de 0,7x a 1,3x la taille standard
/* Version 2 des cartes : 255 = DEUX fois la densite standard (127 = standard), tailles des arbres et buissons 0,7-1,3.
   Les anciennes cartes (sans "v") sont converties une fois : valeurs / 2 (meme resultat qu'avant). */
function upgrade(P){if(!P||P.v>=2)return;for(const l of P.layers||[]){if(l.data){const d=l.data;for(let i=0;i<d.length;i++)d[i]=(d[i]+1)>>1;}if(/^(Sapins|Buissons)$/.test(l.name||""))l.models=rescale(l.models);}P.v=2;}
function generate(L,E){
  const P=L.pop;if(!P||!P.layers)return[];upgrade(P);
  const out=[],idx=new Map(),key=(x,z)=>Math.floor(x/10)+","+Math.floor(z/10),add=o=>{const k=key(o[1],o[3]);(idx.get(k)||idx.set(k,[]).get(k)).push(o);};
  for(const o of E.existing)add(o);
  const near=(x,z,r)=>{const cx=Math.floor(x/10),cz=Math.floor(z/10),n=Math.ceil(r/10);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const l=idx.get((cx+a)+","+(cz+b));if(l)for(const o of l)if((o[1]-x)**2+(o[3]-z)**2<r*r)return true;}return false;};
  for(const l of P.layers){
    const rnd=mulberry32(((P.seed|0)^hash(l.name||""))>>>0),g=l.cell||8,ms=(l.models||[]).filter(m=>E.models[m[0]]),sum=ms.reduce((s,m)=>s+m[1],0);
    if(!ms.length||l.p<=0)continue;
    const clear=l.clear==null?E.Rc:l.clear,md=l.minDist||3,minNy=l.minNy==null?0.5:l.minNy;
    for(let z=g;z<E.ZMAX-g;z+=g)for(let x=g;x<E.XMAX-g;x+=g){
      const px=x+(rnd()-.5)*g,pz=z+(rnd()-.5)*g,r1=rnd(),r2=rnd(),r3=rnd(),r4=rnd();
      const m=sample(l,px,pz,E.XMAX,E.ZMAX);if(m<=0||r1>=l.p*m*2*E.k)continue;
      if(Math.min(px,E.XMAX-px,pz,E.ZMAX-pz)<3||E.dPath(px,pz)<clear||E.normalY(px,pz)<minNy||near(px,pz,md))continue;
      let q=r2*sum,t=ms[0];for(const mm of ms){q-=mm[1];if(q<=0){t=mm;break;}}
      const o=[t[0],px,0,pz,t[2]+(t[3]-t[2])*r3,r4*Math.PI*2,0];out.push(o);add(o);
    }
  }
  return out;
}
/* Cartes de départ : traduit en images les règles de peuplement automatique du jeu (pente, altitude, distance à la piste). */
function autoMaps(L,E){
  const M=L.meta,W=M.w,H=M.h,C=M.cell,w=L.id.split("_")[0],alp=w==="alpine",cl=(v,a,b)=>v<a?a:v>b?b:v;
  const TR0=alp?[["Tree",1,.9,1.5],["Tree_Old",.12,.9,1.4],["Tree_Alpine02",.25,.8,1.3],["Tree_Snow_P1",.25,.8,1.3],["Tree_Snow_P3",.25,.8,1.2],["Tree_Snow_B1",.2,.8,1.3]]:[["Tree_Fir_1",1,.9,1.7],["Tree_Fir_2",.8,.7,1.15],["Tree_Stump_2",.04,.9,1.3],["Tree_Snow_P1",.5,.8,1.4],["Tree_Snow_P2",.35,.7,1.2],["Tree_Snow_P3",.5,.8,1.3],["Tree_Snow_B1",.45,.8,1.4],["Tree_Snow_B2",.3,.8,1.5],["Tree_Snow_B3",.35,.7,1.2]];
  const BU0=[["Bush_Snow_1",1,.8,1.5],["Bush_Snow_2",1,.8,1.5],["Bush_Bare_1",.6,.8,1.4]],RK=[["Rock_1",1,.9,2.4],["Rock_3",.9,.9,2.6],["Boulder_1",.5,.8,2.2],["Rock_Wall_1",.25,.7,1.5]];
  const TR=rescale(TR0),BU=rescale(BU0);
  const mk=(name,cell,p,minDist,minNy,models,fn)=>{const d=new Uint8Array(W*H);
    for(let r=0;r<H;r++)for(let c=0;c<W;c++){const x=c*C,z=r*C,dd=E.dPath(x,z);if(dd<E.Rc){continue;}
      const ramp=cl((dd-E.Rc)/18,0,1),ny=E.normalY(x,z),hn=E.hn(x,z);d[r*W+c]=Math.round(127.5*cl(fn(ramp,ny,hn),0,1));}
    return{name,map:"densite_"+name.toLowerCase()+".png",cell,p,minDist,minNy,clear:null,models,data:d,mw:W,mh:H};};
  const pt=alp?0.3:(w==="forest"?0.42:0.34),pr=alp?0.12:0.07;
  return{v:2,seed:hash(L.id)&0x7fffffff,layers:[
    mk("Sapins",alp?9:8,pt,3.5,0.55,TR,(ramp,ny,hn)=>ramp*cl((ny-0.62)/0.2,0,1)*(alp?cl((0.55-hn)/0.25,0.05,1):1)),
    mk("Buissons",alp?9:8,0.1,2.5,0.6,BU,(ramp,ny)=>ramp*cl((ny-0.7)/0.15,0,1)),
    mk("Rochers",alp?9:8,pr*3,4.5,0.3,RK,(ramp,ny)=>(pr/(pr*3))*(0.5+cl((0.96-ny)*8,0,2.5))*ramp)]};
}
SB.pop={generate,autoMaps,sample,upgrade};
})();
