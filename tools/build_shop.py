#!/usr/bin/env python3
"""v242 : boutique « Dotumal Women's Clothing » (FBX fourni par le joueur) -> web/extras/models/boutique.js (classe Boutique_Look) .
Etapes : node tools/fbx_dump.mjs <fbx> <dump.json> puis python3 tools/build_shop.py <dump.json> <dossier textures>.
- le logo en relief de la devanture (lettres « 도투맘 조 » posees sur le mur + enseigne ronde en drapeau) est supprime : ces faces sont des pieces separees posees devant le mur, on les retire (le mur derriere est intact) ;
- verre (vitres + porte) : materiau « glass » du moteur ; murs en JPEG, trim en PNG avec la carte d'opacite en canal alpha."""
import sys,json,io,base64,os
import numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M=json.load(open(sys.argv[1]));TD=sys.argv[2]
def tex(path,size,png=False,alpha=None):
    im=Image.open(path).convert("RGB").resize((size,size),Image.LANCZOS)
    if alpha:
        a=Image.open(alpha).convert("L").resize((size,size),Image.LANCZOS);im=im.convert("RGBA");im.putalpha(a)
    b=io.BytesIO()
    if png or alpha:im.save(b,"PNG",optimize=True);return "data:image/png;base64,"+base64.b64encode(b.getvalue()).decode()
    im.save(b,"JPEG",quality=86,optimize=True);return "data:image/jpeg;base64,"+base64.b64encode(b.getvalue()).decode()
parts={"etc":[],"wall":[],"glass":[]};removed=0
for m in M:
    P=np.array(m["P"]).reshape(-1,3,3);U=np.array(m["U"]).reshape(-1,3,2)
    if m["name"]=="Trim_Etc":
        logo=(P[:,:,2].min(1)>4.3)&~(P[:,:,0].max(1)<-2.5)   # v243 : on GARDE la petite enseigne ronde en drapeau (x < -2,5 m) ;   # tout ce qui est en saillie devant la facade (z > 4,3 m) : lettres en relief « 도투맘 조 » + soulignement (~1990 faces) et enseigne ronde en drapeau (96 faces)
        removed+=int(logo.sum());P=P[~logo];U=U[~logo]
    grp="glass" if m["mat"].endswith("Glass") else ("wall" if m["name"] in("Trim_Wall","Frame") else "etc")
    parts[grp].append((P,U))
print("faces de logo supprimees :",removed)
allP=np.vstack([p for g in parts.values() for p,_ in g]).reshape(-1,3)
wallP=np.vstack([p for p,_ in parts["wall"]]).reshape(-1,3)
ox=(wallP[:,0].min()+wallP[:,0].max())/2;oz=(wallP[:,2].min()+wallP[:,2].max())/2   # origine : centre de l'emprise des murs, sol a y=0
def pk(order):
    pos=[];uv=[];g=[];tx=[];n0=0
    for key,tk in order:
        if not parts[key]:continue
        P=np.vstack([p for p,_ in parts[key]]).reshape(-1,3).copy();U=np.vstack([u for _,u in parts[key]]).reshape(-1,2).copy()
        P[:,0]-=ox;P[:,2]-=oz;U[:,1]=1-U[:,1]
        pos.append(P);uv.append(U);tx.append(tk);g.append([len(tx)-1,n0//3,len(P)//3]);n0+=len(P)
    return np.vstack(pos),np.vstack(uv),g,tx
pos,uv,g,tx=pk([("etc","boutique/trim"),("wall","boutique/wall"),("glass","")])
glass=[i for i,t in enumerate(tx) if t==""]
n=len(pos)//3;us=int(32000/max(1.0,np.abs(uv).max()))
b64=lambda a:base64.b64encode(a.tobytes()).decode()
bmin,bmax=pos.min(0),pos.max(0)
wx0,wx1=wallP[:,0].min()-ox,wallP[:,0].max()-ox;wz0,wz1=wallP[:,2].min()-oz,wallP[:,2].max()-oz
cc=[];step=1.0
for x in np.arange(wx0+0.5,wx1-0.4,step):cc+=[[round(float(x),2),round(float(wz0+0.5),2),0.75],[round(float(x),2),round(float(wz1-0.5),2),0.75]]
for z in np.arange(wz0+1.5,wz1-1.4,step):cc+=[[round(float(wx0+0.5),2),round(float(z),2),0.75],[round(float(wx1-0.5),2),round(float(z),2),0.75]]
model={"uv":b64(np.round(uv*us).astype(np.int16)),"us":us,"g":g,"tx":tx,"glass":glass,"p":b64(np.round(pos*100).astype(np.int16)),"i":b64(np.arange(n*3,dtype=np.uint16)),
 "c":b64(np.full((n,3),255,np.uint8)),"n":n,"cc":cc,"b":[round(float(v),2) for v in (*bmin,*bmax)],"r":round(float(max(abs(bmin[0]),abs(bmax[0]),abs(bmin[2]),abs(bmax[2]))),2),"t":1,"ctr":[0,0],
 "fp":[round(float(wx0),2),round(float(wz0),2),round(float(wx1),2),round(float(wz1),2)],"shop":{"zFront":round(float(wz1),2),"halfW":round(float((wx1-wx0)/2),2)}}
pt={"boutique/trim":tex(TD+"/Dotumal_TrimEtc_Albedo.jpg",1024,alpha=TD+"/Dotumal_TrimEtc_Opacity.jpg"),"boutique/wall":tex(TD+"/Dotumal_TrimWall_Albedo.jpg",1024)}
js="/* GENERE par tools/build_shop.py : boutique « Dotumal Women's Clothing » (FBX fourni par le joueur), classe de decor Boutique_Look. */\n(function(){var S=window.SB=window.SB||{levels:{}};S.models=S.models||{};S.ptex=S.ptex||{};\nS.models.Boutique_Look=%s;\nObject.assign(S.ptex,%s);})();\n"%(json.dumps(model,separators=(",",":")),json.dumps(pt,separators=(",",":")))
open(R+"/web/extras/models/boutique.js","w").write(js);print("faces",n,"bbox",model["b"],"zFront",model["shop"],"cc",len(cc),len(js)//1024,"Ko")
