#!/usr/bin/env python3
"""Helicoptere : remplace la palette (aplats de couleur) par une vraie texture peinte (livrée rouge/blanc, vitres, panneaux, rivets, saleté, texte).
Part de tools/data/heli_palette_src.json (modele d'origine, UV palette = classes de couleur), projette chaque face sur une planche orthographique
(droite, gauche, dessus, dessous, avant, arriere ; 128 px/m), peint chaque pixel d'apres sa position 3D, ecrit extras/textures/heli__Livery.jpg
et regenere web/extras/models/heli.js (SB.ptex["heli/Livery"]). Repeindre : editer heli__Livery.jpg (planches decrites dans docs/HELICOPTERE.md).
Usage : python3 tools/build_heli_texture.py   (depuis la racine du depot)"""
import json,base64,os,io,math,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H=json.load(open(R+"/tools/data/heli_palette_src.json"))
PAL=np.array(Image.open(R+"/tools/data/heli_Palette.png").convert("RGB"))
NAVY=(26,42,112);GOLD=(238,192,34);BRED=(206,34,34)   # livree v177 : bleu nuit / jaune / bison rouge
S=128.0;W=2048;rng=np.random.default_rng(7)
def dec(m,k,t):return np.frombuffer(base64.b64decode(m[k]),t)
def tri_data(m):
    p=dec(m,"p",np.int16).reshape(-1,3)/100;i=dec(m,"i",np.uint16).reshape(-1,3);uv=dec(m,"uv",np.int16).reshape(-1,3,2)/m["us"];c=uv.mean(1)
    col=PAL[np.clip(((1-c[:,1])*1023).astype(int),0,1023),np.clip((c[:,0]*1023).astype(int),0,1023)].astype(int)
    return p[i],col
def klass(c):   # 0 rouge 1 blanc 2 vitre 3 metal sombre
    r,g,b=c
    if r>200 and g<90:return 0
    if r>200:return 1
    if r>90:return 2
    return 3
T,CC=tri_data(H["body"]);cls=np.array([klass(c) for c in CC])
lo=T.reshape(-1,3).min(0);hi=T.reshape(-1,3).max(0)
nrm=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ctr=T.mean(1)
# orientation des normales : vers l'exterieur (par rapport au centre du corps)
mid=(lo+hi)/2;flip=(nrm*(ctr-mid)).sum(1)<0;nrm[flip]*=-1
nl=np.linalg.norm(nrm,axis=1,keepdims=True);nrm=nrm/np.maximum(nl,1e-9)
# planches : nom -> (x0,y0,w,h, projection (pos)->(u,v) en px locaux)
Z0,Z1,X0,X1,Y0,Y1=lo[2],hi[2],lo[0],hi[0],lo[1],hi[1]
sw=int((Z1-Z0)*S)+8;sh=int((Y1-Y0)*S)+8;tw=int((X1-X0)*S)+8
SH={ "R":(0,0,sw,sh,lambda p:((Z1-p[...,2])*S+4,(Y1-p[...,1])*S+4)),
     "L":(0,sh+8,sw,sh,lambda p:((p[...,2]-Z0)*S+4,(Y1-p[...,1])*S+4)),
     "U":(0,2*sh+16,sw,tw,lambda p:((Z1-p[...,2])*S+4,(p[...,0]-X0)*S+4)),
     "D":(0,2*sh+tw+24,sw,tw,lambda p:((Z1-p[...,2])*S+4,(X1-p[...,0])*S+4)),
     "F":(sw+12,0,tw,sh,lambda p:((p[...,0]-X0)*S+4,(Y1-p[...,1])*S+4)),
     "B":(sw+12,sh+8,tw,sh,lambda p:((X1-p[...,0])*S+4,(Y1-p[...,1])*S+4))}
assert 2*sh+2*tw+24<=W and sw+12+tw<=W,(sw,sh,tw)
def sheet_of(n):
    a=np.abs(n);k=a.argmax()
    return ("R" if n[0]>0 else "L","U" if n[1]>0 else "D","F" if n[2]>0 else "B")[k]
sheet=[sheet_of(n) for n in nrm]
PATCH=(sw+12,2*sh+16,512,512)
# --- rasterisation : id de triangle, position 3D par pixel
ID=np.full((W,W),-1,np.int32);POS=np.zeros((W,W,3),np.float32);ZB=np.full((W,W),-1e9,np.float32)
depth={"R":lambda p:p[...,0],"L":lambda p:-p[...,0],"U":lambda p:p[...,1],"D":lambda p:-p[...,1],"F":lambda p:p[...,2],"B":lambda p:-p[...,2]}
UVT=np.zeros((len(T),3,2))
for t in range(len(T)):
    s=sheet[t];x0,y0,w,h,pr=SH[s];u,v=pr(T[t]);u=u+x0;v=v+y0;UVT[t,:,0]=u;UVT[t,:,1]=v
    xa,xb=int(max(x0,math.floor(u.min()))),int(min(x0+w-1,math.ceil(u.max())));ya,yb=int(max(y0,math.floor(v.min()))),int(min(y0+h-1,math.ceil(v.max())))
    if xb<xa or yb<ya:continue
    gx,gy=np.meshgrid(np.arange(xa,xb+1)+.5,np.arange(ya,yb+1)+.5)
    d=(v[1]-v[2])*(u[0]-u[2])+(u[2]-u[1])*(v[0]-v[2])
    if abs(d)<1e-9:continue
    l0=((v[1]-v[2])*(gx-u[2])+(u[2]-u[1])*(gy-v[2]))/d;l1=((v[2]-v[0])*(gx-u[2])+(u[0]-u[2])*(gy-v[2]))/d;l2=1-l0-l1
    m=(l0>=-0.02)&(l1>=-0.02)&(l2>=-0.02)
    if not m.any():continue
    P=l0[...,None]*T[t,0]+l1[...,None]*T[t,1]+l2[...,None]*T[t,2];dz=depth[s](P)
    sub=(slice(ya,yb+1),slice(xa,xb+1));ok=m&(dz>ZB[sub]);ZB[sub]=np.where(ok,dz,ZB[sub]);ID[sub]=np.where(ok,t,ID[sub]);POS[sub]=np.where(ok[...,None],P,POS[sub])
valid=ID>=0
# bourrage : prolonge les pixels peints de 6 px (filtrage / mip)
def bleed(img,mask,n=6):
    img=img.copy();mask=mask.copy();k=np.ones((3,3),np.uint8)
    for _ in range(n):
        dm=cv2.dilate(mask.astype(np.uint8),k).astype(bool);new=dm&~mask
        if not new.any():break
        for c in range(img.shape[2]):
            ch=img[...,c].astype(np.float32);s=cv2.blur(np.where(mask,ch,0),(3,3));cnt=cv2.blur(mask.astype(np.float32),(3,3))
            img[...,c]=np.where(new,s/np.maximum(cnt,1e-6),img[...,c])
        mask=dm
    return img
# --- peinture
C=np.where(valid,cls[np.clip(ID,0,None)],-1)
X,Y,Zc=POS[...,0],POS[...,1],POS[...,2]
def lines(v,period,width,off=0.0):f=(v-off)/period;return np.abs(f-np.round(f))*period<width/2
noise=rng.normal(0,1,(W,W)).astype(np.float32);fine=cv2.GaussianBlur(noise,(0,0),1.2)*2.2;mid=cv2.GaussianBlur(rng.normal(0,1,(W,W)).astype(np.float32),(0,0),14)*9;big=cv2.GaussianBlur(rng.normal(0,1,(W,W)).astype(np.float32),(0,0),60)*30
img=np.zeros((W,W,3),np.float32)
def put(mask,rgb):img[mask]=np.array(rgb,np.float32)
red=(C==0);wht=(C==1);gls=(C==2);drk=(C==3)
put(red,NAVY);put(wht,GOLD);put(gls,(22,32,44));put(drk,(48,50,55))
# eclats / degrade de peinture (plus clair vers le haut) et patine
hgt=np.clip((Y-Y0)/(Y1-Y0),0,1)
shade=(0.88+0.16*hgt)[...,None]
img[red|wht]*=shade[red|wht]
# lignes de panneaux (fines, sombres) : coupes en z regulieres + portes cote cabine
pan=(lines(Zc,0.95,0.018,0.2)|lines(Y,0.9,0.014,0.1))&(red|wht)
doors=(lines(Zc,1.55,0.022,-0.45)&(Zc>-1.9)&(Zc<3.2)&(Y>-0.9)&(Y<1.7))|(lines(Y,1.0,0.02,-0.3)&(Zc>-1.9)&(Zc<2.6)&(np.abs(X)>0.9))
img[(pan|doors)&(red|wht)]*=0.62
# rivets : points alignes le long de certaines lignes
riv=(lines(Zc,0.95,0.07,0.2)&((np.abs(Y*100)%11)<2.2))|(lines(Y,0.9,0.07,0.1)&((np.abs(Zc*100)%11)<2.2))
img[riv&(red|wht)]*=1.28
# salissures : coulees sous les rivets, suie sur le capot moteur et l'arriere, terre en bas
streak=cv2.GaussianBlur((riv&(red|wht)).astype(np.float32),(1,41),0)*1.6
img*= (1-np.clip(streak,0,0.35))[...,None]
soot=np.exp(-((Zc+1.1)**2/0.9+(X/0.7)**2))*(Y>1.6)*wht
img*= (1-0.45*soot)[...,None]
low=np.clip((-0.2-Y)/1.5,0,1)*0.30;img*=(1-low)[...,None]
# vitres : reflets du ciel (haut plus clair) + stries diagonales + cadre sombre
sky=np.clip((Y-0.2)/1.3,0,1)[...,None]*np.array([40,60,80],np.float32)
diag=(lines(Zc*0.8+Y*1.0,0.55,0.12)).astype(np.float32)[...,None]*np.array([55,70,85],np.float32)
img[gls]+= (sky+diag)[gls]
gm=gls.astype(np.uint8);dist=cv2.distanceTransform(gm,cv2.DIST_L2,3);img[gls&(dist<4)]=(18,20,24)
# metal sombre : brosse + boulons
img[drk]+= (cv2.GaussianBlur(rng.normal(0,6,(W,W)).astype(np.float32),(25,1),0)*4)[drk][:,None]
img[drk&(lines(Zc,0.3,0.03)|lines(Y,0.25,0.03))]*=0.6
# bruit general
img[valid]+=(fine+mid)[valid][:,None]+big[valid][:,None]*0.3
# bord des facettes (assombrissement leger aux limites de classe de couleur)
edge=cv2.morphologyEx(np.clip(C+1,0,4).astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0
img[edge&valid]*=0.72
img=np.clip(img,0,255)
# --- textes (sur la planche cote droit et gauche, lisibles) : "SUPREME" sur la poutre de queue, immatriculation sous le nez
try:fb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
except Exception:fb=lambda s:ImageFont.load_default()
pil=Image.fromarray(img.astype(np.uint8));d=ImageDraw.Draw(pil)
def txt(sheetname,z,y,text,size,fill,anchor="mm"):
    x0,y0,w,h,pr=SH[sheetname];u,v=pr(np.array([0.0,y,z]));d.text((x0+u,y0+v),text,font=fb(size),fill=fill,anchor=anchor)
for sn in "RL":
    txt(sn,-5.0,0.86,"SUPREME",44,GOLD)
    txt(sn,-3.15,0.86,"SB",44,BRED)                   # sur la bande jaune
    txt(sn,-2.55,-0.05,"H-27",30,(245,245,245))
x0,y0,w,h,pr=SH["D"];u,v=pr(np.array([0.0,0.0,-0.6]));d.text((x0+u,y0+v),"H-27",font=fb(70),fill=NAVY,anchor="mm")
# bison rouge (dessin original : silhouette de profil, tete vers l'avant) sur le bas de cabine, cote droit et gauche
BIS=[(0.00,0.28),(0.04,0.16),(0.16,0.14),(0.32,0.18),(0.46,0.06),(0.60,0.00),(0.72,0.08),(0.80,0.14),(0.90,0.12),(0.93,0.03),(0.955,0.14),(0.99,0.24),(0.97,0.36),(0.90,0.44),(0.86,0.58),(0.80,0.46),(0.74,0.44),(0.72,0.64),(0.67,0.64),(0.65,0.46),(0.50,0.46),(0.34,0.46),(0.32,0.64),(0.27,0.64),(0.25,0.44),(0.12,0.44),(0.10,0.62),(0.05,0.62),(0.04,0.38)]
def bison(sn,zc,yc,wm,front_left):
    x0,y0,w,h,pr=SH[sn];ss=4;bw=int(wm*S);bh=int(bw*0.66)
    lay=Image.new("RGBA",(bw*ss,bh*ss),(0,0,0,0));dl=ImageDraw.Draw(lay)
    pts=[((1-x) if front_left else x,y) for x,y in BIS];dl.polygon([(x*bw*ss,y*bw*ss) for x,y in pts],fill=BRED+(255,))
    ex,ey=(0.84,0.20);ex=1-ex if front_left else ex;dl.ellipse([ex*bw*ss-5*ss,ey*bw*ss-5*ss,ex*bw*ss+5*ss,ey*bw*ss+5*ss],fill=(250,240,200,255))
    lay=lay.resize((bw,bh),Image.LANCZOS);u,v=pr(np.array([0.0,yc,zc]));pil.paste(lay,(int(x0+u-bw/2),int(y0+v-bh/2)),lay)
bison("R",0.15,-0.62,1.45,True);bison("L",0.15,-0.62,1.45,False)
img=np.array(pil).astype(np.float32)
# pales : patch circulaire (r normalise) : metal sombre, bout jaune/rouge-blanc
px,py,pw,ph=PATCH;yy,xx=np.mgrid[0:ph,0:pw];r=np.hypot(xx-pw/2,yy-ph/2)/(pw/2)
bl=np.zeros((ph,pw,3),np.float32);bl[:]=(42,44,48);tip=(r>0.84)&(r<=1.0);bl[tip]=(235,190,30);bl[(r>0.90)&(r<0.93)]=(214,36,32);bl[r<0.12]=(30,30,32)
bl+=cv2.GaussianBlur(rng.normal(0,5,(ph,pw)).astype(np.float32),(0,0),1.5)[...,None]
img[py:py+ph,px:px+pw]=np.clip(bl,0,255);valid2=valid.copy();valid2[py:py+ph,px:px+pw]=True
img=bleed(img,valid2,8);img[~cv2.dilate(valid2.astype(np.uint8),np.ones((17,17),np.uint8)).astype(bool)]=(60,62,66)
out=Image.fromarray(np.clip(img,0,255).astype(np.uint8))
buf=io.BytesIO();out.save(buf,"JPEG",quality=88);jpg=buf.getvalue()
# --- UV du corps (par coin de face) ; pales : projection plane dans le patch
def enc(a):return base64.b64encode(a.astype(np.int16).tobytes()).decode()
Hn=json.loads(json.dumps(H));US=Hn["body"]["us"]
uvb=UVT/W;uvb[...,1]=1-uvb[...,1]          # v origine bas (convention du jeu)
Hn["body"]["uv"]=enc(np.round(uvb*US));Hn["body"]["tx"]=["heli/Livery"]
for k,(a,b,rad) in (("rotor",(0,2,6.26)),("tail",(1,2,0.56))):
    m=Hn[k];P,_=tri_data(H[k]);u=(P[...,a]/rad*0.5+0.5)*pw+px;v=(P[...,b]/rad*0.5+0.5)*ph+py
    uv=np.stack([u/W,1-v/W],-1);m["uv"]=enc(np.round(uv*US));m["tx"]=["heli/Livery"]
s=open(R+"/web/extras/models/heli.js").read();meta=s[s.index("SB.heli="):]
meta_json=json.dumps(Hn,separators=(",",":"))
hdr="/* GENERE par tools/build_heli_texture.py (modele : low poly helicopter, texture peinte heli/Livery) */\n(window.SB=window.SB||{levels:{}});SB.ptex=SB.ptex||{};SB.ptex[\"heli/Livery\"]=\"data:image/jpeg;base64,"+base64.b64encode(jpg).decode()+"\";\n"
open(R+"/web/extras/models/heli.js","w").write(hdr+"SB.heli="+meta_json+";\n");print("jpg",len(jpg)//1024,"Ko ; planches",{k:v[:4] for k,v in SH.items()})
# fichier editable + manifeste d'override (http) : heli/Livery -> heli__Livery.jpg
import hashlib
open(R+"/web/extras/textures/heli__Livery.jpg","wb").write(jpg)
mf=R+"/web/extras/textures/manifest.json";M=json.load(open(mf));pt=M["ptex"];pt.pop("heli/Palette",None);pt["heli/Livery"]={"f":"heli__Livery.jpg","sha1":hashlib.sha1(jpg).hexdigest()}
json.dump(M,open(mf,"w"),indent=1)
_p=R+"/web/extras/textures/heli__Palette.png"
if os.path.exists(_p):os.remove(_p)
