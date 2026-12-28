/* Masques de ski (v209) - extra : n'altere ni le maillage ni les animations d'origine.
   Un masque (extras/models/goggles.js, 5 modeles) est accroche a la tete du personnage : il suit le repere de la tete (3 sommets suivis, comme sbbob.js),
   place sur les yeux d'apres la forme de la tete au repos. Choix : SB.gog.pref() (ecran d'accueil, "Masque"), "" = aucun.
   SB.gog.attach(THREE,{mesh,out,rest,BI,BW,nv,fwd,model,eye,w,push,dy}) -> {step,dispose} ; desactivable par ?masque=0. */
(function(){
const SB=window.SB=window.SB||{levels:{}},G=SB.gog={enabled:!/[?&]masque=0/.test(location.search),geo:{}};
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
const EYE={keith:0.5};   /* hauteur des yeux (fraction de la hauteur de tete, chapeau et cheveux compris), 0.58 par defaut */
G.names=()=>Object.keys(SB.goggles||{});
G.pref=()=>{try{const v=localStorage.getItem("sb_goggles")||"";return SB.goggles&&SB.goggles[v]?v:"";}catch(e){return "";}};
G.set=v=>{try{localStorage.setItem("sb_goggles",v||"");}catch(e){}};
function geom(THREE,k){if(G.geo[k])return G.geo[k];const d=SB.goggles[k],g=new THREE.BufferGeometry(),p=dec(d.p,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/10000;
  const c=dec(d.c,Uint8Array),cf=new Float32Array(c.length);for(let i=0;i<c.length;i++)cf[i]=Math.pow(c[i]/255,2.2);
  g.setAttribute("position",new THREE.BufferAttribute(f,3));g.setAttribute("color",new THREE.BufferAttribute(cf,3));g.setIndex(new THREE.BufferAttribute(dec(d.i,Uint16Array),1));g.computeVertexNormals();return G.geo[k]=g;}
function attach(THREE,c){
  const {mesh,out,rest,BI,BW,nv}=c,fwd=c.fwd||1,k=c.model;if(!SB.goggles||!SB.goggles[k])return null;
  const hw=v=>{let w=0;for(let j=0;j<3;j++)if(BI[v*3+j]===1)w+=BW[v*3+j]/255;return w;};
  const HV=[];for(let v=0;v<nv;v++)if(hw(v)>0.6)HV.push(v);if(HV.length<20)return null;
  let y0=1e9,y1=-1e9;for(const v of HV){y0=Math.min(y0,rest[v*3+1]);y1=Math.max(y1,rest[v*3+1]);}const H=y1-y0,eye=y0+(c.eye!=null?c.eye:(EYE[c.base]||0.58))*H;
  /* tranche des yeux : largeur de la tete, centre, surface avant (face = direction fwd sur Z) */
  let x0=1e9,x1=-1e9;const zs=[];for(const v of HV){const y=rest[v*3+1];if(Math.abs(y-eye)<0.07*H)zs.push(rest[v*3+2]*fwd);if(y<eye-0.04*H&&y>eye-0.2*H){x0=Math.min(x0,rest[v*3]);x1=Math.max(x1,rest[v*3]);}}   /* largeur mesuree sous les yeux (joues) : le bord du chapeau ne compte pas */
  if(zs.length<8||x1<=x0)return null;zs.sort((a,b)=>a-b);const zf=zs[Math.floor(zs.length*0.8)]*fwd,cx=(x0+x1)/2,wd=x1-x0;
  const s=(c.w!=null?c.w:1.3)*wd/SB.goggles[k].w;   /* largeur du masque = largeur de la tete aux yeux x w */
  const dz=SB.goggles[k].b[1][2]*s,push=c.push!=null?c.push:0.25;   /* push : part de la profondeur (demi-masque) dont la lentille depasse de la face */
  if(c.debug)console.log("gog "+JSON.stringify({H,y0,eye,x0,x1,wd,zf,cx,s,dz,n:zs.length},(k,v)=>typeof v==="number"?+v.toFixed(3):v));
  const P0=new THREE.Vector3(cx,eye+(c.dy||0)*H,zf+fwd*dz*(push-1));
  const M0=new THREE.Matrix4().compose(P0,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),fwd<0?Math.PI:0),new THREE.Vector3(s,s,s));
  let ia=HV[0],ib=HV[0],ic=HV[0];for(const v of HV){if(rest[v*3+1]>rest[ia*3+1])ia=v;if(rest[v*3]<rest[ib*3])ib=v;if(rest[v*3]>rest[ic*3])ic=v;}
  const fr=(P)=>{const a=new THREE.Vector3(P[ia*3],P[ia*3+1],P[ia*3+2]),b=new THREE.Vector3(P[ib*3],P[ib*3+1],P[ib*3+2]),cc=new THREE.Vector3(P[ic*3],P[ic*3+1],P[ic*3+2]);
    const ex=cc.clone().sub(b).normalize(),m=b.clone().add(cc).multiplyScalar(0.5),ey=a.clone().sub(m);ey.sub(ex.clone().multiplyScalar(ey.dot(ex))).normalize();const ez=new THREE.Vector3().crossVectors(ex,ey);
    return new THREE.Matrix4().makeBasis(ex,ey,ez).setPosition(m);};
  const Finv=fr(rest).invert(),mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:60,specular:0x555555,side:THREE.DoubleSide});
  const m=new THREE.Mesh(geom(THREE,k),mat);m.matrixAutoUpdate=false;m.frustumCulled=false;mesh.add(m);
  const T=new THREE.Matrix4();
  function step(){T.copy(fr(out)).multiply(Finv).multiply(M0);m.matrix.copy(T);m.matrixWorldNeedsUpdate=true;}
  step();
  return {step,mesh:m,dispose(){mesh.remove(m);mat.dispose();}};}
G.attach=attach;
})();
