from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":800,"height":500});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_function("__sb.Lv&&__sb.Lv.id==='alpine_easy'");pg.wait_for_timeout(2500)
    for combo in [['ArrowRight'],['ArrowUp'],['ArrowRight','ArrowUp'],['ArrowLeft','ArrowUp'],['ArrowRight','ArrowDown'],['ArrowLeft','ArrowDown']]:
      for hold in [40,70,102]:
        r=pg.evaluate("""([ks,hold])=>{const sb=__sb,S=sb.S;sb.reset();S.auto=false;S.running=true;sb.LOG.length=0;for(let i=0;i<120*3;i++){sb.readInput();sb.step(1/120);}
          for(const k of ks)sb.keys[k]=true;sb.keys.Space=true;for(let i=0;i<hold;i++){sb.readInput();sb.step(1/120);}
          const g=[S.gH,S.gV];sb.keys.Space=false;for(const k of ks)sb.keys[k]=false;let n=0,mx=0,tl=0;
          for(let i=0;i<120*4;i++){sb.readInput();sb.step(1/120);if(!S.grounded){n++;const t=S.tiltUp?Math.acos(Math.min(1,Math.max(-1,S.tiltUp.y))):0;mx=Math.max(mx,t);}
            if(S.grounded&&n>20)break;}
          return {g,air:n/120,spin:+(S.spin*57.3).toFixed(0),flip:+(S.flip*57.3).toFixed(0),maxTiltDeg:+(mx*57.3).toFixed(0),log:sb.LOG.map(l=>l[1]),qn:+S.Qa.length().toFixed(4),fig:S.lastFigure}}""",[combo,hold])
        print(combo,hold,'air',round(r['air'],2),'spin',r['spin'],'flip',r['flip'],r['log'],r['fig'])
    print(errs);b.close()
