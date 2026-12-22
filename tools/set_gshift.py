#!/usr/bin/env python3
"""Ajoute meta.gsh = [-0.5, 0.5] aux niveaux d'origine et convertis (decalage des couches de sol, en metres, repere web).
Le DLL lit la carte de materiaux au pixel le plus proche (FUN_10050c60 : ROUND(x / span * largeur)) : le pixel j est centre en x = j metres, alors que
nos textures le centrent en j + 0,5. Apres le retournement en x : echantillonner a (x - 0,5, z + 0,5). Voir docs/REVERSE_ENGINEERING.md 9.20.
usage : python3 tools/set_gshift.py web"""
import json, glob, sys
w = sys.argv[1] if len(sys.argv) > 1 else "web"
for f in glob.glob(w + "/levels/*/level.json") + glob.glob(w + "/levels_n/*/level.json"):
    if "test" in f: continue
    L = json.load(open(f)); L["meta"]["gsh"] = [-0.5, 0.5]; json.dump(L, open(f, "w"), separators=(",", ":"), ensure_ascii=False)
