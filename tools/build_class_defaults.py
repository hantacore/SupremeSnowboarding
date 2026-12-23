#!/usr/bin/env python3
"""Valeurs par defaut par classe d'objet (melt_height et offset vertical) = mediane des objets livres.
Un objet de niveau n'a plus besoin de les preciser : [classe, x, y, z, echelle, yaw] suffit (editeur, futurs niveaux).
Usage : python3 tools/build_class_defaults.py web/levels web/extras/levels_n   -> web/extras/lib/class_defaults.js"""
import json, glob, sys, statistics as st, collections
by = collections.defaultdict(lambda: ([], []))
for d in sys.argv[1:] or ["web/levels", "web/extras/levels_n"]:
    for f in glob.glob(d + "/*/level.json"):
        for o in json.load(open(f))["objects"]:
            if len(o) > 8 and o[8] is not None:
                by[o[0]][0].append(o[8]); by[o[0]][1].append(o[6] or 0)
out = {k: [round(st.median(m), 2), round(st.median(y), 2)] for k, (m, y) in sorted(by.items()) if len(m) >= 3}
open("web/extras/lib/class_defaults.js", "w").write(
    "/* genere par tools/build_class_defaults.py : classe -> [melt_height, offset vertical (m, haut)] ; mediane des objets livres, repli quand l'objet ne le precise pas */\n"
    "(window.SB=window.SB||{levels:{}}).classDef=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(len(out), "classes")
