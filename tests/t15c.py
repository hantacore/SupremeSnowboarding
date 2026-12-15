import asyncio, sys, json
from playwright.async_api import async_playwright
LV=sys.argv[1]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":600,"height":400})
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(3500)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",LV)
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=LV,timeout=60000); await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""()=>{const sb=window.__sb,L=sb.Lv,pth=L.path;const res={};
          for(const o of L.objects){if(!['Tree','Rock_1','Rock_2','Rock_3','Boulder_1','Tree_Fir_1','Tree_Fir_2'].includes(o[0]))continue;
            let dm=1e9;for(let i=0;i<pth.length;i+=2)dm=Math.min(dm,Math.hypot(pth[i][0]-o[1],pth[i][1]-o[3]));
            const k=dm<30?'near':dm<120?'mid':'far';const d=o[2]-sb.height(o[1],o[3]);(res[k]||(res[k]=[])).push(d);}
          const out={};for(const k in res){const a=res[k].sort((x,y)=>x-y),n=a.length;out[k]=[n,a[0].toFixed(1),a[n>>2].toFixed(1),a[n>>1].toFixed(1),a[3*n>>2].toFixed(1),a[n-1].toFixed(1)];}return out;}""")
        print(r); await b.close()
asyncio.run(main())
