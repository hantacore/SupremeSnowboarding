import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":700,"height":400}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice")
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000); await pg.wait_for_timeout(1500)
        st="()=>{const s=window.__sb,S=s.S;return {k:s.AN.key,ch:+S.charge.toFixed(2),cS:+S.cSpin.toFixed(2),st:+S.steer.toFixed(2),inp:s.INP.steer,g:S.grounded,spinT:+(S.spinT*57.3).toFixed(0),spin:+(S.spin*57.3).toFixed(0)}}"
        await pg.keyboard.press("KeyR"); await pg.wait_for_timeout(300)
        await pg.keyboard.down("ArrowUp"); await pg.wait_for_timeout(2500); await pg.keyboard.up("ArrowUp")
        await pg.keyboard.down("Space"); await pg.keyboard.down("ArrowRight")
        for i in range(4):
            await pg.wait_for_timeout(250); print("prep",await pg.evaluate(st))
        await pg.keyboard.up("Space")
        for i in range(8):
            await pg.wait_for_timeout(120); print("rel",await pg.evaluate(st))
        await pg.keyboard.up("ArrowRight")
        for i in range(8):
            await pg.wait_for_timeout(250); print("after",await pg.evaluate(st))
        print(errs); await b.close()
asyncio.run(main())
