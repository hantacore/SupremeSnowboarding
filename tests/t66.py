import base64,zipfile,io,os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html?sub=1")
    pg.wait_for_function("window.__sb && __sb.Lv && __sb.Lv.id",timeout=240000)
    pg.evaluate("__sb.loadLevel('alpine_test1')")
    pg.wait_for_function("__sb.Lv.id=='alpine_test1'",timeout=240000)
    r=pg.evaluate("""(async()=>{
      const L1=__sb.Lv,env=__sb.popEnv(L1);
      const L2=Object.assign({},L1,{id:'alpine_test2',name:'Test 2 (cartes de densité)',objects:[],light:L1.light});
      L2.pop=SB.pop.autoMaps(L2,env);
      const z=await SB.io.exportZip(L2);const u=new Uint8Array(await z.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
      return {b64:btoa(s),layers:L2.pop.layers.map(l=>[l.name,l.data.length,Array.from(l.data).filter(v=>v>0).length])};})()""")
    print(r['layers'],errs)
    zf=zipfile.ZipFile(io.BytesIO(base64.b64decode(r['b64'])))
    os.makedirs('levels/alpine_test2',exist_ok=True)
    for n in zf.namelist():
        open('levels/alpine_test2/'+n,'wb').write(zf.read(n))
    print(zf.namelist()); b.close()
