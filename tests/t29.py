import asyncio,json
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb,S=sb.S;sb.reset();S.auto=true;const h=1/120,out=[];const R=sb.RINGS;let prev=R.map(()=>null);
 for(let i=0;i<400*120&&!S.done;i++){sb.readInput();sb.step(h);if(i%2==0){sb.raceLogic();}
  R.forEach((r,k)=>{const rx=S.p.x-r.x,rz=S.p.z-r.z,a=rx*r.nx+rz*r.nz;if(prev[k]!==null&&prev[k]<0&&a>=0){const lat=rx*r.nz-rz*r.nx,dy=S.p.y+1-r.y;out.push({k,t:+S.t.toFixed(1),lat:+lat.toFixed(1),dy:+dy.toFixed(1),R:r.R,hit:r.hit,cp:S.cp});}prev[k]=a;});}
 return out;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(5000)
        for lid in ("alpine_easy","village_easy"):
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000);await pg.wait_for_timeout(1500)
            print(lid,json.dumps(await pg.evaluate(JS)))
        await b.close()
asyncio.run(main())
