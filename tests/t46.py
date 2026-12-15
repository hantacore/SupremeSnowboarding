from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":960,"height":540});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_timeout(4000)
    pg.keyboard.press('3');pg.wait_for_timeout(1500)
    pg.evaluate("window.__hold=true;const sb=__sb,S=sb.S;sb.reset();S.auto=false;for(let i=0;i<120*7;i++){sb.readInput();sb.step(1/120);if(i%8==0)sb.updateCamera(1/15);}sb.keys.ArrowRight=true;for(let i=0;i<45;i++){sb.readInput();sb.step(1/120);sb.updateCamera(1/120);}")
    pg.wait_for_timeout(60)
    print(pg.evaluate('[__sb.mood,__sb.PU.uCol.value.r,__sb.PU.uCol.value.g,__sb.PU.uCol.value.b]'),pg.evaluate("[__sb.S.grounded,Math.round(__sb.S.v.length()*3.6),[...__sb.pLife].filter(x=>x>0).length]"))
    pg.evaluate("const sb=__sb,S=sb.S,c=sb.camera;window.__hold=true;c.position.set(S.p.x+5,S.p.y+2.2,S.p.z+5);c.lookAt(S.p.x,S.p.y+0.6,S.p.z);")
    pg.wait_for_timeout(100);pg.screenshot(path="tp4.png");print(errs);b.close()
