#!/usr/bin/env python3
"""Remplace une ambiance de skybox par un cubemap three.js (px,nx,py,ny,pz,nz).
usage : python3 build_sky_pack.py <dossier_faces> <monde> <ambiance> <dossier_models> [taille_cotes]
Raccord d'orientation verifie par correspondance des bords : repere du proto (Y haut, +Z devant), en regardant +Z la droite est +X.
 pz -> back, px -> left, nx -> righ, nz -> front1 (geometrie sky.js inchangee) ; py et ny sont retournes verticalement pour la geometrie existante."""
import sys, os, io, json, base64
from PIL import Image, ImageOps, ImageFilter
import numpy as np
Q=int(os.environ.get('JQ','92')); SH=float(os.environ.get('SHARP','1')); GR=float(os.environ.get('GRAIN','2.0'))
SRC, WORLD, MOOD, OUT = sys.argv[1:5]; SIDE = int(sys.argv[5]) if len(sys.argv) > 5 else 1024
ORDER = [("pz", SIDE, False), ("px", SIDE, False), ("nx", SIDE, False), ("nz", SIDE, False), ("py", int(os.environ.get("PYSIDE","1024")), True), ("ny", 256, True)]
faces = []
for n, s, flip in ORDER:
    f = next(os.path.join(SRC, n + e) for e in (".png", ".jpg", ".jpeg") if os.path.exists(os.path.join(SRC, n + e)))
    im = Image.open(f).convert("RGB")
    if im.size[0] != s: im = im.resize((s, s), Image.LANCZOS)
    if flip: im = ImageOps.flip(im)
    if SH>0 and n!="ny":
        im = im.filter(ImageFilter.UnsharpMask(radius=1.4, percent=int(70*SH), threshold=2))
    if GR>0 and n!="ny":
        a = np.asarray(im).astype(np.float32); rng = np.random.default_rng(hash(n)%1000)
        a += rng.normal(0, GR, a.shape[:2])[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    b = io.BytesIO(); im.save(b, "JPEG", quality=Q, subsampling=0); faces.append("data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode())
js = "(window.SB=window.SB||{levels:{}}).skyTex=(window.SB.skyTex||{});window.SB.skyTex[\"%s\"]=%s;" % (WORLD + "/" + MOOD, json.dumps(faces))
open(os.path.join(OUT, "sky_%s_%s.js" % (WORLD, MOOD)), "w").write(js); print(WORLD, MOOD, len(js) // 1024, "Ko")
