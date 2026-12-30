/* Coupe au carre animee (v198) - extra : n'altere ni le maillage ni les animations d'origine.
   Des meches (chaines Verlet de 4 particules) accrochees sous le bord du chapeau, tout autour de la tete sauf le visage ;
   gravite, inertie, rappel vers la forme au repos, collision tete / haut du dos ; rendues en rideau (ruban entre meches voisines).
   SB.bob.attach(THREE,{mesh,out,rest,BI,BW,nv,fwd,color,len,stiff,...}) -> {step,mesh,dispose} ; desactivable par ?queue=0. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const M=4,SUB=1/90;
function attach(THREE,c){
  const {mesh,out,rest,BI,BW,nv}=c,fwd=c.fwd||1,K=c.strands||22,GAP=(c.gap!=null?c.gap:58)*Math.PI/180;
  const hw=v=>{let w=0;for(let j=0;j<3;j++)if(BI[v*3+j]===1)w+=BW[v*3+j]/255;return w;},sw=v=>{let w=0;for(let j=0;j<3;j++)if(BI[v*3+j]===0)w+=BW[v*3+j]/255;return w;};
  const HV=[],TV=[];for(let v=0;v<nv;v++){if(hw(v)>0.6)HV.push(v);else if(sw(v)>0.8)TV.push(v);}
  if(HV.length<20)return null;
  let y0=1e9,y1=-1e9,cx=0,cy=0,cz=0;for(const v of HV){const y=rest[v*3+1];y0=Math.min(y0,y);y1=Math.max(y1,y);cx+=rest[v*3];cy+=y;cz+=rest[v*3+2];}
  cx/=HV.length;cy/=HV.length;cz/=HV.length;const H=y1-y0;
  /* profil de rayon horizontal de la tete (tranches) : le bord du chapeau est le maximum dans la moitie haute */
  const NB=24,prof=new Float32Array(NB);for(const v of HV){const b=Math.min(NB-1,Math.floor((rest[v*3+1]-y0)/H*NB)),r=Math.hypot(rest[v*3]-cx,rest[v*3+2]-cz);if(r>prof[b])prof[b]=r;}
  let bb=Math.floor(NB*0.5);for(let b=bb;b<NB;b++)if(prof[b]>prof[bb])bb=b;
  const brimY=y0+(bb+0.5)/NB*H,brimR=prof[bb];
  /* crane : boite englobante des tranches 20-45 % (sous le chapeau, nez compris) -> centre et rayon moyen */
  let sx0=1e9,sx1=-1e9,sz0=1e9,sz1=-1e9;for(const v of HV){const f=(rest[v*3+1]-y0)/H;if(f>0.2&&f<0.45){sx0=Math.min(sx0,rest[v*3]);sx1=Math.max(sx1,rest[v*3]);sz0=Math.min(sz0,rest[v*3+2]);sz1=Math.max(sz1,rest[v*3+2]);}}
  const ccx=c.cx!=null?c.cx:(sx0+sx1)/2,ccz=c.cz!=null?c.cz:(sz0+sz1)/2,rh2=((sx1-sx0)+(sz1-sz0))/4;   /* c.cx/c.cz/c.rh : reglage explicite (tete sans chapeau, v237) */
  const lo=Math.floor(NB*0.2),hi=Math.max(lo+1,bb-2);let rs=[];for(let b=lo;b<=hi;b++)if(prof[b]>0)rs.push(prof[b]);rs.sort((a,b)=>a-b);const rh0=rs.length?rs[Math.floor(rs.length*0.5)]:brimR*0.7;
  const rh=c.rh!=null?c.rh:(sx1>sx0)?rh2:rh0;
  if(c.debug)console.log("bob",{rh,rh0,H,y0,brimY,brimR,rh,prof:Array.from(prof).map(x=>+x.toFixed(3))});
  const yR=(c.yroot!=null?c.yroot:brimY-0.11*H),yE=y0+(c.yend!=null?c.yend:0.02)*H,dy=yR-yE,LEN=c.len||1;
  /* repere de la tete (3 sommets suivis) */
  let ia=HV[0],ib=HV[0],ic=HV[0];for(const v of HV){if(rest[v*3+1]>rest[ia*3+1])ia=v;if(rest[v*3]<rest[ib*3])ib=v;if(rest[v*3]>rest[ic*3])ic=v;}
  const frame=(P,o)=>{const a=new THREE.Vector3(P[ia*3],P[ia*3+1],P[ia*3+2]),b=new THREE.Vector3(P[ib*3],P[ib*3+1],P[ib*3+2]),cc=new THREE.Vector3(P[ic*3],P[ic*3+1],P[ic*3+2]);
    const ex=cc.clone().sub(b).normalize(),m=b.clone().add(cc).multiplyScalar(0.5),ey=a.clone().sub(m);ey.sub(ex.clone().multiplyScalar(ey.dot(ex))).normalize();const ez=new THREE.Vector3().crossVectors(ex,ey);
    o.o=m;o.m=new THREE.Matrix4().makeBasis(ex,ey,ez);return o;};
  const F0=frame(rest,{}),inv0=F0.m.clone().invert(),R0=inv0.clone().setPosition(0,0,0);
  const th0=Math.atan2(0,fwd);   /* direction du visage (espace repos) : +z si fwd>0, -z sinon */
  const th=[];for(let k=0;k<K;k++)th.push(th0+GAP+(Math.PI*2-2*GAP)*k/(K-1));
  const RL=[],prf=c.prf||[1.04,1.16,1.19,1.10];   /* RL[k][j] : point local (repere de la tete) ; rayon relatif de la forme au repos */
  for(let k=0;k<K;k++){const a=th[k],side=Math.abs(Math.sin(a-th0)),ln=(0.9+0.2*side)*LEN,row=[];   /* un peu plus long sur les cotes */
    for(let j=0;j<M;j++){const t=j/(M-1),r=rh*prf[j],y=yR-dy*ln*t;row.push(new THREE.Vector3(ccx+Math.sin(a)*r,y,ccz+Math.cos(a)*r).sub(F0.o).applyMatrix4(R0));}RL.push(row);}
  const segL=RL.map(row=>row.map((p,j)=>j?p.distanceTo(row[j-1]):0));
  const col=new THREE.Color(c.color!=null?c.color:0xd9b46a);
  const P=[],Q=[];for(let k=0;k<K;k++){P.push([]);Q.push([]);for(let j=0;j<M;j++){P[k].push(new THREE.Vector3());Q[k].push(new THREE.Vector3());}}
  let ready=false,tLast=0,acc=0;
  const nvt=K*M,pos=new Float32Array(nvt*3),colA=new Float32Array(nvt*3),idx=[];
  for(let k=0;k<K;k++)for(let j=0;j<M;j++){const f=1-0.28*(1-j/(M-1))+0.06*Math.sin(k*2.3),o=(k*M+j)*3;colA[o]=col.r*f;colA[o+1]=col.g*f;colA[o+2]=col.b*f;}
  for(let k=0;k<K-1;k++)for(let j=0;j<M-1;j++){const a=k*M+j,b=(k+1)*M+j,d=k*M+j+1,e=(k+1)*M+j+1;idx.push(a,b,d,b,e,d);}
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));geo.setAttribute("color",new THREE.BufferAttribute(colA,3));geo.setIndex(idx);
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,shininess:25,specular:0x4a3f2a,side:THREE.DoubleSide});
  const hair=new THREE.Mesh(geo,mat);hair.frustumCulled=false;mesh.add(hair);
  const Mw=new THREE.Matrix4(),Mi=new THREE.Matrix4(),tmp=new THREE.Vector3(),tmp2=new THREE.Vector3(),Rt=new THREE.Matrix4();
  const RW=[];for(let k=0;k<K;k++){RW.push([]);for(let j=0;j<M;j++)RW[k].push(new THREE.Vector3());}
  function step(){
    const now=performance.now()/1000;let dt=ready?now-tLast:0;tLast=now;
    const fr=frame(out,{}),Fm=fr.m;
    mesh.updateWorldMatrix(true,false);Mw.copy(mesh.matrixWorld);Mi.copy(Mw).invert();
    const s=Mw.getMaxScaleOnAxis(),hwd=H*s,gs=hwd/0.23,g=9.81*gs;
    for(let k=0;k<K;k++)for(let j=0;j<M;j++)RW[k][j].copy(RL[k][j]).applyMatrix4(Fm).add(fr.o).applyMatrix4(Mw);
    let hx=0,hy=0,hz=0;for(const v of HV){hx+=out[v*3];hy+=out[v*3+1];hz+=out[v*3+2];}hx/=HV.length;hy/=HV.length;hz/=HV.length;
    const hc=new THREE.Vector3(hx,hy,hz).applyMatrix4(Mw);
    let tx=0,ty=0,tz=0,tn=0,tymax=-1e9;for(const v of TV)tymax=Math.max(tymax,out[v*3+1]);
    for(const v of TV)if(out[v*3+1]>tymax-0.55*H){tx+=out[v*3];ty+=out[v*3+1];tz+=out[v*3+2];tn++;}
    const tc=tn?new THREE.Vector3(tx/tn,ty/tn,tz/tn).applyMatrix4(Mw):null;
    if(!ready||dt>0.2||P[0][0].distanceTo(RW[0][0])>hwd*8){for(let k=0;k<K;k++)for(let j=0;j<M;j++){P[k][j].copy(RW[k][j]);Q[k][j].copy(RW[k][j]);}ready=true;dt=0;}
    acc+=Math.max(0,Math.min(dt,0.05));let n=0;
    while(acc>=SUB&&n<5){acc-=SUB;n++;const d2=SUB*SUB;
      for(let k=0;k<K;k++){const p0=P[k];p0[0].copy(RW[k][0]);Q[k][0].copy(p0[0]);
        for(let j=1;j<M;j++){const p=p0[j],q=Q[k][j];tmp.copy(p).sub(q).multiplyScalar(Math.exp(-3.0*SUB));q.copy(p);p.add(tmp);p.y-=g*d2;
          const kk=Math.min(1,(j===1?0.5:j===2?0.32:0.22)*(c.stiff||1));tmp2.copy(RW[k][j]);p.lerp(tmp2,kk*SUB*5);}}
      for(let it=0;it<4;it++){
        for(let k=0;k<K;k++)for(let j=1;j<M;j++){const a=P[k][j-1],b=P[k][j],L0=segL[k][j]*s;tmp.copy(b).sub(a);const L=tmp.length()||1e-6,df=(L-L0)/L;if(j===1)b.addScaledVector(tmp,-df);else{a.addScaledVector(tmp,df*0.5);b.addScaledVector(tmp,-df*0.5);}}
        for(let k=0;k<K;k++){P[k][0].copy(RW[k][0]);for(let j=1;j<M;j++){const p=P[k][j];
          tmp.copy(p).sub(hc);let L=tmp.length();const R1=rh*s*1.03;if(L<R1&&L>1e-6)p.copy(hc).addScaledVector(tmp,R1/L);
          if(tc&&j===M-1){tmp.copy(p).sub(tc);L=tmp.length();const R2=hwd*0.45;if(L<R2&&L>1e-6)p.copy(tc).addScaledVector(tmp,R2/L);}}}
      }
    }
    for(let k=0;k<K;k++)for(let j=0;j<M;j++){tmp.copy(P[k][j]).applyMatrix4(Mi);const o=(k*M+j)*3;pos[o]=tmp.x;pos[o+1]=tmp.y;pos[o+2]=tmp.z;}
    geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  }
  return {step,mesh:hair,dispose(){mesh.remove(hair);geo.dispose();mat.dispose();}};
}
SB.bob={attach,enabled:!/[?&]queue=0/.test(location.search)};
})();
