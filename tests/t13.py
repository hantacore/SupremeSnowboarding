import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
 const o={};
 run(2.5,{push:true,tuck:true,fy:1});
 run(0.5,{jump:true,steer:1});o.gH1=+S.gH.toFixed(2);
 run(0.4,{jump:true,steer:0});o.gH_after_release=+S.gH.toFixed(2);
 run(0.5,{jump:true,steer:1,fy:-1});o.gV=+S.gV.toFixed(2);run(0.3,{jump:true,steer:1,fy:0});o.gV_rel=+S.gV.toFixed(2);o.gH_still=+S.gH.toFixed(2);
 run(0.05,{steer:1});o.air=!S.grounded;o.wYaw=+S.wYaw.toFixed(2);
 const trk=[];for(let k=0;k<8;k++){run(0.15,{steer:-1,g1:false});trk.push(S.trk+'|'+S.airRf+'|'+Math.round(S.spin*57)%360);}
 o.trk=trk;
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
        # SWITCH : glisse arriere
        await pg.evaluate("""()=>{const sb=window.__sb,S=sb.S;sb.reset();S.fkLock=true;S.fakie=true;S.grounded=true;sb.updateRider(1/60);document.querySelectorAll('.hud').forEach(e=>e.style.display='');}""")
        print(await pg.evaluate("()=>{window.__sb.S.fakie=true;window.__sb.S.grounded=true;window.__hud&&0;return getComputedStyle(document.getElementById('sw')).display}"))
        print(errs); await b.close()
asyncio.run(main())
