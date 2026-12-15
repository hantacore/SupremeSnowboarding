import sys,time
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else ""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":1000,"height":600});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html"+q);pg.wait_for_timeout(3000)
    for lid in ['alpine_easy','alpine_test1']:
        t=time.time();pg.evaluate(f"__sb.loadLevel('{lid}')");pg.wait_for_function("l=>__sb.Lv&&__sb.Lv.id===l",arg=lid,timeout=90000);print(lid,'chargement',round(time.time()-t,1),'s')
        pg.wait_for_timeout(2500)
        r=pg.evaluate("""()=>{const sb=__sb,S=sb.S;let T=performance.now();let s=0;for(let i=0;i<200000;i++)s+=sb.height(300+i*0.01,500);const dtH=(performance.now()-T)/200000*1000;
         sb.TKO.length=0;sb.reset();S.auto=true;S.running=true;sb.LOG.length=0;let air=0,n=0;for(let i=0;i<120*300&&!S.done;i++){sb.readInput();sb.step(1/120);if(i%12==0){sb.raceLogic();sb.updateRivals();}n++;if(!S.grounded)air++;}
         return {us_per_height:+dtH.toFixed(2),t:+S.t.toFixed(1),done:S.done,air:+(air/n).toFixed(3),tko:sb.TKO.length,crashes:sb.LOG.length,verts:sb.camera?0:0}}""");print(' ',r)
    print(errs);b.close()
