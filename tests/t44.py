import asyncio, json, sys
from playwright.async_api import async_playwright
SIM="""([secs])=>{const sb=window.__sb,S=sb.S;sb.reset();S.auto=true;sb.TKO.length=0;let air=0,n=0,cur=0;const fl=[];const h=1/120;
 for(let i=0;i<secs*120&&!S.done;i++){sb.readInput();sb.step(h);if(i%12==0){sb.raceLogic();sb.updateRivals();}n++;if(!S.grounded){air++;cur+=h;}else if(cur>0){fl.push(+cur.toFixed(2));cur=0;}}
 return {id:sb.Lv.id,t:+S.t.toFixed(1),airFrac:+(air/n).toFixed(3),n:sb.TKO.length,fl:fl.length,fl03:fl.filter(x=>x>0.3).length,fl08:fl.filter(x=>x>0.8).length,mx:Math.max(0,...fl),tko:[]}}"""
async def main(levels):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":800,"height":500}); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(5000)
        for lid in levels:
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid)
            await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000)
            await pg.wait_for_timeout(1500)
            await pg.evaluate('v=>{window.__sb.TKM=v}',float(__import__('os').environ.get('TKM','0.22')));r=await pg.evaluate(SIM,[400]);print(r['id'],r['t'],'air',r['airFrac'],'tko',r['n'],'flights',r['fl'],'>0.3s',r['fl03'],'>0.8s',r['fl08'],'max',r['mx'])
            for e in r['tko']:print(' ',e)
        print(errs[:4]);await b.close()
asyncio.run(main(sys.argv[1:]))
