#!/usr/bin/env python3
"""Genere le niveau "lobby" (web/extras/levels_n/n_lobby/) : une place de neige entouree de collines,
sans course, ou le joueur est a pied. Outil de generation seulement. Usage : python3 tools/build_lobby.py"""
import json,os,math,random
import numpy as np
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T=f"{ROOT}/web/extras/levels_n/n_practice";D=f"{ROOT}/web/extras/levels_n/n_lobby";os.makedirs(D,exist_ok=True)
N=512;H0=1400.0;RP=58.0           # grille 512 x 512 m (v157 : agrandie pour un vrai relief de montagne), rayon de la place plate
c=N/2;yy,xx=np.mgrid[0:N,0:N];r=np.hypot(xx-c,yy-c)
rng=np.random.RandomState(7)
def smooth(a,k):
    for _ in range(k):a=(a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))/5
    return a
bump=smooth(rng.randn(N,N),40);bump=bump/np.abs(bump).max()
def fbm(n0,octs,seed):
    rr=np.random.RandomState(seed);a=np.zeros((N,N));amp=1.0;tot=0
    for o in range(octs):
        g=max(3,n0*2**o);z=rr.randn(g,g).astype(np.float32);z=np.asarray(Image.fromarray(z,"F").resize((N,N),Image.BICUBIC))
        a+=amp*z;tot+=amp;amp*=0.5
    return a/tot
rid=1-np.abs(fbm(4,6,11)/2.2);rid=np.clip(rid,0,1)**1.6          # crêtes : chaînes de montagnes
mas=np.clip(fbm(3,3,5)*0.8+0.5,0.25,1.0)                          # variation de hauteur d'ensemble
t=np.clip((r-RP)/34,0,1);t=t*t*(3-2*t)
u=np.clip((r-92)/150,0,1);u=u*u*(3-2*u)                          # montagnes : a partir de ~90 m, hautes pres des bords
h=H0+t*(34+14*bump)+(1-t)*0.25*bump+u*(70+260*rid)*mas+u*np.clip((r-200)/120,0,1)*90
h=np.maximum(h,H0)
Image.fromarray(np.round((h+2048)*16).astype(np.uint16)).save(f"{D}/relief.png")
z8=np.zeros((N,N),np.uint8)
Image.fromarray(np.dstack([z8,z8,z8])).save(f"{D}/sol_materiaux.png")
Image.fromarray(z8).save(f"{D}/sol_zone_materiaux.png")
Image.fromarray(np.dstack([z8,z8,np.full((N,N),255,np.uint8)])).save(f"{D}/sol_friction.png")
Image.fromarray(z8).save(f"{D}/sol_poudreuse.png")
Image.fromarray(np.dstack([z8,z8,z8])).save(f"{D}/ombres_jour_coucher_nuit.png")
Image.fromarray(z8).save(f"{D}/ombres_nuageux.png")
L=json.load(open(f"{T}/level.json"))
L["id"]="n_lobby";L["name"]="Lobby"
L["meta"].update({"w":N,"h":N,"cell":1.0})
L["ground"]["cw"]=N;L["ground"]["ch"]=N
objs=[]
def put(cls,x,z,s=1.0,yaw=0.0):objs.append([cls,round(x,1),0,round(z,1),s,round(yaw,2),0,0,1.0])
put("House_1",c-30,c+38,1.6,0.3);put("House_1",c+34,c+36,1.5,-0.4);put("Workshop",c+44,c-12,1.2,-1.3)
put("Light_Stand",c-8,c+12);put("Light_Stand",c+8,c+12)
put("Bench",c-14,c+6,1.0,0.0);put("Bench",c+16,c+6,1.0,0.0)
for i in range(64):
    a=rng.uniform(0,2*math.pi);rr=rng.uniform(RP-2,RP+28)
    put(["Tree_Fir_1","Tree_Fir_2","Tree_Fir_Cross"][i%3],c+rr*math.cos(a),c+rr*math.sin(a),rng.uniform(0.9,1.5),rng.uniform(0,6.28))
for i in range(220):
    a=rng.uniform(0,2*math.pi);rr=rng.uniform(RP+28,175);put(["Tree_Fir_1","Tree_Fir_2","Tree_Fir_Cross"][i%3],c+rr*math.cos(a),c+rr*math.sin(a),rng.uniform(1.0,1.9),rng.uniform(0,6.28))
for i in range(9):
    a=rng.uniform(0,2*math.pi);rr=rng.uniform(40,RP);put(["Rock_3","Boulder_1","Rock_1"][i%3],c+rr*math.cos(a),c+rr*math.sin(a),rng.uniform(0.8,1.4),rng.uniform(0,6.28))
put("Ski_Map",c,c-26,2.2,0.0)   # panneau des pistes (modele Rosa Khutor), deplacable dans l'editeur
put("Billboard",c+24,c-4,1.0,3.14+0.5)   # panneau 3 ecrans (test) : visible depuis le depart, meme replay que la carte des pistes
put("Billboard_Curved",c-40,c-24,1.0,0.4)   # panneau triangle a ecrans incurves (meme replay)
put("Billboard_Wide",c-30,c+12,1.0,1.2)   # panneau simple 8 x 4,5 m sur 2 poteaux
L["objects"]=objs;L["fences"]=[];L["checkpoints"]=[];L["rivals"]=[];L["aiTimes"]=[];L["lights"]=[]
L["start"]=[c,c+22];L["path"]=[[c,c+22],[c,c-30]]
L["ambiance"]=[{"s":"ambiance2","v":0.35,"f":0},{"s":"ambiance1","v":0.4,"f":120},{"s":"ambiance3","v":0.45,"f":45},{"s":"ambiance4","v":0.4,"f":150}]   # sons d'ambiance : son, volume, frequence (0 = boucle ; sinon secondes moyennes entre deux lectures)
L["lobby"]={"map":[c,c-26,0.0]}      # ski map : x, z, direction vers laquelle elle regarde (lacet, 0 = vers +z)
L["cams"]=[[1,c+10,-(H0+8),c+30,60.0,[0,0,0],[0,0,0]]]
L["noGen"]=True
json.dump(L,open(f"{D}/level.json","w"),separators=(",",":"))
print("ok",len(objs),"objets")
