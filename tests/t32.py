from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":844,"height":390},has_touch=True,is_mobile=True,device_scale_factor=1)
    pg=c.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8767/index.html");pg.wait_for_timeout(5000)
    pg.screenshot(path="m1.png")
    pg.evaluate("document.getElementById('bhud').click()");pg.wait_for_timeout(500);pg.screenshot(path="m2.png")
    # simulate joystick + jump through pointer events
    r=pg.evaluate("""()=>{const j=document.getElementById('joy').getBoundingClientRect();const mk=(t,x,y,id)=>new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,pointerType:'touch'});
      const el=document.getElementById('joy');el.dispatchEvent(mk('pointerdown',j.left+j.width/2+60,j.top+j.height/2,5));
      const b=document.getElementById('bj');b.dispatchEvent(mk('pointerdown',1,1,6));return 0}""")
    pg.wait_for_timeout(300)
    print(pg.evaluate("[__sb.INP.steer,__sb.INP.jump]"))
    pg.screenshot(path="m3.png");print(errs)
    b.close()
