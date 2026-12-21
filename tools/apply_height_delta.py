#!/usr/bin/env python3
"""Ajoute au relief des niveaux .bin la couche height_delta.bin d'origine (v112).
Moteur d'origine : hauteur = brut - k*delta (k = taille de case = 1/binary_map_scale), donc
haut_proto = haut_proto + k*delta. Mesure sur les replays d'Alpine Easy : pente -4.0.
Usage : python3 tools/apply_height_delta.py <dossier Data/Levels d'origine>
Outil de conversion uniquement (le joueur n'a jamais besoin de Python)."""
import sys,os,re,json,io,base64,struct
import numpy as np
from PIL import Image
LV={"alpine_easy":("Alpine/Tracks/Easy",4),"alpine_medium":("Alpine/Tracks/Easy",4),"alpine_hard":("Alpine/Tracks/Easy",4),
    "village_easy":("Village/Tracks/Easy",4),"village_medium":("Village/Tracks/Medium",4),"village_hard":("Village/Tracks/Hard",4),
    "practice":("PRACTICE/Tracks/Easy",2),
    "alpine_ramp":("Alpine/RAMP",2),"village_ramp":("Village/RAMP",2),"village_pipe":("Village/HALFPIPE",0.5),
    "alpine_pipe":("Alpine/HALFPIPE",1),"forest_pipe":("Forest/HALFPIPE",0.5),"forest_ramp":("Forest/RAMP",2)}
SRC=sys.argv[1];WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","web","levels")
for lid,(sub,k) in LV.items():
    d=open(os.path.join(SRC,sub,"height_delta.bin"),"rb").read();w,h=struct.unpack("<2i",d[:8])
    D=np.frombuffer(d,"<f4",w*h,8).reshape(h,w).astype(np.float64)
    D[~np.isfinite(D)|(np.abs(D)>100)]=0   # bornes declarees par height_map_delta_range {100,-100} ; valeurs hors bornes = parasites de coin
    jp=os.path.join(WEB,lid,"level.json");J=json.load(open(jp));m=J["meta"]
    if m.get("delta_k"):print(lid,"deja applique");continue
    assert (m["w"],m["h"])==(w,h),(lid,m["w"],m["h"],w,h)
    im=np.array(Image.open(os.path.join(WEB,lid,"relief.png"))).astype(np.float64)
    H=m["hmin"]+im/65535*(m["hmax"]-m["hmin"])+k*D
    lo,hi=float(H.min()),float(H.max());q=np.clip(np.round((H-lo)/(hi-lo)*65535),0,65535).astype(np.uint16)
    buf=io.BytesIO();Image.fromarray(q).save(buf,format="PNG");png=buf.getvalue()
    open(os.path.join(WEB,lid,"relief.png"),"wb").write(png)
    m.update(hmin=lo,hmax=hi,delta_k=k)
    json.dump(J,open(jp,"w"),separators=(",",":"),ensure_ascii=False) if False else None
    # level.json : on remplace seulement meta et on garde le reste textuel
    t=open(jp).read();t=re.sub(r'"meta":\{[^}]*\}','"meta":'+json.dumps(m,separators=(",",":")),t,count=1);open(jp,"w").write(t)
    jsp=os.path.join(WEB,lid,"level.js");t=open(jsp).read()
    t=re.sub(r'"meta":\{[^}]*\}','"meta":'+json.dumps(m,separators=(",",":")),t,count=1)
    t,n=re.subn(r'"relief\.png":"[A-Za-z0-9+/=]*"','"relief.png":"'+base64.b64encode(png).decode()+'"',t);assert n==1
    open(jsp,"w").write(t)
    print("%-15s k=%d  delta -> relief %.1f..%.1f (avant %.1f..%.1f)  max|k*delta|=%.0f m"%(lid,k,lo,hi,m["hmin"] if False else lo,hi,np.abs(k*D).max()))
