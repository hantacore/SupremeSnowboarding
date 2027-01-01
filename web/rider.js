/* Rider : personnage .hx decode (maillage + influences .skn) pose par un rig simplifie de 12 os.
   Coordonnees modele : metres, Y vertical, le personnage regarde vers -Z, la planche est le long de X. */
(function(){
"use strict";
const SB=window.SB=window.SB||{levels:{}};
const dec=(s,T)=>{if(typeof s!=="string")return s;const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
const PAL={
  mike:{veste:0xff8a1f,pantalon:0x1d2b52,bottes:0x222222,gants:0x333333,peau:0xe8bd96},
  akiko:{veste:0xe84a8a,pantalon:0xf0f0f0,bottes:0x222222,gants:0x333333,peau:0xf0d0b0},
  karl:{veste:0xd23b2e,pantalon:0x2b2b33,bottes:0x222222,gants:0x333333,peau:0xe8bd96},
  keith:{veste:0x2faa4a,pantalon:0x3a3f4a,bottes:0x222222,gants:0x333333,peau:0xd9a87e},
  ulrika:{veste:0x7a4ee0,pantalon:0x20233a,bottes:0x222222,gants:0x333333,peau:0xf0d0b0},
  vincent:{veste:0x2a9dd8,pantalon:0xdadada,bottes:0x222222,gants:0x333333,peau:0xc99572}};
const PARENT=[-1,0,0,2,0,4,-1,6,7,-1,9,10]; // thighs : fils du bassin (pseudo-noeud)
function make(THREE,key,boardKey,opts){
  const skin=SB.skins&&SB.skins[key],bk0=skin?skin.base:key;   // habillage (Bulk_N, guide) : maillage, squelette et animations du personnage de base, textures veste/pantalon propres
  let C=SB.chars&&SB.chars[bk0];if(!C)return null;
  if(skin&&skin.patch)try{C=skin.patch(C)||C;}catch(e){console.warn("habillage : maillage modifie",e);}   /* v234 : un habillage peut fournir un maillage modifie (copie : le personnage de base reste intact), ex. Ulrika sans chapeau */
  const CF=C.cfg||{us:0.01,bo:[0,0,0],bs:[1,1,1]},KK=(CF.us||0.01)/0.01,BO=CF.bo||[0,0,0],BS=CF.bs||[1,1,1];   /* plrcnf.txt du personnage : uniform_scale (echelle de tout le personnage), board_offset / board_scale (planche, repere du modele : x = longueur) */
  const V=dec(C.p,Int16Array),BI=dec(C.bi,Uint8Array),BW=dec(C.bw,Uint8Array);
  const nv=C.nv,nf=C.nf,pal=PAL[bk0]||PAL.mike,J=C.rig.map(n=>C.joints[n]);
  for(const [a,b] of [[2,4],[3,5],[6,9],[7,10],[8,11]]){ // os absent : symetrique de l'os oppose
    if(!J[a]&&J[b])J[a]=[2*J[0][0]-J[b][0],J[b][1],J[b][2]];if(!J[b]&&J[a])J[b]=[2*J[0][0]-J[a][0],J[a][1],J[a][2]];}
  // faces triees par materiau (un groupe par role) + UV, pour les textures
  const I0=dec(C.i,Uint16Array),FM0=dec(C.fm,Uint8Array),UV0=C.uv?dec(C.uv,Int16Array):null,ord=[...Array(nf).keys()].sort((x,y)=>FM0[x]-FM0[y]||x-y);
  const I=new Uint16Array(nf*3),FM=new Uint8Array(nf),UV=new Float32Array(nf*6),groups=[];
  ord.forEach((o,f)=>{I.set(I0.subarray(o*3,o*3+3),f*3);FM[f]=FM0[o];if(UV0)for(let k=0;k<6;k++)UV[f*6+k]=UV0[o*6+k]/4096;
    if(!groups.length||groups[groups.length-1].m!==FM[f])groups.push({m:FM[f],s:f,n:0});groups[groups.length-1].n++;});
  const rest=new Float32Array(nv*3);for(let i=0;i<nv*3;i++)rest[i]=V[i]/100;if(C.restF)rest.set(C.restF);
  const pos=new Float32Array(nf*9),col=new Float32Array(nf*9);
  for(let f=0;f<nf;f++){const c=new THREE.Color(pal[C.roles[FM[f]]]||0xcccccc);for(let k=0;k<3;k++){col[f*9+k*3]=c.r;col[f*9+k*3+1]=c.g;col[f*9+k*3+2]=c.b;}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(new Float32Array(nf*9),3));g.setAttribute("color",new THREE.BufferAttribute(col,3));
  const TX=SB.tex||{},hasTex=!!(UV0&&(TX[key+"_veste"]||TX[bk0+"_veste"])),mats=[];
  if(hasTex){g.setAttribute("uv",new THREE.BufferAttribute(UV,2));
    const ld=(role)=>{const u=TX[key+"_"+role]||TX[bk0+"_"+role];if(!u)return null;SB._tc=SB._tc||{};if(SB._tc[u])return SB._tc[u];const t=new THREE.TextureLoader().load(u);t.anisotropy=4;return SB._tc[u]=t;};
    const ids=[...new Set(groups.map(x=>x.m))];
    const ldb=(role)=>{const BM=SB.bump,u=BM&&(BM[key+"_"+role]||BM[bk0+"_"+role]);if(!u||!(SB.bumpScale>0))return null;SB._bc=SB._bc||{};if(SB._bc[u])return SB._bc[u];const t=new THREE.TextureLoader().load(u);t.anisotropy=4;return SB._bc[u]=t;};
    for(const gr of groups){const role=C.roles[gr.m],map=ld(role),bm=map?ldb(role):null;mats.push(map?new THREE.MeshPhongMaterial({map,shininess:6,specular:0x111111,flatShading:false,bumpMap:bm,bumpScale:bm?SB.bumpScale*(role==="peau"?0.35:1):0}):new THREE.MeshPhongMaterial({vertexColors:true,shininess:5,specular:0x111111}));g.addGroup(gr.s*3,gr.n*3,mats.length-1);}}
  const mesh=new THREE.Mesh(g,hasTex?mats:new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:5,specular:0x111111}));mesh.frustumCulled=false;
  const root=new THREE.Group(),inner=new THREE.Group();root.add(inner);root.scale.z=-1;inner.add(mesh);
  // planche
  const B=SB.boards&&(SB.boards[boardKey]||SB.boards[Object.keys(SB.boards)[0]]);let board=null,topY=0.05;
  if(B){
    const bp=dec(B.p,Int16Array),bi=dec(B.i,Uint16Array),n=bi.length,P=new Float32Array(n*3),Cc=new Float32Array(n*3),top=new THREE.Color(B.col),bot=new THREE.Color(0x202428);
    for(let f=0;f<n/3;f++){const a=[0,1,2].map(k=>bi[f*3+k]);for(let k=0;k<3;k++)for(let c=0;c<3;c++)P[f*9+k*3+c]=bp[a[k]*3+c]/100*BS[c]+(c===0?BO[0]:c===2?BO[2]:0);   /* board_scale puis board_offset (x, z ; la hauteur suit les pieds) */
      const u=[P[f*9+3]-P[f*9],P[f*9+4]-P[f*9+1],P[f*9+5]-P[f*9+2]],v=[P[f*9+6]-P[f*9],P[f*9+7]-P[f*9+1],P[f*9+8]-P[f*9+2]],ny=u[2]*v[0]-u[0]*v[2];
      const cc=ny>0?top:bot;for(let k=0;k<3;k++){Cc[f*9+k*3]=cc.r;Cc[f*9+k*3+1]=cc.g;Cc[f*9+k*3+2]=cc.b;}}
    let bg=new THREE.BufferGeometry();bg.setAttribute("position",new THREE.BufferAttribute(P,3));bg.setAttribute("color",new THREE.BufferAttribute(Cc,3));bg.computeVertexNormals();
    let bmat=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:30,specular:0x333333});
    if(B.uv&&B.tex){const u=dec(B.uv,Int16Array),UVb=new Float32Array(u.length);for(let k=0;k<u.length;k++)UVb[k]=u[k]/B.us;bg.setAttribute("uv",new THREE.BufferAttribute(UVb,2));bg.deleteAttribute("color");
      SB._bt=SB._bt||{};const t=SB._bt[boardKey]||(SB._bt[boardKey]=new THREE.TextureLoader().load(B.tex));t.anisotropy=4;bmat=new THREE.MeshPhongMaterial({map:t,flatShading:true,shininess:40,specular:0x333333});
      const ev=SB.fxEnv&&SB.fxEnv(THREE,"enviSoft");if(ev){bmat.envMap=ev;bmat.combine=THREE.AddOperation;bmat.reflectivity=0.5;}   /* v151 : reflet additif d'origine (envmap_texture = ENVI_soft) */}
    if(SB.boardSmooth){bg=SB.tessGeo(THREE,SB.smoothGeo(bg,SB.boardAngle));bmat.flatShading=false;bmat.needsUpdate=true;}   /* v201 : planche moins facettee (tranche arrondie) : normales lissees par angle puis une subdivision PN ; ?bsmooth=0 = rendu d'origine */
    board=new THREE.Mesh(bg,bmat);board.frustumCulled=false;inner.add(board);topY=B.b[4]*BS[1];
  }
  mesh.position.y=topY-0.01;mesh.scale.setScalar(KK);   /* uniform_scale / 0,01 : taille du personnage */
  const M=[];for(let i=0;i<13;i++)M.push(new THREE.Matrix4());
  const a1=new THREE.Matrix4(),a2=new THREE.Matrix4(),a3=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler(),v3=new THREE.Vector3();
  const piv=(P,rx,ry,rz,out)=>{ // T(p) * R * T(-p)
    eu.set(rx,ry,rz,"YXZ");q.setFromEuler(eu);out.makeRotationFromQuaternion(q);
    v3.set(P[0],P[1],P[2]);const t=v3.clone().applyMatrix4(out);out.setPosition(P[0]-t.x,P[1]-t.y,P[2]-t.z);return out;};
  const hipP=[(J[6][0]+J[9][0])/2,(J[6][1]+J[9][1])/2,(J[6][2]+J[9][2])/2];
  const Lt=Math.hypot(J[7][1]-J[6][1],J[7][2]-J[6][2]),Lc=Math.hypot(J[8][1]-J[7][1],J[8][2]-J[7][2]);
  const out=new Float32Array(nv*3);let HAIR=null,GOG=null;   /* queue de cheval (extras/lib/sbhair.js) */
  const P0={crouch:0,lean:0,twist:0,armL:1.15,armR:1.15,armFwd:0.5,bend:0.9,headYaw:0,roll:0};
  const S=[];for(let i=0;i<12;i++)S.push(new THREE.Matrix4());
  const hip=new THREE.Matrix4(),tor=new THREE.Matrix4();
  function pose(p){
    p=Object.assign({},P0,p);
    const a=0.15+0.65*p.crouch,k=0.25+1.25*p.crouch; // flexion hanche / genou
    const drop=(Lt+Lc)-(Lt*Math.cos(a)+Lc*Math.cos(a-k)),sh=Lt*Math.sin(a)+Lc*Math.sin(a-k);
    hip.makeTranslation(0,-drop,sh);
    tor.copy(hip).multiply(piv(hipP,-(0.12+0.35*p.lean+0.25*p.crouch),p.twist*0.5,0,a1));S[0].copy(tor);
    S[1].copy(S[0]).multiply(piv(J[1],0.12,p.headYaw-p.twist*0.35,0,a2));
    S[2].copy(S[0]).multiply(piv(J[2],-p.armFwd*0.6,0,-p.armL,a2));   // bras gauche (+x)
    S[3].copy(S[2]).multiply(piv(J[3],-p.bend,0,0,a2));
    S[4].copy(S[0]).multiply(piv(J[4],-p.armFwd*0.6,0,p.armR,a2));    // bras droit (-x)
    S[5].copy(S[4]).multiply(piv(J[5],-p.bend,0,0,a2));
    for(const [t,c,f] of [[6,7,8],[9,10,11]]){
      S[t].copy(hip).multiply(piv(J[t],a,0,0,a2));
      S[c].copy(S[t]).multiply(piv(J[c],-k,0,0,a2));
      S[f].copy(S[c]).multiply(piv(J[f],-(a-k),0,0,a2));
    }
    const e=[];for(let b=0;b<12;b++)e.push(S[b].elements);
    for(let v=0;v<nv;v++){
      const x=rest[v*3],y=rest[v*3+1],z=rest[v*3+2];let ox=0,oy=0,oz=0;
      for(let j=0;j<3;j++){const w=BW[v*3+j]/255;if(!w)continue;const m=e[BI[v*3+j]];
        ox+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);oy+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);oz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);}
      out[v*3]=ox;out[v*3+1]=oy;out[v*3+2]=oz;}
    finish();
  }
  const RSM=SB.flatProps?0:(SB.riderAngle||60),RCOS=Math.cos(RSM*Math.PI/180),FN=new Float32Array(nf*3),ADJ=[];
  if(RSM){for(let v=0;v<nv;v++)ADJ.push([]);for(let f=0;f<nf;f++)for(let k2=0;k2<3;k2++)ADJ[I[f*3+k2]].push(f);}
  function finish(){
    const P=pos,N=g.attributes.normal.array;
    for(let f=0;f<nf;f++){
      for(let k2=0;k2<3;k2++){const i=I[f*3+k2]*3;P[f*9+k2*3]=out[i];P[f*9+k2*3+1]=out[i+1];P[f*9+k2*3+2]=out[i+2];}
      const ux=P[f*9+3]-P[f*9],uy=P[f*9+4]-P[f*9+1],uz=P[f*9+5]-P[f*9+2],vx=P[f*9+6]-P[f*9],vy=P[f*9+7]-P[f*9+1],vz=P[f*9+8]-P[f*9+2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;FN[f*3]=nx;FN[f*3+1]=ny;FN[f*3+2]=nz;nx/=l;ny/=l;nz/=l;
      for(let k2=0;k2<3;k2++){N[f*9+k2*3]=nx;N[f*9+k2*3+1]=ny;N[f*9+k2*3+2]=nz;}
    }
    if(RSM){   /* normales lissees : chaque coin prend la moyenne (ponderee par l'aire) des faces voisines dont l'angle reste sous RSM degres ; ?flat=1 = facettes, ?rsmooth=deg */
      for(let f=0;f<nf;f++){const fx=FN[f*3],fy=FN[f*3+1],fz=FN[f*3+2],fl=Math.hypot(fx,fy,fz)||1;
        for(let k2=0;k2<3;k2++){let sx=0,sy=0,sz=0;const ls=ADJ[I[f*3+k2]];
          for(let q=0;q<ls.length;q++){const h=ls[q],hx=FN[h*3],hy=FN[h*3+1],hz=FN[h*3+2],hl=Math.hypot(hx,hy,hz)||1;if((hx*fx+hy*fy+hz*fz)/(hl*fl)>=RCOS){sx+=hx;sy+=hy;sz+=hz;}}
          const l2=Math.hypot(sx,sy,sz)||1;N[f*9+k2*3]=sx/l2;N[f*9+k2*3+1]=sy/l2;N[f*9+k2*3+2]=sz/l2;}}
    }
    g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;
    if(HAIR)HAIR.step();if(GOG)GOG.step();
  }
  // ---------- squelette complet (animations originales .skl) ----------
  const setN=(bk0==="akiko"||bk0==="ulrika")?"1":"2",A=SB.anims&&SB.anims[setN],SK=C.skin;
  let anim=null,hasAnim=false,lift=0,susp=0;   // susp : suspension des jambes (m, + = corps plus haut que la planche) : les pieds restent sur la planche, le haut du corps reste stable
  if(A&&SK){
    const nb=A.bones.length,par=A.par,vb=A.vb,vbi=new Int8Array(nb).fill(-1);vb.forEach((b,i)=>vbi[b]=i);
    const bmap=SK.bn.map(n=>{const i=A.bones.indexOf(n);return i<0?0:i;});
    const cnt=dec(SK.n,Uint8Array),sbi=dec(SK.b,Uint8Array),so=dec(SK.o,Int16Array),sw=dec(SK.w,Uint8Array);
    const vs=new Uint32Array(nv+1);for(let v=0;v<nv;v++)vs[v+1]=vs[v]+cnt[v];
    const CL={};
    {const cc=SB.animsCustom&&SB.animsCustom[setN];if(cc)for(const n in cc)A.clips[n]=cc[n];}   /* v144 : clips crees dans l'editeur d'animations (models/anims_custom.js), format identique aux clips d'origine */
    const clip=n=>{let c=CL[n];if(c)return c;const e=A.clips[n];if(!e)return null;
      c={f:e.f,bp:e.bp,q:dec(e.q,Int16Array),p:dec(e.p,Int16Array),dur:Math.max(0.04,(e.f-1)*0.04)};return CL[n]=c;};
    const iL=A.bones.indexOf("Bip01 L Foot"),iR=A.bones.indexOf("Bip01 R Foot");
    const lq=new Float64Array(nb*4),lp=new Float64Array(nb*3),Rw=new Float64Array(nb*9),Pw=new Float64Array(nb*3);
    const q2m=(x,y,z,w,o,m)=>{const xx=x*x,yy=y*y,zz=z*z,xy=x*y,xz=x*z,yz=y*z,wx=w*x,wy=w*y,wz=w*z;
      m[o]=1-2*(yy+zz);m[o+1]=2*(xy-wz);m[o+2]=2*(xz+wy);m[o+3]=2*(xy+wz);m[o+4]=1-2*(xx+zz);m[o+5]=2*(yz-wx);m[o+6]=2*(xz-wy);m[o+7]=2*(yz+wx);m[o+8]=1-2*(xx+yy);};
    const m2q=(m,o)=>{const t=m[o]+m[o+4]+m[o+8];let x,y,z,w,s;
      if(t>0){s=Math.sqrt(t+1)*2;w=s/4;x=(m[o+7]-m[o+5])/s;y=(m[o+2]-m[o+6])/s;z=(m[o+3]-m[o+1])/s;}
      else if(m[o]>m[o+4]&&m[o]>m[o+8]){s=Math.sqrt(1+m[o]-m[o+4]-m[o+8])*2;x=s/4;y=(m[o+1]+m[o+3])/s;z=(m[o+2]+m[o+6])/s;w=(m[o+7]-m[o+5])/s;}
      else if(m[o+4]>m[o+8]){s=Math.sqrt(1+m[o+4]-m[o]-m[o+8])*2;y=s/4;x=(m[o+1]+m[o+3])/s;z=(m[o+5]+m[o+7])/s;w=(m[o+2]-m[o+6])/s;}
      else{s=Math.sqrt(1+m[o+8]-m[o]-m[o+4])*2;z=s/4;x=(m[o+2]+m[o+6])/s;y=(m[o+5]+m[o+7])/s;w=(m[o+3]-m[o+1])/s;}
      const l=Math.hypot(x,y,z,w)||1;return [x/l,y/l,z/l,w/l];};
    // pose locale = melange de couches {c:clip, t:temps(s), w:poids, loop:bool}
    function local(layers){
      lq.fill(0);lp.fill(0);let W=0;
      for(const L of layers){const c=clip(L.c);if(!c||!(L.w>0))continue;
        let fr=L.t/0.04;if(L.loop){fr=((fr%c.f)+c.f)%c.f;}else fr=Math.max(0,Math.min(c.f-1,fr));
        const i0=Math.floor(fr),i1=L.loop?(i0+1)%c.f:Math.min(c.f-1,i0+1),u=fr-i0,w=L.w;
        for(let b=0;b<nb;b++){
          const a=(i0*nb+b)*4,d=(i1*nb+b)*4;let x0=c.q[a]/32767,y0=c.q[a+1]/32767,z0=c.q[a+2]/32767,w0=c.q[a+3]/32767,x1=c.q[d]/32767,y1=c.q[d+1]/32767,z1=c.q[d+2]/32767,w1=c.q[d+3]/32767;
          if(x0*x1+y0*y1+z0*z1+w0*w1<0){x1=-x1;y1=-y1;z1=-z1;w1=-w1;}
          let qx=x0+(x1-x0)*u,qy=y0+(y1-y0)*u,qz=z0+(z1-z0)*u,qw=w0+(w1-w0)*u;
          const o=b*4;if(W>0&&qx*lq[o]+qy*lq[o+1]+qz*lq[o+2]+qw*lq[o+3]<0){qx=-qx;qy=-qy;qz=-qz;qw=-qw;}
          lq[o]+=qw*0+qx*w;lq[o+1]+=qy*w;lq[o+2]+=qz*w;lq[o+3]+=qw*w;
          const k=vbi[b];let px,py,pz;
          if(k<0){px=A.rest[b][0];py=A.rest[b][1];pz=A.rest[b][2];}
          else{const pa=(i0*vb.length+k)*3,pd=(i1*vb.length+k)*3;px=(c.p[pa]+(c.p[pd]-c.p[pa])*u)/32;py=(c.p[pa+1]+(c.p[pd+1]-c.p[pa+1])*u)/32;pz=(c.p[pa+2]+(c.p[pd+2]-c.p[pa+2])*u)/32;}
          lp[b*3]+=px*w;lp[b*3+1]+=py*w;lp[b*3+2]+=pz*w;}
        W+=w;}
      if(!W){for(let b=0;b<nb;b++){lq[b*4+3]=1;lp[b*3]=A.rest[b][0];lp[b*3+1]=A.rest[b][1];lp[b*3+2]=A.rest[b][2];}W=1;}
      for(let b=0;b<nb;b++){const o=b*4,l=Math.hypot(lq[o],lq[o+1],lq[o+2],lq[o+3])||1;lq[o]/=l;lq[o+1]/=l;lq[o+2]/=l;lq[o+3]/=l;lp[b*3]/=W;lp[b*3+1]/=W;lp[b*3+2]/=W;}
    }
    function fk(){
      for(let b=0;b<nb;b++){const p=par[b],o=b*9;q2m(lq[b*4],lq[b*4+1],lq[b*4+2],lq[b*4+3],o,Rw);
        if(p<0){Pw[b*3]=lp[b*3];Pw[b*3+1]=lp[b*3+1];Pw[b*3+2]=lp[b*3+2];continue;}
        // R = Rp * Rl (Rl vient d'etre ecrit dans Rw[o..]) ; P = Rp*pl + Pp
        const q=p*9,t0=Rw[o],t1=Rw[o+1],t2=Rw[o+2],t3=Rw[o+3],t4=Rw[o+4],t5=Rw[o+5],t6=Rw[o+6],t7=Rw[o+7],t8=Rw[o+8];
        Rw[o]=Rw[q]*t0+Rw[q+1]*t3+Rw[q+2]*t6;Rw[o+1]=Rw[q]*t1+Rw[q+1]*t4+Rw[q+2]*t7;Rw[o+2]=Rw[q]*t2+Rw[q+1]*t5+Rw[q+2]*t8;
        Rw[o+3]=Rw[q+3]*t0+Rw[q+4]*t3+Rw[q+5]*t6;Rw[o+4]=Rw[q+3]*t1+Rw[q+4]*t4+Rw[q+5]*t7;Rw[o+5]=Rw[q+3]*t2+Rw[q+4]*t5+Rw[q+5]*t8;
        Rw[o+6]=Rw[q+6]*t0+Rw[q+7]*t3+Rw[q+8]*t6;Rw[o+7]=Rw[q+6]*t1+Rw[q+7]*t4+Rw[q+8]*t7;Rw[o+8]=Rw[q+6]*t2+Rw[q+7]*t5+Rw[q+8]*t8;
        const x=lp[b*3],y=lp[b*3+1],z=lp[b*3+2];
        Pw[b*3]=Rw[q]*x+Rw[q+1]*y+Rw[q+2]*z+Pw[p*3];Pw[b*3+1]=Rw[q+3]*x+Rw[q+4]*y+Rw[q+5]*z+Pw[p*3+1];Pw[b*3+2]=Rw[q+6]*x+Rw[q+7]*y+Rw[q+8]*z+Pw[p*3+2];}
    }
    // repere de la planche : deduit des pieds, par rapport a la pose neutre "base"
    local([{c:"base",t:0,w:1}]);fk();
    const refR=[Array.from(Rw.subarray(iL*9,iL*9+9)),Array.from(Rw.subarray(iR*9,iR*9+9))],refMid=[(Pw[iL*3]+Pw[iR*3])/2,(Pw[iL*3+1]+Pw[iR*3+1])/2,(Pw[iL*3+2]+Pw[iR*3+2])/2];
    const BR=new Float64Array(9),tm=new Float64Array(9);
    function boardFrame(){ // BR = rotation moyenne des pieds / neutre ; retourne le milieu des pieds
      const qs=[];
      for(const [i,r] of [[iL,refR[0]],[iR,refR[1]]]){const o=i*9;
        for(let a=0;a<3;a++)for(let b=0;b<3;b++)tm[a*3+b]=Rw[o+a*3]*r[b*3]+Rw[o+a*3+1]*r[b*3+1]+Rw[o+a*3+2]*r[b*3+2]; // Rf * Rref^T
        qs.push(m2q(tm,0));}
      if(qs[0][0]*qs[1][0]+qs[0][1]*qs[1][1]+qs[0][2]*qs[1][2]+qs[0][3]*qs[1][3]<0)qs[1]=qs[1].map(v=>-v);
      let x=qs[0][0]+qs[1][0],y=qs[0][1]+qs[1][1],z=qs[0][2]+qs[1][2],w=qs[0][3]+qs[1][3];const l=Math.hypot(x,y,z,w)||1;q2m(x/l,y/l,z/l,w/l,0,BR);
      return [(Pw[iL*3]+Pw[iR*3])/2,(Pw[iL*3+1]+Pw[iR*3+1])/2,(Pw[iL*3+2]+Pw[iR*3+2])/2];}
    const WR=new Float64Array(nb*9),WP=new Float64Array(nb*3),brRoll=[0,1];let rho=0;
    function solve(layers,opt){
      if(opt&&opt.pose){lq.set(opt.pose.q);lp.set(opt.pose.p);}else local(layers);fk();
      if(!(opt&&opt.noBoard)){
        const mid=boardFrame();brRoll[0]=BR[7];brRoll[1]=BR[8];
        // x' = BR^T (x - mid) + refMid ; R' = BR^T R
        for(let b=0;b<nb;b++){const dx=Pw[b*3]-mid[0],dy=Pw[b*3+1]-mid[1],dz=Pw[b*3+2]-mid[2];
          Pw[b*3]=BR[0]*dx+BR[3]*dy+BR[6]*dz+refMid[0];Pw[b*3+1]=BR[1]*dx+BR[4]*dy+BR[7]*dz+refMid[1];Pw[b*3+2]=BR[2]*dx+BR[5]*dy+BR[8]*dz+refMid[2];
          const o=b*9;for(let a=0;a<3;a++)for(let c=0;c<3;c++)WR[o+a*3+c]=BR[a]*Rw[o+c]*0+BR[0*3+a]*Rw[o+c]+BR[1*3+a]*Rw[o+3+c]+BR[2*3+a]*Rw[o+6+c];}
        Rw.set(WR);
        // roulis de carre conserve (kr = part du roulis d'origine, 0 = planche a plat)
        const kr=(opt&&opt.roll!==undefined)?opt.roll:1;rho=0;
        if(kr){rho=Math.atan2(brRoll[0],brRoll[1])*kr;const c=Math.cos(rho),s2=Math.sin(rho);
          for(let b=0;b<nb;b++){const dy=Pw[b*3+1]-refMid[1],dz=Pw[b*3+2]-refMid[2];Pw[b*3+1]=c*dy-s2*dz+refMid[1];Pw[b*3+2]=s2*dy+c*dz+refMid[2];
            const o=b*9;for(let k=0;k<3;k++){const y=Rw[o+3+k],z=Rw[o+6+k];Rw[o+3+k]=c*y-s2*z;Rw[o+6+k]=s2*y+c*z;}}}
      }
    }
    function skin(){
      for(let v=0;v<nv;v++){let ox=0,oy=0,oz=0;
        for(let k=vs[v];k<vs[v+1];k++){const b=bmap[sbi[k]],o=b*9,x=so[k*3]/64,y=so[k*3+1]/64,z=so[k*3+2]/64,w=sw[k]/255;
          ox+=w*(Rw[o]*x+Rw[o+1]*y+Rw[o+2]*z+Pw[b*3]);oy+=w*(Rw[o+3]*x+Rw[o+4]*y+Rw[o+5]*z+Pw[b*3+1]);oz+=w*(Rw[o+6]*x+Rw[o+7]*y+Rw[o+8]*z+Pw[b*3+2]);}
        out[v*3]=ox*0.01;out[v*3+1]=oz*0.01;out[v*3+2]=oy*0.01;}
    }
    const pivot=new THREE.Vector3(),pq=new THREE.Vector3(),eu2=new THREE.Euler(),qTw=new THREE.Quaternion(),yAx=new THREE.Vector3(0,1,0);
    anim=function(layers,opt){solve(layers,opt);skin();for(let v=0;v<nv;v++)out[v*3+1]+=lift;
      if(susp!==0)for(let v=0;v<nv;v++){const y=out[v*3+1],t=Math.min(1,Math.max(0,(y-0.14)/0.66));out[v*3+1]=y+susp*t*t*(3-2*t);}
      if(anim.rag&&anim.rag.fade>0){const k=anim.rag.fade,sn=anim.rag.snap;for(let i=0;i<out.length;i++)out[i]=out[i]*(1-k)+sn[i]*k;anim.rag.fade=Math.max(0,k-((opt&&opt.dt)||0.016)*3);}
      {const tw=opt&&opt.twist||0;   /* v143 : torsion du bas du corps (jambes + planche) autour de la verticale passant par le milieu des pieds ; le torse (au-dessus des hanches) ne bouge pas : le surfeur realigne sa planche avec les jambes a la reception */
        if(Math.abs(tw)>1e-3){const px=refMid[0]*0.01*KK,pz=refMid[1]*0.01*KK,h0=0.8*KK,h1=1.1*KK;
          for(let v=0;v<nv;v++){const y=out[v*3+1];if(y>=h1)continue;let t=(y-h0)/(h1-h0);t=t<=0?0:t*t*(3-2*t);const a=tw*(1-t),c=Math.cos(a),sn=Math.sin(a),dx=out[v*3]-px,dz=out[v*3+2]-pz;out[v*3]=px+c*dx+sn*dz;out[v*3+2]=pz-sn*dx+c*dz;}}}
      finish();
      if(board){eu2.set(-rho,0,0);const tw2=opt&&opt.twist||0;board.quaternion.setFromEuler(eu2);if(Math.abs(tw2)>1e-3)board.quaternion.premultiply(qTw.setFromAxisAngle(yAx,tw2));pivot.set(refMid[0]*0.01*KK,topY,refMid[1]*0.01*KK);pq.copy(pivot).applyQuaternion(board.quaternion);board.position.copy(pivot).sub(pq);}
      return rho;};
    // calage vertical : la semelle la plus basse en pose neutre repose sur la planche
    solve([{c:"base",t:0,w:1}]);skin();let mn=1e9;for(let v=0;v<nv;v++)mn=Math.min(mn,out[v*3+1]);lift=-mn;
    // ---------- ragdoll : 15 particules (verlet) pilotent les os ; calculs d'orientation dans le repere Max ----------
    const RN=["Bip01 Pelvis","Bip01 Neck","Bip01 Head","Bip01 L UpperArm","Bip01 R UpperArm","Bip01 L Forearm","Bip01 R Forearm","Bip01 L Hand","Bip01 R Hand","Bip01 L Thigh","Bip01 R Thigh","Bip01 L Calf","Bip01 R Calf","Bip01 L Foot","Bip01 R Foot"].map(n=>A.bones.indexOf(n));
    const RC=[[0,1],[1,2],[1,3],[1,4],[3,5],[5,7],[4,6],[6,8],[0,9],[0,10],[9,11],[11,13],[10,12],[12,14],[3,4],[9,10],[3,9],[4,10],[3,10],[4,9],[1,9],[1,10],[2,3],[2,4],[0,3],[0,4],[0,2]];
    const NP=15,rg={on:false,fade:0,x:new Float64Array(NP*3),xp:new Float64Array(NP*3),rest:new Float64Array(RC.length),R0:new Float64Array(nb*9),P0:new Float64Array(nb*3),rho0:0,snap:new Float32Array(nv*3),B0:new Float64Array(9),x0b:[0,0,0],mid0:[0,0,0]};
    const V3=new THREE.Vector3(),IM=new THREE.Matrix4(),nrm=new THREE.Vector3(),Dm=new Float64Array(nb*9),Dt=new Float64Array(9),Db=new Float64Array(9),Pn=new Float64Array(nb*3),XM=new Float64Array(NP*3);
    const toWorld=(px,py,pz,o)=>{V3.set(px*0.01,pz*0.01+lift,py*0.01).applyMatrix4(mesh.matrixWorld);o[0]=V3.x;o[1]=V3.y;o[2]=V3.z;};
    const toMax=(wx,wy,wz,o)=>{V3.set(wx,wy,wz).applyMatrix4(IM);o[0]=V3.x*100;o[1]=V3.z*100;o[2]=(V3.y-lift)*100;};
    const nz=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];},sb=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const mm=(a,ao,b,bo,o,oo)=>{const r=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[i*3+j]=a[ao+i*3]*b[bo+j]+a[ao+i*3+1]*b[bo+3+j]+a[ao+i*3+2]*b[bo+6+j];for(let i=0;i<9;i++)o[oo+i]=r[i];};
    const mv=(m,o,v)=>[m[o]*v[0]+m[o+1]*v[1]+m[o+2]*v[2],m[o+3]*v[0]+m[o+4]*v[1]+m[o+5]*v[2],m[o+6]*v[0]+m[o+7]*v[1]+m[o+8]*v[2]];
    function swing(a,b,o){ // rotation minimale a->b (vecteurs unitaires) ; ecrit dans o[0..8]
      const v=cr(a,b),c=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      if(c<-0.9999){const p=Math.abs(a[0])<0.9?cr(a,[1,0,0]):cr(a,[0,1,0]),q=nz(p);// demi-tour autour de q
        o[0]=2*q[0]*q[0]-1;o[1]=2*q[0]*q[1];o[2]=2*q[0]*q[2];o[3]=2*q[1]*q[0];o[4]=2*q[1]*q[1]-1;o[5]=2*q[1]*q[2];o[6]=2*q[2]*q[0];o[7]=2*q[2]*q[1];o[8]=2*q[2]*q[2]-1;return;}
      const k=1/(1+c);o[0]=1+k*(-v[2]*v[2]-v[1]*v[1]);o[1]=-v[2]+k*(v[0]*v[1]);o[2]=v[1]+k*(v[0]*v[2]);
      o[3]=v[2]+k*(v[0]*v[1]);o[4]=1+k*(-v[2]*v[2]-v[0]*v[0]);o[5]=-v[0]+k*(v[1]*v[2]);
      o[6]=-v[1]+k*(v[0]*v[2]);o[7]=v[0]+k*(v[1]*v[2]);o[8]=1+k*(-v[1]*v[1]-v[0]*v[0]);}
    const tmpm=new Float64Array(9),bas=(pel,nk,hl,hr)=>{const u=nz(sb(nk,pel)),w=nz(cr(sb(hr,hl),u)),v=cr(u,w);return [u[0],v[0],w[0],u[1],v[1],w[1],u[2],v[2],w[2]];};
    const P_=i=>[XM[i*3],XM[i*3+1],XM[i*3+2]];
    function readMax(){mesh.updateWorldMatrix(true,false);IM.copy(mesh.matrixWorld).invert();const o=[0,0,0];for(let i=0;i<NP;i++){toMax(rg.x[i*3],rg.x[i*3+1],rg.x[i*3+2],o);XM[i*3]=o[0];XM[i*3+1]=o[1];XM[i*3+2]=o[2];}}
    rg.start=function(vel,seed){ // pose courante (derniere solve) -> particules
      mesh.updateWorldMatrix(true,false);const o=[0,0,0];rg.R0.set(Rw);rg.P0.set(Pw);rg.rho0=rho;
      for(let i=0;i<NP;i++){const b=RN[i];toWorld(Pw[b*3],Pw[b*3+1],Pw[b*3+2],o);for(let c=0;c<3;c++){rg.x[i*3+c]=o[c];rg.xp[i*3+c]=o[c]-vel[c]/60;}}
      // chaos : tete, mains et pieds partent avec une vitesse additionnelle
      const r=seed||[0.3,-0.5,0.7,0.2,-0.6,0.4];[2,7,8,13,14].forEach((i,k)=>{rg.xp[i*3]-=r[k%6]*1.2/60;rg.xp[i*3+2]-=r[(k+2)%6]*1.2/60;rg.xp[i*3+1]-=Math.abs(r[(k+1)%6])*0.8/60;});
      RC.forEach((c,k)=>{const a=c[0]*3,b=c[1]*3;rg.rest[k]=Math.hypot(rg.x[a]-rg.x[b],rg.x[a+1]-rg.x[b+1],rg.x[a+2]-rg.x[b+2]);});
      readMax();rg.B0=bas(P_(0),P_(1),P_(9),P_(10));rg.x0b=nz(sb(P_(13),P_(14)));rg.mid0=[(XM[13*3]+XM[14*3])/2,(XM[13*3+1]+XM[14*3+1])/2,(XM[13*3+2]+XM[14*3+2])/2];
      rg.on=true;rg.fade=0;};
    rg.step=function(dt,gh,gn,anchor){
      const sub=2,h=dt/sub,g=-9.81;
      for(let s=0;s<sub;s++){
        for(let i=0;i<NP;i++)for(let c=0;c<3;c++){const k=i*3+c,t=rg.x[k];rg.x[k]+=(t-rg.xp[k])*0.997+(c===1?g*h*h:0);rg.xp[k]=t;}
        for(let it=0;it<6;it++){
          RC.forEach((c,k)=>{const a=c[0]*3,b=c[1]*3,dx=rg.x[b]-rg.x[a],dy=rg.x[b+1]-rg.x[a+1],dz=rg.x[b+2]-rg.x[a+2],l=Math.hypot(dx,dy,dz)||1e-6,d=(l-rg.rest[k])/l*0.5;
            rg.x[a]+=dx*d;rg.x[a+1]+=dy*d;rg.x[a+2]+=dz*d;rg.x[b]-=dx*d;rg.x[b+1]-=dy*d;rg.x[b+2]-=dz*d;});
          for(let i=0;i<NP;i++){const k=i*3,y0=gh(rg.x[k],rg.x[k+2])+0.09,pen=y0-rg.x[k+1];
            if(pen>0){gn(rg.x[k],rg.x[k+2],nrm);const d=pen/Math.max(0.3,nrm.y);rg.x[k]+=nrm.x*d;rg.x[k+1]+=nrm.y*d;rg.x[k+2]+=nrm.z*d;
              const ux=rg.x[k]-rg.xp[k],uy=rg.x[k+1]-rg.xp[k+1],uz=rg.x[k+2]-rg.xp[k+2],dn=ux*nrm.x+uy*nrm.y+uz*nrm.z,f=0.035;
              rg.xp[k]=rg.x[k]-((ux-dn*nrm.x)*(1-f)+(dn>0?dn*nrm.x:0));rg.xp[k+1]=rg.x[k+1]-((uy-dn*nrm.y)*(1-f)+(dn>0?dn*nrm.y:0));rg.xp[k+2]=rg.x[k+2]-((uz-dn*nrm.z)*(1-f)+(dn>0?dn*nrm.z:0));}}
        }
      }
      if(anchor){let cx=0,cz=0;for(let i=0;i<NP;i++){cx+=rg.x[i*3];cz+=rg.x[i*3+2];}cx/=NP;cz/=NP;const dx=(anchor.x-cx)*0.1,dz=(anchor.z-cz)*0.1;
        for(let i=0;i<NP;i++){rg.x[i*3]+=dx;rg.xp[i*3]+=dx;rg.x[i*3+2]+=dz;rg.xp[i*3+2]+=dz;}}
    };
    rg.apply=function(){
      if(!rg.fo)readMax();
      const Bn=bas(P_(0),P_(1),P_(9),P_(10)),B0=rg.B0;for(let i=0;i<3;i++)for(let j=0;j<3;j++)tmpm[i*3+j]=B0[j*3+i];// B0^T
      mm(Bn,0,tmpm,0,Dt,0);
      // planche : axe long = pied gauche - pied droit ; orientation = Dt + rotation minimale de l'axe
      const xn=nz(sb(P_(13),P_(14))),x0t=mv(Dt,0,rg.x0b);swing(x0t,xn,tmpm);mm(tmpm,0,Dt,0,Db,0);
      const drv={},add=(n,pi,ch,pd)=>{const b=A.bones.indexOf(n);if(b>=0)drv[b]={pi,ch,pd};};
      add("Bip01 Neck",1,2,-1);add("Bip01 L UpperArm",3,5,-1);add("Bip01 R UpperArm",4,6,-1);add("Bip01 L Forearm",5,7,A.bones.indexOf("Bip01 L UpperArm"));add("Bip01 R Forearm",6,8,A.bones.indexOf("Bip01 R UpperArm"));
      add("Bip01 L Thigh",9,11,-1);add("Bip01 R Thigh",10,12,-1);add("Bip01 L Calf",11,13,A.bones.indexOf("Bip01 L Thigh"));add("Bip01 R Calf",12,14,A.bones.indexOf("Bip01 R Thigh"));
      const iFootL=A.bones.indexOf("Bip01 L Foot"),iFootR=A.bones.indexOf("Bip01 R Foot"),pel=RN[0];
      const T=(()=>{const q=mv(Dt,0,[rg.P0[pel*3],rg.P0[pel*3+1],rg.P0[pel*3+2]]);return [XM[0]-q[0],XM[1]-q[1],XM[2]-q[2]];})();
      for(let b=0;b<nb;b++){const par=A.par[b],d=drv[b],o=b*9;let pos;
        if(d){const pdo=d.pd<0?Dt:Dm,pdOff=d.pd<0?0:d.pd*9,a0=nz(sb([rg.P0[RN[d.ch]*3],rg.P0[RN[d.ch]*3+1],rg.P0[RN[d.ch]*3+2]],[rg.P0[RN[d.pi]*3],rg.P0[RN[d.pi]*3+1],rg.P0[RN[d.pi]*3+2]])),a1=nz(sb(P_(d.ch),P_(d.pi)));
          swing(mv(pdo,pdOff,a0),a1,tmpm);mm(tmpm,0,pdo,pdOff,Dm,o);pos=P_(d.pi);}
        else if(b===iFootL||b===iFootR){const Dq=rg.fo?rg.fo[b===iFootL?0:1]:Db;for(let i=0;i<9;i++)Dm[o+i]=Dq[i];pos=P_(b===iFootL?13:14);}
        else if(par<0){for(let i=0;i<9;i++)Dm[o+i]=Dt[i];const q=mv(Dt,0,[rg.P0[b*3],rg.P0[b*3+1],rg.P0[b*3+2]]);pos=[q[0]+T[0],q[1]+T[1],q[2]+T[2]];}
        else{for(let i=0;i<9;i++)Dm[o+i]=Dm[par*9+i];const q=mv(Dm,par*9,[rg.P0[b*3]-rg.P0[par*3],rg.P0[b*3+1]-rg.P0[par*3+1],rg.P0[b*3+2]-rg.P0[par*3+2]]);pos=[Pn[par*3]+q[0],Pn[par*3+1]+q[1],Pn[par*3+2]+q[2]];}
        Pn[b*3]=pos[0];Pn[b*3+1]=pos[1];Pn[b*3+2]=pos[2];
        mm(Dm,o,rg.R0,o,Rw,o);Pw[b*3]=pos[0];Pw[b*3+1]=pos[1];Pw[b*3+2]=pos[2];}
      skin();for(let v=0;v<nv;v++)out[v*3+1]+=lift;finish();
      if(board&&!rg.fo){ // rotation modele = C (Db Rx(rho0)) C ; pivot = milieu des pieds
        const c=Math.cos(rg.rho0),s2=Math.sin(rg.rho0),Rx=[1,0,0,0,c,-s2,0,s2,c],M1=new Float64Array(9);mm(Db,0,Rx,0,M1,0);
        const Cx=[M1[0],M1[2],M1[1],M1[6],M1[8],M1[7],M1[3],M1[5],M1[4]];
        const m4=new THREE.Matrix4().set(Cx[0],Cx[1],Cx[2],0,Cx[3],Cx[4],Cx[5],0,Cx[6],Cx[7],Cx[8],0,0,0,0,1);
        board.quaternion.setFromRotationMatrix(m4);board.rotation.setFromQuaternion(board.quaternion);
        const mid=[(XM[13*3]+XM[14*3])/2,(XM[13*3+1]+XM[14*3+1])/2,(XM[13*3+2]+XM[14*3+2])/2],dl=new THREE.Vector3((mid[0]-rg.mid0[0])*0.01*KK,(mid[2]-rg.mid0[2])*0.01*KK,(mid[1]-rg.mid0[1])*0.01*KK);
        const pv=new THREE.Vector3(refMid[0]*0.01*KK,topY,refMid[1]*0.01*KK);board.position.copy(pv).add(dl).sub(pv.clone().applyQuaternion(board.quaternion));}
    };
    rg.stop=function(){rg.on=false;rg.snap.set(out);rg.fade=1;if(board){board.rotation.set(0,0,0);board.position.set(0,0,0);}};
    // ---------- marche / dechaussage procedurales (aucun clip d'origine) : une pose cible (bassin, torse, chevilles, poignets) est convertie en rotations d'os par rg.apply (balayage minimal) ----------
    {
    const WR0=new Float64Array(nb*9),WP0=new Float64Array(nb*3),WJ=new Float64Array(NP*3),Lg={};let wkOk=false,zS=0,ankD=0;
    const W3=(i,c)=>WJ[i*3+c],add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul3=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
    const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},seg=(t,a,b)=>sm((t-a)/(b-a));
    function wkInit(){
      solve([{c:"base",t:0,w:1}]);WR0.set(Rw);WP0.set(Pw);Lg.rho0=rho;
      for(let i=0;i<NP;i++){const b=RN[i];for(let c=0;c<3;c++){WJ[i*3+c]=Pw[b*3+c];XM[i*3+c]=Pw[b*3+c];}}
      Lg.B0=Array.from(bas(P_(0),P_(1),P_(9),P_(10)));
      const d=(i,j)=>Math.hypot(W3(i,0)-W3(j,0),W3(i,1)-W3(j,1),W3(i,2)-W3(j,2));
      Lg.a=[d(9,11),d(10,12)];Lg.b=[d(11,13),d(12,14)];Lg.ua=[d(3,5),d(4,6)];Lg.fa=[d(5,7),d(6,8)];
      zS=-lift*100;ankD=Math.min(W3(13,2),W3(14,2))-zS;Lg.ankD=ankD;
      const rel=i=>[W3(i,0)-W3(0,0),-(W3(i,1)-W3(0,1)),W3(i,2)-W3(0,2)];   // repere personnage : l (gauche), f (avant), u (haut) = (x,-y,z) du repere Max, origine au bassin
      Lg.neck=rel(1);Lg.hd=sub3(rel(2),rel(1));Lg.sh=[rel(3),rel(4)];Lg.hip=[rel(9),rel(10)];Lg.ft=[rel(13),rel(14)];Lg.wr=[rel(7),rel(8)];
      Lg.o=[W3(0,0),W3(0,1)];Lg.T=[Lg.a[0]+Lg.b[0],Lg.a[1]+Lg.b[1]];Lg.pel0=ankD-Lg.ft[0][2];Lg.x0b=nz(sb(P_(13),P_(14)));Lg.mid0=[(XM[39]+XM[42])/2,(XM[40]+XM[43])/2,(XM[41]+XM[44])/2];
      wkOk=true;
    }
    const rotP=(v,ps)=>{const c=Math.cos(ps),s=Math.sin(ps);return [v[0],v[1]*c-v[2]*s,v[2]*c+v[1]*s];};
    function ik2(h,f,a,b,bd){
      const d=sub3(f,h),L=Math.hypot(d[0],d[1],d[2])||1e-6,u=mul3(d,1/L),Lc=Math.min(a+b-0.01,Math.max(Math.abs(a-b)+0.5,L));
      const x=(a*a-b*b+Lc*Lc)/(2*Lc),y=Math.sqrt(Math.max(0,a*a-x*x)),k=bd[0]*u[0]+bd[1]*u[1]+bd[2]*u[2];
      let p=[bd[0]-u[0]*k,bd[1]-u[1]*k,bd[2]-u[2]*k];const pl=Math.hypot(p[0],p[1],p[2])||1;p=mul3(p,1/pl);
      return {j:add3(h,add3(mul3(u,x),mul3(p,y))),e:add3(h,mul3(u,Lc))};}
    const lerpP=(A,B,t)=>({sy:(A.sy||0)+((B.sy||0)-(A.sy||0))*t,hy:(A.hy||0)+((B.hy||0)-(A.hy||0))*t,pel:lerp3(A.pel,B.pel,t),ps:A.ps+(B.ps-A.ps)*t,ft:[lerp3(A.ft[0],B.ft[0],t),lerp3(A.ft[1],B.ft[1],t)],fp:[A.fp[0]+(B.fp[0]-A.fp[0])*t,A.fp[1]+(B.fp[1]-A.fp[1])*t],wr:[lerp3(A.wr[0],B.wr[0],t),lerp3(A.wr[1],B.wr[1],t)]});
    const armDir=(phi,out)=>[out*Math.sin(0.1),Math.sin(phi),-Math.cos(phi)];
    // pose de marche : ph = phase du cycle (0 : talon gauche pose), amp = 0 (debout) .. 1 ; carry = planche sous le bras droit
    const DUCK=0.2618;   /* v144 : a l'arret a pied, pieds legerement en canard (+/-15 deg) */
    const CARRY_K=1;   /* main porteuse : 0 = gauche, 1 = droite */
    function walkP(ph,amp,carry){
      const T=Math.min(Lg.T[0],Lg.T[1]),s=0.36*T*amp,ft=[0,0],fp=[0,0],pu=[0,0],ph2=[ph,(ph+0.5)%1],sway=1.8*amp*Math.sin(2*Math.PI*ph);
      const ps=0.07+0.05*amp;
      for(let k=0;k<2;k++){const u=ph2[k],hx=Lg.hip[k][0];let f,z,p;
        if(u<0.6){const q=u/0.6;f=s-2*s*q;z=0;p=amp*(q<0.25?0.32*(1-q/0.25):q>0.7?-0.6*sm((q-0.7)/0.3):0);}
        else{const v=(u-0.6)/0.4,e=sm(v);f=-s+2*s*e;z=11*amp*Math.sin(Math.PI*v);p=amp*(-0.6+0.9*sm(v*1.15));}
        const au=ankD+z+(p<0?12*Math.sin(-p):4*Math.sin(p));
        ft[k]=[hx*1.05,f,au];fp[k]=p;}
      let pu0=1e9;
      for(let k=0;k<2;k++){const Lm=0.985*Lg.T[k],hip=Lg.hip[k],dl=ft[k][0]-sway-(hip[0]),df=ft[k][1]-hip[1],hz=Math.sqrt(Math.max(1,Lm*Lm-dl*dl-df*df));pu0=Math.min(pu0,ft[k][2]-hip[2]+hz);}
      const pel=[sway,0,pu0],shs=[add3(pel,rotP(Lg.sh[0],ps)),add3(pel,rotP(Lg.sh[1],ps))],Aa=0.42*amp,wr=[null,null];
      for(let k=0;k<2;k++){const out=k?-1:1,phi=(k?1:-1)*Aa*Math.cos(2*Math.PI*ph),flex=0.12+0.5*Math.max(0,phi)/Math.max(Aa,0.01)*amp+0.1;
        const el=add3(shs[k],mul3(armDir(phi,out),Lg.ua[k])),w=add3(el,mul3(armDir(phi+flex,out),Lg.fa[k]));wr[k]=w;}
      if(carry>0){const k=CARRY_K,out=k?-1:1,el=add3(shs[k],mul3(armDir(0.1,out),Lg.ua[k])),w=add3(el,mul3(armDir(0.1+1.05,out),Lg.fa[k]));wr[CARRY_K]=lerp3(wr[CARRY_K],w,carry);}
      return {pel,ps,ft,fp,wr};
    }

    /* cycle de marche capture (Mixamo) : SB.WALKC, tableaux periodiques normalises (voir tools/build_walkcycle.mjs) ; repris tel quel, mis a l'echelle des proportions du personnage */
    const ryaw=(v,a)=>{if(!a)return v;const c=Math.cos(a),s=Math.sin(a);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]];};
    function wsamp(a,ph){const n=a.length,x=((ph%1)+1)%1*n,i=Math.floor(x),t=x-i,p0=a[(i+n-1)%n],p1=a[i%n],p2=a[(i+1)%n],p3=a[(i+2)%n];
      return p1+0.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));}
    const wmean=a=>a.reduce((x,y)=>x+y,0)/a.length;
    function walkC(ph,amp,carry){
      const C=window.SB&&SB.WALKC;if(!C)return walkP(ph,amp,carry);
      const Lm=Math.min(Lg.T[0],Lg.T[1]),a=Math.min(1,amp),W0=walkP(ph,0,carry);if(a<=0.001)return W0;
      const g=x=>wsamp(x,ph),ft=[0,0],fp=[0,0],sx=g(C.pelx)*Lm,sy=g(C.shy),hy=g(C.hpy),ps=0.12+g(C.ps);
      for(let k=0;k<2;k++){const hx=Lg.hip[k][0];ft[k]=[hx*1.05+(g(C.fl[k])-wmean(C.fl[k]))*Lm,g(C.ff[k])*0.75*Lm,ankD+g(C.fh[k])*Lm];fp[k]=g(C.fp[k])*0.55;}
      let pu0=1e9;for(let k=0;k<2;k++){const Lr=0.985*Lg.T[k],hip=ryaw(Lg.hip[k],hy),dl=ft[k][0]-sx-hip[0],df=ft[k][1]-hip[1],hz=Math.sqrt(Math.max(1,Lr*Lr-dl*dl-df*df));pu0=Math.min(pu0,ft[k][2]-Lg.hip[k][2]+hz);}
      const pz=Math.min(pu0,Lg.pel0+(g(C.pely)-0.03)*Lm),pel=[sx,0,pz],wr=[null,null];
      for(let k=0;k<2;k++){const sh=add3(pel,ryaw(rotP(Lg.sh[k],ps),sy)),La=Lg.ua[k]+Lg.fa[k];wr[k]=add3(sh,[g(C.wl[k])*La,g(C.wf[k])*La,g(C.wu[k])*La]);}
      if(carry>0){const k=CARRY_K,out=k?-1:1,sh=add3(pel,ryaw(rotP(Lg.sh[k],ps),sy)),el=add3(sh,mul3(armDir(0.1,out),Lg.ua[k])),w=add3(el,mul3(armDir(0.1+1.05,out),Lg.fa[k]));wr[CARRY_K]=lerp3(wr[CARRY_K],w,carry);}
      return lerpP(W0,{pel,ps,ft,fp,wr,sy:sy*1.5,hy:hy*1.5},a);
    }

    /* course : foulee ample avec phase aerienne, buste penche, bras fléchis qui pompent, torse qui pivote */
    function runP(ph,carry){
      const T=Math.min(Lg.T[0],Lg.T[1]),s=0.5*T,ft=[0,0],fp=[0,0],ph2=[ph,(ph+0.5)%1],ps=0.44;   /* v144 : buste plus penche vers l'avant */
      for(let k=0;k<2;k++){const u=ph2[k],hx=Lg.hip[k][0];let f,z,p;
        if(u<0.36){const q=u/0.36;f=s-2*s*q;z=0;p=0.25*(1-q);}
        else{const v=(u-0.36)/0.64,e=sm(v);f=-s+2*s*e;z=0.42*T*Math.sin(Math.PI*v)*Math.sin(Math.PI*v*0.9+0.15);p=-0.7*Math.sin(Math.PI*v);}
        ft[k]=[hx*1.05,f,ankD+Math.max(0,z)];fp[k]=p;}
      let pu0=1e9;
      for(let k=0;k<2;k++){const Lr=0.985*Lg.T[k],hip=Lg.hip[k],dl=ft[k][0]-hip[0],df=ft[k][1]-hip[1],hz=Math.sqrt(Math.max(1,Lr*Lr-dl*dl-df*df));pu0=Math.min(pu0,ft[k][2]-hip[2]+hz);}
      const sy=-0.3*Math.cos(2*Math.PI*ph),hy=0.15*Math.cos(2*Math.PI*ph),pel=[0,0,pu0-0.025*T],wr=[null,null];   /* genoux un peu moins flechis */
      for(let k=0;k<2;k++){const sh=add3(pel,ryaw(rotP(Lg.sh[k],ps),sy)),out=k?-1:1,phi=(k?1:-1)*0.85*Math.cos(2*Math.PI*ph)-0.1,el=add3(sh,mul3(armDir(phi,out),Lg.ua[k])),w=add3(el,mul3(armDir(phi+1.45,out),Lg.fa[k]));wr[k]=w;}
      if(carry>0){const k=CARRY_K,out=k?-1:1,sh=add3(pel,ryaw(rotP(Lg.sh[k],ps),sy)),el=add3(sh,mul3(armDir(0.1,out),Lg.ua[k])),w=add3(el,mul3(armDir(0.1+1.05,out),Lg.fa[k]));wr[k]=lerp3(wr[k],w,carry);}   /* planche tenue comme a la marche */
      return {pel,ps,ft,fp,wr,sy,hy};
    }
    // pose de repos du squelette (pose "base") et position de reference des poignets
    function baseP(){return {pel:[0,0,Lg.pel0],ps:0.08,ft:[[Lg.ft[0][0],Lg.ft[0][1],ankD],[Lg.ft[1][0],Lg.ft[1][1],ankD]],fp:[0,0],wr:[[Lg.wr[0][0],Lg.wr[0][1],Lg.pel0+Lg.wr[0][2]],[Lg.wr[1][0],Lg.wr[1][1],Lg.pel0+Lg.wr[1][2]]]};}
    function crouchP(fid){
      const B=baseP(),pel=[0,-7,Lg.pel0-Lg.T[0]*0.33],ps=0.8,ft=B.ft;
      const wr=[0,1].map(k=>{const f=ft[k];return [f[0]+(k?-3:3),f[1]+(k===0?-2:2)+0,f[2]+16+fid*(k?-1:1)*1.5];});
      return {pel,ps,ft,fp:[0,0],wr};}
    const Rx=a=>{const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,c,-s,0,s,c];};
    const Rz=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,-s,0,s,c,0,0,0,1];};
    const m3=(A,B)=>{const r=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return r;};
    function toJ(P){
      const J=new Float64Array(NP*3),put=(i,v)=>{J[i*3]=Lg.o[0]+v[0];J[i*3+1]=Lg.o[1]-v[1];J[i*3+2]=zS+v[2];};
      const pel=P.pel,ps=P.ps,nk=add3(pel,rotP(Lg.neck,ps));
      put(0,pel);put(1,nk);put(2,add3(nk,rotP(Lg.hd,ps*0.35+(P.hp||0))));
      const hips=[add3(pel,ryaw(Lg.hip[0],P.hy)),add3(pel,ryaw(Lg.hip[1],P.hy))];
      for(let k=0;k<2;k++){
        put(9+k,hips[k]);const r=ik2(hips[k],P.ft[k],Lg.a[k],Lg.b[k],[(k?-1:1)*(0.2+(P.kn||0)),1,0]);put(11+k,r.j);put(13+k,r.e);
        const sh=add3(pel,ryaw(rotP(Lg.sh[k],ps),P.sy));put(3+k,sh);const o=k?-1:1,a=ik2(sh,P.wr[k],Lg.ua[k],Lg.fa[k],[o*0.5,-1,-0.25]);put(5+k,a.j);put(7+k,a.e);}
      return J;}
    function puppetApply(P){
      rg.R0.set(WR0);rg.P0.set(WP0);rg.B0=Lg.B0;rg.x0b=Lg.x0b;rg.mid0=Lg.mid0;rg.rho0=Lg.rho0;
      const J=toJ(P);XM.set(J);const fy=P.fy||[0,0];rg.fo=[m3(Rz(fy[0]),Rx(-P.fp[0])),m3(Rz(fy[1]),Rx(-P.fp[1]))];rg.apply();rg.fo=null;return J;}
    const q4=new THREE.Quaternion(),q5=new THREE.Quaternion(),m4=new THREE.Matrix4(),v3=new THREE.Vector3(),v4=new THREE.Vector3(),bq0=new THREE.Quaternion(),bp0=new THREE.Vector3(),bq1=new THREE.Quaternion(),bp1=new THREE.Vector3(),SN=new Float32Array(out.length);
    // pose de la planche portee : tenue par le milieu de la tranche, le long de la jambe, quasi verticale, pointe en haut (repere du maillage : metres, -Z = avant)
    let runK=0;
    function carryBoard(J,outP,outQ){
      const O=CARRY_K?24:21,sg=CARRY_K?-1:1,wx=J[O]*0.01*KK,wy=(J[O+2]*0.01+lift)*KK,wz=J[O+1]*0.01*KK,t=Math.PI/4*(1-runK);   /* en course : planche a l'horizontale, calee sous le bras, main au centre */   // poignet porteur (os 8 droit / os 7 gauche) en repere maillage
      /* planche portee le long du corps, sur la tranche, main gauche : extremite haute (a 35 % de la prise) vers l'ARRIERE, extremite basse vers l'avant, -45 deg par rapport a l'horizontale du sol */
      v3.set(0,Math.sin(t),-Math.cos(t));
      /* l'inclinaison est mesuree par rapport a l'horizontale du MONDE (le personnage penche avec la pente) */
      {inner.updateWorldMatrix(true,false);const qw=inner.getWorldQuaternion(q5),fw=v4.set(0,0,1).applyQuaternion(qw);fw.y=0;
       if(fw.lengthSq()>1e-4){fw.normalize();v3.set(-fw.x*Math.cos(t),Math.sin(t),-fw.z*Math.cos(t)).applyQuaternion(qw.invert());}}
      v4.set(sg,0,0);v4.addScaledVector(v3,-v4.dot(v3)).normalize();const z=new THREE.Vector3().crossVectors(v3,v4);
      m4.makeBasis(v3,v4,z);outQ.setFromRotationMatrix(m4);
      outP.set(wx+sg*0.035,wy+0.03-0.222*(1-runK)*v3.y,wz-0.222*(1-runK)*v3.z);}   /* centre de la planche inchange ; elle pivote de 45 deg autour de lui (t = 0.5 + pi/4) */   /* prise decalee vers l'extremite haute : partie courte en haut vers l'avant, partie longue en bas vers l'arriere */
    anim.root=root;anim.wk={Lg:Lg};anim.stand=function(){mesh.position.y=topY-0.01;if(board){board.quaternion.identity();board.position.set(0,0,0);}};anim.wkCycle=function(){if(!wkOk)wkInit();const C=window.SB&&SB.WALKC;return (C?C.stride*0.75:2*0.36/0.6)*Math.min(Lg.T[0],Lg.T[1])/100;};
    // puppet(o) : o.tau (0 = en position de glisse, 1 = a pied avec la planche sous le bras ; entre les deux : sequence de (de)chaussage), o.ph (phase de marche), o.amp, o.mix + o.from (fondu depuis une pose de clips)
    anim.puppet=function(o){
      if(!wkOk)wkInit();
      if(o.hold&&o.from){ /* v160 : pose de clips (menu / idle) avec la planche toujours tenue sous le bras (poignet porteur du clip) ; o.hmix = fondu depuis la pose a pied (0..1) */
        const h=o.hmix==null?1:o.hmix,bl=h<0.999;
        if(bl){anim.puppet({tau:1,ph:o.ph,amp:o.amp,run:0,dt:o.dt});SN.set(out);if(board){bp1.copy(board.position);bq1.copy(board.quaternion);}}
        solve(o.from,{roll:1,dt:o.dt});skin();for(let v=0;v<nv;v++)out[v*3+1]+=lift;
        const J=new Float64Array(NP*3);for(let i=0;i<NP;i++){const bn=RN[i];for(let c=0;c<3;c++)J[i*3+c]=Pw[bn*3+c];}
        runK=0;
        if(bl)for(let i=0;i<out.length;i++)out[i]=SN[i]*(1-h)+out[i]*h;
        finish();
        if(board){carryBoard(J,bp0,bq0);mesh.position.y=-0.01;board.position.set(0,mesh.position.y,0).add(bp0);board.quaternion.copy(bq0);if(bl){board.position.lerpVectors(bp1,board.position,h);q5.copy(bq1).slerp(board.quaternion,h);board.quaternion.copy(q5);}}else mesh.position.y=topY-0.01;
        const mir=anim.root?anim.root.scale.z:-1,tw=mir<0?0:-Math.PI;if(anim.root)anim.root.rotation.y=-Math.PI/2+(tw+Math.PI/2);
        return {turn:1,b:1};}
      const tau=o.tau==null?1:o.tau,ph=o.ph||0,amp=o.amp||0;
      let P;
      const A=baseP(),C=crouchP(Math.sin(tau*60)),Wk0=walkC(ph,amp,1),rl=1-Math.min(1,amp*4),Tm=Math.min(Lg.T[0],Lg.T[1]),
        Wk1=Object.assign({},Wk0,{pel:[Wk0.pel[0],Wk0.pel[1],Wk0.pel[2]-rl*0.11*Tm],ps:Wk0.ps+rl*0.1,kn:0,ft:Wk0.ft.map((f,k)=>[f[0]+(Lg.hip[k][0]>0?1:-1)*rl*0.1*Tm,f[1],f[2]])}),   /* a l'arret : jambes ecartees, genoux flechis et arques, buste legerement penche (pose detendue) */
        rb=Math.max(0,Math.min(1,o.run||0)),Wk=rb>0.001?(()=>{const Rn=runP(ph,1);return Object.assign(lerpP(Wk1,Rn,rb),{kn:-0.14*rb});})():Wk1;
      const k1=seg(tau,0,0.22),k2=seg(tau,0.5,0.9);
      if(tau<0.5)P=lerpP(A,C,k1);else P=lerpP(C,Wk,k2);P.kn=tau<0.5?0:(Wk.kn||0)*k2;P.fy=tau<0.5?[0,0]:[1,-1].map(q=>q*DUCK*k2*rl);
      {const ck=seg(tau,0.6,1);if(ck>0)P=Object.assign({},P,{ps:P.ps+ck*0.1,hp:ck*0.18});}   /* planche sous le bras : dos legerement vote, tete inclinee vers l'avant */
      {const a=Math.min(1,amp),off=-0.28+0.04*a-0.61*rb;P=Object.assign({},P,{ps:P.ps+off*k2});}   /* v149 : ps > 0 penchait le buste vers l'ARRIERE (mesure : tete 0,21 m derriere les pieds a l'arret, 0,10 a la marche, 0,30 a la course). Correction : droit a l'arret, legerement en avant a la marche, nettement en avant en course */
      if(tau<0.5&&tau>0.22){}   // accroupi : les mains s'affairent sur les fixations (petites oscillations)
      const mixing=o.from&&o.mix!=null&&o.mix<0.999,mx=mixing?Math.max(0,o.mix):1;
      if(mixing){ // pose de clips (instantane) : sommets et planche, pour le fondu
        solve(o.from,{roll:1,dt:o.dt});skin();for(let v=0;v<nv;v++)out[v*3+1]+=lift;SN.set(out);
        const rr=rho;eu2.set(-rr,0,0);bq1.setFromEuler(eu2);pivot.set(refMid[0]*0.01*KK,topY,refMid[1]*0.01*KK);pq.copy(pivot).applyEuler(eu2);bp1.copy(pivot).sub(pq);}
      if(!mixing){bp1.set(0,0,0);bq1.identity();}
      const J=puppetApply(P);
      if(mixing){for(let i=0;i<out.length;i++)out[i]=SN[i]*(1-mx)+out[i]*mx;finish();}
      // planche : pieds -> bras
      const b=seg(tau,0.42,0.7),turn=seg(tau,0.7,1);
      if(board){
        carryBoard(J,bp0,bq0);
        const sy=topY-0.01;mesh.position.y=sy+(-0.01-sy)*b;
        v3.set(0,mesh.position.y,0).add(bp0);board.position.copy(bp1).lerp(v3,b);
        q4.copy(bq1).slerp(bq0,b);board.quaternion.copy(q4);
        if(mixing){const sy2=topY-0.01;mesh.position.y=sy2+(mesh.position.y-sy2)*mx;board.position.lerpVectors(bp1,board.position,mx);q5.copy(bq1).slerp(board.quaternion,mx);board.quaternion.copy(q5);}}
      else mesh.position.y=topY-0.01;
      // orientation du personnage : de face a la glisse (cote) vers le sens de la marche (v140 : il regardait vers l arriere, soit -z du maillage ; avant = +z du repere du surfeur, en regulier comme en switch)
      const mir=anim.root?anim.root.scale.z:-1,tw=mir<0?0:-Math.PI;
      if(anim.root)anim.root.rotation.y=-Math.PI/2+(tw+Math.PI/2)*turn;
      return {turn,b};
    };
    }
    anim.rag=rg;
    hasAnim=true;
    anim.clip=clip;anim.has=n=>!!A.clips[n];anim.names=()=>Object.keys(A.clips);
    /* v144 : API de l'editeur d'animations (anim_editor.html) : squelette, echantillonnage d'un clip, pose imposee (opt.pose = {q,p}), positions des articulations (cm, repere Max : x, y, z haut) */
    anim.skel={nb:nb,bones:A.bones,par:A.par,rest:A.rest,vb:A.vb,set:setN};
    anim.sample=(name,t,loop)=>{local([{c:name,t:t,w:1,loop:!!loop}]);return {q:Float64Array.from(lq),p:Float64Array.from(lp)};};
    anim.restPose=()=>{local([{c:"base",t:0,w:1}]);return {q:Float64Array.from(lq),p:Float64Array.from(lp)};};
    anim.joints=()=>Float64Array.from(Pw);anim.getLift=()=>lift;
    /* v157 : marche et course procedurales converties en clips squelettiques (editeur d'animations) : on joue le puppet sur un cycle, puis on relit les rotations monde (Rw) / positions (Pw) laissees par rg.apply et on les convertit en rotations locales (inverse exact de fk) */
    anim.bakePuppet=function(kind,N){
      const ry=anim.root?anim.root.rotation.y:0,my=mesh.position.y,Q=[],P=[],tr=new Float64Array(9);
      for(let f=0;f<N;f++){
        anim.puppet({tau:1,ph:f/N,amp:1,run:kind==="run"?1:0});
        const q=new Float64Array(nb*4),pp=new Float64Array(nb*3);
        for(let b=0;b<nb;b++){const pa=par[b],o=b*9;
          if(pa<0){const r=m2q(Rw,o);q.set(r,b*4);pp[b*3]=Pw[b*3];pp[b*3+1]=Pw[b*3+1];pp[b*3+2]=Pw[b*3+2];continue;}
          const u=pa*9;   // Rl = Rp^T * Rw
          for(let i=0;i<3;i++)for(let j=0;j<3;j++)tr[i*3+j]=Rw[u+i]*Rw[o+j]+Rw[u+3+i]*Rw[o+3+j]+Rw[u+6+i]*Rw[o+6+j];
          q.set(m2q(tr,0),b*4);
          const dx=Pw[b*3]-Pw[pa*3],dy=Pw[b*3+1]-Pw[pa*3+1],dz=Pw[b*3+2]-Pw[pa*3+2];
          pp[b*3]=Rw[u]*dx+Rw[u+3]*dy+Rw[u+6]*dz;pp[b*3+1]=Rw[u+1]*dx+Rw[u+4]*dy+Rw[u+7]*dz;pp[b*3+2]=Rw[u+2]*dx+Rw[u+5]*dy+Rw[u+8]*dz;}
        if(f>0)for(let b=0;b<nb;b++){const a=b*4,c=Q[f-1];if(q[a]*c[a]+q[a+1]*c[a+1]+q[a+2]*c[a+2]+q[a+3]*c[a+3]<0){q[a]=-q[a];q[a+1]=-q[a+1];q[a+2]=-q[a+2];q[a+3]=-q[a+3];}}
        Q.push(q);P.push(pp);}
      if(anim.root)anim.root.rotation.y=ry;mesh.position.y=my;rg.on=false;
      return {q:Q,p:P,frames:N};};
    anim.clipInfo=n=>{const c=clip(n);return c?{f:c.f,bp:c.bp,dur:c.dur}:null;};
  }
  mesh.position.y=topY-0.01;
  pose({});
  if(bk0==="ulrika"&&skin&&skin.bob&&SB.bob&&SB.bob.enabled)try{HAIR=SB.bob.attach(THREE,Object.assign({mesh,out,rest,BI,BW,nv,fwd:-1},skin.bob));}catch(e){console.warn("coupe au carre",e);}
  if(skin&&(skin.hair||skin.hairs)&&SB.hair&&SB.hair.enabled)try{const hs=[];for(const o of (skin.hairs||[skin.hair]))hs.push(SB.hair.attach(THREE,Object.assign({mesh,out,rest,BI,BW,nv,fwd:-1},o)));const hl=hs.filter(Boolean);HAIR={step(){for(const h of hl)h.step();}};}catch(e){console.warn("queue de cheval",e);}
  if(opts&&opts.goggles&&SB.gog&&SB.gog.enabled)try{GOG=SB.gog.attach(THREE,Object.assign({mesh,out,rest,BI,BW,nv,fwd:-1,model:opts.goggles,base:(skin&&skin.gog)?key:bk0,debug:SB.gogDebug},skin&&skin.gog));}catch(e){console.warn("masque",e);}   /* masque de ski (extras/lib/sbgog.js) : choix a l'accueil */
  return {hairStep:()=>{if(HAIR)HAIR.step();if(GOG)GOG.step();},setSusp:v=>{susp=v;},root,inner,pose,anim:anim?function(l,o){return anim(l,o);}:null,hasAnim,rag:anim?anim.rag:null,puppet:anim?anim.puppet:null,bakePuppet:anim?anim.bakePuppet:null,stand:anim?anim.stand:null,wkCycle:anim?anim.wkCycle:null,clip:anim?anim.clip:null,has:anim?anim.has:null,names:anim?anim.names:null,skel:anim?anim.skel:null,sample:anim?anim.sample:null,restPose:anim?anim.restPose:null,joints:anim?anim.joints:null,clipInfo:anim?anim.clipInfo:null,getLift:anim?anim.getLift:null,mesh,board,dispose(){g.dispose();[].concat(mesh.material).forEach(m=>m.dispose());if(board){board.geometry.dispose();board.material.dispose();}}};
}
/* Normales lissees : l'eclairage du jeu d'origine est interpole entre sommets (Gouraud) alors que la geometrie non indexee donnait une
   normale par face (aspect facette). On moyenne les normales des faces qui partagent un meme sommet d'origine, sauf si l'angle entre
   les deux faces depasse ~55 deg (aretes vives : toits, caisses, rochers anguleux). ?flat=1 dans l'adresse : ancien aspect facette. */
function smoothNormals(g,idx,n,nvert,ang){
  const CA=g.attributes.color?g.attributes.color.array:null,C0=CA&&SB.propColorSmooth?CA.slice():null;
  const P=g.attributes.position.array,N=g.attributes.normal.array,fn=new Float32Array(n*3),lists=new Array(nvert);
  for(let f=0;f<n;f++){const a=f*9,ux=P[a+3]-P[a],uy=P[a+4]-P[a+1],uz=P[a+5]-P[a+2],vx=P[a+6]-P[a],vy=P[a+7]-P[a+1],vz=P[a+8]-P[a+2];
    // normale non normalisee = pondération par l'aire
    fn[f*3]=uy*vz-uz*vy;fn[f*3+1]=uz*vx-ux*vz;fn[f*3+2]=ux*vy-uy*vx;
    for(let k=0;k<3;k++){const v=idx[f*3+k];(lists[v]||(lists[v]=[])).push(f);}}
  const cosT=Math.cos((ang||SB.propAngle||55)*Math.PI/180);
  for(let f=0;f<n;f++){let lx=fn[f*3],ly=fn[f*3+1],lz=fn[f*3+2];const ll=Math.hypot(lx,ly,lz)||1;lx/=ll;ly/=ll;lz/=ll;
    for(let k=0;k<3;k++){let sx=0,sy=0,sz=0;for(const h of lists[idx[f*3+k]]){const hx=fn[h*3],hy=fn[h*3+1],hz=fn[h*3+2],hl=Math.hypot(hx,hy,hz)||1;
        if((hx*lx+hy*ly+hz*lz)/hl>=cosT){sx+=hx;sy+=hy;sz+=hz;}}
      const l=Math.hypot(sx,sy,sz)||1;N[f*9+k*3]=sx/l;N[f*9+k*3+1]=sy/l;N[f*9+k*3+2]=sz/l;
      if(C0){let cr=0,cg=0,cb=0,w=0;for(const h of lists[idx[f*3+k]]){const hx=fn[h*3],hy=fn[h*3+1],hz=fn[h*3+2],hl=Math.hypot(hx,hy,hz)||1;
          if((hx*lx+hy*ly+hz*lz)/hl>=cosT){cr+=C0[h*9];cg+=C0[h*9+1];cb+=C0[h*9+2];w++;}}
        if(w){CA[f*9+k*3]=cr/w;CA[f*9+k*3+1]=cg/w;CA[f*9+k*3+2]=cb/w;}}}}   /* ?csmooth=1 : couleurs de faces moyennees aux sommets partages (Gouraud) */
  if(C0)g.attributes.color.needsUpdate=true;
  g.attributes.normal.needsUpdate=true;
}
/* v144 : decor moins facette. (1) smoothGeo : normales lissees par angle sur une geometrie non indexee (soudure des sommets par position) ; (2) tessGeo : une subdivision 1 -> 4 par face, aretes courbees
   par le critere PN-triangles (point milieu de la cubique de Bezier definie par les normales des deux extremites) ; les aretes dont les deux faces voisines donnent des milieux differents (plis
   vifs) restent droites, donc pas de fissure. Reserve au rendu : les collisions gardent le maillage d'origine. */
function smoothGeo(g,angle){
  const P=g.attributes.position.array,n=P.length/9,N=g.attributes.normal.array,ids=new Int32Array(n*3),mp=new Map();let nv=0;
  for(let i=0;i<n*3;i++){const k=Math.round(P[i*3]*500)+","+Math.round(P[i*3+1]*500)+","+Math.round(P[i*3+2]*500);let v=mp.get(k);if(v===undefined){v=nv++;mp.set(k,v);}ids[i]=v;}
  const fn=new Float32Array(n*3),lists=new Array(nv);
  for(let f=0;f<n;f++){const a=f*9,ux=P[a+3]-P[a],uy=P[a+4]-P[a+1],uz=P[a+5]-P[a+2],vx=P[a+6]-P[a],vy=P[a+7]-P[a+1],vz=P[a+8]-P[a+2];
    fn[f*3]=uy*vz-uz*vy;fn[f*3+1]=uz*vx-ux*vz;fn[f*3+2]=ux*vy-uy*vx;for(let k=0;k<3;k++){const v=ids[f*3+k];(lists[v]||(lists[v]=[])).push(f);}}
  const cosT=Math.cos((angle||SB.propAngle||55)*Math.PI/180);
  for(let f=0;f<n;f++){let lx=fn[f*3],ly=fn[f*3+1],lz=fn[f*3+2];const ll=Math.hypot(lx,ly,lz)||1;lx/=ll;ly/=ll;lz/=ll;
    for(let k=0;k<3;k++){let sx=0,sy=0,sz=0;for(const h of lists[ids[f*3+k]]){const hx=fn[h*3],hy=fn[h*3+1],hz=fn[h*3+2],hl=Math.hypot(hx,hy,hz)||1;if((hx*lx+hy*ly+hz*lz)/hl>=cosT){sx+=hx;sy+=hy;sz+=hz;}}
      const l=Math.hypot(sx,sy,sz)||1;N[f*9+k*3]=sx/l;N[f*9+k*3+1]=sy/l;N[f*9+k*3+2]=sz/l;}}
  g.attributes.normal.needsUpdate=true;return g;}
function tessGeo(THREE,g0){
  const A=g0.attributes,P=A.position.array,N=A.normal.array,n=P.length/9,mids=new Map(),q=(x,y,z)=>Math.round(x*500)+","+Math.round(y*500)+","+Math.round(z*500);
  const mid=(f,i,j,o)=>{const a=f*9+i*3,b=f*9+j*3,ex=P[b]-P[a],ey=P[b+1]-P[a+1],ez=P[b+2]-P[a+2],da=ex*N[a]+ey*N[a+1]+ez*N[a+2],db=ex*N[b]+ey*N[b+1]+ez*N[b+2];
    o[0]=(P[a]+P[b])/2-(da*N[a]-db*N[b])/8;o[1]=(P[a+1]+P[b+1])/2-(da*N[a+1]-db*N[b+1])/8;o[2]=(P[a+2]+P[b+2])/2-(da*N[a+2]-db*N[b+2])/8;};
  const ka=(f,i,j)=>{const a=f*9+i*3,b=f*9+j*3,s1=q(P[a],P[a+1],P[a+2]),s2=q(P[b],P[b+1],P[b+2]);return s1<s2?s1+"|"+s2:s2+"|"+s1;},o=[0,0,0];
  for(let f=0;f<n;f++)for(const [i,j] of [[0,1],[1,2],[2,0]]){mid(f,i,j,o);const k=ka(f,i,j),e=mids.get(k);if(!e)mids.set(k,{m:[o[0],o[1],o[2]],bad:false});else if(Math.abs(e.m[0]-o[0])+Math.abs(e.m[1]-o[1])+Math.abs(e.m[2]-o[2])>2e-3)e.bad=true;}
  const keys=Object.keys(A),out={};for(const k of keys)out[k]=new Float32Array(A[k].array.length*4);
  const sz={};for(const k of keys)sz[k]=A[k].itemSize;
  const put=(k,f,slot,src)=>{for(let c=0;c<sz[k];c++)out[k][(f*12+slot)*sz[k]+c]=src[c];};
  const cv=(k,f,i)=>{const s=sz[k],a=A[k].array,r=new Array(s);for(let c=0;c<s;c++)r[c]=a[(f*3+i)*s+c];return r;};
  const avg=(a,b)=>a.map((v,c)=>(v+b[c])/2);
  for(let f=0;f<n;f++){
    const M=[];for(const [i,j] of [[0,1],[1,2],[2,0]]){const e=mids.get(ka(f,i,j));if(e.bad){const a=f*9+i*3,b=f*9+j*3;M.push([(P[a]+P[b])/2,(P[a+1]+P[b+1])/2,(P[a+2]+P[b+2])/2]);}else M.push(e.m);}
    for(const k of keys){
      let c=[cv(k,f,0),cv(k,f,1),cv(k,f,2)],m=[avg(c[0],c[1]),avg(c[1],c[2]),avg(c[2],c[0])];
      if(k==="position")m=M;else if(k==="normal")m=m.map(v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];});
      const tri=[[c[0],m[0],m[2]],[m[0],c[1],m[1]],[m[2],m[1],c[2]],[m[0],m[1],m[2]]];
      tri.forEach((t,ti)=>t.forEach((v,vi)=>put(k,f,ti*3+vi,v)));}}
  const g=new THREE.BufferGeometry();for(const k of keys)g.setAttribute(k,new THREE.BufferAttribute(out[k],sz[k]));
  for(const gr of g0.groups)g.addGroup(gr.start*4,gr.count*4,gr.materialIndex);return g;}
SB.smoothGeo=smoothGeo;SB.tessGeo=tessGeo;
SB.boardSmooth=!/[?&]bsmooth=0/.test(location.search);SB.boardAngle=+((location.search.match(/[?&]bang=(\d+)/)||[])[1]||75);
/* decor : classe -> geometrie (non indexee, couleurs par face) */
function propGeo(THREE,m){
  if(m._g)return m._g;
  if(m.rider)return riderStatic(THREE,m).geo;
  const p=dec(m.p,Int16Array),i=dec(m.i,Uint16Array),c=dec(m.c,Uint8Array),n=m.n,P=new Float32Array(n*9),C=new Float32Array(n*9);
  for(let f=0;f<n;f++){for(let k=0;k<3;k++){const v=i[f*3+k]*3;for(let a=0;a<3;a++){P[f*9+k*3+a]=p[v+a]/100;C[f*9+k*3+a]=c[f*3+a]/255;}}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("color",new THREE.BufferAttribute(C,3));g.computeVertexNormals();
  if(!SB.flatProps)smoothNormals(g,i,n,p.length/3,m._ang);
  if(m.uv&&SB.ptex){ // textures d'origine : UV par coin de face, un groupe par materiau
    const u=dec(m.uv,Int16Array),U=new Float32Array(n*6);for(let k=0;k<n*6;k++)U[k]=u[k]/(m.us||2048);
    g.setAttribute("uv",new THREE.BufferAttribute(U,2));for(const [mi,st,cnt] of m.g)g.addGroup(st*3,cnt*3,mi);}
  return m._g=g;
}
/* materiaux d'un decor : tableau indexe par numero de materiau si textures, sinon un seul materiau a couleurs de sommets */
SB.fxEnv=function(THREE,k){SB._fxe=SB._fxe||{};if(!SB._fxe[k]&&SB.fx&&SB.fx[k]){const t=new THREE.TextureLoader().load(SB.fx[k]);t.mapping=THREE.SphericalReflectionMapping;SB._fxe[k]=t;}return SB._fxe[k]||null;};
function propMat(THREE,m,opt){
  if(m.rider)return riderStatic(THREE,m).mats;
  const flat=()=>new THREE.MeshPhongMaterial({vertexColors:true,flatShading:!!SB.flatProps,shininess:0,specular:0x000000});
  if(!(m.uv&&SB.ptex))return flat();
  SB._pt=SB._pt||{};const nm=Math.max(...m.g.map(x=>x[0]))+1,out=[];
  for(let i=0;i<nm;i++){const k=m.tx&&m.tx[i],u=k&&(SB.ptex[k]||(k==="ground_textures/snow00"&&SB.tex&&SB.tex.ground_snow));   // les arches utilisent la texture de neige du sol (ground_snow)
    if(!u&&m.glass&&m.glass.indexOf(i)>=0){   /* vitres : teinte sombre + reflet additif de la carte d'environnement du jeu (testdata/ENVI.TGA, mapping spherique) */
      let et=SB._pt&&SB._pt.__envi;if(!et&&SB.envi){et=SB._pt.__envi=new THREE.TextureLoader().load(SB.envi);et.mapping=THREE.SphericalReflectionMapping;}
      out.push(new THREE.MeshBasicMaterial({color:0x1c2a38,envMap:et||null,combine:THREE.AddOperation,reflectivity:0.9,transparent:true,opacity:m.glassOp||0.8,side:THREE.DoubleSide,depthWrite:false}));continue;}   /* v262 : m.glassOp = opacite de la teinte des vitres (defaut 0,8 ; boutique 0,4) */
    if(!u){out.push(flat());continue;}
    let t=SB._pt[k];if(!t){t=SB._pt[k]=new THREE.TextureLoader().load(u);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;}
    const al=u.startsWith("data:image/png")||/\.png(\?|$)/i.test(u);
    const pm=new THREE.MeshPhongMaterial({map:t,shininess:0,specular:0x000000,alphaTest:al?0.5:0,side:al?THREE.DoubleSide:THREE.FrontSide});
    if(/^banner_texture__/.test(k)||/^banners?__/.test(k)){const ev=SB.fxEnv(THREE,"envi2");if(ev){pm.envMap=ev;pm.combine=THREE.AddOperation;pm.reflectivity=0.25;}}   /* v151 : bannieres : envmap_texture = envi2 (morph.txt) */
    if(m.tint&&m.tint.indexOf(i)>=0&&u.startsWith("data:")){pm.vertexColors=true;pm.side=THREE.FrontSide;}   /* texture generique integree : teintee par les couleurs de sommets ; une texture de remplacement (fichier) s'affiche telle quelle */
    out.push(pm);}
  return out;
}
/* personnages comme objets de decor : pose figee (canting_down0) du personnage, fusionnee en une geometrie a groupes (corps par materiau + planche) */
function riderStatic(THREE,m){
  if(m._rs)return m._rs;
  const key=m.rider,bks=Object.keys(SB.boards||{}),R=make(THREE,key,bks[(key.length*7+(key.charCodeAt(key.length-1)||0))%bks.length]);
  if(R.hasAnim&&R.has&&R.has("canting_down0"))R.anim([{c:"canting_down0",t:0.52,w:1}]);   // pose debout de carve (canting_down0)
  R.root.updateMatrixWorld(true);
  const parts=[{o:R.mesh,mt:[].concat(R.mesh.material)}];if(R.board)parts.push({o:R.board,mt:[R.board.material]});
  let tot=0;for(const p of parts)tot+=p.o.geometry.attributes.position.count;
  const P=new Float32Array(tot*3),N=new Float32Array(tot*3),U=new Float32Array(tot*2),C=new Float32Array(tot*3).fill(1),mats=[],g=new THREE.BufferGeometry(),v=new THREE.Vector3(),nm=new THREE.Matrix3();
  let off=0;
  for(const p of parts){const G=p.o.geometry,pa=G.attributes.position,na=G.attributes.normal,ua=G.attributes.uv,ca=G.attributes.color,M4=p.o.matrixWorld;nm.getNormalMatrix(M4);
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(M4);P.set([v.x,v.y,v.z],(off+i)*3);
      if(na){v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N.set([v.x,v.y,v.z],(off+i)*3);}
      if(ua)U.set([ua.getX(i),ua.getY(i)],(off+i)*2);if(ca&&!(ua&&p.o===R.board))C.set([ca.getX(i),ca.getY(i),ca.getZ(i)],(off+i)*3);}
    if(G.groups&&G.groups.length)for(const gr of G.groups){g.addGroup(off+gr.start,gr.count,mats.length+gr.materialIndex);}else g.addGroup(off,pa.count,mats.length);
    for(const mm of p.mt){const c=mm.clone();c.flatShading=false;mats.push(c);}
    off+=pa.count;}
  g.setAttribute("position",new THREE.BufferAttribute(P,3));g.setAttribute("normal",new THREE.BufferAttribute(N,3));g.setAttribute("uv",new THREE.BufferAttribute(U,2));g.setAttribute("color",new THREE.BufferAttribute(C,3));
  // la figurine est posee a plat sur sa planche : on recale le point le plus bas a y=0
  g.computeBoundingBox();const bb=g.boundingBox,dy=-bb.min.y;for(let i=0;i<tot;i++)P[i*3+1]+=dy;g.computeBoundingBox();
  m._rs={geo:g,mats};R.dispose&&0;return m._rs;
}
/* entrees de catalogue decor "Rider_<cle>" pour chaque personnage / habillage */
/* textures a texte / sens (panneaux, fleches, bannieres) : etaient en miroir -> U inverse */
SB.registerRiderModels=function(){
  SB.models=SB.models||{};
  for(const k of SB.RIDERS){const nm="Rider_"+k;if(SB.models[nm])continue;
    SB.models[nm]={rider:k,n:1,g:[],tx:[],p:"",i:"",c:"",b:[-0.9,0,-0.45,0.9,1.9,0.45],r:1.1,t:0,ctr:[0,0],fp:[-0.9,-0.3,0.9,0.3],cc:[[0,0,0.4]]};}};
SB.riderName=k=>(SB.skins&&SB.skins[k]&&SB.skins[k].name)||(SB.chars&&SB.chars[k]&&SB.chars[k].name)||k;
/* geometrie bi-face (bannieres) : copie inversee (ordre des triangles, normales) avec U miroir pour que le motif se lise dans le bon sens des deux cotes */
SB.twoSided=function(THREE,g){
  if(g._two)return g._two;
  const pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,ca=g.attributes.color,n=pa.count,P=new Float32Array(n*6),N=new Float32Array(n*6),U=ua?new Float32Array(n*4):null,C=ca?new Float32Array(n*6):null,out=new THREE.BufferGeometry();
  P.set(pa.array);N.set(na.array);if(U)U.set(ua.array);if(C)C.set(ca.array);
  for(let t=0;t<n/3;t++)for(let k=0;k<3;k++){const si=t*3+k,di=n+t*3+(2-k);
    P.set([pa.getX(si),pa.getY(si),pa.getZ(si)],di*3);N.set([-na.getX(si),-na.getY(si),-na.getZ(si)],di*3);if(U)U.set([1-ua.getX(si),ua.getY(si)],di*2);if(C)C.set([ca.getX(si),ca.getY(si),ca.getZ(si)],di*3);}
  out.setAttribute("position",new THREE.BufferAttribute(P,3));out.setAttribute("normal",new THREE.BufferAttribute(N,3));if(U)out.setAttribute("uv",new THREE.BufferAttribute(U,2));if(C)out.setAttribute("color",new THREE.BufferAttribute(C,3));
  for(const gr of g.groups){out.addGroup(gr.start,gr.count,gr.materialIndex);out.addGroup(n+gr.start,gr.count,gr.materialIndex);}
  return g._two=out;};
SB.makeRider=make;SB.propGeo=propGeo;SB.propMat=propMat;SB.RIDERS=["mike","akiko","karl","keith","ulrika","vincent"].concat(Object.keys(SB.skins||{}));SB.RIDERS_CORE=SB.RIDERS.filter(k=>!(SB.skins&&SB.skins[k]&&SB.skins[k].after));   /* ordre d'origine, sans les habillages extras (choix des rivaux) */
/* v195 : habillages ranges par personnage : SB.RIDERS = [mike, ses habillages, akiko, ses habillages...] (les habillages extras d'abord), SB.riderGroups = [{base,list:[base,...habillages]}] */
{const B=["mike","akiko","karl","keith","ulrika","vincent"],sk=SB.skins||{},ks=Object.keys(sk);SB.riderGroups=B.map(b=>{const mine=ks.filter(k=>sk[k].base===b);return {base:b,list:[b].concat(mine.filter(k=>sk[k].after),mine.filter(k=>!sk[k].after))};});
  for(const k of ks)if(!SB.riderGroups.some(g=>g.list.includes(k))){const g=SB.riderGroups.find(g=>g.base===sk[k].base)||SB.riderGroups[0];g.list.push(k);}
  SB.RIDERS=[].concat(...SB.riderGroups.map(g=>g.list));SB.riderBase=k=>(sk[k]&&sk[k].base)||k;}
SB.registerRiderModels();
})();
