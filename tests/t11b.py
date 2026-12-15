import asyncio, json
from playwright.async_api import async_playwright
PIV="""()=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
 run(3,{push:true,tuck:true,fy:1});const out=[];const y0=S.yaw;S.pivReq=true;
 for(let k=0;k<14;k++){run(0.25,{});const vfw=S.v.x*Math.sin(S.yaw)+S.v.z*Math.cos(S.yaw);out.push([+((S.yaw-y0)*57.3).toFixed(0),+vfw.toFixed(1),+S.v.length().toFixed(1),S.fkLock,+S.pivT.toFixed(1),S.grounded]);}
 return out;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":700,"height":400})
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice")
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000); await pg.wait_for_timeout(1500)
        for r in await pg.evaluate(PIV): print(r)
        await b.close()
asyncio.run(main())
