import sys
from playwright.sync_api import sync_playwright
lvl=sys.argv[1];sec=float(sys.argv[2]);out=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":1100,"height":700});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate(f"__sb.loadLevel('{lvl}')");pg.wait_for_timeout(5000)
    pg.evaluate("document.querySelectorAll('.panel,#help,#hud,div').forEach(e=>{if(e.style&&e.id&&e.id!='c')e.style.display='none'})")
    pos=pg.evaluate("""()=>{const sb=__sb,S=sb.S;sb.reset();S.auto=true;for(let i=0;i<120*%f;i++){sb.readInput();sb.step(1/120);}return [S.p.x,S.p.z]}"""%sec);px,pz=pos;print(pos)
    print(pg.evaluate(f"""()=>{{const sb=__sb;window.__hold=true;sb.showCol(true,{px},{pz},60);const c=sb.camera;const y=sb.height({px},{pz});c.position.set({px}+22,y+14,{pz}+30);c.up.set(0,1,0);c.lookAt({px},y+1,{pz});return Object.keys(sb.grid).length+':'+sb.grid.size}}"""))
    pg.wait_for_timeout(300);pg.screenshot(path=out);print(errs);b.close()
