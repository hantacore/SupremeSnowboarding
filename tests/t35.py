import sys
from playwright.sync_api import sync_playwright
def run(url):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        pg=b.new_page(viewport={"width":800,"height":450});pg.goto(url);pg.wait_for_timeout(3000)
        pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_timeout(5000)
        r=pg.evaluate("""()=>{const sb=__sb,S=sb.S,out={};
          for(const mode of ['steer','steer+down']){sb.reset();S.auto=false;
            for(let i=0;i<120*6;i++){sb.readInput();sb.step(1/120);} // prendre de la vitesse
            sb.keys.ArrowRight=true;if(mode!=='steer')sb.keys.ArrowDown=true;
            const v0=S.v.length()*3.6,y0=S.yaw;let ymax=0;
            for(let i=0;i<120*1.2;i++){sb.readInput();sb.step(1/120);}
            out[mode]={v0:Math.round(v0),v1:Math.round(S.v.length()*3.6),dyaw:+(Math.abs(S.yaw-y0)*57.3).toFixed(0),skid:+S.skid.toFixed(2)};
            sb.keys.ArrowRight=false;sb.keys.ArrowDown=false;}
          return out}""")
        print(url,r);b.close()
for u in sys.argv[1:]: run(u)
