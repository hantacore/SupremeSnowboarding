#!/usr/bin/env python3
# NB v140 : les cartes de sol (friction, splat, poudreuse, urbain) sont regenerees par tools/fix_matmap.py (decodage fidele au DLL) ; ce script reste valable pour le reste.
"""Ajoute a un niveau (web/levels/<id>/) la carte exacte des frottements du sol, lue dans les fichiers d'origine :
 - 'sol_friction.png' (RGB) : indice du materiau A, indice du materiau B, poids de A (255 = 100 % A), au format de Material_Map.bin (2 materiaux + 1 poids par pixel, sous-echantillonne x2)
 - level.json -> ground.mats : [[friction_factor, fluid_friction_factor, direction_friction_factor, player_fall], ...] lus dans Levels/MATERIAL_CONFIGS/<materiau>_Material.txt, dans l'ordre de Land_Materials.txt
usage : python3 tools/build_friction.py <id_niveau> <dossier_niveau_original> ; ex : village_easy .../Levels/Village/Tracks/Easy
(outil de conversion uniquement : le jeu n'a besoin de rien d'autre que du PNG et du JSON generes)"""
import sys, os, re, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from matmap import load
lid, src = sys.argv[1], sys.argv[2]
LV = os.path.join(HERE, "..", "web", "levels", lid)
PAR = os.path.dirname(src.rstrip("/"))
def find(name, dirs):
    for d in dirs:
        if os.path.isdir(d):
            for e in os.listdir(d):
                if e.lower() == name.lower(): return os.path.join(d, e)
    raise SystemExit(name + " introuvable")
mm = find("Material_Map.bin", [src, PAR]); lm = find("Land_Materials.txt", [src, PAR] + sys.argv[3:])
levels_root = os.path.dirname(os.path.dirname(mm)) if False else None
CFG = os.environ.get("MATERIAL_CONFIGS", "/home/claude/work/data/Data_cleared/Levels/MATERIAL_CONFIGS")
names = re.findall(r"(\w+_Material\.txt)", open(lm, errors="ignore").read())
def val(txt, key):
    m = re.search(r"^\s*" + key + r"\s*=\s*([-0-9.eE]+)\s*;", txt, re.M)
    return float(m.group(1)) if m else None
mats = []
for n in names:
    t = open(find(n, [CFG]), errors="ignore").read()
    f, fl, d, pf = (val(t, k) for k in ("friction_factor", "fluid_friction_factor", "direction_friction_factor", "player_fall"))
    if f is None or fl is None or d is None: raise SystemExit(n + " : facteurs manquants")
    mats.append([f, fl, d, pf or 0.0])
print("materiaux", [(n[:-13], m) for n, m in zip(names, mats)])
m = load(mm)
A, B, W = m["A"].copy(), m["B"].copy(), m["W"].copy()
valid = np.kron(m["K"] > 0, np.ones((16, 16), bool))
A[~valid] = 0; B[~valid] = 0; W[~valid] = 255          # hors zone peinte : materiau 0 (neige de base)
if max(A.max(), B.max()) >= len(mats): raise SystemExit("indice de materiau hors table")
out = np.stack([A, B, W], -1)[::2, ::2]
Image.fromarray(out, "RGB").save(os.path.join(LV, "sol_friction.png"), optimize=False)
J = json.load(open(os.path.join(LV, "level.json")))
J["ground"]["files"]["fr"] = "sol_friction.png"; J["ground"]["mats"] = mats
json.dump(J, open(os.path.join(LV, "level.json"), "w"), separators=(",", ":"), ensure_ascii=False)
print("ok", lid, out.shape, os.path.getsize(os.path.join(LV, "sol_friction.png")) // 1024, "Ko")
