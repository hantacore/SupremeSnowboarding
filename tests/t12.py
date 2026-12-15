import asyncio, sys
from playwright.async_api import async_playwright
LV=sys.argv[1] if len(sys.argv)>1 else "forest_easy"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1100,"height":650}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",LV)
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=LV,timeout=60000); await pg.wait_for_timeout(2500)
        r=await pg.evaluate("""()=>{const sb=window.__sb,L=sb.Lv,pth=L.path;let best=null,bc=0;
          // cherche un point de poudreuse le long de la piste (echantillonnage)
          const out=[];for(let i=0;i<pth.length;i+=3){const m=sb.matAt(pth[i][0],pth[i][1]);if(m.pw>0.5){out.push(i);}}
          let n=0,tot=0;for(let i=0;i<pth.length;i+=1){tot++;if(sb.matAt(pth[i][0],pth[i][1]).pw>0.5)n++;}
          // aussi sur la carte entiere
          let c=0,t=0,pos=null;for(let x=10;x<sb.grid?0:0;x++){}
          return {pwOnPath:n,tot,first:out.slice(0,5)};}""")
        print(r); print(errs[:5]); await b.close()
asyncio.run(main())
