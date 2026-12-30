# Genere web/extras/models/tex_hd.js : textures HD fournies par le joueur (paves, souche, panneau des pistes), embarquees en data URI.
# Usage : python3 tools/build_tex_hd.py PAVES.png PANNEAU.png SOUCHE.png [STATION.png]   (outil seulement ; le joueur n'a rien a lancer)
import sys,base64,io,os
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def jpg(p,n,q):
    im=Image.open(p).convert("RGB").resize((n,n),Image.LANCZOS);b=io.BytesIO();im.save(b,"JPEG",quality=q,optimize=True);return "data:image/jpeg;base64,"+base64.b64encode(b.getvalue()).decode()
def png(p,n):
    im=Image.open(p).convert("RGBA")
    if im.size!=(n,n):im=im.resize((n,n),Image.LANCZOS)
    b=io.BytesIO();im.save(b,"PNG",optimize=True);return "data:image/png;base64,"+base64.b64encode(b.getvalue()).decode(),b.getvalue()
paves,pan,sou=sys.argv[1:4];sta=sys.argv[4] if len(sys.argv)>4 else None;pu,raw=png(pan,512)
open(R+"/web/extras/textures/skimap__rk_infopanel_d.png","wb").write(raw)
s='/* GENERE par tools/build_tex_hd.py : textures HD (paves = sol "concrete00" du village, souche = tree_stump_1, panneau des pistes du lobby). Charge apres les textures d\'origine et les surcharges http. */\n(window.SB=window.SB||{levels:{}});SB.tex=SB.tex||{};SB.ptex=SB.ptex||{};\n'
s+='SB.tex.ground_concrete00="%s";\nSB.ptex["tree_stump_1/tree_stump"]="%s";\nSB.ptex["skimap/rk_infopanel_d"]="%s";\n'%(jpg(paves,1024,84),jpg(sou,1024,86),pu)
if sta:   # station de remontee (meme depliage UV que l'ancienne texture, 1024 px, PNG : le moteur le rend double face)
    st,_=png(sta,1024);s+='SB.ptex["lift/station"]="%s";\n'%st
open(R+"/web/extras/models/tex_hd.js","w").write(s);print(len(s)//1024,"Ko")
