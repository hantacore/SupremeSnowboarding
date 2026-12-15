import asyncio, sys, json, math
from playwright.async_api import async_playwright
LV=sys.argv[1]; CL=sys.argv[2]; N=int(sys.argv[3]); OUT=sys.argv[4]; DIST=float(sys.argv[5]) if len(sys.argv)>5 else 22
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1000,"height":560}); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(3500)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",LV)
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=LV,timeout=60000); await pg.wait_for_timeout(1500)
        lst=await pg.evaluate("cl=>window.__sb.Lv.objects.filter(o=>o[0]===cl)",CL)
        print(len(lst),"objets",CL)
        for i,o in enumerate(lst[:N]):
            await pg.evaluate("""([o,D])=>{window.__hold=true;document.querySelectorAll('.hud').forEach(e=>e.style.display='none');const sb=window.__sb,h=sb.height;sb.S.running=false;
              const cx=o[1]+D*0.7,cz=o[3]+D*0.7;sb.camera.position.set(cx,h(cx,cz)+D*0.3,cz);sb.camera.lookAt(o[1],h(o[1],o[3])+D*0.18,o[3]);sb.camera.fov=60;sb.camera.updateProjectionMatrix();}""",[o,DIST])
            await pg.wait_for_timeout(500); await pg.screenshot(path=OUT.replace(".png","_%d.png"%i)); print(i,o[:7],o[7:] )
        print(errs[:3]); await b.close()
asyncio.run(main())
