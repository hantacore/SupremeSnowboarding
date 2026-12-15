from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":960,"height":540});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_test1')");pg.wait_for_timeout(6000)
    pg.screenshot(path="tt1.png")
    print(pg.evaluate("[__sb.Lv.id,__sb.S.p.x|0,__sb.S.p.y|0,__sb.S.p.z|0]"),errs[:5])
    pg.evaluate("__sb.S.auto=true");
    for k in range(8):
        pg.wait_for_timeout(15000)
        print(pg.evaluate("[+__sb.S.t.toFixed(1),__sb.S.p.x|0,__sb.S.p.z|0,Math.round(__sb.S.v.length()*3.6),__sb.S.done,__sb.S.cp,__sb.LOG.length]"))
        if k==2:pg.screenshot(path="tt2.png")
        if pg.evaluate("__sb.S.done"):break
    print(errs[:5]);b.close()
