/* v240 : classe de decor « Projecteur » = dalle de beton (Slab) + mat en treillis (Valo_Tolppa) + bloc de lampes (Valo_Tolppa_Big) en un seul objet.
   Assemble au chargement a partir des 3 modeles d'origine (qui restent intacts) : la dalle est centree sous le mat, le mat repose sur sa face superieure
   (la base du mat est a 1,72 m de son origine, la dalle fait 0,99 m), la tete de lampes garde l'origine du mat (c'est ainsi que les deux modeles s'emboitent). */
(function(){
  const M=window.SB&&SB.models;if(!M||!M.Slab||!M.Valo_Tolppa||!M.Valo_Tolppa_Big)return;
  const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
  const enc=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);};
  const SL=M.Slab,MA=M.Valo_Tolppa,HE=M.Valo_Tolppa_Big;
  const sc=SL.ctr||[0,0],DZ=MA.b[1]>0?(SL.b[4]-MA.b[1]-0.04):0;   /* decalage vertical du mat et des lampes : base du mat posee sur la dalle (4 cm de recouvrement) */
  const parts=[[SL,-sc[0],0,-sc[1],0],[MA,0,DZ,0,1],[HE,0,DZ,0,2]];   /* [modele, dx, dy, dz, indice de materiau] */
  const P=[],I=[],U=[],C=[],G=[],TX=[];let nv=0,nf=0;let b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
  for(const [m,dx,dy,dz,mi] of parts){
    const p=dec(m.p,Int16Array),ix=dec(m.i,Uint16Array),uv=dec(m.uv,Int16Array),c=dec(m.c,Uint8Array),n=m.n,nvp=p.length/3;
    for(let k=0;k<nvp;k++){const x=p[k*3]+Math.round(dx*100),y=p[k*3+1]+Math.round(dy*100),z=p[k*3+2]+Math.round(dz*100);P.push(x,y,z);
      b[0]=Math.min(b[0],x/100);b[1]=Math.min(b[1],y/100);b[2]=Math.min(b[2],z/100);b[3]=Math.max(b[3],x/100);b[4]=Math.max(b[4],y/100);b[5]=Math.max(b[5],z/100);}
    for(let k=0;k<ix.length;k++)I.push(ix[k]+nv);for(let k=0;k<uv.length;k++)U.push(uv[k]);for(let k=0;k<c.length;k++)C.push(c[k]);
    for(const g of m.g)G.push([mi,g[1]+nf,g[2]]);TX[mi]=m.tx[0];nv+=nvp;nf+=n;}
  const r=v=>Math.round(v*100)/100;
  M.Projecteur={uv:enc(new Int16Array(U)),us:SL.us||2048,g:G,tx:TX,p:enc(new Int16Array(P)),i:enc(new Uint16Array(I)),c:enc(new Uint8Array(C)),n:nf,
    cc:MA.cc.map(q=>q.slice()),b:b.map(r),r:Math.max(SL.r||0,MA.r||0),t:0,ctr:[0,0],fp:[-sc[0]+SL.fp[0],-sc[1]+SL.fp[1],-sc[0]+SL.fp[2],-sc[1]+SL.fp[3]].map(r),mirrored:SL.mirrored,
    spkY:r(HE.b[1]+(HE.b[4]-HE.b[1])/2+DZ)};   /* spkY : hauteur du centre des lampes (haut-parleur / lumiere) */
})();
