from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":800,"height":500});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_timeout(3000)
    print(pg.evaluate("""()=>{const sb=__sb,S=sb.S;const out=[];
    for(const mode of ['involontaire','voulu']){sb.reset();S.auto=false;S.running=true;for(let i=0;i<120*4;i++){sb.readInput();sb.step(1/120);}
      sb.keys.ArrowUp=true;sb.keys.ArrowRight=true;sb.keys.AltLeft=true;sb.keys.Alt=true;
      if(mode=='involontaire'){S.grounded=false;S.v.y+=9;S.p.y+=1.5;}else{sb.keys.Space=true;for(let i=0;i<70;i++){sb.readInput();sb.step(1/120);}sb.keys.Space=false;}
      let g=0,tr=0,an=0;for(let i=0;i<150;i++){sb.readInput();sb.step(1/120);sb.updateRider&&sb.updateRider(1/120);if(S.grab)g++;if(i%30==0)out.push([mode,i,'low',S.low,'fy',sb.INP&&sb.INP.fy,'jumped',S.jumped,'air',!S.grounded,'h',+(S.p.y-sb.height(S.p.x,S.p.z)).toFixed(1)]);if(S.trk)tr++;if(sb.AN.grabbing)an++;}
      out.push([mode,'jumped',S.jumped,'grounded',S.grounded,'grabFrames',g,'trk',tr,'animGrab',an]);sb.keys.ArrowUp=sb.keys.ArrowRight=sb.keys.Alt=sb.keys.AltLeft=sb.keys.Space=false;}
    return JSON.stringify(out)}"""));print(errs);b.close()
