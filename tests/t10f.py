import asyncio, json
from playwright.async_api import async_playwright
JS="""()=>{const sb=window.__sb,L=sb.Lv,res=[];const P=L.path;
 const idx=L.checkpoints.map(c=>{let bi=0,bd=1e12;P.forEach((p,i)=>{const d=(p[0]-c[0])**2+(p[1]-c[1])**2;if(d<bd){bd=d;bi=i;}});return bi;});idx.push(0,P.length-2);
 for(const i of idx){const p=P[i],q=P[Math.min(i+3,P.length-1)],psi=Math.atan2(q[0]-p[0],q[1]-p[1]),cx=Math.cos(psi),sx=Math.sin(psi);const hit=[];
  for(let t=-16;t<=16;t+=1){const x=p[0]+cx*t,z=p[1]-sx*t;const cxx=Math.floor(x/16),czz=Math.floor(z/16);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=sb.grid.get((cxx+a)+","+(czz+b));if(l)for(const o of l)if((o.x-x)**2+(o.z-z)**2<(o.r+0.3)**2){hit.push([t,+o.r.toFixed(1)]);}}}
  res.push([i,hit.length,hit.slice(0,4)]);}
 return res;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":700,"height":400})
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        for lid in ["alpine_easy","forest_easy","village_easy","practice"]:
            await pg.evaluate("id=>window.__sb.loadLevel(id)",lid)
            await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=lid,timeout=60000); await pg.wait_for_timeout(1000)
            print(lid,json.dumps(await pg.evaluate(JS))[:500])
        await b.close()
asyncio.run(main())
