import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        for lid in ("village_pipe","alpine_pipe"):
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000);await pg.wait_for_timeout(1500)
            print(lid,await pg.evaluate("""()=>{const sb=window.__sb;return sb.PIPE.filter((q,i)=>i%12==0).map(q=>[Math.round(q[0]),Math.round(q[1]),q[2].toFixed(2),q[3].toFixed(2),q[4],q[5]].join(','))}"""))
        await b.close()
asyncio.run(main())
