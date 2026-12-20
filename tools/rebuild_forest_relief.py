#!/usr/bin/env python3
"""Reconstruit le relief de Forest (v113) : hauteur_haut = A_M*profil + A_D*detail + c + 4*delta.
Coefficients ajustes (regression robuste L1) sur les hauteurs d'objets des 3 niveaux (voir docs/REVERSE_ENGINEERING.md 9.15) :
A_M = 6.24 (profil Forest_M.tga, 32x76, 1 pixel = 8 cases, bilineaire), A_D = 25*4/255 = 0.392 (detail Forest_D.tga),
k_delta = 4 (taille de case), c = 1.75 (mode du residu objets-relief : 2.3 / 1.6 / 1.6). Meme decalage d'une case que les .bin.
Usage : python3 tools/rebuild_forest_relief.py <Data/Levels d'origine> <dossier Data_Textures/Levels/Forest/TRACKS>   (outil de conversion seulement)"""
import sys,os,re,json,io,base64,struct
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates as mc
SRC,TEX=sys.argv[1],sys.argv[2]
ci=lambda d,n:next(os.path.join(d,e) for e in os.listdir(d) if e.lower()==n.lower())
M=np.array(Image.open(ci(os.path.join(TEX,"Easy"),"Forest_M.tga")).convert("L"),float)
Dd=np.array(Image.open(ci(os.path.join(TEX,"Easy"),"Forest_D.tga")).convert("L"),float)
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","web","levels")
h,w=Dd.shape;yy,xx=np.mgrid[0:h,0:w]
Mi=mc(M,[(yy+1.5)/8-.5,(xx+1.5)/8-.5],order=1,mode="nearest")
for lv,c in (("Easy",1.75),("Medium",1.75),("Hard",1.75)):
    lid="forest_"+lv.lower()
    d=open(os.path.join(SRC,"Forest/TRACKS",lv,"height_delta.bin"),"rb").read();dw,dh=struct.unpack("<2i",d[:8]);assert (dw,dh)==(w,h)
    D=np.frombuffer(d,"<f4",w*h,8).reshape(h,w).astype(float);D[~np.isfinite(D)|(np.abs(D)>100)]=0
    H=6.24*Mi+25*4/255*Dd+c+4*D
    jp=os.path.join(WEB,lid,"level.json");J=json.load(open(jp));m=J["meta"];assert (m["w"],m["h"])==(w,h)
    lo,hi=float(H.min()),float(H.max());q=np.clip(np.round((H-lo)/(hi-lo)*65535),0,65535).astype(np.uint16)
    buf=io.BytesIO();Image.fromarray(q).save(buf,format="PNG");png=buf.getvalue()
    open(os.path.join(WEB,lid,"relief.png"),"wb").write(png)
    m.update(hmin=lo,hmax=hi,delta_k=4,forest_tga=1)
    ms='"meta":'+json.dumps(m,separators=(",",":"))
    for f in (jp,os.path.join(WEB,lid,"level.js")):
        t=open(f).read();t=re.sub(r'"meta":\{[^}]*\}',lambda _:ms,t,count=1)
        if f.endswith(".js"):
            t,n=re.subn(r'"relief\.png":"[A-Za-z0-9+/=]*"',lambda _:'"relief.png":"'+base64.b64encode(png).decode()+'"',t);assert n==1
        open(f,"w").write(t)
    print(lid,"relief haut %.0f..%.0f m"%(lo,hi))
