import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        lid="village_pipe";await pg.evaluate("id=>window.__sb.loadLevel(id)",lid);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000);await pg.wait_for_timeout(1500)
        print(await pg.evaluate("""()=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
          const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};const tr=[];
          for(let i=0;i<440;i++){Object.assign(I,base,{push:true,tuck:true,fy:1,steer:(Math.floor(i/90)%2?1:-1)});sb.step(1/60);
            if(i%40==0||i>425){let bi=0,bd=1e9;for(let k=0;k<sb.PIPE.length;k++){const q=sb.PIPE[k],d=(S.p.x-q[0])**2+(S.p.z-q[1])**2;if(d<bd){bd=d;bi=k;}}const q=sb.PIPE[bi];tr.push([i,+S.p.x.toFixed(1),+S.p.z.toFixed(1),bi,+((S.p.x-q[0])*q[2]+(S.p.z-q[1])*q[3]).toFixed(1),q[4],q[5],S.grounded,S.fall>0]);}}
          return tr}"""));print(errs);await b.close()
asyncio.run(main())
