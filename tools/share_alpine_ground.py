#!/usr/bin/env python3
"""Alpine Medium et Hard utilisent les memes fichiers de sol qu'Alpine Easy (Resource_Config : material_binary_map,
materials_file, binary_map_file et delta pointent vers Tracks/Easy). Copie le bloc 'ground' et les PNG d'Easy.
(Les ombres propres a Medium sont identiques a 99,8 % a celles d'Easy.) Outil de conversion seulement."""
import os,re,json,base64,shutil
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","web","levels")
J=json.load(open(os.path.join(W,"alpine_easy","level.json")));G=J["ground"]
names=[v for v in G["files"].values()]
ms=lambda t:re.search(r'"meta":\{[^}]*\},',t)
gs='"ground":'+json.dumps(G,separators=(",",":"))+","
for lid in ("alpine_medium","alpine_hard"):
    d=os.path.join(W,lid)
    for n in names:shutil.copyfile(os.path.join(W,"alpine_easy",n),os.path.join(d,n))
    p=os.path.join(d,"level.json");t=open(p).read()
    if '"ground"' in t:print(lid,"deja");continue
    m=ms(t);t=t[:m.end()]+gs+t[m.end():];open(p,"w").write(t)
    p=os.path.join(d,"level.js");t=open(p).read();m=ms(t);t=t[:m.end()]+gs+t[m.end():]
    assert t.endswith('"}};') or t.rstrip().endswith('"}};'),t[-20:]
    add="".join(',"%s":"%s"'%(n,base64.b64encode(open(os.path.join(d,n),"rb").read()).decode()) for n in names)
    k=t.rstrip().rfind("}};");t=t[:k]+add+t[k:];open(p,"w").write(t);print(lid,"ok",len(names),"fichiers")
