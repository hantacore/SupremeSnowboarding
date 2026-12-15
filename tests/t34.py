from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":960,"height":540})
    pg.goto("http://localhost:8767/index.html?touch=1");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_test1')");pg.wait_for_timeout(5000)
    pg.evaluate("document.body.classList.add('hidehud');const sb=__sb,S=sb.S;sb.reset();S.auto=true;for(let i=0;i<120*38;i++){sb.readInput();sb.step(1/120);if(i%12==0){sb.raceLogic();sb.updateRivals();}}")
    pg.wait_for_timeout(1500);pg.screenshot(path="tt3.png");b.close()
