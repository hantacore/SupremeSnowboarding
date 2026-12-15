from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":900,"height":560});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_function("__sb.Lv&&__sb.Lv.id==='alpine_easy'");pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelectorAll('div').forEach(e=>{if(e.id!=='c')e.style.display='none'})")
    for i,fr in enumerate([30,48,66]):
        pg.evaluate("""(fr)=>{const sb=__sb,S=sb.S;sb.reset();S.auto=false;S.running=true;for(let i=0;i<120*3;i++){sb.readInput();sb.step(1/120);}
          sb.keys.ArrowRight=true;sb.keys.ArrowUp=true;sb.keys.Space=true;for(let i=0;i<102;i++){sb.readInput();sb.step(1/120);}
          sb.keys.Space=false;sb.keys.ArrowRight=false;sb.keys.ArrowUp=false;for(let i=0;i<fr;i++){sb.readInput();sb.step(1/120);if(i%4==0)sb.updateRider(1/30);}sb.updateRider(1/120);sb.updateCamera(1);}""",fr)
        pg.wait_for_timeout(150);pg.screenshot(path=f"jr{i}.png",clip={"x":250,"y":120,"width":400,"height":300})
    print(errs);b.close()
