#!/usr/bin/env python3
"""Ajoute au niveau (levels/<id>.js) la peinture du sol d'origine :
 - Material_Map.bin (poids de melange par pixel de 1/4 de case) -> 'splat' RGB (roche, glace, neige01+poudre ; le reste = neige00)
 - masque des cellules peintes (hors masque = repartition heuristique par la pente)
 - shadow.qua.bin (ombres portees precuites, 4 ambiances) -> 3 canaux RGB (jour, coucher, nuit) + nuageux en niveaux de gris
usage : python3 build_ground.py <id> <dossier_niveau_zip> ; ex : alpine_easy .../Levels/Alpine/Tracks/Easy"""
import sys, os, io, json, base64, struct
import numpy as np
from PIL import Image
from matmap import load
lid, src = sys.argv[1], sys.argv[2]
LV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "levels", lid + ".js")
def png(a, mode):
    b = io.BytesIO(); Image.fromarray(a, mode).save(b, "PNG", optimize=True); return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()
PAR = os.path.dirname(src.rstrip("/"))   # pistes de Data_more_tracks : Material_Map/Land_Materials dans le dossier parent de Easy/
m = load(os.path.join(src if os.path.exists(os.path.join(src, "Material_Map.bin")) else PAR, "Material_Map.bin"))
A, B, W = m["A"].astype(np.int32), m["B"].astype(np.float32), m["W"].astype(np.float32) / 255
wa = W; wb = 1 - W; A = m["A"]; B = m["B"]
ch = np.zeros(A.shape + (4,), np.float32)
import re
def _find_lm():
    for d in (src, PAR, os.path.join(os.environ.get("DATA_LEVELS", "/home/claude/work/data/Data_cleared/Levels"), *src.replace("\\", "/").split("/Levels/")[-1].split("/")), os.path.join(os.path.dirname(src), "Easy")):
        if os.path.isdir(d):
            for e in os.listdir(d):
                if e.lower() == "land_materials.txt": return os.path.join(d, e)
    raise SystemExit("Land_Materials.txt introuvable")
_lm = _find_lm()
NM = [x.lower() for x in re.findall(r"(\w+)_Material\.txt", open(_lm, errors="ignore").read())]     # ordre des materiaux = indices de Material_Map
ROLE = [[i for i, n in enumerate(NM) if n.startswith(("rock", "grass"))], [i for i, n in enumerate(NM) if n.startswith(("ice", "river"))], [i for i, n in enumerate(NM) if n.startswith("snow01")], [i for i, n in enumerate(NM) if n.startswith("powder")]]
print("materiaux", NM)
for ids, c in ((ROLE[0], 0), (ROLE[1], 1), (ROLE[2], 2), (ROLE[3], 3)):
    for i in ids:
        ch[..., c] += (A == i) * wa + (B == i) * wb
valid = np.kron(m["K"] > 0, np.ones((16, 16), bool)); ch[~valid] = 0
h2, w2 = ch.shape[0] // 2, ch.shape[1] // 2
ch = ch.reshape(h2, 2, w2, 2, 4).mean((1, 3))
splat = png((np.clip(ch[..., :3], 0, 1) * 255).round().astype(np.uint8), "RGB")
pw = png((np.clip(ch[..., 3], 0, 1) * 255).round().astype(np.uint8), "L")   # poudreuse (Powder00) : canal separe
mask = png((m["K"] > 0).astype(np.uint8) * 255, "L")
def shadow(mood):
    sd = next(x for x in os.listdir(src) if x.lower() == mood)
    d = open(os.path.join(src, sd, "shadow.qua.bin"), "rb").read(); v, w, h = struct.unpack("<3i", d[:12])
    return np.frombuffer(d, np.uint8, w * h, 12).reshape(h, w)
_sh = [shadow(k) for k in ("day", "sunset", "night")]
_hh, _ww = max(x.shape[0] for x in _sh), max(x.shape[1] for x in _sh)           # resolutions differentes selon l'ambiance (village_easy) : meme emprise, on reechantillonne
_sh = [x if x.shape == (_hh, _ww) else np.asarray(Image.fromarray(x, "L").resize((_ww, _hh), Image.BILINEAR)) for x in _sh]
sh = np.stack(_sh, -1)
G = {"splat": splat, "pw": pw, "mask": mask, "sh": png(sh, "RGB"), "shc": png(shadow("cloudy") if shadow("cloudy").shape == (_hh, _ww) else np.asarray(Image.fromarray(shadow("cloudy"), "L").resize((_ww, _hh), Image.BILINEAR)), "L"), "cw": m["w"], "ch": m["h"]}
s = open(LV).read(); i = s.index("]=") + 2; head = s[:i]; L = json.loads(s[i:s.rindex("}") + 1]); tail = s[s.rindex("}") + 1:]
L["ground"] = G
open(LV, "w").write(head + json.dumps(L, separators=(",", ":")) + tail)
print(lid, "sol peint :", round(float(valid.mean()) * 100), "% ; splat", len(splat) // 1024, "Ko, ombres", (len(G["sh"]) + len(G["shc"])) // 1024, "Ko ; niveau", os.path.getsize(LV) // 1024, "Ko")
