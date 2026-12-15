#!/usr/bin/env python3
"""Skybox d'Alpine : cube.HX (22 faces, 9 materiaux, UV d'origine) + textures par ambiance.
usage : python3 build_sky.py <Data_Textures/Levels/Alpine/bgr> <dossier_sortie_models>
Produit sky.js (geometrie) et sky_<ambiance>.js (9 textures JPEG en data-URI, ordre = cube_matlist.txt), charges a la demande."""
import sys, os, io, re, json, base64
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = sys.argv[1], sys.argv[2]
WORLD = sys.argv[3] if len(sys.argv) > 3 else "alpine"      # alpine | village
def ci(d, n):
    return next((os.path.join(d, e) for e in os.listdir(d) if e.lower() == n.lower()), None)
# Le cube.HX d'origine melange des faces de panoramas sur des axes ambigus (mosaique 2x2, faces tournees) : on reconstruit un cube simple
# a partir des mêmes textures. Repere du proto : Y haut, la piste descend vers +Z.
# face : (texture, 4 coins [bas-gauche, bas-droite, haut-droite, haut-gauche] vus de l'interieur)
H = 0.5
FACES = [("back",   [(-H,-H, H),( H,-H, H),( H, H, H),(-H, H, H)]),   # devant (+Z) : le panorama le plus net
         ("left",   [( H,-H, H),( H,-H,-H),( H, H,-H),( H, H, H)]),   # droite (+X)
         ("righ",   [(-H,-H,-H),(-H,-H, H),(-H, H, H),(-H, H,-H)]),   # gauche (-X)
         ("front1", [( H,-H,-H),(-H,-H,-H),(-H, H,-H),( H, H,-H)]),   # derriere : ciel uni
         ("top",    [(-H, H, H),( H, H, H),( H, H,-H),(-H, H,-H)]),   # zenith : nuages
         ("bott",   [(-H,-H,-H),( H,-H,-H),( H,-H, H),(-H,-H, H)])]   # nadir
pos, uvs, groups = [], [], []
for i, (n, c) in enumerate(FACES):
    q = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for a_, b_, c_ in ((0, 1, 2), (0, 2, 3)):
        for k in (a_, b_, c_): pos += list(c[k]); uvs += list(q[k])
    groups.append([i, i * 6, 6])
geo = dict(p=pos, uv=uvs, g=groups)
open(os.path.join(OUT, "sky.js"), "w").write("(window.SB=window.SB||{levels:{}}).skyGeo=" + json.dumps(geo, separators=(",", ":")) + ";")
SIZE = {"bott": 128, "top": 512, "front1": 64, "righ": 1024, "left": 1024, "back": 1024}
for mood in ("Day", "Sunset", "Night", "Cloudy"):
    d = ci(SRC, mood); ml = open(ci(d, "cube_matlist.txt"), encoding="latin1").read()
    names = [f[0] for f in FACES]
    faces = []
    for n in names:
        im = Image.open(ci(d, n + ".tga")).convert("RGB"); s = SIZE.get(n, 512); im = im.resize((s, s), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, "JPEG", quality=80); faces.append("data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode())
    js = "(window.SB=window.SB||{levels:{}}).skyTex=(window.SB.skyTex||{});window.SB.skyTex[\"%s\"]=%s;" % (WORLD + "/" + mood.lower(), json.dumps(faces))
    open(os.path.join(OUT, "sky_%s_%s.js" % (WORLD, mood.lower())), "w").write(js); print(mood, names, len(js) // 1024, "Ko")
