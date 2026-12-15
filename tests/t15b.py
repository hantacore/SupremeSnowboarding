import asyncio, sys, json
from playwright.async_api import async_playwright
LV=sys.argv[1]; CL=sys.argv[2]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":600,"height":400})
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(3500)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",LV)
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=LV,timeout=60000); await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""(cl)=>{const sb=window.__sb,L=sb.Lv;const out=[];
          for(const o of L.objects){if(o[0]!==cl)continue;const h=sb.height(o[1],o[3]);
            const e=1,hx=(sb.height(o[1]+e,o[3])-sb.height(o[1]-e,o[3]))/2,hz=(sb.height(o[1],o[3]+e)-sb.height(o[1],o[3]-e))/2;
            // minimum et maximum de la hauteur du terrain sous un disque de 1.5 m
            let lo=1e9,hi=-1e9;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const v=sb.height(o[1]+a*0.5,o[3]+b*0.5);lo=Math.min(lo,v);hi=Math.max(hi,v);}
            out.push([+o[1].toFixed(0),+o[3].toFixed(0),o[2],+h.toFixed(2),+(o[2]-h).toFixed(2),+Math.hypot(hx,hz).toFixed(2),+(lo-h).toFixed(2),+(hi-h).toFixed(2)]);}
          return {out,hmin:window.__sb.Lv.hmin,keys:Object.keys(L).slice(0,30),m:Object.keys(L.map||{})};}""",CL)
        for x in r['out'][:30]: print(x)
        print(r['keys'],r['m']); await b.close()
asyncio.run(main())
