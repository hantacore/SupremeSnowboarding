import asyncio
from playwright.async_api import async_playwright
JS="""([steer,g,fy,flipmode])=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,base,inp);sb.step(1/60);sb.updateRider(1/60);}};
 run(2.5,{push:true,tuck:true,fy:1});
 run(0.9,{jump:true,steer:steer,fy:fy});run(0.02,{});S.lastFigure="";
 for(let k=0;k<30&&!S.grounded;k++){const inp={};if(g&&k<10)inp.g1=true;if(g&&k>=10&&k<18){inp.g2=true;inp.steer=0;}run(0.1,inp);}
 return {fig:S.lastFigure,grounded:S.grounded,spin:+(S.spin*57.3).toFixed(0),fall:S.fall,gl:S.gl}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice");await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000);await pg.wait_for_timeout(1500)
        for a in ([0.5,0,0,0],[1,0,0,0],[-1,0,0,0],[1,1,0,0],[0,1,0,0],[0,0,1,0],[0.5,1,1,0]):
            print(a,await pg.evaluate(JS,a))
        print(errs);await b.close()
asyncio.run(main())
