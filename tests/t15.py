import asyncio, sys, json
from playwright.async_api import async_playwright
LV=sys.argv[1]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":600,"height":400})
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(3500)
        await pg.evaluate("id=>window.__sb.loadLevel(id)",LV)
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg=LV,timeout=60000); await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""()=>{const sb=window.__sb,L=sb.Lv,M=window.SB.models,st={};
          for(const o of L.objects){const c=o[0],m=M[c];const h=sb.height(o[1],o[3]);const d=o[2]-h,dy=o[6]||0;
            const e=st[c]||(st[c]={n:0,d:[],dy:[],b1:m?m.b[1]:null,b4:m?m.b[4]:null,col:m?m.cc.length:null});e.n++;e.d.push(+d.toFixed(2));e.dy.push(dy);}
          const out={};for(const c in st){const e=st[c],a=e.d.slice().sort((x,y)=>x-y),n=a.length;out[c]={n,med:a[n>>1],min:a[0],max:a[n-1],dy:e.dy.slice(0,3),b1:e.b1,b4:e.b4,cc:e.col};}
          return out;}""")
        for c,v in sorted(r.items(), key=lambda kv:-kv[1]['n'])[:45]: print(c,v)
        await b.close()
asyncio.run(main())
