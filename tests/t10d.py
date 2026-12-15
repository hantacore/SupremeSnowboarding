import asyncio, json
from playwright.async_api import async_playwright
JS="""(cfg)=>{const sb=window.__sb,S=sb.S,I=sb.INP,out=[];window.__hold=true;sb.reset();
 const run=(sec,inp)=>{for(let i=0;i<Math.round(sec*60);i++){Object.assign(I,{steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false},inp);sb.step(1/60);sb.updateRider(1/60);}};
 run(cfg.pre,{push:true,tuck:true,fy:1});
 const v0=S.v.length();
 run(cfg.chg,cfg.prep);
 const air=[];let crashed=false;
 for(let i=0;i<240;i++){Object.assign(I,{steer:0,fy:0,down:0,push:false,tuck:false,brake:false,jump:false,g1:false,g2:false,g3:false},cfg.air||{});sb.step(1/60);sb.updateRider(1/60);
   if(i%20==0)air.push([S.grounded,+(S.spin*57.3).toFixed(0),+(S.flip*57.3).toFixed(0),S.trk,sb.AN.key,+S.v.length().toFixed(1)]);if(S.fall>0){crashed=true;break;}}
 return {v0:+v0.toFixed(1),spinT:S.spinT,fall:S.fall,crashed,air,log:sb.LOG.slice(-2),score:S.score};}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":700,"height":400}); errs=[]
        pg.on("pageerror",lambda e:errs.append("PAGEERROR "+str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(4000)
        await pg.evaluate("id=>window.__sb.loadLevel(id)","practice")
        await pg.wait_for_function("id=>window.__sb.Lv&&window.__sb.Lv.id===id",arg="practice",timeout=60000); await pg.wait_for_timeout(1500)
        for name,cfg in [("spin540 droite",{"pre":4,"chg":0.85,"prep":{"jump":True,"steer":1,"push":True,"tuck":True}}),
                         ("spin180 gauche",{"pre":4,"chg":0.35,"prep":{"jump":True,"steer":-1}}),
                         ("salto avant",{"pre":4,"chg":0.6,"prep":{"jump":True,"fy":1}}),
                         ("simple+grab X haut",{"pre":4,"chg":0.5,"prep":{"jump":True},"air":{"g1":True,"fy":1}}),
                         ("simple+grab B gauche",{"pre":4,"chg":0.5,"prep":{"jump":True},"air":{"g3":True,"steer":-1}})]:
            r=await pg.evaluate(JS,cfg); print(name,json.dumps(r)[:900])
        print(errs); await b.close()
asyncio.run(main())
