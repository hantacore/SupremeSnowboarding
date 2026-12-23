#!/usr/bin/env python3
"""Importe 2 modeles de panneaux d'affichage supplementaires (v155) :
 - triangle-curved-billboard (OBJ, 3 ecrans incurves) -> web/extras/models/billboard_curved.js, classe Billboard_Curved
 - short-billboard (pano, FBX) : panneau simple 8 x 4,5 m sur 2 poteaux -> web/extras/models/billboard_wide.js, classe Billboard_Wide
Les ecrans (maillage incurve pour le premier, plan pour le second) sont decrits dans model.screens et recoivent le replay de la vitrine (extras/lib/sbvit.js).
Usage : python3 tools/build_billboards2.py <dossier three> <dossier contenant 3c77ad3b-triangle-curved-billboard/ et short-billlboard/src/panotex.fbx>
Necessite numpy, Pillow, playwright + chrome (outil de generation seulement)."""
import sys,os,json,base64,io,shutil,threading,http.server,functools,math
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T3=sys.argv[1];UP=sys.argv[2]
b64=lambda a:base64.b64encode(a.tobytes()).decode();J=lambda o:json.dumps(o,separators=(",",":"))
HDR="(window.SB=window.SB||{levels:{}});SB.models=SB.models||{};SB.ptex=SB.ptex||{};\n"
def jpg(path,size,q=82):
    im=Image.open(path).convert("RGB").resize((size,size),Image.LANCZOS);o=io.BytesIO();im.save(o,"JPEG",quality=q);return "data:image/jpeg;base64,"+base64.b64encode(o.getvalue()).decode()
def model(tris,us=2048,cc=None,tx=None):
    """tris : liste de dict(p=[9 floats],u=[6 floats],g=materiau) ; format des decors (voir rider.js propGeo)"""
    tris=sorted(tris,key=lambda t:t["g"]);key={};verts=[];idx=[];uvs=[]
    for t in tris:
        for k in range(3):
            q=tuple(int(round(v*100)) for v in t["p"][k*3:k*3+3])
            if q not in key:key[q]=len(verts);verts.append(q)
            idx.append(key[q]);uvs+=[int(round(t["u"][k*2]*us)),int(round(t["u"][k*2+1]*us))]
    P=np.array([t["p"] for t in tris]).reshape(-1,3);lo=P.min(0);hi=P.max(0)
    low=P[P[:,1]<lo[1]+max(1.0,0.15*(hi[1]-lo[1]))];ctx=[(low[:,0].min()+low[:,0].max())/2,(low[:,2].min()+low[:,2].max())/2]
    gs=[];st=0
    for gi in sorted(set(t["g"] for t in tris)):
        c=sum(1 for t in tris if t["g"]==gi);gs.append([gi,st,c]);st+=c
    return dict(p=b64(np.array(verts,np.int16).ravel()),i=b64(np.array(idx,np.uint16)),c=b64(np.full(len(tris)*3,255,np.uint8)),n=len(tris),cc=cc or [],
      b=[round(float(v),2) for v in (*lo,*hi)],r=round(float(np.sqrt(((low[:,[0,2]]-ctx)**2).sum(1)).mean()),2),t=0,ctr=[round(ctx[0],2),round(ctx[1],2)],
      fp=[round(float(v),2) for v in (low[:,0].min(),low[:,2].min(),low[:,0].max(),low[:,2].max())],mirrored=0,uv=b64(np.array(uvs,np.int16)),us=us,g=gs,tx=tx or [])
ASPECT=592/400   # image de la vitrine (extras/lib/sbvit.js)
# ---------------- 1. triangle incurve (OBJ)
D=UP+"/3c77ad3b-triangle-curved-billboard/"
V=[];VT=[];F=[]
for l in open(D+"source/tribillboard.obj"):
    p=l.split()
    if not p:continue
    if p[0]=="v":V.append([float(x) for x in p[1:4]])
    elif p[0]=="vt":VT.append([float(x) for x in p[1:3]])
    elif p[0]=="f":F.append([tuple(int(x) if x else 0 for x in c.split("/")) for c in p[1:]])
V=np.array(V);VT=np.array(VT);S=0.6
# pivot : centre du pied du mat ; bas du modele a y=0
low=V[V[:,1]<1.0];piv=[(low[:,0].min()+low[:,0].max())/2,V[:,1].min(),(low[:,2].min()+low[:,2].max())/2]
def tp(i):return [(V[i-1][0]-piv[0])*S,(V[i-1][1]-piv[1])*S,(V[i-1][2]-piv[2])*S]
body=[];scr={0:[],1:[],2:[]}
for f in F:
    uvc=np.mean([VT[c[1]-1] for c in f],0)
    for k in range(1,len(f)-1):
        tri=[f[0],f[k],f[k+1]];t=dict(p=sum([tp(c[0]) for c in tri],[]),u=sum([list(VT[c[1]-1]) for c in tri],[]),g=0)
        if uvc[0]<0.672 and len(f)==4:scr[int(uvc[1]*3)].append(t)   # bandes de gauche de l'atlas = 3 ecrans (14 quads chacun)
        else:body.append(t)
screens=[]
for k in range(3):
    ts=scr[k];U=np.array([t["u"] for t in ts]).reshape(-1,2);P=np.array([t["p"] for t in ts]).reshape(-1,3)
    u0,u1=U[:,0].min(),U[:,0].max();v0,v1=U[:,1].min(),U[:,1].max();asp=((P[:,0].max()-P[:,0].min())**2+(P[:,2].max()-P[:,2].min())**2)**.5/(P[:,1].max()-P[:,1].min())
    f=min(1.0,ASPECT/asp)   # recadrage vertical au centre : l'image 592x400 est moins large que l'ecran
    uv=np.stack([(U[:,0]-u0)/(u1-u0),(1-f)/2+(U[:,1]-v0)/(v1-v0)*f],1)
    screens.append(dict(p=b64(np.round(P*100).astype(np.int16).ravel()),uv=b64(np.round(uv*4096).astype(np.int16).ravel()),n=len(ts),us=4096))
    print("ecran",k,len(ts),"tri aspect %.2f"%asp)
mc=model(body,cc=[[0,0,round(float(np.sqrt(((low[:,[0,2]]-[piv[0],piv[2]])**2).sum(1)).mean())*S+0.3,2)]],tx=["billboard_curved/atlas"])
mc["screens"]=screens
open(R+"/web/extras/models/billboard_curved.js","w").write("/* GENERE par tools/build_billboards2.py (modele : triangle-curved-billboard, 3 ecrans incurves) */\n"+HDR+'SB.ptex["billboard_curved/atlas"]="'+jpg(D+"textures/tribillboard_d.png",1024)+'";\nSB.models.Billboard_Curved='+J(mc)+";\n")
print("curved",mc["n"],"tri +",sum(s["n"] for s in screens),"tri d'ecran")
# ---------------- 2. panneau simple (FBX)
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=T3);H.log_message=lambda *a:None
shutil.copy(R+"/tools/props_export/export.html",T3+"/export.html")
if os.path.lexists(T3+"/upb"):os.remove(T3+"/upb")
os.symlink(UP,T3+"/upb")
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8793),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
pw=sync_playwright().start();br=pw.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader"]);pg=br.new_page()
pg.goto("http://127.0.0.1:8793/export.html");pg.wait_for_function("window.READY")
U="upb/short-billlboard/src/panotex.fbx";pg.evaluate("([a,b])=>load(a,b)",["fbx",U])
def ext(pred,gf):return pg.evaluate("([u,p,pv,s,r,c,g])=>extract(u,p,pv,s,r,c,g)",[U,pred,[0,-4.45,0],1.0,0,None,gf])
GF="n=>({direk:0,boru1:1,baglanti:2,kasa1:3})[n]"
tr=ext("o=>o.name!=='ekran'",GF)
ek=ext("o=>o.name==='ekran'","n=>0");P=np.array([t["p"] for t in ek]).reshape(-1,3);lo=P.min(0);hi=P.max(0)
a=np.array(ek[0]["p"]).reshape(3,3);nrm=np.cross(a[1]-a[0],a[2]-a[0]);nrm=nrm/np.linalg.norm(nrm)
print("ecran pano",lo.round(2),hi.round(2),"normale",nrm.round(2))
W=float(hi[0]-lo[0]);Hh=float(hi[1]-lo[1])
mw=model(tr,cc=[[-4.2,0.2,0.45],[4.2,0.2,0.45]],tx=["billboard_wide/"+k for k in ("direk","boru","baglanti","kasa")])
mw["screens"]=[dict(c=[round(float((lo[0]+hi[0])/2),3),round(float((lo[1]+hi[1])/2),3),round(float(lo[2])+0.0,3)],n=[round(float(x),3) for x in nrm],w=round(W,3),h=round(Hh,3))]
tx="".join('SB.ptex["billboard_wide/%s"]="%s";\n'%(k,jpg(D.replace("3c77ad3b-triangle-curved-billboard/","short-billlboard/src/")+"pano_%s_BaseColor.png"%f,512)) for k,f in (("direk","direk"),("boru","brou"),("baglanti","baglanti"),("kasa","kasa1")))
open(R+"/web/extras/models/billboard_wide.js","w").write("/* GENERE par tools/build_billboards2.py (modele : short-billboard / pano, panneau simple sur 2 poteaux) */\n"+HDR+tx+"SB.models.Billboard_Wide="+J(mw)+";\n")
print("wide",mw["n"],"tri",mw["b"])
br.close();pw.stop()
