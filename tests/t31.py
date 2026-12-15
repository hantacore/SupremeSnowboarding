from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page();errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.add_init_script("""
    window.__gp={id:'Fake pad (Vendor: 28de Product: 11ff)',index:0,connected:true,mapping:'',timestamp:0,
      axes:[0,0,-1,0,0,-1,0,0],buttons:Array.from({length:12},()=>({pressed:false,value:0}))};
    navigator.getGamepads=()=>[window.__gp];""")
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(4000)
    print("pad txt:",pg.inner_text("#pad"))
    pg.evaluate("window.__gp.buttons[0]={pressed:true,value:1}");pg.wait_for_timeout(300)
    print("INP.jump:",pg.evaluate("__sb.INP.jump"))
    pg.evaluate("window.__gp.buttons[0]={pressed:false,value:0};window.__gp.axes[5]=1");pg.wait_for_timeout(300)
    print("pivot/brake via axis5 ok, no errors:",errs)
    pg.keyboard.press("j");pg.wait_for_timeout(300)
    print("cfg visible:",pg.evaluate("getComputedStyle(document.getElementById('padcfg')).display"))
    pg.evaluate("window.__gp.axes[5]=-1;window.__gp.buttons[4]={pressed:true,value:1}");pg.wait_for_timeout(300)
    pg.evaluate("window.__gp.buttons[4]={pressed:false,value:0}");pg.wait_for_timeout(300)
    print(pg.evaluate("localStorage.getItem('sb_padmap')"),errs)
    b.close()
