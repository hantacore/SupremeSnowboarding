import sys
from playwright.sync_api import sync_playwright
def run(url,lvl):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        pg=b.new_page(viewport={"width":640,"height":360});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(2500)
        pg.evaluate(f"__sb.loadLevel('{lvl}')");pg.wait_for_timeout(4500)
        r=pg.evaluate("""()=>{const sb=__sb,S=sb.S;window.__hold=true;sb.reset();S.auto=false;const out=[];
          for(let i=0;i<120*7;i++){sb.readInput();sb.step(1/120);}
          out.push('v0='+Math.round(S.v.length()*3.6));
          sb.keys.ArrowRight=true;sb.keys.ArrowDown=true;
          for(let t=0;t<6;t++){for(let i=0;i<60;i++){sb.readInput();sb.step(1/120);}out.push(Math.round(S.v.length()*3.6)+'/h'+S.hold.toFixed(1)+'/yaw'+Math.round(((S.yaw*57.3)%360+360)%360)+'/steer'+S.steer.toFixed(1)+'/dwn'+S.dwn.toFixed(1));}
          return out.join(' ')}""")
        print(lvl,r,errs);b.close()
run(sys.argv[1],sys.argv[2])
