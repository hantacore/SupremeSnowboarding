from playwright.sync_api import sync_playwright
import sys
url=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":960,"height":540});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(url);pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_timeout(5000)
    pg.evaluate("document.querySelector('#modes button[data-k=day]').click();__sb.reset();__sb.S.auto=false")
    pg.keyboard.down("ArrowUp");pg.wait_for_timeout(5000)
    res=[]
    for k in range(4):
        pg.keyboard.down("ArrowRight" if k%2==0 else "ArrowLeft");pg.keyboard.up("ArrowLeft" if k%2==0 else "ArrowRight")
        mx=0
        for j in range(5):
            pg.wait_for_timeout(120)
            mx=max(mx,pg.evaluate("[...__sb.pLife].filter(x=>x>0).length"))
        res.append((mx,pg.evaluate("Math.round(__sb.S.v.length()*3.6)"),pg.evaluate("__sb.S.grounded")))
    print(url,res,errs)
    pg.screenshot(path="tp4.png");b.close()
