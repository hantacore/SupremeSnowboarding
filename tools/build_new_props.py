#!/usr/bin/env python3
"""Importe 3 modeles fournis (billboard 3 ecrans .glb, cabine de telecabine .fbx, helicoptere .fbx) :
 web/extras/models/billboard.js (classe Billboard + SB.billboardScreens), gondola.js (classe Lift_Gondola), heli.js (SB.heli : corps, rotor, rotor de queue).
Usage : python3 tools/build_new_props.py <dossier three (contenant node_modules/three)> <dossier contenant les 3 dossiers dezippes>
Necessite playwright + chrome (outil de generation seulement)."""
import sys,os,json,base64,shutil,threading,http.server,functools,math
import numpy as np
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T3=sys.argv[1];UP=sys.argv[2]
shutil.copy(R+"/tools/props_export/export.html",T3+"/export.html")
if not os.path.exists(T3+"/up"):os.symlink(UP,T3+"/up")
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=T3);H.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8791),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
pw=sync_playwright().start();br=pw.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader"]);pg=br.new_page()
pg.goto("http://127.0.0.1:8791/export.html");pg.wait_for_function("window.READY")
GON="up/93079884-ski-gongola-and-lift-station-detailed-drafts/source/gondola.fbx";BIL="up/d8286932-tabela-tasarm-billboard/source/Tabela Tasarimi.glb";HEL="up/c9b171a5-low-poly-helicopter/source/Helicopter.fbx"
pg.evaluate("([a,b])=>load(a,b)",["fbx",GON]);pg.evaluate("([a,b])=>load(a,b)",["glb",BIL]);pg.evaluate("([a,b])=>load(a,b)",["fbx",HEL])
def ext(url,pred,pivot,scale,roty,colfn,grp):return pg.evaluate("([u,p,pv,s,r,c,g])=>extract(u,p,pv,s,r,c,g)",[url,pred,pivot,scale,roty,colfn,grp])
Z=lambda v:0.0 if (v is None or v!=v) else v
def model(tris,us=2048,uv=False,glass=None,tx=None,cc=None):
    n=len(tris);tris=sorted(tris,key=lambda t:t["g"])
    key={};verts=[];idx=[];uvs=[];col=[]
    for t in tris:
        for k in range(3):
            q=tuple(int(round(v*100)) for v in t["p"][k*3:k*3+3]);
            if q not in key:key[q]=len(verts);verts.append(q)
            idx.append(key[q]);uvs+= [int(round(Z(t["u"][k*2])*us)),int(round(Z(t["u"][k*2+1])*us))]
        col+=t["c"]
    P=np.array([t["p"] for t in tris]).reshape(-1,3);lo=P.min(0);hi=P.max(0);b64=lambda a:base64.b64encode(a.tobytes()).decode()
    low=P[P[:,1]<lo[1]+max(1.5,0.2*(hi[1]-lo[1]))];ctx=[(low[:,0].min()+low[:,0].max())/2,(low[:,2].min()+low[:,2].max())/2]
    m=dict(p=b64(np.array(verts,np.int16).ravel()),i=b64(np.array(idx,np.uint16)),c=b64(np.array(col,np.uint8)),n=n,cc=cc or [],
      b=[round(float(v),2) for v in (*lo,*hi)],r=round(float(np.sqrt(((low[:,[0,2]]-ctx)**2).sum(1)).mean()),2),t=0,ctr=[round(ctx[0],2),round(ctx[1],2)],
      fp=[round(float(v),2) for v in (low[:,0].min(),low[:,2].min(),low[:,0].max(),low[:,2].max())],mirrored=0)
    if uv:
        m["uv"]=b64(np.array(uvs,np.int16));m["us"]=us;gs=[];st=0
        for gi in sorted(set(t["g"] for t in tris)):
            c=sum(1 for t in tris if t["g"]==gi);gs.append([gi,st,c]);st+=c
        m["g"]=gs;m["tx"]=tx or []
        if glass:m["glass"]=glass
    return m
J=lambda o:json.dumps(o,separators=(",",":"))
HDR="(window.SB=window.SB||{levels:{}});SB.models=SB.models||{};SB.ptex=SB.ptex||{};\n"
# ---- billboard
metal='(n,c)=>{const k={"metal":[96,100,104],"Material.001":[200,204,208],"Material.002":[232,232,232],"Rough Plastic":[20,20,24]}[n];return k||[150,155,160];}'
tr=ext(BIL,"o=>!/Rough/.test(o.material.name)",[0,0,0],1.0,0,metal,"n=>0")
mast=[0.0,0.0,0.6]
mb=model(tr,cc=[[0,0,0.55]])
screens=[dict(c=[0,8.14,-1.435],n=[0,0,-1],w=4.43,h=2.16),dict(c=[1.236,8.14,0.724],n=[0.865,0,0.5],w=4.43,h=2.16),dict(c=[-1.236,8.14,0.724],n=[-0.865,0,0.5],w=4.43,h=2.16)]
mb["screens"]=screens
open(R+"/web/extras/models/billboard.js","w").write("/* GENERE par tools/build_new_props.py (modele : Tabela Tasarimi, 3 ecrans en triangle) */\n"+HDR+"SB.models.Billboard="+J(mb)+";\n");print("billboard",mb["n"],"tri")
# ---- cabine
GS=0.27
tr=ext(GON,"o=>{let p=o;while(p){if(p.name==='gondola'&&p.parent&&p.parent.type!=='Group'||p.name==='gondola')return true;p=p.parent}return false}",[65.75,17.9,-1.85],GS,-math.pi/2,'(n,c)=>[Math.min(255,Math.round(c[0]*2.2+14)),Math.min(255,Math.round(c[1]*2.2+14)),Math.min(255,Math.round(c[2]*2.2+14))]','n=>n==="glass"?1:0')
mg=model(tr,uv=True,glass=[1])
open(R+"/web/extras/models/gondola.js","w").write("/* GENERE par tools/build_new_props.py (modele : gondola.fbx, cabine + attache) */\n"+HDR+"SB.models.Lift_Gondola="+J(mg)+";\nSB.liftGondola={cabinWidth:%.2f,drop:%.2f};\n"%(2.7,-mg["b"][1]));print("cabine",mg["n"],"tri",mg["b"])
# ---- helicoptere
HS=0.003;RO=math.pi/2;ID="n=>0"
body=ext(HEL,"o=>['Tail_part','Copter','Cylinder','Legs'].includes(o.name)",[260,0,4],HS,RO,None,ID)
rotor=ext(HEL,"o=>o.name==='Propeller_2'",[260,613,4],HS,RO,None,ID)
tail=ext(HEL,"o=>o.name==='Propeller'",[2700,514,15],HS,RO,None,ID)
png=open("%s/c9b171a5-low-poly-helicopter/textures/Palette.png"%UP,"rb").read()
hb=model(body,uv=True,tx=["heli/Palette"]);hr=model(rotor,uv=True,tx=["heli/Palette"]);ht=model(tail,uv=True,tx=["heli/Palette"])
rot=lambda x,z:[round(z*HS,3),round(-x*HS,3)]   # (x,z) modele -> (x',z') apres rotation : x'=z, z'=-x
meta=dict(rotor=[0,round(613*HS,3),0],tail=[round(15*0+(15-4)*HS,3),round(514*HS,3),round(-(2700-260)*HS,3)],hb=hb["b"])
open(R+"/web/extras/models/heli.js","w").write("/* GENERE par tools/build_new_props.py (modele : low poly helicopter) */\n(window.SB=window.SB||{levels:{}});SB.ptex=SB.ptex||{};SB.ptex[\"heli/Palette\"]=\"data:image/png;base64,"+base64.b64encode(png).decode()+"\";\nSB.heli={body:"+J(hb)+",rotor:"+J(hr)+",tail:"+J(ht)+",meta:"+J(meta)+"};\n");print("heli",hb["n"],hr["n"],ht["n"],hb["b"],meta)
br.close();pw.stop()
