from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":800,"height":450});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index_t.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{const sb=__sb,S=sb.S,out=[];
      for(const [name,fm] of [['normale',[0,0]],['poudreuse',[1,0]],['glace',[0,1]]])
        for(const kmh of [15,40,80,110]){
          window.__fm=fm;sb.reset();S.auto=false;for(let i=0;i<30;i++){sb.readInput();sb.step(1/120);}
          const sc=kmh/3.6/Math.max(S.v.length(),0.1);S.v.multiplyScalar(sc);
          sb.pLife.fill(0);sb.keys.ArrowRight=true;let n=0;
          for(let i=0;i<60;i++){S.v.setLength(kmh/3.6);sb.readInput();sb.step(1/120);}
          for(let i=0;i<sb.pLife.length;i++)if(sb.pLife[i]>0)n++;
          out.push(name+' '+kmh+'km/h: '+n);sb.keys.ArrowRight=false;}
      return out}""")
    print("\n".join(r),errs);b.close()
