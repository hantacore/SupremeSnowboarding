import asyncio, sys, json
from playwright.async_api import async_playwright
LV=sys.argv[1]; IDX=int(sys.argv[2]); OUT=sys.argv[3]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1100,"height":650}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",LV)
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=LV,timeout=60000); await pg.wait_for_timeout(2500)
        r=await pg.evaluate("""(idx)=>{window.__hold=true;const sb=window.__sb,S=sb.S,pth=sb.Lv.path;document.querySelectorAll('.hud').forEach(e=>e.style.display='none');
          const a=pth[idx],c=pth[idx+3];const yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);
          sb.reset();S.running=true;S.auto=true;
          // place
          S.p.set(a[0],sb.height(a[0],a[1]),a[1]);S.yaw=yaw;S.v.set(Math.sin(yaw)*8,0,Math.cos(yaw)*8);
          const log=[];for(let i=0;i<110;i++){sb.step(1/60);sb.updateRider(1/60);sb.updateCamera(1/60);if(i%60==59)log.push([+S.pwd.toFixed(2),+S.icd.toFixed(2),+S.v.length().toFixed(1),+S.sink.toFixed(2),sb.TR.pts.length,S.grounded]);}
          sb.renderer.render(sb.scene,sb.camera);return log;}""",IDX)
        print(r); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT); print(errs[:5]); await b.close()
asyncio.run(main())
