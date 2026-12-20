#!/usr/bin/env python3
"""Reconstruit le relief de Forest (v116) : hauteur_haut = (1600/255)*profil + (100/255)*detail + 4*delta, sans constante.
Formule retrouvee par ajustement sur les hauteurs d'objets des 3 niveaux (756 objets a +-0.5 m contre 360 avec l'ancien 6.24/1.75) :
profil Forest_M.tga (32x76, 1 pixel = 8 cases, bilineaire, pixel de case idx = idx/8), detail Forest_D.tga 256x608, delta k = 4 (taille de case).
1600/255 = 4*400/255 et 100/255 = 4*25/255 : coefficients = pixel_size * plage / 255, la plage du profil valant 400 (et non les -450/-500 du config).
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
Mi=mc(M,[yy/8,xx/8],order=1,mode="nearest")
for lv,c in (("Easy",0.0),("Medium",0.0),("Hard",0.0)):
    lid="forest_"+lv.lower()
    d=open(os.path.join(SRC,"Forest/TRACKS",lv,"height_delta.bin"),"rb").read();dw,dh=struct.unpack("<2i",d[:8]);assert (dw,dh)==(w,h)
    D=np.frombuffer(d,"<f4",w*h,8).reshape(h,w).astype(float);D[~np.isfinite(D)|(np.abs(D)>100)]=0
    H=1600/255*Mi+100/255*Dd+c+4*D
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
