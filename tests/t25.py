import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        # miroir pied avant : goofy -> Droite = Melancholie
        print(await pg.evaluate("""async()=>{const sb=window.__sb,S=sb.S,o={};
          for(const gf of [0,1]){for(const k in sb.keys)sb.keys[k]=false;S.p.y+=80;S.grounded=false;S.jumped=true;S.airRf=gf;S.v.set(0,2,0);sb.keys.ArrowRight=true;
            await new Promise(r=>setTimeout(r,300));o['airRf'+gf]=S.curG;sb.keys.ArrowRight=false;S.grounded=true;S.jumped=false;}
          return o}"""))
        # correction de reception : saut a 1.5 m, stick droit, vrille ; cumul max 90 deg
        print(await pg.evaluate("""async()=>{const sb=window.__sb,S=sb.S;
          for(const k in sb.keys)sb.keys[k]=false;
          const g=sb.height(S.p.x,S.p.z);S.p.y=g+1.8;S.grounded=false;S.jumped=true;S.v.set(0,-0.5,0);S.cH=0;S.cV=0;S.spin=0;S.flip=0;S.wYaw=0;S.wFlip=0;S.airRf=1;
          sb.keys.ArrowRight=true;sb.keys.ArrowUp=true;
          const o=[];for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,90));o.push([+(S.p.y-sb.height(S.p.x,S.p.z)).toFixed(2),+(S.spin*57.3).toFixed(0),+(S.flip*57.3).toFixed(0),S.low,S.trk])}
          for(const k in sb.keys)sb.keys[k]=false;return o}"""))
        print(errs);await b.close()
asyncio.run(main())
