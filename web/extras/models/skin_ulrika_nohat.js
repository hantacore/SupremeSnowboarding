/* Habillage "Ulrika (sans chapeau)" (v234/v235, extra) : meme maillage, squelette, animations et textures qu'Ulrika (visage d'origine conserve), sans chapeau ni meches pendantes, coiffee d'une coupe au carre (coque de cheveux doree liee a l'os de la tete).
   Le personnage de base n'est jamais modifie : le maillage est reconstruit en copie (cache) a partir de SB.chars.ulrika ; hook SB.skins[k].patch dans rider.js. */
(function(){const SB=window.SB=window.SB||{levels:{}};SB.skins=SB.skins||{};
const P={cut:0,wing:8.5,cx:0.8,cy:159.5,cz:-3,rx:9.8,ry:13.5,rz:12,front:0.5,   /* tete (cm, repere du modele) : centre, demi-axes (crane) */
  ryLow:13.5,jaw:0.2,   /* hauteur sous le centre (menton) et affinement de la machoire (tete en oeuf) */
  eyeY:158.9,ku:0.021,   /* hauteur des yeux (cm) et echelle horizontale : la texture du visage y est calee */
  nose:{x:0.8,y:154.3,sx:1.6,sy:2.0,h:2.1},   /* bosse du nez */
  hair:0.05,         /* epaisseur des cheveux au sommet (fraction du rayon) */
  NL:32,NT:20,
  hairUV:[61/256,135/256,67/256,141/256],      /* zone doree de la texture (u0,v0img,u1,v1img) : cheveux */
  skinUV:[120/256,214/256,136/256,230/256]};  /* zone de peau unie (cou) */
let cache=null;
function b64(s,T){if(typeof s!=="string")return s;const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const HAT=new Set([448,449,450,451,452,453,454,455,456,457,458,459,460,461,462,463,464,465,466,467,468,469,470,471,472,473,474,475,476,477,478,479,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,495,496,497,498,499,500,501,502,503,504,505,506,507,508,509,510,511,512,513,514,515,516,517,518,519,520,521,522,523,524,525,526,527,528,529,530,531,532,533,534,535,536,537,538,539,540,541,542,543,544,545,546,547,548,549,550,551,552,553,554,555,556,557,558,559,560,561,562,563,564,565,566,567,568,569,570,571,572,573,574,592,593,659,671,731,732,733,734,736,738,739,740,742,743,744,745,746,748,750,751,752,754,755]);   /* faces du chapeau (et de son dessous noir) du maillage d'origine, reperees par la texture */
function patch(C0){
  if(cache&&cache.src===C0)return cache.C;
  const nv0=C0.nv,nf0=C0.nf;
  const V=b64(C0.p,Int16Array),I=b64(C0.i,Uint16Array),FM=b64(C0.fm,Uint8Array),UV=b64(C0.uv,Int16Array),BI=b64(C0.bi,Uint8Array),BW=b64(C0.bw,Uint8Array);
  const SK=C0.skin,sn=b64(SK.n,Uint8Array),sb=b64(SK.b,Uint8Array),so=b64(SK.o,Int16Array),sw=b64(SK.w,Uint8Array);
  const headBone=SK.bn.indexOf("Bip01 Head"),rigHead=C0.rig.indexOf("Bip01 Head");
  // ---- 1. faces conservees : tout sauf la peau du visage / chapeau / meches (peau, v de texture >= 0.3, au-dessus du cou) ----
  const keep=[];
  for(let f=0;f<nf0;f++){
    if(FM[f]===3){let cy=0,vv=0,uu=0;for(let k=0;k<3;k++){cy+=V[I[f*3+k]*3+1]/3;vv+=UV[f*6+k*2+1]/4096/3;uu+=UV[f*6+k*2]/4096/3;}
      if(cy>140){let mxx=0;for(let k=0;k<3;k++)mxx=Math.max(mxx,Math.abs(V[I[f*3+k]*3]-0.8));
        let mnz=1e9;for(let k=0;k<3;k++)mnz=Math.min(mnz,V[I[f*3+k]*3+2]);
        if(HAT.has(f)||mxx>P.wing||(cy>155&&mnz>0))continue;}}
    keep.push(f);}
  // ---- 1b. compaction : on ne garde que les sommets encore utilises (sinon le masque de ski mesure l'ancien chapeau) ----
  const remap=new Int32Array(nv0).fill(-1);let nvK=0;{const used=new Uint8Array(nv0);for(const f of keep)for(let k=0;k<3;k++)used[I[f*3+k]]=1;for(let v=0;v<nv0;v++)if(used[v])remap[v]=nvK++;}
  const off=new Uint32Array(nv0+1);for(let v=0;v<nv0;v++)off[v+1]=off[v]+sn[v];
  let nInf=0;for(let v=0;v<nv0;v++)if(remap[v]>=0)nInf+=sn[v];
  // ---- 2. transformation os de la tete : position (axes 3ds : x, y=z modele, z=y modele) <- decalage os (1/64 cm) ; ajustee sur les sommets d'origine 100 % tete ----
  const X=[[0.003,-0.118,0.993],[-0.002,-0.996,-0.113],[1.004,0.001,-0.001]],T=[0.775,1.145,147.937];
  const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2]);return [v[0]/l,v[1]/l,v[2]/l];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const e0=nrm(X[0]);let e1=X[1].map((x,i)=>x-dot(X[1],e0)*e0[i]);e1=nrm(e1);let e2=[e0[1]*e1[2]-e0[2]*e1[1],e0[2]*e1[0]-e0[0]*e1[2],e0[0]*e1[1]-e0[1]*e1[0]];
  if(dot(e2,X[2])<0)e2=e2.map(x=>-x);
  const E=[e0,e1,e2];   // p = sum_r o_r E[r] + T ; E orthonormale => o_r = E[r] . (p - T)
  const toOff=(x,y,z)=>{const p=[x-T[0],z-T[1],y-T[2]];return [0,1,2].map(r=>Math.round(dot(E[r],p)*64));};   // (x,y,z) repere modele en cm -> p 3ds = (x, z, y)
  // ---- 3. visage : ellipsoide en oeuf (crane arrondi, machoire plus etroite), nez en relief ----
  const {NL,NT}=P,NV1=(NT-1)*NL+2,NH=8,NV2=1+NH*NL,NV=NV1+NV2,pos=new Float32Array(NV*3),dirs=new Float32Array(NV*3);
  const pl=(x,y)=>{   // projection plane de face : (x,y cm) -> (u,v) de la texture du visage (ajustee sur le maillage d'origine, largeur resserree)
    const u=0.4752+P.ku*x,dy=y-P.eyeY,v=0.547+(dy<0?0.02501*dy:0.0155*dy);return [u,v];};
  const ell=(dx,dy,dz,k)=>{const jw=1-P.jaw*smooth(0,0.95,-dy);return [P.cx+P.rx*dx*jw*k,P.cy+(dy<0?P.ryLow:P.ry)*dy*k,P.cz+P.rz*dz*jw*k];};
  let n=0;
  const put=(dx,dy,dz)=>{const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;dirs[n*3]=dx;dirs[n*3+1]=dy;dirs[n*3+2]=dz;
    let [x,y,z]=ell(dx,dy,dz,1);
    const N=P.nose,nb=Math.exp(-((x-N.x)**2/(2*N.sx*N.sx)+(y-N.y)**2/(2*N.sy*N.sy)))*(dz<-0.3?1:0);z-=N.h*nb;
    pos[n*3]=x;pos[n*3+1]=y;pos[n*3+2]=z;return n++;};
  const top=put(0,1,0),ring=[];
  for(let i=1;i<NT;i++){const ph=Math.PI*i/NT,row=[];for(let j=0;j<NL;j++){const la=2*Math.PI*j/NL;row.push(put(Math.sin(ph)*Math.sin(la),Math.cos(ph),-Math.sin(ph)*Math.cos(la)));}ring.push(row);}
  const bot=put(0,-1,0);
  const tris=[];   // [a,b,c,type] type 0 = visage, 1 = cheveux
  for(let j=0;j<NL;j++){const j1=(j+1)%NL;tris.push([top,ring[0][j1],ring[0][j],0]);}
  for(let i=0;i<NT-2;i++)for(let j=0;j<NL;j++){const j1=(j+1)%NL,a=ring[i][j],b=ring[i][j1],c=ring[i+1][j1],d=ring[i+1][j];tris.push([a,b,c,0],[a,c,d,0]);}
  for(let j=0;j<NL;j++){const j1=(j+1)%NL;tris.push([bot,ring[NT-2][j],ring[NT-2][j1],0]);}
  // ---- 3b. coque de cheveux : calotte un peu plus grosse, bord (ligne des cheveux) plus bas derriere (nuque) et sur les cotes (oreilles), frange devant ----
  const HK=[[0,0.7],[22,0.69],[40,0.58],[55,0.34],[70,0.15],[85,0.07],[100,0.02],[140,-0.12],[180,-0.18]];   // angle depuis l'avant (deg) -> hauteur du bord (-1..1)
  for(const k of HK)k[1]=(157.5+k[1]*11-P.cy)/P.ry;   /* hauteurs de bord definies pour une tete de centre 157,5 / rayon 11 : reconverties */
  const edge=la=>{let a=Math.abs(((la*180/Math.PI+180)%360+360)%360-180);for(let k=1;k<HK.length;k++)if(a<=HK[k][0]){const t=(a-HK[k-1][0])/(HK[k][0]-HK[k-1][0]);return HK[k-1][1]+(HK[k][1]-HK[k-1][1])*t*t*(3-2*t);}return HK[HK.length-1][1];};
  const htop=put(0,1,0);{const q=ell(0,1,0,1+P.hair);pos[htop*3]=q[0];pos[htop*3+1]=q[1];pos[htop*3+2]=q[2];}
  const hring=[];
  for(let i=1;i<=NH;i++){const row=[];for(let j=0;j<NL;j++){const la=2*Math.PI*j/NL,ph=Math.acos(edge(la))*i/NH;
    const dx=Math.sin(ph)*Math.sin(la),dy=Math.cos(ph),dz=-Math.sin(ph)*Math.cos(la),k=1+0.012+(P.hair-0.012)*(1-smooth(0.25,0.85,i/NH));
    const q=ell(dx,dy,dz,k);q[2]-=P.front*Math.max(0,-dz)*smooth(160,167,P.cy+dy*P.ry);dirs[n*3]=dx;dirs[n*3+1]=dy;dirs[n*3+2]=dz;pos[n*3]=q[0];pos[n*3+1]=q[1];pos[n*3+2]=q[2];row.push(n++);}hring.push(row);}
  for(let j=0;j<NL;j++){const j1=(j+1)%NL;tris.push([htop,hring[0][j1],hring[0][j],1]);}
  for(let i=0;i<NH-1;i++)for(let j=0;j<NL;j++){const j1=(j+1)%NL,a=hring[i][j],b=hring[i][j1],c=hring[i+1][j1],d=hring[i+1][j];tris.push([a,b,c,1],[a,c,d,1]);}
  for(let i=tris.length-1;i>=0;i--)if(tris[i][3]===0)tris.splice(i,1);   /* le visage d'origine est conserve : seule la coque de cheveux est ajoutee */
  // ---- 4. UV ----
  const hu=P.hairUV,su=P.skinUV;
  const nT=tris.length,nfNew=keep.length+nT,nvNew=nvK+NV;
  const i2=new Uint16Array(nfNew*3),fm2=new Uint8Array(nfNew),uv2=new Int16Array(nfNew*6);
  keep.forEach((f,q)=>{for(let k=0;k<3;k++)i2[q*3+k]=remap[I[f*3+k]];fm2[q]=FM[f];uv2.set(UV.subarray(f*6,f*6+6),q*6);});
  const q16=x=>Math.round(Math.max(-7.99,Math.min(7.99,x))*4096);
  tris.forEach((t,k)=>{const q=keep.length+k;fm2[q]=3;
    for(let c=0;c<3;c++){const vi=t[c];i2[q*3+c]=nvK+vi;let u,v;
      if(t[3]===1){   // cheveux : petit rectangle dore de la texture, parcouru selon l'azimut (symetrique, sans couture) et la hauteur (meches)
        const az=Math.abs(Math.atan2(dirs[vi*3],-dirs[vi*3+2]))/Math.PI,el=dirs[vi*3+1]*0.5+0.5;
        u=hu[0]+(hu[2]-hu[0])*az;v=1-(hu[1]+(hu[3]-hu[1])*el);}
      else if(dirs[vi*3+2]<0.2){[u,v]=pl(pos[vi*3],pos[vi*3+1]);u=Math.min(0.69,Math.max(0.3,u));v=Math.min(0.63,v);}
      else{u=(su[0]+su[2])/2;v=1-(su[1]+su[3])/2;}   // arriere de la tete : peau unie (cachee par les cheveux, sauf nuque)
      uv2[q*6+c*2]=q16(u);uv2[q*6+c*2+1]=q16(v);}});
  // ---- 5. sommets, poids (tete 100 %), decalages d'os ----
  const p2=new Int16Array(nvNew*3),restF=new Float32Array(nvNew*3),bi2=new Uint8Array(nvNew*3),bw2=new Uint8Array(nvNew*3);
  const snN=new Uint8Array(nvNew),sbN=new Uint8Array(nInf+NV),soN=new Int16Array((nInf+NV)*3),swN=new Uint8Array(nInf+NV);
  let ki=0;
  for(let v=0;v<nv0;v++){const r=remap[v];if(r<0)continue;
    for(let c=0;c<3;c++){p2[r*3+c]=V[v*3+c];restF[r*3+c]=V[v*3+c]/100;bi2[r*3+c]=BI[v*3+c];bw2[r*3+c]=BW[v*3+c];}
    snN[r]=sn[v];for(let k=off[v];k<off[v+1];k++){sbN[ki]=sb[k];soN[ki*3]=so[k*3];soN[ki*3+1]=so[k*3+1];soN[ki*3+2]=so[k*3+2];swN[ki]=sw[k];ki++;}}
  for(let i=0;i<NV;i++){const v=nvK+i,x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];
    p2[v*3]=Math.round(x);p2[v*3+1]=Math.round(y);p2[v*3+2]=Math.round(z);restF[v*3]=x/100;restF[v*3+1]=y/100;restF[v*3+2]=z/100;
    bi2[v*3]=rigHead;bw2[v*3]=255;snN[v]=1;const o=toOff(x,y,z);sbN[ki]=headBone;soN[ki*3]=o[0];soN[ki*3+1]=o[1];soN[ki*3+2]=o[2];swN[ki]=255;ki++;}
  const C=Object.assign({},C0,{name:C0.name+" (sans chapeau)",nv:nvNew,nf:nfNew,p:p2,i:i2,fm:fm2,uv:uv2,bi:bi2,bw:bw2,restF,skin:{bn:SK.bn,n:snN,b:sbN,o:soN,w:swN}});
  cache={src:C0,C};return C;}
const BOB=Object.assign({cx:0.008,cz:-0.03,rh:0.098,yroot:1.615,yend:0.2,gap:54,prf:[1.03,1.06,1.07,1.04],strands:26,color:0xd9b46a});
SB.skins.ulrika_nh={base:"ulrika",after:"ulrika",name:"Ulrika (sans chapeau)",patch,bob:BOB,gog:{ky:0.09,back:0.04,w:0.95}};   /* gog : reglage du masque de ski pour cette tete (sbgog.js) */
})();
