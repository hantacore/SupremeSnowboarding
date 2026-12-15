from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html?sub=1&decor=0")
    pg.wait_for_function("window.__sb && __sb.Lv && __sb.Lv.id",timeout=240000)
    r=pg.evaluate("""(async()=>{const out={};
      for(const id of ["alpine_test1","forest_pipe"]){
        const L=await SB.io.loadFolder(id);const z=await SB.io.exportZip(L);const buf=await z.arrayBuffer();
        const L2=await SB.io.importZip(buf);
        let same=L.hq.length===L2.hq.length;for(let i=0;i<L.hq.length&&same;i++)if(L.hq[i]!==L2.hq[i])same=false;
        const sn=L.snow?(L.snow.ice.every((v,i)=>v===L2.snow.ice[i])&&L.snow.pw.every((v,i)=>v===L2.snow.pw[i])):null;
        out[id]={zipKB:Math.round(buf.byteLength/1024),height:same,snow:sn,objs:JSON.stringify(L.objects)===JSON.stringify(L2.objects),ground:L.ground?Object.keys(L2.ground).filter(k=>k.length<6&&typeof L2.ground[k]==='string').join(','):null};}
      return out;})()""")
    print(r); print("erreurs",errs)
    b.close()
