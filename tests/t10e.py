import asyncio, json
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb,S=sb.S,L=sb.Lv,res=[];
 // L.objects : positions d'arches ; on traverse chaque arche a travers son centre, perpendiculairement et le long
 for(const o of L.objects){if(!/^Arch_/.test(o[0]))continue;let bad=0,n=0;
  for(const off of [-8,-4,-2,0,2,4,8]){for(const ang of [0,Math.PI/2]){const x=o[1]+Math.sin(ang)*off,z=o[3]+Math.cos(ang)*off;
    sb.reset();S.p.set(x,sb.height(x,z),z);S.v.set(0,0,0.01);S.fall=0;S.grounded=true;sb.step(1/60);n++;if(S.fall>0)bad++;}}
  res.push([o[0],o[1]|0,o[3]|0,bad+"/"+n]);}
 return res;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":700,"height":400})
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        for lid in ["alpine_easy","village_easy","practice"]:
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid)
            await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000); await pg.wait_for_timeout(1000)
            print(lid,json.dumps(await pg.evaluate(JS))[:600])
        await b.close()
asyncio.run(main())
