import sys,json
from playwright.sync_api import sync_playwright
lvl=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":900,"height":500})
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate(f"__sb.loadLevel('{lvl}')");pg.wait_for_timeout(4000)
    r=pg.evaluate("""()=>{const L=__sb.Lv,M=SB.models||{},c={};for(const o of L.objects){const n=o[0];const k=c[n]||(c[n]={n:0,cc:M[n]?M[n].cc.length:-1,H:M[n]&&M[n].b?+(M[n].b[4]-M[n].b[1]).toFixed(1):null,r:M[n]?M[n].r:null});k.n++;}return c}""")
    for k,v in sorted(r.items(),key=lambda x:-x[1]['n']):print(k,v)
    b.close()
