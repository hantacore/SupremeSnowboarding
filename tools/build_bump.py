#!/usr/bin/env python3
"""Bump maps des personnages (v189) : une carte de relief par texture de personnage (tex "<perso>_<role>"), en niveaux de gris,
calculee a partir de la luminance de la texture (detail haute frequence : coutures, tissu, motifs) + une part du relief basse frequence.
Sorties :
  web/textures/bump/<cle>.jpg      fichiers externes, remplacables a la main (carte de hauteur : clair = en relief)
  web/textures/manifest.json       groupe "bump" ajoute (meme format que "tex")
  web/models/bump.js               versions embarquees (double-clic, file://) : SB.bump[cle] = data URI
Les habillages (skins) retombent sur la carte du personnage de base (memes UV).
usage : python3 tools/build_bump.py   (outil du depot, jamais necessaire pour jouer)"""
import os, json, base64, hashlib, glob
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web")
T = os.path.join(ROOT, "textures"); OUT = os.path.join(T, "bump"); os.makedirs(OUT, exist_ok=True)
man = json.load(open(os.path.join(T, "manifest.json"))); man["bump"] = {}; js = ["(window.SB=window.SB||{levels:{}});SB.bump=SB.bump||{};"]
for k, e in sorted(man["tex"].items()):
    if not e["f"].startswith("chars/"): continue
    if k.endswith("_peau"): sig, gain, low = 5, 1.0, 0.25   # peau : relief doux
    else: sig, gain, low = 4, 1.6, 0.35
    im = Image.open(os.path.join(T, e["f"])).convert("L"); a = np.asarray(im, np.float32) / 255
    big = np.asarray(im.filter(ImageFilter.GaussianBlur(sig)), np.float32) / 255
    h = (a - big) * gain + (big - big.mean()) * low          # haute frequence + un peu de forme generale
    s = h.std() or 1; h = np.clip(0.5 + h / (s * 5.0), 0, 1)   # centre sur 0,5, ecart-type ~ 0,2
    p = os.path.join(OUT, k + ".jpg"); Image.fromarray((h * 255).astype(np.uint8), "L").save(p, quality=88)
    data = open(p, "rb").read(); man["bump"][k] = {"f": "bump/%s.jpg" % k, "sha1": hashlib.sha1(data).hexdigest()}
    js.append("SB.bump[%s]=%s;" % (json.dumps(k), json.dumps("data:image/jpeg;base64," + base64.b64encode(data).decode())))
json.dump(man, open(os.path.join(T, "manifest.json"), "w"), separators=(",", ":"))
open(os.path.join(ROOT, "models", "bump.js"), "w").write("\n".join(js) + "\n")
print(len(man["bump"]), "cartes de relief,", sum(os.path.getsize(f) for f in glob.glob(OUT + "/*.jpg")) // 1024, "Ko")
