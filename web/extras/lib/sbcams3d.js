/* Cameras 3D de bord de piste (extra, v222) : un objet visible a chaque "camera de piste" du niveau (L.cams), sans modifier le niveau.
   - camera proche du sol (hauteur au-dessus du terrain < cfg.near) -> camera sur trepied (broadcast / video, alternees) posee sur le sol ;
   - camera en l'air -> drone (corps + 4 rotors qui tournent) en vol stationnaire a l'altitude de la camera.
   Les deux visent le joueur de facon fluide (tete du trepied : lacet + tangage ; drone : lacet + inclinaison).
   Textures : cle "cam/Palette" (extras/textures/cam__Palette.png, remplacable comme les autres textures d'objets).
   Debrayage : touche Y (memorise), ?cams3d=0 / ?cams3d=1 dans l'adresse, ou cfg.enabled = false ci-dessous.
   Aucune geometrie, collision ni comportement de jeu n'est touche : purement visuel. */
(function(){
const SB=window.SB=window.SB||{levels:{}};
const cfg=SB.cams3dCfg=Object.assign({
  enabled:true,        /* interrupteur general (surcharge par le stockage local / l'adresse) */
  trackDist:14,        /* m : une camera plus proche que ca de l'axe de la piste devient un drone (pas de trepied sur la piste / la rampe) */
  droneMin:9,          /* m : hauteur mini d'un drone au-dessus du sol */
  near:6,              /* m : en dessous de cette hauteur au-dessus du sol -> trepied, sinon drone */
  range:320,           /* m : au-dela du joueur, objet masque */
  track:160,           /* m : en dessous, l'objet suit le joueur */
  tripod:"mix",        /* "mix" (alterne), "broadcast" ou "video" */
  scaleTripod:1.25, scaleDrone:2.2,
  turn:1.6,            /* rad/s : vitesse de rotation maximale vers le joueur */
  sndN:4,              /* nombre maxi de drones qui font du bruit en meme temps (les plus proches) */
  sndRange:140,        /* m : portee du bruit des drones */
  sndVol:0.8,
  hide:3               /* m : masque l'objet si la camera de rendu est a moins de cette distance (on regarde par son objectif) */
},SB.cams3dCfg||{});
let on=cfg.enabled;
try{const q=new URLSearchParams(location.search).get("cams3d"),ls=localStorage.getItem("sb_cams3d");if(q==="0")on=false;else if(q==="1")on=true;else if(ls==="0")on=false;else if(ls==="1")on=true;}catch(e){}
const C={on:on,g:null,items:[],H:null,mats:null,geos:null,last:0,spin:0};
SB.cams3d=SB.cams3d||{};
const API=SB.cams3d;
function dTrack(P,x,z){let b=1e9;for(let i=0;i<P.length-1;i++){const ax=P[i][0],az=P[i][1],bx=P[i+1][0],bz=P[i+1][1],vx=bx-ax,vz=bz-az,l=vx*vx+vz*vz||1,t=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/l)),d=Math.hypot(x-ax-vx*t,z-az-vz*t);if(d<b)b=d;}return b;}
function wrap(a,b){let d=a-b;return Math.atan2(Math.sin(d),Math.cos(d));}
function approach(cur,want,rate,dt){const d=wrap(want,cur),m=rate*dt;return cur+Math.max(-m,Math.min(m,d));}
function mesh(THREE,m){return new THREE.Mesh(SB.propGeo(THREE,m),SB.propMat(THREE,m));}
function build(THREE,type,h,i){
  const D=SB.cam3d,g=new THREE.Group(),it={type,g,yaw:0,pit:0,ph:i*1.7,i};
  if(type==="drone"){
    const d=D.drone;g.add(mesh(THREE,d.body));it.rot=d.rotors.map(r=>{const m=mesh(THREE,r.g);m.position.set(r.at[0],r.at[1],r.at[2]);m.userData.dir=r.dir;g.add(m);return m;});
    g.scale.setScalar(cfg.scaleDrone);
  }else{
    const t=D[type],legs=mesh(THREE,t.legs),head=mesh(THREE,t.head);head.position.set(t.pivot[0],t.pivot[1],t.pivot[2]);head.rotation.order="YXZ";
    legs.rotation.y=((i*2.399)%6.283);g.add(legs);g.add(head);it.head=head;g.scale.setScalar(cfg.scaleTripod);
  }
  return it;
}
API.dispose=function(){if(C.em){C.em.forEach(e=>e&&e.kill());C.em=null;}if(C.g&&C.g.parent)C.g.parent.remove(C.g);C.g=null;C.items=[];};
API.init=function(L,env){
  API.dispose();if(!C.on||!SB.cam3d||!SB.propGeo||!L||!L.cams||!L.cams.length)return;
  const {THREE,scene,height}=env;C.env=env;C.g=new THREE.Group();C.g.name="cams3d";scene.add(C.g);
  let nt=0;
  L.cams.forEach((c,i)=>{
    if(c[0]!==1&&c[0]!==2)return;const x=c[1],y=-c[2],z=c[3],gy=height(x,z);
    const onTrack=L.path&&L.path.length>1&&dTrack(L.path,x,z)<cfg.trackDist,drone=onTrack||y-gy>=cfg.near,type=drone?"drone":cfg.tripod==="mix"?(nt++%2?"video":"broadcast"):cfg.tripod;
    const it=build(THREE,type,gy,i);it.x=x;it.z=z;it.y=drone?Math.max(y,gy+cfg.droneMin):gy;it.base=it.y;
    it.dir=c[0]===2&&c[5]?Math.atan2(c[5][0],c[5][2]):null;   /* cap au repos (camera a vue fixe) */
    it.yaw=it.dir!=null?it.dir:Math.atan2(-x,-z);
    it.g.position.set(x,it.y,z);it.g.visible=false;C.g.add(it.g);C.items.push(it);});
  C.last=performance.now();
};
API.tick=function(now,P,cam){
  if(!C.g)return;const dt=Math.min(0.1,Math.max(0,(now-C.last)/1000));C.last=now;if(dt<=0)return;C.spin+=dt;
  const t=now/1000,R2=cfg.range*cfg.range,T2=cfg.track*cfg.track,H2=cfg.hide*cfg.hide;
  try{sound(P,t);}catch(e){}
  for(const it of C.items){
    const dx=P.x-it.x,dz=P.z-it.z,d2=dx*dx+dz*dz;
    if(d2>R2){it.g.visible=false;continue;}
    if(cam){const ex=cam.position.x-it.x,ey=cam.position.y-it.g.position.y,ez=cam.position.z-it.z;if(ex*ex+ey*ey+ez*ez<H2){it.g.visible=false;continue;}}
    it.g.visible=true;
    const near=d2<T2;let wy=it.yaw;
    if(near){wy=Math.atan2(dx,dz);}
    it.yaw=approach(it.yaw,wy,cfg.turn,dt);
    if(it.type==="drone"){
      const hov=Math.sin(t*1.3+it.ph)*0.18,dxm=Math.sin(t*0.5+it.ph)*0.35,dzm=Math.cos(t*0.43+it.ph*1.3)*0.35;
      it.g.position.set(it.x+dxm,it.base+hov,it.z+dzm);
      const tilt=near?Math.max(-0.5,Math.min(0.5,-Math.atan2((P.y+1.2)-(it.base),Math.sqrt(d2)||1)))*0.25:0;
      it.pit+=(tilt-it.pit)*Math.min(1,dt*2);
      it.g.rotation.set(it.pit+Math.sin(t*0.9+it.ph)*0.03,it.yaw,Math.sin(t*0.7+it.ph)*0.03,"YXZ");
      for(const r of it.rot)r.rotation.y=C.spin*60*r.userData.dir;
    }else{
      let wp=it.pit;if(near){const hd=Math.sqrt(d2)||1;wp=-Math.atan2((P.y+1.2)-(it.base+1.55*cfg.scaleTripod),hd);}
      it.pit+=(wp-it.pit)*Math.min(1,dt*3);it.head.rotation.set(it.pit,it.yaw-it.g.rotation.y,0);
    }
  }
};
function sound(P,t){   /* bruit des drones : un petit lot de sources 3D reparties sur les drones les plus proches */
  if(!SB.snd||typeof SB.snd.emit!=="function")return;if(!C.em){C.em=[];}
  if(t-(C.sndT||0)<0.4)return;C.sndT=t;
  const r2=cfg.sndRange*cfg.sndRange,list=[];for(const it of C.items){if(it.type!=="drone"||!it.g.visible)continue;const dx=P.x-it.x,dz=P.z-it.z,d=dx*dx+dz*dz;if(d<r2)list.push([d,it]);}
  list.sort((a,b)=>a[0]-b[0]);const n=Math.min(cfg.sndN,list.length);
  while(C.em.length<n){const e=SB.snd.emit("drone",{r:12,ro:1.3});if(!e)break;C.em.push(e);}
  C.em.forEach((e,i)=>{if(i<n){const g=list[i][1].g.position;e.pos(g.x,g.y,g.z);e.vol(cfg.sndVol);}else e.vol(0);});}
API.toggle=function(){on=C.on=!C.on;try{localStorage.setItem("sb_cams3d",on?"1":"0");}catch(e){}return on;};
API.state=C;API.enabled=()=>C.on;
})();
