from playwright.sync_api import sync_playwright
import time
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/io_test.html")
    t=time.time()
    r=pg.evaluate("""(async()=>{const o={};
      const a=new Uint16Array(300*200);for(let i=0;i<a.length;i++)a[i]=(i*37+(i>>3))&65535;
      const png=await SB.io.encodePNG(a,300,200,16);const d=await SB.io.decodePNG(png);o.p16=d.data.every((v,i)=>v===a[i]);
      const b8=new Uint8Array(300*200).map((_,i)=>(i*7)&255);const d8=await SB.io.decodePNG(await SB.io.encodePNG(b8,300,200,8));o.p8=d8.data.every((v,i)=>v===b8[i]);
      const z=SB.io.zipWrite({'a.txt':new TextEncoder().encode('bonjour'),'b.png':png});const f=await SB.io.zipRead(await z.arrayBuffer());o.zip=new TextDecoder().decode(f['a.txt'])==='bonjour'&&f['b.png'].length===png.length;
      for(const id of ['alpine_test1','forest_pipe','alpine_easy']){
        const L=await SB.io.loadFolder(id,'levels/');const zz=await SB.io.exportZip(L);const buf=await zz.arrayBuffer();const L2=await SB.io.importZip(buf);
        let same=L.hq.length===L2.hq.length;for(let i=0;i<L.hq.length&&same;i++)if(L.hq[i]!==L2.hq[i])same=false;
        o[id]={KB:Math.round(buf.byteLength/1024),height:same,objs:JSON.stringify(L.objects)===JSON.stringify(L2.objects),snow:L.snow?L.snow.ice.every((v,i)=>v===L2.snow.ice[i]):null,ground:L.ground?Object.keys(L2.ground).filter(k=>typeof L2.ground[k]==='string').join(','):null};}
      return o;})()""")
    print(r, errs, round(time.time()-t,1),"s"); b.close()
