from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":960,"height":540});errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(3000)
    pg.evaluate("__sb.loadLevel('alpine_easy')");pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{const sb=__sb,S=sb.S;sb.reset();S.auto=false;const out={};
      for(let i=0;i<120*7;i++){sb.readInput();sb.step(1/120);}
      out.straight=0;
      for(let side of [1,-1]){sb.pLife.fill(0);
        sb.keys[side>0?'ArrowRight':'ArrowLeft']=true;
        for(let i=0;i<60;i++){sb.readInput();sb.step(1/120);}
        const v0x=S.v.x,v0z=S.v.z;for(let i=0;i<60;i++){sb.readInput();sb.step(1/120);}sb.updateCamera(1/60);const e=sb.camera.matrixWorld.elements;sb.camera.updateMatrixWorld(true);const rx=e[0],rz=e[2];const turn=(S.v.x-v0x)*rx+(S.v.z-v0z)*rz;let live=0,dot=0;const cy=Math.cos(S.yaw),sy=Math.sin(S.yaw);
        const P=sb.pVel,L=sb.pLife;
        for(let i=0;i<L.length;i++)if(L[i]>0){live++;dot+=P[i*3]*cy+P[i*3+2]*(-sy);}
        out[side>0?'right':'left']={live,sprayOnScreenRight:0,turnOnScreenRight:+turn.toFixed(2),meanSide:+(dot/Math.max(live,1)).toFixed(2),camRightDotSide:+(rx*cy+rz*(-sy)).toFixed(2),yawRate:'steer '+S.steer.toFixed(2),sideSign:'+ = cote (cos,-sin)'};
        sb.keys.ArrowRight=false;sb.keys.ArrowLeft=false;for(let i=0;i<240;i++){sb.readInput();sb.step(1/120);}
      }
      return out}""")
    print(r,errs)
    pg.evaluate("__sb.keys.ArrowRight=true;__sb.keys.ArrowDown=true;for(let i=0;i<100;i++){__sb.readInput();__sb.step(1/120);}")
    pg.screenshot(path="tp1.png");b.close()
