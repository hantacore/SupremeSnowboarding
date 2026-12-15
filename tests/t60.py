import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    for name,q in [("old","index_v14s_backup.html"),("new","index.html")]:
        pg=b.new_page(viewport={"width":1000,"height":560});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto("http://localhost:8767/"+q);pg.wait_for_timeout(3000)
        pg.evaluate("__sb.loadLevel('alpine_test1')");pg.wait_for_function("__sb.Lv&&__sb.Lv.id==='alpine_test1'",timeout=90000);pg.wait_for_timeout(3000)
        pg.evaluate("document.querySelectorAll('div').forEach(e=>{if(e.id!=='c')e.style.display='none'})")
        pg.evaluate("""()=>{const sb=__sb,S=sb.S;sb.reset();S.running=false;window.__hold=true;const x=S.p.x,z=S.p.z+60,c=sb.camera;const y=sb.height(x,z);c.position.set(x+20,y+10,z-25);c.up.set(0,1,0);c.lookAt(x,y-3,z+30);}""")
        pg.wait_for_timeout(400);pg.screenshot(path=f"ter_{name}.png");print(name,errs);pg.close()
    b.close()
