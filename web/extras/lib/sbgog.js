/* Masques de ski (v209) - extra : n'altere ni le maillage ni les animations d'origine.
   Un masque (extras/models/goggles.js, 5 modeles) est accroche a la tete du personnage : il suit le repere de la tete (3 sommets suivis, comme sbbob.js),
   place sur les yeux d'apres la forme de la tete au repos. Choix : SB.gog.pref() (ecran d'accueil, "Masque"), "" = aucun.
   SB.gog.attach(THREE,{mesh,out,rest,BI,BW,nv,fwd,model,eye,w,push,dy}) -> {step,dispose} ; desactivable par ?masque=0. */
(function(){
const SB=window.SB=window.SB||{levels:{}},G=SB.gog={enabled:!/[?&]masque=0/.test(location.search),geo:{}};
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
const WM={ulrika:0.72};   /* facteur de largeur : le bord du chapeau d'Ulrika fausse la mesure de la tete */
const GL={g5:0.025};   /* relevement par modele (m) : la lentille du masque 5 est plus basse que les autres */
const BK={ulrika:0.045};   /* avance de la face arriere du masque devant la surface des joues (m) : defaut 0.012 ; Ulrika a le visage plus plat sur les cotes */
const KY={};   /* decalage vertical du sommet de l'encoche au-dessus de la pointe du nez (fraction de la hauteur de tete), 0.02 par defaut ; reglage par personnage */
G.names=()=>Object.keys(SB.goggles||{});
G.pref=()=>{try{const v=localStorage.getItem("sb_goggles")||"";return SB.goggles&&SB.goggles[v]?v:"";}catch(e){return "";}};
G.set=v=>{try{localStorage.setItem("sb_goggles",v||"");}catch(e){}};
function geom(THREE,k){if(G.geo[k])return G.geo[k];const d=SB.goggles[k],g=new THREE.BufferGeometry(),p=dec(d.p,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/10000;
  const c=dec(d.c,Uint8Array),cf=new Float32Array(c.length);for(let i=0;i<c.length;i++)cf[i]=Math.pow(c[i]/255,2.2);
  g.setAttribute("position",new THREE.BufferAttribute(f,3));g.setAttribute("color",new THREE.BufferAttribute(cf,3));g.setIndex(new THREE.BufferAttribute(dec(d.i,Uint16Array),1));smooth(g,f);return G.geo[k]=g;}
/* normales lissees (aspect arrondi malgre le peu de triangles) : normales de sommet ponderees par l'angle, puis 2 passes de moyenne avec les voisins */
function smooth(g,P){const I=g.index.array,n=P.length/3,N=new Float32Array(n*3);
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],id=[a,b,c];
    for(let q=0;q<3;q++){const v0=id[q],v1=id[(q+1)%3],v2=id[(q+2)%3];
      const ux=P[v1*3]-P[v0*3],uy=P[v1*3+1]-P[v0*3+1],uz=P[v1*3+2]-P[v0*3+2],wx=P[v2*3]-P[v0*3],wy=P[v2*3+1]-P[v0*3+1],wz=P[v2*3+2]-P[v0*3+2];
      const nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,nl=Math.hypot(nx,ny,nz)||1,ul=Math.hypot(ux,uy,uz)||1,wl=Math.hypot(wx,wy,wz)||1;
      const ang=Math.acos(Math.max(-1,Math.min(1,(ux*wx+uy*wy+uz*wz)/(ul*wl))));N[v0*3]+=nx/nl*ang;N[v0*3+1]+=ny/nl*ang;N[v0*3+2]+=nz/nl*ang;}}
  for(let it=0;it<2;it++){const M=new Float32Array(N);for(let t=0;t<I.length;t+=3)for(let q=0;q<3;q++){const a=I[t+q],b=I[t+(q+1)%3];
      const la=Math.hypot(N[a*3],N[a*3+1],N[a*3+2])||1,lb=Math.hypot(N[b*3],N[b*3+1],N[b*3+2])||1;
      for(let j=0;j<3;j++){M[a*3+j]+=N[b*3+j]/lb;M[b*3+j]+=N[a*3+j]/la;}}
    for(let v=0;v<n;v++){const l=Math.hypot(M[v*3],M[v*3+1],M[v*3+2])||1;for(let j=0;j<3;j++)N[v*3+j]=M[v*3+j]/l;}}
  g.setAttribute("normal",new THREE.BufferAttribute(N,3));}
function attach(THREE,c){
  const {mesh,out,rest,BI,BW,nv}=c,fwd=c.fwd||1,k=c.model;if(!SB.goggles||!SB.goggles[k])return null;
  const hw=v=>{let w=0;for(let j=0;j<3;j++)if(BI[v*3+j]===1)w+=BW[v*3+j]/255;return w;};
  const HV=[];for(let v=0;v<nv;v++)if(hw(v)>0.6)HV.push(v);if(HV.length<20)return null;
  let y0=1e9,y1=-1e9;for(const v of HV){y0=Math.min(y0,rest[v*3+1]);y1=Math.max(y1,rest[v*3+1]);}const H=y1-y0;
  /* nez : sommet le plus en avant (direction du visage) pres de l'axe de la tete, entre 25 et 52 % de la hauteur ; joues : largeur et surface sous les yeux */
  let hx0=1e9,hx1=-1e9;for(const v of HV){const y=rest[v*3+1];if(y<y0+0.52*H&&y>y0+0.25*H){hx0=Math.min(hx0,rest[v*3]);hx1=Math.max(hx1,rest[v*3]);}}
  const hcx=(hx0+hx1)/2,hwd=hx1-hx0;let nx=hcx,ny=y0+0.4*H,nt=-1e9;
  for(const v of HV){const y=rest[v*3+1];if(y>y0+0.25*H&&y<y0+0.52*H&&Math.abs(rest[v*3]-hcx)<0.12*hwd){const t=rest[v*3+2]*fwd;if(t>nt){nt=t;nx=rest[v*3];ny=y;}}}
  let x0=1e9,x1=-1e9;const ts=[];for(const v of HV){const y=rest[v*3+1];if(y<ny+0.1*H&&y>ny-0.1*H){x0=Math.min(x0,rest[v*3]);x1=Math.max(x1,rest[v*3]);if(Math.abs(rest[v*3]-nx)>0.2*hwd)ts.push(rest[v*3+2]*fwd);}}
  if(ts.length<6||x1<=x0)return null;ts.sort((a,b)=>a-b);const tc=ts[Math.floor(ts.length*0.7)];
  const wd=x1-x0,s=(c.w!=null?c.w:1.04)*(WM[c.base]||1)*wd/SB.goggles[k].w;
  if(c.debug)console.log("gog "+JSON.stringify({H,y0,ny,nx,nt,tc,hcx,wd,s},(k,v)=>typeof v==="number"?+v.toFixed(3):v));
  const P0=new THREE.Vector3(nx+(c.dx||0)*wd,ny+(c.ky!=null?c.ky:(KY[c.base]!=null?KY[c.base]:0.02))*H+(GL[k]||0),(tc+(c.back!=null?c.back:(BK[c.base]!=null?BK[c.base]:0.012)))*fwd);   /* origine du modele = sommet de l'encoche du nez, face arriere */
  const M0=new THREE.Matrix4().compose(P0,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),fwd<0?Math.PI:0),new THREE.Vector3(s,s,s));
  let ia=HV[0],ib=HV[0],ic=HV[0];for(const v of HV){if(rest[v*3+1]>rest[ia*3+1])ia=v;if(rest[v*3]<rest[ib*3])ib=v;if(rest[v*3]>rest[ic*3])ic=v;}
  const fr=(P)=>{const a=new THREE.Vector3(P[ia*3],P[ia*3+1],P[ia*3+2]),b=new THREE.Vector3(P[ib*3],P[ib*3+1],P[ib*3+2]),cc=new THREE.Vector3(P[ic*3],P[ic*3+1],P[ic*3+2]);
    const ex=cc.clone().sub(b).normalize(),m=b.clone().add(cc).multiplyScalar(0.5),ey=a.clone().sub(m);ey.sub(ex.clone().multiplyScalar(ey.dot(ex))).normalize();const ez=new THREE.Vector3().crossVectors(ex,ey);
    return new THREE.Matrix4().makeBasis(ex,ey,ez).setPosition(m);};
  const Finv=fr(rest).invert(),mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x555555,side:THREE.DoubleSide,transparent:c.debug===2,opacity:c.debug===2?0.45:1,depthWrite:c.debug!==2});
  const m=new THREE.Mesh(geom(THREE,k),mat);m.matrixAutoUpdate=false;m.frustumCulled=false;mesh.add(m);
  const T=new THREE.Matrix4();
  function step(){T.copy(fr(out)).multiply(Finv).multiply(M0);m.matrix.copy(T);m.matrixWorldNeedsUpdate=true;}
  step();
  return {step,mesh:m,dispose(){mesh.remove(m);mat.dispose();}};}
G.attach=attach;
})();
