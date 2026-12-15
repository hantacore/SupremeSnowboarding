import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1100,"height":620});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(3000)
        for lvl,key,tag in (("alpine_easy","Digit3","n"),("alpine_easy","Digit1","d")):
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lvl);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lvl,timeout=60000);await pg.wait_for_timeout(1500)
            await pg.keyboard.press(key);await pg.wait_for_timeout(2500)
            for i,(yaw,pitch) in enumerate([(0,0.1),(90,0.1),(180,0.1),(270,0.1),(0,80)]):
                await pg.evaluate("([yaw,pitch])=>{const sb=window.__sb;window.__hold=true;const c=sb.camera,r=yaw*Math.PI/180,t=pitch*Math.PI/180;c.position.set(0,50,0).add(sb.S.p);c.lookAt(c.position.x+Math.sin(r)*Math.cos(t),c.position.y+Math.sin(t),c.position.z+Math.cos(r)*Math.cos(t));c.updateMatrixWorld();sb.renderer.render(sb.scene,c);}",[yaw,pitch])
                await pg.screenshot(path=f"sk_{tag}{i}.png")
        print(errs);await b.close()
asyncio.run(main())
