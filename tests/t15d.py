import asyncio, sys, json
import numpy as np
from playwright.async_api import async_playwright
LV=sys.argv[1]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":600,"height":400})
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(3500)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",LV)
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=LV,timeout=60000); await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""()=>{const sb=window.__sb,L=sb.Lv;return L.objects.filter(o=>['Tree','Rock_1','Rock_2','Rock_3','Tree_Fir_1','Tree_Fir_2'].includes(o[0])).map(o=>[o[1],o[3],o[2],sb.height(o[1],o[3])]);}""")
        a=np.array(r);print(len(a))
        for sub,name in ((a,'all'),):
            y,h=sub[:,2],sub[:,3]
            A=np.polyfit(h,y,1);res=y-np.polyval(A,h);print(name,A,np.median(np.abs(res)),np.percentile(np.abs(res),[50,75,90]))
        # tentative : echange x/z ?
        await b.close()
asyncio.run(main())
