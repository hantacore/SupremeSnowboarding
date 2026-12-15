from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html?sub=1")
    pg.wait_for_function("window.__sb && __sb.Lv && __sb.Lv.id",timeout=240000)
    pg.evaluate("__sb.loadLevel('alpine_test2')"); pg.wait_for_function("__sb.Lv.id=='alpine_test2'",timeout=240000)
    r=pg.evaluate("""(()=>{const L=__sb.Lv,E=__sb.popEnv(L),o=SB.pop.generate(L,E),c={};for(const x of o)c[x[0]]=(c[x[0]]||0)+1;
      // determinisme
      const o2=SB.pop.generate(L,E);const det=JSON.stringify(o)===JSON.stringify(o2);
      // zone effacee : on met a 0 le tiers haut de la carte sapins
      const l=L.pop.layers[0],save=l.data.slice();for(let r=0;r<l.mh/2;r++)for(let c2=0;c2<l.mw;c2++)l.data[r*l.mw+c2]=0;
      const o3=SB.pop.generate(L,E);const top=o3.filter(x=>x[3]<E.ZMAX/2&&/Tree/.test(x[0])).length,bot=o3.filter(x=>x[3]>=E.ZMAX/2&&/Tree/.test(x[0])).length;
      l.data.set(save);
      return {n:o.length,c,det,topAfterErase:top,botAfterErase:bot,grid:__sb.grid.size,ms:0};})()""")
    print(r)
    pg.evaluate("__sb.reset()"); pg.wait_for_timeout(1500); pg.screenshot(path="/tmp/test2_start.png")
    print(errs); b.close()
