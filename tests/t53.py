import sys,collections
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":800,"height":500})
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    for lid in sys.argv[1:]:
        pg.evaluate(f"__sb.loadLevel('{lid}')");pg.wait_for_timeout(3000)
        r=pg.evaluate("""()=>{const sb=__sb,S=sb.S;let tot=[];for(let run=0;run<3;run++){sb.reset();S.auto=true;S.running=true;sb.LOG.length=0;for(let i=0;i<120*300&&!S.done;i++){sb.readInput();sb.step(1/120);if(i%12==0){sb.raceLogic();sb.updateRivals();}}tot.push(sb.LOG.map(l=>[l[1],l[4],l[5]&&l[5][3],l[5]&&l[5][2]]));}return tot}""")
        print(lid)
        for t in r:print(' ',t)
    b.close()
