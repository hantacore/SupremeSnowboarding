import asyncio
from playwright.async_api import async_playwright
async def shot(pg,lvl,mood,k,back,name,yawoff=0):
    await pg.evaluate("id=>window.__sb.loadLevel(id)",lvl);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lvl,timeout=90000);await pg.wait_for_timeout(1200)
    await pg.evaluate("()=>{document.getElementById('help').style.display='none'}");await pg.keyboard.press(mood);await pg.wait_for_timeout(1800)
    await pg.evaluate("([k,back])=>{const sb=window.__sb,S=sb.S,R=sb.RINGS[k];window.__hold=true;const P=sb.Lv.path;let i=R.i;const a=P[Math.max(0,i-Math.round(back/10))];S.p.set(a[0],sb.height(a[0],a[1])+1,a[1]);const c=P[Math.max(1,i-Math.round(back/10))+3];S.yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);S.v.set(0,0,0);S.grounded=true;sb.updateRider(0.016);sb.updateCamera(1);sb.updateCamera(1);}",[k,back])
    await pg.wait_for_timeout(800);await pg.screenshot(path=name)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1000,"height":560});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(3000)
        await shot(pg,"village_easy","Digit1",0,25,"ring_v.png")
        await shot(pg,"alpine_easy","Digit3",0,12,"ring_an.png")
        print(errs);await b.close()
asyncio.run(main())
