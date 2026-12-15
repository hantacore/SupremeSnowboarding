#!/usr/bin/env python3
"""Textures fournies (Data_Textures_Chars.zip, Data_Textures_Ground.zip) -> models/textures.js (images JPEG en data-URI,
pour que le proto fonctionne en double-clic sans serveur : un WebGL sur file:// refuse les images externes).
usage : python3 build_textures.py <dossier_chars> <dossier_ground> <sortie.js>"""
import sys, os, io, base64, json, glob
from PIL import Image
CH, GR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
def find(root, *parts):
    cur = root
    for p in parts:
        h = [e for e in os.listdir(cur) if e.lower() == p.lower()] if os.path.isdir(cur) else []
        if not h: return None
        cur = os.path.join(cur, h[0])
    return cur
def uri(path, size):
    im = Image.open(path).convert("RGB")
    if max(im.size) > size: im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=86); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
KW = {"peau": ["face"], "veste": ["jacket", "bfgj"], "pantalon": ["pants", "bfgp"], "bottes": ["bind", "body"], "gants": ["gloves"]}
tex = {}
for cdir in ["Mike", "Akiko", "Karl", "Keith", "Ulrika", "Vincent"]:
    d = find(CH, "Data_Textures", "Characters", cdir, "hires", "24bit") or find(CH, "Data_Textures", "Characters", cdir, "hires", "256")
    files = [f for f in os.listdir(d) if f.lower().endswith(".tga") and "copie" not in f.lower() and "copy" not in f.lower()]
    for role, kws in KW.items():
        for kw in kws:
            hit = sorted(f for f in files if kw in f.lower())
            if hit:
                tex[cdir.lower() + "_" + role] = uri(os.path.join(d, hit[0]), 256); print(cdir, role, hit[0]); break
g = find(GR, "Data_Textures", "GENERAL", "GROUND_TEXTURES", "hires", "24bit")
for name, key, size in [("snow00", "ground_snow", 512), ("rock00", "ground_rock", 512), ("ice00", "ground_ice", 512), ("snow01", "ground_snow01", 512), ("grass00", "ground_grass", 256)]:
    p = os.path.join(g, name + ".jpg")
    if os.path.exists(p): tex[key] = uri(p, size)
js = "(window.SB=window.SB||{levels:{}}).tex=" + json.dumps(tex, separators=(",", ":")) + ";"
open(OUT, "w").write(js); print(len(tex), "textures", len(js) // 1024, "Ko")
