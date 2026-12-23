#!/usr/bin/env python3
"""Convertisseur vers le format NORMALISE (format 3) : web/extras/levels_n/n_<id>/ depuis web/levels/<id>/ .
Regles du format (voir docs/FORMAT_NORMALISE.md) :
 - 1 texel = 1 m pour TOUTES les couches (relief, materiaux, mask, friction, ombres, poudreuse, urbain) ; meme largeur/hauteur partout ; seule exception : 0,5 m pour les half-pipes Forest/Village (cases natives de 0,5 m)
 - relief.png = gris 16 bits, hauteur (m, vers le haut) = v/16 - 2048 : constante fixe, plus de hmin/hmax par niveau
 - relief = lecture d'origine cuite : noeuds (brut + k*delta, ou formule TGA pour Forest) evalues par la B-spline cubique du jeu (decalage d'une case compris) a chaque metre
 - objets : [classe, x, 0, z, echelle, yaw, offset_y, quat|0, melt, extra] ; le y du fichier d'origine est ignore (le jeu place l'origine du modele a relief(x,z)+offset_y)
 - pas de murs de bord, pas de decor genere (noGen), pas de drapeau d'echantillonneur
Usage : python3 -I tools/convert_norm.py <id> [<id> ...]   (outil de conversion seulement)"""
import sys,os,json,io,base64,re
import numpy as np
from PIL import Image
from scipy import sparse
HERE=os.path.dirname(os.path.abspath(__file__));WEB=os.path.join(HERE,"..","web")
SRC=os.path.join(WEB,"levels");DST=os.path.join(WEB,"extras","levels_n")
H0,HS=-2048.0,16.0   # hauteur(m) = v/HS + H0
def bspline_matrix(n_out,n_nodes,c,step=1.0):
    """lignes = metres 0..n_out-1 ; colonnes = noeuds. Echantillonneur du jeu (FUN_100c8e30) : u=x/c-2, 4 appuis i..i+3, B-spline cubique uniforme, indices bornes."""
    x=np.arange(n_out,dtype=float)*step;u=x/c-2;i=np.floor(u).astype(int);t=u-i
    w=np.stack([(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6],1)
    rows=np.repeat(np.arange(n_out),4);cols=np.clip(i[:,None]+np.arange(4)[None,:],0,n_nodes-1).ravel()
    return sparse.csr_matrix((w.ravel(),(rows,cols)),shape=(n_out,n_nodes))
def save_png(a,mode=None):
    b=io.BytesIO();Image.fromarray(a).save(b,format="PNG");return b.getvalue()
def resize(im,size,nearest):
    return im.resize(size,Image.NEAREST if nearest else Image.BILINEAR)
def convert(lid):
    sd=os.path.join(SRC,lid);J=json.load(open(os.path.join(sd,"level.json")));m=J["meta"];W,H,C=m["w"],m["h"],m["cell"]
    nid="n_"+lid;od=os.path.join(DST,nid);os.makedirs(od,exist_ok=True)
    q=np.array(Image.open(os.path.join(sd,"relief.png"))).astype(float)
    up=m["hmin"]+q/65535*(m["hmax"]-m["hmin"])   # noeuds (m, haut), delta/formule deja integres
    TX=min(1.0,C)   # taille du texel (m) : 1 m partout, 0,5 m pour les deux half-pipes Forest/Village (cases natives de 0,5 m)
    Wb,Hb=int(round(W*C/TX)),int(round(H*C/TX))
    Mx=bspline_matrix(Wb,W,C,TX);Mz=bspline_matrix(Hb,H,C,TX)
    hb=Mz@(Mx@up.T).T   # (Hb,Wb)
    v=np.clip(np.round((hb-H0)*HS),0,65535).astype(np.uint16)
    files={"relief.png":save_png(v)}
    names=J["ground"]["files"]
    # couches : meme grille que le relief (Wb x Hb) ; categorielles en plus proche voisin
    cat={"mask","fr"}
    for k,fn in names.items():
        im=Image.open(os.path.join(sd,fn));files[fn]=save_png(np.array(resize(im,(Wb,Hb),k in cat)))
    # JSON
    K=dict(J);K["id"]=nid;K["name"]=J["name"]+" (converti)";K["format"]=3
    K["meta"]={"w":Wb,"h":Hb,"cell":TX,"hmin":H0,"hmax":H0+65535/HS,"norm":1,"edge_walls":False}
    K["noGen"]=True
    AIR=("Airplane","Zeppelin","Helicopter")   # classes aeriennes : gardent leur y de fichier (pas posees au sol)
    K["objects"]=[[o[0],o[1],o[2] if o[0].split("#")[0] in AIR else 0,o[3]]+list(o[4:]) for o in J["objects"]]
    K["ground"]=dict(J["ground"]);K["ground"]["cw"]=Wb;K["ground"]["ch"]=Hb
    for fn in ("snow","pop","piste"):
        if fn in K:print("ATTENTION : couche non convertie",fn)
    jt=json.dumps(K,separators=(",",":"),ensure_ascii=False)
    open(os.path.join(od,"level.json"),"w").write(jt)
    for fn,b in files.items():open(os.path.join(od,fn),"wb").write(b)
    pack={"json":K,"files":{fn:base64.b64encode(b).decode() for fn,b in files.items()}}
    open(os.path.join(od,"level.js"),"w").write("(window.SB=window.SB||{levels:{}}).pack=(window.SB.pack||{});SB.pack[%s]=%s;"%(json.dumps(nid),json.dumps(pack,separators=(",",":"))))
    tot=sum(len(b) for b in files.values())
    print("%-16s %dx%d texels  relief %.0f..%.0f m  PNG %.1f Mo (level.js %.1f Mo)"%(nid,Wb,Hb,hb.min(),hb.max(),tot/1e6,os.path.getsize(os.path.join(od,"level.js"))/1e6))
for lid in sys.argv[1:]:convert(lid)
# liste des niveaux convertis (lue par le menu) : extras/lib/levels_n.js
L=[]
for d in sorted(os.listdir(DST)):
    jp=os.path.join(DST,d,"level.json")
    if os.path.exists(jp):L.append([d,json.load(open(jp))["name"]])
open(os.path.join(WEB,"extras","lib","levels_n.js"),"w").write("/* GENERE par tools/convert_norm.py */\n(window.SB=window.SB||{levels:{}}).NORM_LEVELS="+json.dumps(L,ensure_ascii=False)+";\n")
