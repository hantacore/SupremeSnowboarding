/* Extrait un cycle de marche (squelette Mixamo, FBX) en tableaux normalises -> web/models/walkcycle.js (SB.WALKC).
   Usage : node tools/build_walkcycle.mjs <Mr_Man_Walking.fbx> web/models/walkcycle.js   (necessite le paquet npm "three").
   Repere personnage : l = gauche (+x Mixamo), f = avant (+z), u = haut (+y). Longueurs divisees par la longueur de jambe (hanche->cheville),
   sauf les poignets (divises par la longueur du bras). Phase 0 = talon gauche pose (pied gauche le plus en avant). */
import * as THREE from 'three';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
import fs from 'fs';
globalThis.self=globalThis;globalThis.document={createElementNS:()=>({style:{},addEventListener(){},set src(v){}}),createElement:()=>({style:{}})};globalThis.window=globalThis;
const [,, fbx, outF]=process.argv;
const buf=fs.readFileSync(fbx);const obj=new FBXLoader().parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
const clip=obj.animations[0],B={};obj.traverse(o=>{if(o.isBone)B[o.name.replace('mixamorig','')]=o;});
const mx=new THREE.AnimationMixer(obj);mx.clipAction(clip).play();
const NAMES=['Hips','Neck','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
const N=32,raw=[];
for(let i=0;i<N;i++){mx.setTime(clip.duration*i/N);obj.updateMatrixWorld(true);const f={};for(const n of NAMES){const v=new THREE.Vector3();B[n].getWorldPosition(v);f[n]=v;}raw.push(f);}
const d=(a,b)=>a.distanceTo(b),f0=raw[0];
const leg=(s)=>d(f0[s+'UpLeg'],f0[s+'Leg'])+d(f0[s+'Leg'],f0[s+'Foot']),arm=(s)=>d(f0[s+'Arm'],f0[s+'ForeArm'])+d(f0[s+'ForeArm'],f0[s+'Hand']);
const LL=(leg('Left')+leg('Right'))/2,AL=[arm('Left'),arm('Right')];
const hx=raw.reduce((a,f)=>a+f.Hips.x,0)/N,hy=raw.reduce((a,f)=>a+f.Hips.y,0)/N;
const fymin=Math.min(...raw.map(f=>Math.min(f.LeftFoot.y,f.RightFoot.y)));
/* phase 0 : pied gauche le plus en avant par rapport au bassin */
const rel=raw.map(f=>f.LeftFoot.z-f.Hips.z),i0=rel.indexOf(Math.max(...rel));
const R=a=>a.map(x=>+x.toFixed(4)),K=['Left','Right'];
const ang=(f,s)=>{const v=f[s+'ToeBase'].clone().sub(f[s+'Foot']);return Math.atan2(v.y,v.z);};
const flat=K.map(s=>{const a=raw.filter(f=>f[s+'Foot'].y<fymin+1.5).map(f=>ang(f,s));return a.reduce((x,y)=>x+y,0)/a.length;});
const fr=i=>raw[(i0+i)%N];
const out={N,stride:0,leg:+LL.toFixed(2),pelx:[],pely:[],ps:[],shy:[],hpy:[],ff:[[],[]],fl:[[],[]],fh:[[],[]],fp:[[],[]],wl:[[],[]],wf:[[],[]],wu:[[],[]]};
let lean0=0;for(let i=0;i<N;i++){const f=raw[i],v=f.Neck.clone().sub(f.Hips);lean0+=Math.atan2(v.z,v.y)/N;}
for(let i=0;i<N;i++){const f=fr(i),v=f.Neck.clone().sub(f.Hips);
  out.pelx.push((f.Hips.x-hx)/LL);out.pely.push((f.Hips.y-hy)/LL);out.ps.push(Math.atan2(v.z,v.y)-lean0);
  out.shy.push(Math.atan2(f.LeftArm.z-f.RightArm.z,f.LeftArm.x-f.RightArm.x));out.hpy.push(Math.atan2(f.LeftUpLeg.z-f.RightUpLeg.z,f.LeftUpLeg.x-f.RightUpLeg.x));
  K.forEach((s,k)=>{out.ff[k].push((f[s+'Foot'].z-f.Hips.z)/LL);out.fl[k].push((f[s+'Foot'].x-hx)/LL);out.fh[k].push((f[s+'Foot'].y-fymin)/LL);out.fp[k].push(ang(f,s)-flat[k]);
    const w=f[s+'Hand'].clone().sub(f[s+'Arm']);out.wl[k].push(w.x/AL[k]);out.wf[k].push(w.z/AL[k]);out.wu[k].push(w.y/AL[k]);});}
const m=a=>a.reduce((x,y)=>x+y,0)/a.length;
['shy','hpy'].forEach(n=>{const c=m(out[n]);out[n]=out[n].map(x=>x-c);});
/* foulee : vitesse de glissement du pied d'appui (pied a plat) * duree du cycle, en longueurs de jambe */
{const sp=[];for(let i=0;i<N;i++){const a=out.fh[0][i],b=out.ff[0][i],c=out.ff[0][(i+1)%N];if(a<0.03)sp.push((b-c)*N);}out.stance=sp.length/N;out.stride=+(m(sp)).toFixed(4);}
for(const k of Object.keys(out)){if(Array.isArray(out[k]))out[k]=Array.isArray(out[k][0])?out[k].map(R):R(out[k]);}
fs.writeFileSync(outF,'/* GENERE par tools/build_walkcycle.mjs depuis un cycle de marche Mixamo - ne pas modifier a la main. */\nwindow.SB=window.SB||{levels:{}};SB.WALKC='+JSON.stringify(out)+';\n');
console.log('ok',outF,'N',N,'i0',i0,'leg',LL.toFixed(1),'arm',AL.map(x=>x.toFixed(1)),'stance',out.stance,'stride/leg',out.stride,'fh range',Math.min(...out.fh[0]),Math.max(...out.fh[0]),'fp',Math.min(...out.fp[0]),Math.max(...out.fp[0]),'ps',Math.min(...out.ps),Math.max(...out.ps),'shy',Math.min(...out.shy),Math.max(...out.shy));
