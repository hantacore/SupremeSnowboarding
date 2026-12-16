#!/usr/bin/env python3
"""Reintegre les textures modifiees a la main (dossier textures/) dans models/override.js, pour que le jeu les affiche aussi en double-clic
(file://, ou les images externes sont bloquees par le navigateur). Seuls les fichiers differents de l'export d'origine sont embarques.
usage : python3 pack_textures.py   (a lancer dans le dossier du jeu, apres avoir remplace des fichiers de textures/)"""
import json, os, base64, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(HERE, "textures")
man = json.load(open(os.path.join(T, "manifest.json"))); out = ["(window.SB=window.SB||{levels:{}});"]; n = 0
SKI = {"pz": 0, "px": 1, "nx": 2, "nz": 3, "py": 4, "ny": 5}
for g, d in man.items():
    if g == "sky":   # skyboxes : une entree par face modifiee -> SB.skyOv["monde/ambiance"][index]
        for wk, faces in d.items():
            for fn, e in faces.items():
                p = os.path.join(HERE, *e["f"].split("/"))
                if not os.path.exists(p): continue
                data = open(p, "rb").read()
                if hashlib.sha1(data).hexdigest() == e["sha1"]: continue
                mime = "image/png" if data[:4] == b"\x89PNG" else "image/jpeg"
                out.append("SB.skyOv=SB.skyOv||{};(SB.skyOv[%s]=SB.skyOv[%s]||[])[%d]=%s;" % (json.dumps(wk), json.dumps(wk), SKI[fn], json.dumps("data:%s;base64,%s" % (mime, base64.b64encode(data).decode())))); n += 1
        continue
    for k, e in d.items():
        p = os.path.join(T, *e["f"].split("/"))
        if not os.path.exists(p): continue
        data = open(p, "rb").read()
        if hashlib.sha1(data).hexdigest() == e["sha1"]: continue
        mime = "image/png" if data[:4] == b"\x89PNG" else "image/jpeg"
        uri = "data:%s;base64,%s" % (mime, base64.b64encode(data).decode())
        out.append({"tex": "SB.tex[%s]=%s;", "ptex": "SB.ptex[%s]=%s;", "boards": "SB.boards[%s].tex=%s;"}[g] % (json.dumps(k), json.dumps(uri))); n += 1
open(os.path.join(HERE, "models", "override.js"), "w").write("\n".join(out) + "\n"); print(n, "texture(s) modifiee(s) -> models/override.js")
