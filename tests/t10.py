import asyncio, sys, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1100,"height":650}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        pg.on("console",lambda m:errs.append(m.type+": "+m.text) if m.type=="error" else None)
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(5000)
        for lid in ["alpine_easy","forest_easy","village_medium","practice","alpine_hard","village_hard","forest_hard"]:
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid)
            await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000); await pg.wait_for_timeout(1200)
            r=await pg.evaluate("()=>{const sb=window.__sb;let n=0;sb.grid&&sb.grid.forEach(l=>n+=l.length);return {n, tris:sb.renderer?sb.renderer.info.render.triangles:0}}")
            print(lid,r)
        print("ERREURS:",errs[:8]); await b.close()
asyncio.run(main())
