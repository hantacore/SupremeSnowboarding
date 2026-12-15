import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page();await pg.goto("http://localhost:8767/index.html");await pg.wait_for_timeout(4000)
        for lid in ("village_pipe","forest_pipe"):
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid);await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000);await pg.wait_for_timeout(1500)
            print(lid,await pg.evaluate("""()=>{const sb=window.__sb,S=sb.S,I=sb.INP;window.__hold=true;sb.reset();
              const base={steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false};
              const L=[[0,0]];const lm=[Math.min(...L.map(a=>a[0])),Math.max(...L.map(a=>a[0])),Math.min(...L.map(a=>a[1])),Math.max(...L.map(a=>a[1]))];
              let maxl=0,n=0;for(let i=0;i<60*40&&!S.done;i++){Object.assign(I,base,{push:true,tuck:true,fy:1,steer:(Math.floor(i/90)%2?1:-1)});sb.step(1/60);sb.updateRider(1/60);
                let bi=0,bd=1e9;for(let k=0;k<sb.PIPE.length;k++){const q=sb.PIPE[k],d=(S.p.x-q[0])**2+(S.p.z-q[1])**2;if(d<bd){bd=d;bi=k;}}const q=sb.PIPE[bi];const lat=(S.p.x-q[0])*q[2]+(S.p.z-q[1])*q[3];
                if(q[4]===q[4]&&q[5]===q[5]&&q[5]<0&&q[4]>0&&q[4]-q[5]>8&&q[4]-q[5]<40){n++;const ov=Math.max(lat-q[4],q[5]-lat);if(ov>maxl){maxl=ov;var at=[S.p.x|0,S.p.z|0,S.p.y|0,+lat.toFixed(1),q[4],q[5],S.grounded,i];}}}
              return {n:sb.PIPE.length,lipRange:lm,overshoot:+maxl.toFixed(2),n2:n,at:typeof at!=="undefined"?at:null,t:+S.t.toFixed(1)}}"""))
        await b.close()
asyncio.run(main())
