import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":900,"height":500}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice")
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000); await pg.wait_for_timeout(1500)
        st="()=>{const s=window.__sb,S=s.S;return {k:s.AN.key,v:+S.v.length().toFixed(1),g:S.grounded,tuck:+S.tuck.toFixed(2),dwn:+S.dwn.toFixed(2),trk:S.trk,spinT:+(S.spinT*57.3).toFixed(0),spin:+(S.spin*57.3).toFixed(0),flipT:S.flipT,fall:+S.fall.toFixed(1),yaw:+S.yaw.toFixed(2)}}"
        await pg.keyboard.press("KeyR"); await pg.wait_for_timeout(300)
        await pg.keyboard.down("ArrowUp")
        for i in range(8):
            await pg.wait_for_timeout(500); print("up",i,await pg.evaluate(st))
        # saut avec vrille chargee a droite
        await pg.keyboard.down("Space"); await pg.keyboard.down("ArrowRight"); await pg.wait_for_timeout(800)
        print("prep",await pg.evaluate(st))
        await pg.keyboard.up("ArrowRight"); await pg.keyboard.up("Space"); await pg.keyboard.up("ArrowUp")
        await pg.wait_for_timeout(250); print("air0",await pg.evaluate(st))
        await pg.keyboard.down("KeyE"); await pg.keyboard.down("ArrowUp")
        for i in range(6):
            await pg.wait_for_timeout(300); print("air",i,await pg.evaluate(st))
        await pg.keyboard.up("KeyE"); await pg.keyboard.up("ArrowUp")
        for i in range(8):
            await pg.wait_for_timeout(400); print("land",i,await pg.evaluate(st))
        print("ERR",errs[:5]); await b.close()
asyncio.run(main())
