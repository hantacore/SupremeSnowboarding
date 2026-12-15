import asyncio, json
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb,S=sb.S,I=sb.INP,h=1/120;sb.reset();S.auto=false;sb.LOG.length=0;
 function run(secs,f){for(let i=0;i<secs*120;i++){f&&f(i);sb.step(h);}}
 // 1) virage : stick droite, avec/sans stick bas, a vitesse comparable
 function turn(down){sb.reset();S.running=true;S.v.copy(S.v).setLength(14);const y0=S.yaw;I.push=false;I.steer=1;I.down=down;I.tuck=!!down;run(1.5);const r={dyaw:+((y0-S.yaw)*57.3).toFixed(0),kmh:Math.round(S.v.length()*3.6),crash:sb.LOG.length};I.steer=0;I.down=0;I.tuck=false;return r;}
 const t0=turn(0),t1=turn(1);
 // 2) saut + salto
 sb.reset();S.running=true;S.v.setLength(15);I.jump=true;run(0.8);I.jump=false;run(0.05);let air=!S.grounded;
 I.fy=1;let maxflip=0;for(let i=0;i<120*2.5&&!S.grounded;i++){sb.step(h);maxflip=Math.max(maxflip,Math.abs(S.flip));}I.fy=0;
 return {t0,t1,air,flip:+maxflip.toFixed(2),score:S.score,log:sb.LOG.slice(-2)}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":1000,"height":600});errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(6000)
        print(json.dumps(await pg.evaluate(JS)));print("ERR",errs[:5]);await b.close()
asyncio.run(main())
