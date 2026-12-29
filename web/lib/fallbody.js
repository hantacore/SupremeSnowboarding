/* Chutes fideles au jeu d'origine (v220), remplace le ragdoll.
   Sources : docs/ANALYSE_CHUTES.md (Supreme_Game.dll : FUN_10095f40 machine d'etats, FUN_10096f60 declenchement par impulsion,
   FUN_1008a0a0 controleur d'animation de chute, FUN_1008a020 tumble, FUN_10098360 contacts a 4 points).
   [DLL] = valeur lue dans le decompile ou la config ; [reglage] = choix du port (non retrouve dans la DLL).
   - SB.FB   : corps rigide du surfeur pendant la chute (position/vitesse/orientation/vitesse angulaire, 5 points de contact : planche + tete)
   - SB.FA   : controleur d'animation de chute (3 modes : roule / au sol / tombe, avec fondus), pas fixe de 10 ms comme le jeu */
(function(){const SB=window.SB=window.SB||{};
const C={
  comH:1.1,        /* [DLL] start_height : le centre du corps rigide est 1,1 m au-dessus du terrain (+0x398) */
  headH:0.6,       /* [DLL] 4e point de contact (tete) : (0,-0.6,0) dans le repere y vers le bas du jeu = 0,6 m au-dessus du centre */
  LN:0.55, LT:0.42,/* [DLL] points de la planche (demi-longueur nez/talon, demi-largeur carres) */
  I:[0.35,0.2,0.35],/* [reglage] inertie (axe x lateral, y vertical, z longitudinal) pour une masse unitaire */
  e:0.1, eMin:0.5, /* [DLL] rebond ~10 % ; [reglage] pas de rebond sous 0,5 m/s */
  slop:0.0, corr:0.5,
  step:0.01,       /* [DLL] pas de 10 ms */
  endSpeed:8, wait:2.5, /* [DLL] fall_end_speed, fall_wait_time */
  /* animation (morph_cnf.txt) */
  subTrans:0.065, rollSp:0.01, groundSp:0.015, fallSp:0.04, slew:0.1,
  blendS:1, blendE:3, /* fall_air_blend_start/end_height */
  tumbleSp:0.013, tumbleStart:0.25
};
SB.FALLCFG=C;

/* ---------------- corps rigide ---------------- */
SB.FB=function(THREE){
  const Q=new THREE.Quaternion(),w=new THREE.Vector3(),x=new THREE.Vector3(),v=new THREE.Vector3(),
    dq=new THREE.Quaternion(),qi=new THREE.Quaternion(),
    P=[[0,-C.comH,C.LN],[0,-C.comH,-C.LN],[C.LT,-C.comH,0],[-C.LT,-C.comH,0],[0,C.headH,0]],
    r=new THREE.Vector3(),rp=new THREE.Vector3(),vp=new THREE.Vector3(),n=new THREE.Vector3(),t=new THREE.Vector3(),
    a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),pw=new THREE.Vector3();
  const S={Q,w,x,v,air:true,c373:false,c372:false,pen:0,timer:0,t:0};
  /* I^-1 appliquee a un vecteur monde */
  function iinv(u,o){qi.copy(Q).invert();o.copy(u).applyQuaternion(qi);o.set(o.x/C.I[0],o.y/C.I[1],o.z/C.I[2]).applyQuaternion(Q);return o;}
  function den(rr,dir){a.crossVectors(rr,dir);iinv(a,b);c.crossVectors(b,rr);return 1+dir.dot(c);}
  function impulse(rr,dir,j){v.addScaledVector(dir,j);a.crossVectors(rr,dir).multiplyScalar(j);iinv(a,b);w.add(b);}
  S.start=function(o){   /* o : {q, p (origine du surfeur = pied/planche), v, w} */
    Q.copy(o.q);v.copy(o.v);w.copy(o.w||pw.set(0,0,0));
    x.set(0,C.comH,0).applyQuaternion(Q).add(o.p);
    S.air=true;S.c373=false;S.c372=false;S.pen=0;S.timer=0;S.t=0;
  };
  S.kick=function(dir,mag){   /* impulsion de choc : bascule autour de l'axe horizontal perpendiculaire a dir (le haut du corps part vers dir) */
    a.set(0,1,0).cross(dir);if(a.lengthSq()<1e-9)return;a.normalize().multiplyScalar(mag);w.add(a);};
  S.origin=function(o){return o.set(0,-C.comH,0).applyQuaternion(Q).add(x);};
  S.step=function(dt,env){   /* env : {height(x,z), normal(x,z,out), g, mu, fallN, fallFl, fluid, mass} */
    const nS=Math.max(1,Math.ceil(dt/C.step)),h=dt/nS;
    for(let k=0;k<nS;k++){
      v.y-=env.g*h;
      x.addScaledVector(v,h);
      const wl=w.length();if(wl>1e-9){dq.setFromAxisAngle(a.copy(w).multiplyScalar(1/wl),wl*h);Q.premultiply(dq).normalize();}
      let any=false,board=false,head=false,pen=0;
      for(let it=0;it<3;it++){
        for(let i=0;i<5;i++){
          r.set(P[i][0],P[i][1],P[i][2]).applyQuaternion(Q);
          rp.copy(x).add(r);
          const ty=env.height(rp.x,rp.z),d=ty-rp.y;
          if(d<=C.slop)continue;
          env.normal(rp.x,rp.z,n);
          any=true;if(i<4)board=true;else head=true;
          if(d>pen)pen=d;
          vp.crossVectors(w,r).add(v);
          let vn=vp.dot(n),jn=0;
          if(vn<0){const e=-vn>C.eMin?C.e:0;jn=-(1+e)*vn/den(r,n);impulse(r,n,jn);}
          if(it===0)x.addScaledVector(n,d*C.corr);
          /* frottement de Coulomb de chute (fall_friction_factor_norm x normal_friction_coeff) au point de contact */
          vp.crossVectors(w,r).add(v);vn=vp.dot(n);t.copy(vp).addScaledVector(n,-vn);
          const vt=t.length();
          if(vt>1e-6&&jn>0){t.multiplyScalar(1/vt);const jt=Math.min(vt/den(r,t),env.fallN*env.mu*jn);impulse(r,t,-jt);}
        }
      }
      if(any){const f=env.fallFl*env.fluid/env.mass;v.multiplyScalar(Math.max(0,1-f*h));w.multiplyScalar(Math.max(0,1-0.6*h));}   /* [DLL] fall_friction_factor_fluid ; [reglage] amortissement angulaire */
      else{v.multiplyScalar(Math.max(0,1-14/env.mass*h));}   /* [DLL] air_fluid_friction_coeff_fall = 14 */
      S.air=!any;S.c373=board;S.c372=head&&board;S.pen=Math.min(1,pen);
      /* fin de chute [DLL FUN_10095f40 case 0xb] : le compteur demarre au premier pas ou |v| < fall_end_speed, puis court en temps reel (le jeu l'incremente de 0,01 a chaque pas) ; > fall_wait_time -> reinitialisation */
      if(S.timer===0&&v.length()<C.endSpeed)S.timer=1e-4;
      else if(S.timer>0)S.timer+=h;
      S.t+=h;
    }
  };
  S.height=function(env){return x.y-env.height(x.x,x.z);};
  return S;
};

/* ---------------- controleur d'animation de chute (FUN_1008a0a0) ---------------- */
SB.FA=function(){
  const NAMES={17:"fall_roll",18:"fall_roll_air",19:"fall_ground_face",20:"fall_ground_back",21:"fall_falling_face",22:"fall_falling_back"};
  const s={mode:2,tgt:2,trn:false,tt:0,R:0,G:0,F:0,B0:0,FB:0,GB:0,FT:0,acc:0};
  const slew=(x,tg,rate)=>x+Math.max(-rate,Math.min(rate,tg-x));
  const ramp=h=>Math.max(0,Math.min(1,(h-C.blendS)/(C.blendE-C.blendS)));   /* rampe hauteur 1 m -> 0, 3 m -> 1 */
  s.reset=function(inp){s.R=s.G=s.F=0;s.GB=0;s.B0=ramp(inp.h);s.mode=s.tgt=2;s.trn=false;s.tt=0;s.FB=s.FT=inp.dot>0?0:1;s.acc=0;};
  function sub(i){   /* un pas de 10 ms */
    const dot=i.dot;
    if(s.trn){s.tt+=C.subTrans*((s.tgt===2||s.mode===2)?0.6:1);if(s.tt>1){s.trn=false;s.mode=s.tgt;}}
    else{
      let tg=s.mode;
      if(s.mode===0){
        if(dot>=Math.PI/2||!i.c373){if(i.c372&&dot<0.2*Math.PI){tg=1;s.GB=i.m3<0?1:0;}}
        else{tg=2;s.FB=s.FT=dot<=0?1:0;}
      }else if(s.mode===1){
        if(i.h>1||(!i.air&&!i.c373&&i.pen>0.4))tg=0;
      }else{
        if(i.h<=1&&(i.air||i.c373||i.pen<=0.4)){if(i.c372&&dot<0.2*Math.PI){tg=1;s.GB=i.m3<0?1:0;}}
        else tg=0;
      }
      s.tgt=tg;if(tg!==s.mode){s.trn=true;s.tt=0;}
    }
    s.R+=C.rollSp;if(s.R>1)s.R=0;
    s.B0=slew(s.B0,ramp(i.h),C.slew);
    if(s.trn){s.G=0;s.F=0;return;}
    if(s.mode===1){s.G=slew(s.G,1,C.groundSp);s.GB=slew(s.GB,i.m3<0?1:0,C.subTrans);}
    else if(s.mode===2){
      const f=1-i.pen;if(s.F<f)s.F=slew(s.F,f,C.fallSp);
      if(Math.abs(dot)>0.2*Math.PI)s.FT=dot>0?0:1;
      s.FB=slew(s.FB,s.FT,C.subTrans);
    }
  }
  s.step=function(dt,inp){s.acc+=dt;let n=0;while(s.acc>=C.step&&n<20){s.acc-=C.step;sub(inp);n++;}if(n===20)s.acc=0;};
  const vec=m=>m===0?[17,18,s.R,s.R,s.B0]:m===1?[19,20,s.G,s.G,s.GB]:[21,22,s.F,s.F,s.FB];
  /* couches pour R.anim : [{c,t(s),w}] */
  s.layers=function(clip){
    const out=[],add=(v,W)=>{if(W<=0.001)return;const A=clip(NAMES[v[0]]),B=clip(NAMES[v[1]]);
      if(A&&1-v[4]>0.001)out.push({c:NAMES[v[0]],t:Math.min(v[2],0.999)*A.dur,w:(1-v[4])*W});
      if(B&&v[4]>0.001)out.push({c:NAMES[v[1]],t:Math.min(v[3],0.999)*B.dur,w:v[4]*W});};
    if(s.trn){add(vec(s.mode),1-s.tt);add(vec(s.tgt),s.tt);}else add(vec(s.mode),1);
    return out;};
  return s;
};
})();
