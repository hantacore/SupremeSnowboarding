import asyncio, json
from playwright.async_api import async_playwright
JS="""(cfg)=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
 run(cfg.pre||4,{push:true,tuck:true,fy:1});
 run(cfg.chg,cfg.prep);const g={gH:+S.gH.toFixed(2),gV:+S.gV.toFixed(2),f:+(S.charge/0.85).toFixed(2)};
 const air=[];let crashed=false,first=null;
 for(let i=0;i<300;i++){Object.assign(I,base,cfg.air||{});sb.step(1/60);sb.updateRider(1/60);
  if(first===null&&!S.grounded)first=[+S.wYaw.toFixed(2),+S.wFlip.toFixed(2),+S.upAir.y.toFixed(2),+rider_up()[1].toFixed(2)];
  if(i%30==0)air.push([S.grounded,+(S.spin*57.3).toFixed(0),+(S.flip*57.3).toFixed(0),+S.wYaw.toFixed(1),+S.wFlip.toFixed(1)]);if(S.fall>0){crashed=true;break;}}
 function rider_up(){const v=new sb.camera.position.constructor(0,1,0).applyQuaternion(sb.rider.quaternion);return [v.x,v.y,v.z];}
 return {g,first,crashed,air,log:sb.LOG.slice(-1)};}"""
PIV="""()=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
 run(3,{push:true,tuck:true,fy:1});const out=[];const y0=S.yaw;
 S.pivReq=true;run(0.1,{});out.push(['RT',+((S.yaw-y0)*57.3).toFixed(0),+S.v.length().toFixed(1),S.fakie,S.fkLock]);
 run(3,{});out.push(['3s apres RT forcee',+((S.yaw-y0)*57.3).toFixed(0),+S.v.length().toFixed(1),S.fakie,S.fkLock]);
 // glissade arriere naturelle : on tourne la planche a contresens a l'arret
 S.v.set(0,0,0);S.yaw+=Math.PI;S.fkLock=false;S.pivT=9;const y1=S.yaw;run(3,{});out.push(['recul naturel',+((S.yaw-y1)*57.3).toFixed(0),+S.v.length().toFixed(1),S.fakie,S.fkLock]);
 return out;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":700,"height":400}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice")
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000); await pg.wait_for_timeout(1500)
        for name,cfg in [("H droite 0.85s",{"chg":0.85,"prep":{"jump":True,"steer":1}}),("V avant+H gauche court",{"chg":0.4,"prep":{"jump":True,"steer":-1,"fy":1}}),("force seule",{"chg":0.5,"prep":{"jump":True}})]:
            print(name,json.dumps(await pg.evaluate(JS,cfg))[:700])
        print("pivot",json.dumps(await pg.evaluate(PIV)))
        print(errs); await b.close()
asyncio.run(main())
