#!/usr/bin/env python3
"""Génère levels/<id>/level.js (JSON + PNG en base64) pour pouvoir ouvrir le jeu en double-clic (file://), où fetch() est interdit.
Les dossiers (level.json + PNG) restent la source de vérité. Usage : python3 pack_levels_js.py <dossier_levels> [id ...]"""
import sys, os, json, base64, glob
root = sys.argv[1]; only = set(sys.argv[2:])
for d in sorted(glob.glob(os.path.join(root, "*", "level.json"))):
    dd = os.path.dirname(d); id = os.path.basename(dd)
    if only and id not in only: continue
    files = {n: base64.b64encode(open(os.path.join(dd, n), "rb").read()).decode()
             for n in sorted(os.listdir(dd)) if n.endswith(".png")}
    js = "(window.SB=window.SB||{levels:{}}).pack=window.SB.pack||{};SB.pack[%s]={json:%s,files:%s};" % (
        json.dumps(id), open(d).read(), json.dumps(files, separators=(",", ":")))
    open(os.path.join(dd, "level.js"), "w").write(js)
    print(id, len(js) // 1024, "Ko")
