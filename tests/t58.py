from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":900,"height":560});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_function("__sb.Lv&&__sb.Lv.id==='alpine_easy'");pg.wait_for_timeout(2500)
    print(pg.evaluate("""()=>{const sb=__sb,S=sb.S;sb.reset();S.running=true;S.auto=false;S.v.set(0,0,0);const out=[];sb.keys.ArrowUp=true;for(let i=0;i<120;i++){sb.readInput();sb.step(1/120);if(i%10==0)out.push(+(S.v.length()*3.6).toFixed(1));}sb.keys.ArrowUp=false;return out}"""))
    pg.evaluate("document.querySelectorAll('div').forEach(e=>{if(e.id!=='c')e.style.display='none'})")
    for i,cl in enumerate([0.0,1.6,3.0]):
        pg.evaluate("""(cl)=>{const sb=__sb,S=sb.S;sb.reset();S.v.set(0,0,0);S.running=false;for(let k=0;k<30;k++){sb.readInput();sb.step(1/120);}S.v.set(0,0,0);S.cl=cl;S.sw=true;window.__hold=true;sb.updateRider(0);sb.updateCamera(1);}""",cl)
        pg.evaluate("()=>{const sb=__sb,S=sb.S;S.cl=%f;sb.updateRider(0.0001);}"%cl)
        pg.wait_for_timeout(200);pg.screenshot(path=f"sw{i}.png",clip={"x":300,"y":150,"width":300,"height":280})
    print(errs);b.close()
