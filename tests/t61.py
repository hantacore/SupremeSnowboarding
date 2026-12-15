import sys
from playwright.sync_api import sync_playwright
ids=sys.argv[1:] or ["alpine_easy"]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.on("requestfailed",lambda r:errs.append("FAIL "+r.url))
    pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto("http://localhost:8767/index.html")
    pg.wait_for_function("window.__sb && __sb.Lv && __sb.Lv.id",timeout=240000)
    for i in ids:
        pg.evaluate(f"__sb.loadLevel('{i}')")
        pg.wait_for_function(f"__sb.Lv && __sb.Lv.id=='{i}'",timeout=240000)
        pg.wait_for_timeout(500)
        r=pg.evaluate("(()=>{const S=__sb.S;for(let i=0;i<600;i++){__sb.INP.up=1;__sb.step(1/60);}return [S.p.x,S.p.y,S.p.z,Math.hypot(S.v.x,S.v.z)]})()")
        print(i,[round(x,1) for x in r])
    print("erreurs:",errs[:6])
    b.close()
