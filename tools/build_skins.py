#!/usr/bin/env python3
"""Nouveaux personnages (Characters.zip : Bulk_1..30 + guide) -> models/skins.js
Chaque Bulk_N est un habillage (veste + pantalon) d'un des 6 personnages existants (meme maillage, meme squelette, memes animations).
guide = maillage de Vincent avec visage/veste/pantalon propres.
usage : python3 build_skins.py <dossier Characters> <sortie.js>"""
import sys, os, io, re, base64, json
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
BASE = {"a": "akiko", "ka": "karl", "ke": "keith", "m": "mike", "u": "ulrika", "v": "vincent"}
def uri(path, size=256):
    im = Image.open(path).convert("RGB")
    if max(im.size) > size: im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=84); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
def find(d, *kws):
    for f in sorted(os.listdir(d)):
        if all(k in f.lower() for k in kws): return os.path.join(d, f)
skins, tex = {}, {}
for n in range(1, 31):
    d = os.path.join(SRC, "Bulk_%d" % n)
    if not os.path.isdir(d): continue
    nm = re.search(r'player_name\s*=\s*"([^"]+)"', open(os.path.join(d, "plrcnf.txt")).read()).group(1)
    pre = nm.lower().split("_bulk")[0]
    base = BASE[pre]; key = "%s_b%d" % (base, n)
    t = os.path.join(d, "hires", "24bit")
    j, p = find(t, "jacket"), find(t, "pant")
    tex[key + "_veste"] = uri(j); tex[key + "_pantalon"] = uri(p)
    skins[key] = {"base": base, "name": "%s (Bulk %d)" % (base.capitalize(), n)}
g = os.path.join(SRC, "guide", "hires", "24bit")
tex["guide_peau"] = uri(os.path.join(g, "g_face.tga")); tex["guide_veste"] = uri(os.path.join(g, "g_jacket.tga")); tex["guide_pantalon"] = uri(os.path.join(g, "g_pants.tga"))
skins["guide"] = {"base": "vincent", "name": "Le guide"}
js = ("(window.SB=window.SB||{levels:{}}).skins=" + json.dumps(skins, separators=(",", ":")) +
      ";window.SB.tex=Object.assign(window.SB.tex||{}," + json.dumps(tex, separators=(",", ":")) + ");")
open(OUT, "w").write(js); print(len(skins), "habillages", len(tex), "textures", len(js) // 1024, "Ko")
