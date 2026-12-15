import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
 const o={};
 run(2.5,{push:true,tuck:true,fy:1});
 // grace : stick relache 0.15 s avant le bouton
 run(0.6,{jump:true,steer:1});run(0.15,{jump:true,steer:0});o.gH_grace=+S.gH.toFixed(2);
 run(0.02,{});o.jumped=S.jumped;o.wYaw=+S.wYaw.toFixed(2);o.air=!S.grounded;
 o.gaugesShown=[];for(let k=0;k<4;k++){run(0.3,{g1:true,fy:1});o.gaugesShown.push([S.jumped,S.lH,S.lF.toFixed(2),S.trk]);}
 // gauge hud
 run(0.01,{});o.gaugesDisplay=getComputedStyle(document.getElementById('gauges')).display;
 // involontaire : on force un decollage
 sb.reset();run(2,{push:true,tuck:true,fy:1});
 run(0.5,{jump:true,steer:1});o.gH_pre=+S.gH.toFixed(2);
 S.grounded=false;S.v.y+=3;run(0.3,{jump:true,steer:1,g1:true,fy:1});
 o.invol={gH:+S.gH.toFixed(2),charge:+S.charge.toFixed(2),jumped:S.jumped,trk:S.trk};
 run(0.05,{});S.p.y-=0;
 return o;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1100,"height":650}); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice")
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000); await pg.wait_for_timeout(1500)
        print(await pg.evaluate(JS))
        print(await pg.evaluate("""async()=>{const sb=window.__sb,S=sb.S,I=sb.INP;sb.reset();const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
          const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
          run(2,{push:true,tuck:true,fy:1});run(0.6,{jump:true,steer:1,fy:-1});run(0.05,{});
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          return [S.jumped,S.grounded,getComputedStyle(document.getElementById('gauges')).display]}"""));print(errs); await b.close()
asyncio.run(main())
