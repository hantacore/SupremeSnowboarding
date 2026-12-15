import asyncio,sys
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb;return null}"""
async def main(ids):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        for lid in ids:
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000);await pg.wait_for_timeout(1500)
            print(lid,await pg.evaluate("""()=>{const sb=window.__sb,S=sb.S;window.__hold=true;sb.reset();S.auto=true;let maxlat=0,hits=0;
              for(let i=0;i<120*200&&!S.done;i++){sb.readInput();sb.step(1/120);if(i%12==0){sb.raceLogic();sb.updateRivals();}}
              return {t:+S.t.toFixed(1),done:S.done,crashes:sb.LOG.length,decor:Object.keys(sb.Lv).length}}"""))
        print(errs[:3]);await b.close()
asyncio.run(main(sys.argv[1:]))
