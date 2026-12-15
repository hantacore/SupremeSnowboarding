from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":960,"height":540});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html?touch=1");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_test1')");pg.wait_for_timeout(5000)
    pg.evaluate("document.querySelector('#modes button[data-k=day]').click();window.__hold=true;const sb=__sb,S=sb.S;sb.reset();S.auto=false;for(let i=0;i<120*6;i++){sb.readInput();sb.step(1/120);if(i%8==0)sb.updateCamera(1/15);}sb.keys.ArrowRight=true;for(let i=0;i<40;i++){sb.readInput();sb.step(1/120);sb.updateCamera(1/120);}")
    pg.wait_for_timeout(80)
    print(pg.evaluate("[__sb.S.grounded,Math.round(__sb.S.v.length()*3.6),[...__sb.pLife].filter(x=>x>0).length]"))
    pg.screenshot(path="tp3.png")
    pg.evaluate("__sb.keys.ArrowRight=false;const c=__sb.camera;c.position.set(0,400,0);c.lookAt(300,330,900);")
    pg.wait_for_timeout(300);pg.screenshot(path="tsky.png");print(errs);b.close()
