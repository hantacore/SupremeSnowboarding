import asyncio,sys
from playwright.async_api import async_playwright
JS="""([off,wy,wf,outv])=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
 const P=sb.PIPE,saved=P;const q=P[Math.floor(P.length/2)];
 const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
 const sg=q[2]*q[2]+q[3]*q[3];const ax=-q[3],az=q[2];   // axe du pipe (tangent)
 const side=1;const lat=q[4]-0.5;
 S.p.set(q[0]+q[2]*lat,q[6]+0.4,q[1]+q[3]*lat);
 const ud=Math.atan2(ax,az);S.yaw=ud;S.v.set(ax*9+q[2]*outv,5,az*9+q[3]*outv);
 S.grounded=false;S.jumped=true;S.spin=0;S.flip=0;S.wYaw=wy;S.wFlip=wf;S.fall=0;S.cH=0;S.cV=0;S.gl=[];S.lastFigure="";
 const LG=sb.LOG.length;let mx=0;
 for(let i=0;i<400&&!S.grounded;i++){Object.assign(I,base);sb.step(1/60);sb.updateRider(1/60);}
 for(let i=0;i<20;i++){Object.assign(I,base);sb.step(1/60);}
 return {fig:S.lastFigure,fall:S.fall,log:sb.LOG.slice(LG).map(x=>x[1]),yawErr:0,pos:[+(S.p.x-q[0]).toFixed(1),+(S.p.z-q[1]).toFixed(1)]}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","village_pipe");await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="village_pipe",timeout=60000);await pg.wait_for_timeout(1500)
        for a in [[o,7,0,v] for o in (0,1) for v in (0,5,-5)]+[[o,0,6.5,v] for o in (0,1) for v in (5,-5)]:
            print(a,await pg.evaluate(JS,a))
        print(errs);await b.close()
asyncio.run(main())
