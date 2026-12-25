// Test du juge (port DLL) : node tools/test_judge.mjs
import fs from 'fs';import vm from 'vm';
const w={};w.window=w;vm.createContext(w);
for(const f of ['web/lib/judge_cfg.js','web/lib/judge.js'])vm.runInContext(fs.readFileSync(f,'utf8'),w);
const J=w.SB.judge;let bad=0;
function run(o){J.init(o.lv||'forest_pipe');const t=J.takeoff({type:o.type||0,flipped:!!o.flipped,fwd:true,flipIn:o.flipIn||0});
  const N=o.frames||90;let hd=false,flipped=false;
  for(let i=0;i<N;i++){const f=i/N;let head=false;if(o.flips){const a=f*o.flips*2;head=(a%2)>0.5&&(a%2)<1.5;}
    J.tick({height:o.h||5,headDown:head,dspin:(o.spin||0)/N,grab:(o.grab&&i>20&&i<60)?o.grab:""});}
  return J.land({landing:o.land==null?(o.rev?-0.95:0.95):o.land,sw:o.sw||false});}
function chk(n,r,exp){const ok=r&&r.name===exp;if(!ok)bad++;console.log(ok?'OK ':'BAD',n,'->',r&&r.name,'| trick',r&&r.trick.toFixed(2),'amp',r&&r.amp.toFixed(2),r&&('ht='+r.t.ht+' fl='+r.t.flips+' alley='+r.t.alley));}
chk('air simple',run({type:0,lv:'practice'}),'Air');
chk('sketchy',run({type:0,lv:'practice',land:0.9}),'Sketchy Air');{const a=run({type:0,lv:'practice',land:0.9,h:8,grab:'Indy'}),b=run({type:0,lv:'practice',land:0.95,h:8,grab:'Indy'});const ok=Math.abs(a.total*2-b.total)<1e-6*Math.max(1,b.total)||a.total*2-b.total<0.3;console.log(ok?'OK ':'BAD','sketchy /2',a.total.toFixed(2),b.total.toFixed(2));}
chk('limite ok',run({type:0,lv:'practice',land:0.95}),'Air');
chk('grab',run({type:0,lv:'practice',grab:'Indy'}),'Indy');
chk('Fs 360',run({type:0,lv:'practice',spin:-2*Math.PI}),'Fs 360');
chk('Bs 180 (rev)',run({type:0,lv:'practice',spin:Math.PI,rev:true}),'Bs 180');
chk('Frontflip',run({type:0,lv:'practice',flips:1,flipIn:-1}),'Frontflip');
chk('Backflip',run({type:0,lv:'practice',flips:1,flipIn:1}),'Backflip');
chk('Double backflip',run({type:0,lv:'practice',flips:2,flipIn:1}),'Double Backflip');
chk('Misty Flip (bigair)',run({type:0,lv:'practice',flips:1,flipIn:-1,spin:3*Math.PI,rev:true}),'Misty Flip');
chk('Fs 540 Frontflip',run({type:0,lv:'practice',flips:1,flipIn:-1,spin:-3*Math.PI,rev:true}),'Fs 540 Frontflip');
chk('Ninety Roll',run({type:0,lv:'practice',flips:1,flipIn:1,spin:Math.PI,rev:true}),'Ninety Roll');
chk('pipe to fakie',run({type:1,rev:true,grab:'Mute'}),'Mute To Fakie');
chk('pipe 180 regular spin<0 mur1',run({type:1,spin:-Math.PI}),'Fs Alley Oop Air');
chk('pipe 180 spin>0 mur1',run({type:1,spin:Math.PI}),'Bs Air');
chk('pipe 360 (fakie) + grab',run({type:2,spin:-2*Math.PI,rev:true,grab:'Method'}),'Fs 360 Method');
chk('pipe Mctwist',run({type:2,spin:3*Math.PI,rev:false,flips:1,flipIn:-1}),'Alley Oop Mctwist');
J.init('forest_pipe');console.log('eval pipe vide',J.evaluate('pipe'));
console.log('config forest_pipe',JSON.stringify(J.cfg).slice(0,200));
process.exit(bad?1:0);
