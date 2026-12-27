/* Queue de cheval animee (v191) - extra : n'altere ni le maillage ni les animations d'origine.
   Une chaine de particules (Verlet) accrochee a l'arriere de la tete du personnage : gravite, inertie, trainee de l'air, rappel doux
   vers la position de repos et collision avec la tete et le haut du dos ; rendue en tube (BufferGeometry mise a jour a chaque image).
   SB.hair.attach(THREE,{mesh,out,rest,BI,BW,nv,color,fwd}) -> {step()} ; desactivable par ?queue=0. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const N0=8,SIDES=6,SUB=1/90;
function attach(THREE,c){
  const {mesh,out,rest,BI,BW,nv}=c,fwd=c.fwd||1,N=c.n||N0;
  const hw=v=>{let w=0;for(let j=0;j<3;j++)if(BI[v*3+j]===1)w+=BW[v*3+j]/255;return w;},sw=v=>{let w=0;for(let j=0;j<3;j++)if(BI[v*3+j]===0)w+=BW[v*3+j]/255;return w;};
  const HV=[],TV=[];for(let v=0;v<nv;v++){if(hw(v)>0.6)HV.push(v);else if(sw(v)>0.8)TV.push(v);}
  if(HV.length<20)return null;
  let y0=1e9,y1=-1e9,cx=0,cy=0,cz=0;for(const v of HV){const y=rest[v*3+1];y0=Math.min(y0,y);y1=Math.max(y1,y);cx+=rest[v*3];cy+=y;cz+=rest[v*3+2];}
  cx/=HV.length;cy/=HV.length;cz/=HV.length;const H=y1-y0;
  /* ancre : surface arriere du crane (cote opposé au visage), a ~30 % de la hauteur de la tete */
  const ay=y0+(c.y!=null?c.y:0.30)*H;let zb=fwd>0?1e9:-1e9;for(const v of HV)if(Math.abs(rest[v*3+1]-ay)<0.08*H)zb=fwd>0?Math.min(zb,rest[v*3+2]):Math.max(zb,rest[v*3+2]);
  const anchR=[cx+(c.side||0)*H,ay,zb+fwd*(0.03+(c.zin||0))*H];   /* side : decalage lateral (tresses / couettes), zin : recul de l'ancre vers l'avant sur les cotes du crane */
  /* repere de la tete : 3 sommets (haut, gauche, droite) suivis dans la pose courante */
  let ia=HV[0],ib=HV[0],ic=HV[0];for(const v of HV){if(rest[v*3+1]>rest[ia*3+1])ia=v;if(rest[v*3]<rest[ib*3])ib=v;if(rest[v*3]>rest[ic*3])ic=v;}
  const frame=(P,o)=>{const a=new THREE.Vector3(P[ia*3],P[ia*3+1],P[ia*3+2]),b=new THREE.Vector3(P[ib*3],P[ib*3+1],P[ib*3+2]),cc=new THREE.Vector3(P[ic*3],P[ic*3+1],P[ic*3+2]);
    const ex=cc.clone().sub(b).normalize(),m=b.clone().add(cc).multiplyScalar(0.5),ey=a.clone().sub(m);ey.sub(ex.clone().multiplyScalar(ey.dot(ex))).normalize();const ez=new THREE.Vector3().crossVectors(ex,ey);
    o.o=m;o.m=new THREE.Matrix4().makeBasis(ex,ey,ez);return o;};
  const F0=frame(rest,{}),inv0=F0.m.clone().invert(),aLoc=new THREE.Vector3(...anchR).sub(F0.o).applyMatrix4(inv0.clone().setPosition(0,0,0));   /* ancre dans le repere de la tete */
  const dd=c.dir||[0,-0.45,1],dirLoc=new THREE.Vector3(dd[0],dd[1],dd[2]*-fwd).normalize(),STF=c.stiff||1,LEN=c.len||1;   /* direction de repos : vers l'arriere et un peu vers le bas, dans le repere de la tete */
  const col=new THREE.Color(c.color!=null?c.color:0x1e1713),tie=new THREE.Color(c.tie!=null?c.tie:0x56701f);
  /* particules */
  const P=[],Q=[];for(let i=0;i<N;i++){P.push(new THREE.Vector3());Q.push(new THREE.Vector3());}
  let ready=false,tLast=0,acc=0,aHas=false;const aPrev=new THREE.Vector3(),aS=new THREE.Vector3();
  /* geometrie : tube N x SIDES */
  const nvt=N*SIDES,pos=new Float32Array(nvt*3),nor=new Float32Array(nvt*3),colA=new Float32Array(nvt*3),idx=[];
  for(let i=0;i<N;i++)for(let s=0;s<SIDES;s++){let cc=(c.tieEnd?i===N-1:i===1)?tie:col;const bf=(c.band&&i>1&&i<N-1&&(i>>1&1))?0.68:1;colA[(i*SIDES+s)*3]=cc.r*bf;colA[(i*SIDES+s)*3+1]=cc.g*bf;colA[(i*SIDES+s)*3+2]=cc.b*bf;   /* band : alternance claire/sombre = tresse */}
  for(let i=0;i<N-1;i++)for(let s=0;s<SIDES;s++){const a=i*SIDES+s,b=i*SIDES+(s+1)%SIDES,d=(i+1)*SIDES+s,e=(i+1)*SIDES+(s+1)%SIDES;idx.push(a,b,d,b,e,d);}
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));geo.setAttribute("normal",new THREE.BufferAttribute(nor,3));geo.setAttribute("color",new THREE.BufferAttribute(colA,3));geo.setIndex(idx);
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x3a2f27,side:THREE.DoubleSide});
  const hair=new THREE.Mesh(geo,mat);hair.frustumCulled=false;mesh.add(hair);
  const Mw=new THREE.Matrix4(),Mi=new THREE.Matrix4(),F=new THREE.Matrix4(),tmp=new THREE.Vector3(),tmp2=new THREE.Vector3(),ew=new THREE.Vector3();
  const TH_=c.thick||1,rad=(t,h)=>TH_*h*(0.042+0.04*Math.sin(Math.PI*Math.min(1,t*0.9+0.12))*(1-0.55*t*t));
  function step(){
    const now=performance.now()/1000;let dt=ready?now-tLast:0;tLast=now;
    const fr=frame(out,{});F.copy(fr.m);
    const aCur=new THREE.Vector3().copy(aLoc).applyMatrix4(F.clone().setPosition(0,0,0)).add(fr.o);          /* ancre (espace du maillage) */
    const dirCur=dirLoc.clone().applyMatrix4(F.clone().setPosition(0,0,0)).normalize();
    mesh.updateWorldMatrix(true,false);Mw.copy(mesh.matrixWorld);Mi.copy(Mw).invert();
    const s=Mw.getMaxScaleOnAxis(),hwd=H*s,gs=hwd/0.23,seg=hwd*0.19*LEN,g=9.81*gs;
    const aW=aCur.clone().applyMatrix4(Mw),dW=dirCur.clone().transformDirection(Mw);
    /* spheres de collision (monde) : tete et haut du dos */
    let hx=0,hy=0,hz=0;for(const v of HV){hx+=out[v*3];hy+=out[v*3+1];hz+=out[v*3+2];}hx/=HV.length;hy/=HV.length;hz/=HV.length;
    const hc=new THREE.Vector3(hx,hy,hz).applyMatrix4(Mw);
    let tx=0,ty=0,tz=0,tn=0,tymax=-1e9;for(const v of TV)tymax=Math.max(tymax,out[v*3+1]);
    for(const v of TV)if(out[v*3+1]>tymax-0.55*H){tx+=out[v*3];ty+=out[v*3+1];tz+=out[v*3+2];tn++;}
    const tc=tn?new THREE.Vector3(tx/tn,ty/tn,tz/tn).applyMatrix4(Mw):null;
    if(!ready||P[0].distanceTo(aW)>hwd*8){for(let i=0;i<N;i++){P[i].copy(aW).addScaledVector(dW,seg*i);P[i].y-=0.0;Q[i].copy(P[i]);}ready=true;dt=0;}
    acc+=Math.max(0,Math.min(dt,0.05));let n=0;const ns=Math.max(1,Math.min(5,Math.floor(acc/SUB))),a0=aPrev.clone();if(!aHas){a0.copy(aW);aHas=true;}
    while(acc>=SUB&&n<5){acc-=SUB;n++;const d2=SUB*SUB;
      aS.copy(a0).lerp(aW,n/ns);P[0].copy(aS);   /* l'ancre avance par petits pas : pas d'etirement a grande vitesse */
      for(let i=1;i<N;i++){const p=P[i],q=Q[i];tmp.copy(p).sub(q).multiplyScalar(Math.exp(-2.2*SUB));   /* inertie amortie */
        ew.copy(tmp).multiplyScalar(-0.9*SUB*(1+0.0));                    /* trainee de l'air (relative a l'air immobile) */
        q.copy(p);p.add(tmp).add(ew);p.y-=g*d2;
        const k=Math.min(1,(i<=1?0.55:i===2?0.25:i===3?0.1:0.02)*STF);                      /* rappel doux vers la position de repos (racine plus raide) */
        tmp2.copy(aS).addScaledVector(dW,seg*i);p.lerp(tmp2,k*SUB*5);}
      for(let it=0;it<6;it++){
        for(let i=1;i<N;i++){const a=P[i-1],b=P[i];tmp.copy(b).sub(a);const L=tmp.length()||1e-6,df=(L-seg)/L;if(i===1)b.addScaledVector(tmp,-df);else{a.addScaledVector(tmp,df*0.5);b.addScaledVector(tmp,-df*0.5);}}
        P[0].copy(aS);
        for(let i=3;i<N;i++){const p=P[i];
          tmp.copy(p).sub(hc);let L=tmp.length();const R1=hwd*0.5;if(L<R1&&L>1e-6)p.copy(hc).addScaledVector(tmp,R1/L);
          if(tc){tmp.copy(p).sub(tc);L=tmp.length();const R2=hwd*0.82;if(L<R2&&L>1e-6)p.copy(tc).addScaledVector(tmp,R2/L);}}
      }
    }
    aPrev.copy(aW);
    /* rendu : positions relatives a l'ancre courante, rapportees dans l'espace du maillage */
    const lin=new THREE.Matrix4().copy(Mi).setPosition(0,0,0);
    const pl=[];for(let i=0;i<N;i++)pl.push(tmp.clone().copy(P[i]).sub(aW).applyMatrix4(lin).add(aCur));
    for(let i=0;i<N;i++){
      const tg=(i<N-1?pl[i+1].clone().sub(pl[i]):pl[i].clone().sub(pl[i-1])).normalize(),
        u=Math.abs(tg.y)<0.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0),bx=new THREE.Vector3().crossVectors(tg,u).normalize(),by=new THREE.Vector3().crossVectors(tg,bx);
      const r=rad(i/(N-1),H);
      for(let k=0;k<SIDES;k++){const a=k/SIDES*Math.PI*2,cx2=Math.cos(a),cy2=Math.sin(a),o=(i*SIDES+k)*3;
        const nx=bx.x*cx2+by.x*cy2,ny=bx.y*cx2+by.y*cy2,nz=bx.z*cx2+by.z*cy2;
        pos[o]=pl[i].x+nx*r;pos[o+1]=pl[i].y+ny*r;pos[o+2]=pl[i].z+nz*r;nor[o]=nx;nor[o+1]=ny;nor[o+2]=nz;}}
    geo.attributes.position.needsUpdate=true;geo.attributes.normal.needsUpdate=true;
  }
  return {step,mesh:hair,dispose(){mesh.remove(hair);geo.dispose();mat.dispose();}};
}
SB.hair={attach,enabled:!/[?&]queue=0/.test(location.search)};
})();
