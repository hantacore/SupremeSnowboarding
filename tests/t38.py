import sys
from playwright.sync_api import sync_playwright
tag=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":960,"height":540});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html?touch=1");pg.wait_for_timeout(3000)
    for lid in ['village_easy','forest_easy']:
        pg.evaluate(f"__sb.loadLevel('{lid}')");pg.wait_for_timeout(4000)
        for mood in ['day','night']:
            pg.evaluate(f"document.querySelector('#modes button[data-k={mood}]').click()");pg.wait_for_timeout(700)
            pg.evaluate("const sb=__sb,S=sb.S;sb.reset();S.auto=true;for(let i=0;i<120*10;i++){sb.readInput();sb.step(1/120);}")
            pg.wait_for_timeout(800);pg.screenshot(path=f"mood_{tag}_{lid}_{mood}.png")
    print(errs);b.close()
