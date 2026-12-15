import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    lvl=sys.argv[1];mood=sys.argv[2];tag=sys.argv[3]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1000,"height":560});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(3000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",lvl);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lvl,timeout=90000);await pg.wait_for_timeout(1500)
        await pg.evaluate("()=>{document.getElementById(\"help\").style.display=\"none\"}");await pg.keyboard.press(mood);await pg.wait_for_timeout(2500)
        # positions successives le long de la piste
        for i,frac in enumerate((0.03,0.35)):
            await pg.evaluate("f=>{const sb=window.__sb,S=sb.S,P=sb.Lv.path;window.__hold=true;const k=Math.floor(P.length*f),a=P[k],c=P[k+3];S.p.set(a[0],sb.height(a[0],a[1])+1,a[1]);S.yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);S.v.set(0,0,0);S.grounded=true;sb.updateRider(0.016);sb.updateCamera(1);sb.updateCamera(1);}",frac)
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=f"lt_{tag}{i}.png")
        print(await pg.evaluate("()=>({ok:true})"),errs[:5]);await b.close()
asyncio.run(main())
