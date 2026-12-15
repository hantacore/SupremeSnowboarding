import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        print(await pg.evaluate("""()=>{const t=window.__sb.trickName,r=d=>d*Math.PI/180,T=2*Math.PI,o=[];
          for(const [sp,fl,g] of [[-185,0,[]],[190,0,[]],[-365,0,[]],[540,0,[]],[-725,0,[]],[900,0,[]],[-1085,0,[]],[1440,0,[]],[0,T,[]],[0,2*T,[]],[-180,T,[]],[180,T,[]],[360,T,[]],[-540,2*T,[]],[-360,0,['Indy']],[360,0,['Indy','Nose grab']],[0,0,['Method']],[0,T,['Indy']],[60,0,[]],[0,0,[]]])o.push([sp,+(fl/T).toFixed(1),g.join('/'),(t(r(sp),fl,g)||{}).name]);return o}"""))
        print(errs);await b.close()
asyncio.run(main())
