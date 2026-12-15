import asyncio, json, sys
from playwright.async_api import async_playwright
SIM="""([secs])=>{const sb=window.__sb,S=sb.S;sb.reset();S.auto=true;sb.LOG.length=0;let maxv=0;const h=1/120;
 for(let i=0;i<secs*120&&!S.done;i++){sb.readInput();sb.step(h);if(i%12==0){sb.raceLogic();sb.updateRivals();}maxv=Math.max(maxv,S.v.length()*3.6);}
 const hits={};sb.LOG.forEach(l=>{const k=(l[1]);hits[k]=(hits[k]||0)+1});
 const rg=sb.RINGS.map(r=>r.hit?1:0).join('');return {rings:rg,log:sb.LOG.map(l=>l.slice(0,6)),id:sb.Lv.id,t:+S.t.toFixed(1),done:S.done,cp:S.cp,rank:S.rank,maxkmh:Math.round(maxv),crashes:sb.LOG.length,z:S.p.z|0,hits}}"""
async def main(levels):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1100,"height":650}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        pg.on("console",lambda m:errs.append(m.type+": "+m.text) if m.type=="error" else None)
        import os; await pg.goto("http://localhost:8767/index.html"+os.environ.get("Q","")); await pg.wait_for_timeout(6000)
        for lid in levels:
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid)
            await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000)
            await pg.wait_for_timeout(1500)
            print(json.dumps(await pg.evaluate(SIM,[400])))
        print("ERREURS:",errs[:6]); await b.close()
asyncio.run(main(sys.argv[1:] or ["alpine_easy","alpine_medium","alpine_hard","village_easy","village_medium","village_hard","practice"]))
