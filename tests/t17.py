import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
 const o={};
 run(2.5,{push:true,tuck:true,fy:1});
 run(1.5,{jump:true,steer:0.5});o.gH_half=+S.gH.toFixed(2);
 run(1.5,{jump:true,steer:1});o.gH_full=+S.gH.toFixed(2);
 run(0.05,{});
 sb.reset();run(0.5,{});S.v.set(0,0,0);run(0.7,{jump:true});run(0.05,{});const vy=S.v.y;o.standJumpVy=+vy.toFixed(2);
 sb.reset();run(2,{push:true,tuck:true,fy:1});const y0=S.yaw;S.pivReq=true;run(0.1,{});o.sw=S.sw;o.yawSame=Math.abs(S.yaw-y0)<0.3;run(1,{});o.cl=+S.cl.toFixed(2);
 return o;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1100,"height":650}); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice")
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000); await pg.wait_for_timeout(1500)
        print(await pg.evaluate(JS)); await pg.screenshot(path="/tmp/v14sw.png"); print(errs); await b.close()
asyncio.run(main())
