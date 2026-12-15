import sys
from playwright.sync_api import sync_playwright
lvl=sys.argv[1];cls=sys.argv[2];out=sys.argv[3];nth=int(sys.argv[4]) if len(sys.argv)>4 else 0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":1000,"height":640})
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate(f"__sb.loadLevel('{lvl}')");pg.wait_for_function("l=>__sb.Lv&&__sb.Lv.id===l",arg=lvl,timeout=60000);pg.wait_for_timeout(5000)
    pg.evaluate("document.querySelectorAll('div').forEach(e=>{if(e.id!=='c')e.style.display='none'})")
    pos=pg.evaluate("""([cls,nth])=>{const l=[];__sb.grid.forEach(a=>a.forEach(o=>{if(o.cls===cls)l.push(o)}));const o=l[nth];return [o.x,o.z,cls+':'+l.length]}""",[cls,nth]) if cls.startswith('Tree') else pg.evaluate("""([cls,nth])=>{const sb=__sb,S=sb.S;sb.reset();S.auto=true;sb.LOG.length=0;for(let i=0;i<120*300&&!S.done;i++){sb.readInput();sb.step(1/120);if(i%12==0){sb.raceLogic();sb.updateRivals();}if(sb.LOG.length>nth&&sb.LOG[nth][5]&&sb.LOG[nth][5][3]===cls)break;}const h=sb.LOG[nth];return h&&h[5]?[h[5][0],h[5][1],h[5][3]]:[S.p.x,S.p.z,'none']}""",[cls,nth]);print(pos)
    px,pz=pos[0],pos[1]
    pg.evaluate(f"""()=>{{const sb=__sb;window.__hold=true;sb.showCol(true,{px},{pz},14);const c=sb.camera;const y=sb.height({px},{pz});c.position.set({px}+0.1,y+7,{pz}+0.1);c.up.set(0,0,-1);c.lookAt({px},y,{pz});}}""")
    pg.wait_for_timeout(300);pg.screenshot(path=out);b.close()
