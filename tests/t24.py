import asyncio
from playwright.async_api import async_playwright
COMBOS=[("ArrowRight",),("ArrowUp","ArrowRight"),("ArrowUp",),("ArrowUp","ArrowLeft"),("ArrowLeft",),("ArrowLeft","ArrowDown"),("ArrowDown",),("ArrowDown","ArrowRight")]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        for alt in (False,True):
            for c in COMBOS:
                r=await pg.evaluate("""async([c,alt])=>{const sb=window.__sb,S=sb.S;
                  for(const k in sb.keys)sb.keys[k]=false;
                  S.p.y+=80;S.grounded=false;S.jumped=true;S.trk=null;S.gl=[];S.curG=null;S.v.set(0,2,0);
                  for(const k of c)sb.keys[k]=true;if(alt)sb.keys.AltLeft=true;
                  await new Promise(r=>setTimeout(r,500));
                  const o=[S.trk,S.curG,S.gl.join('/')];for(const k in sb.keys)sb.keys[k]=false;S.grounded=true;S.jumped=false;return o}""",[c,alt])
                print("Alt" if alt else "   ","+".join(c),r)
        print(errs);await b.close()
asyncio.run(main())
