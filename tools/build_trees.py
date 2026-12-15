#!/usr/bin/env python3
"""Ajoute 9 decors (sapins/buissons enneiges, packs gratuits low-poly) au jeu : models/trees2.js
 entree : JSON exportes par export_fbx.mjs (node : FBX -> sommets en repere monde, Y haut) ; textures converties en PNG a alpha (ptex).
 usage : python3 build_trees.py <dossier des JSON/FBX extraits>   (voir README : st.json pine.json bush.json + dossiers textures)"""
import json, sys, io, base64, math, os
from PIL import Image
T = sys.argv[1] if len(sys.argv) > 1 else "/tmp/tr"
def tex(path, maxw):
    im = Image.open(path).convert("RGBA")
    if im.width > maxw: im = im.resize((maxw, max(1, round(im.height * maxw / im.width))), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "PNG", optimize=True); return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()
PT = {"snowpack/pine_snowy": tex(T + "/snowy-pine-trees-pack-ps1-low-poly/textures/Tree_Pine_Snowy.png", 512),
      "snowpack/branches":   tex(T + "/bush/textures/SnowBranches.png", 512),
      "snowpack/bare":       tex(T + "/bush/textures/treebaretall_baseColor.png", 256),
      "snowpack/snowbush":   tex(T + "/snow-trees-pack-lowpoly/textures/snowbush.png", 256)}
TXKEY = {"Tree_Pine_Snowy": "snowpack/pine_snowy", "SnowBranchCircle": "snowpack/branches", "treebaretall": "snowpack/bare", "snowbush": "snowpack/snowbush", "Trunk": None}
# (nom dans le jeu, json, mesh, hauteur voulue en m, arbre ?)
SEL = [("Tree_Snow_P1", "pine.json", "Tree_Pine_Snowy_T1", 9, 1), ("Tree_Snow_P2", "pine.json", "Tree_Pine_Snowy_T2", 13, 1), ("Tree_Snow_P3", "pine.json", "Tree_Pine_Snowy_T3", 11, 1),
       ("Tree_Snow_B1", "bush.json", "SnowTree1", 7, 1), ("Tree_Snow_B2", "bush.json", "SnowTree1001", 5, 1), ("Tree_Snow_B3", "bush.json", "SnowTree2", 10, 1),
       ("Bush_Snow_1", "st.json", "snowbush1", 1.3, 0), ("Bush_Snow_2", "st.json", "snowbush2", 1.1, 0), ("Bush_Bare_1", "bush.json", "BushBare1", 1.5, 0)]
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
import numpy as np
cache = {}; models = {}
for name, jf, mesh, H, tree in SEL:
    J = cache.get(jf) or cache.setdefault(jf, json.load(open(T + "/view/" + jf)))
    m = next(x for x in J if x["name"] == mesh)
    P = np.array(m["P"], np.float64).reshape(-1, 3); U = np.array(m["U"], np.float64).reshape(-1, 2)
    I = np.array(m["I"]) if m["I"] else np.arange(len(P)); nf = len(I) // 3
    mat = np.zeros(nf, int)
    for st, cnt, mi in m["groups"]: mat[st // 3:(st + cnt) // 3] = mi
    order = np.argsort(mat, kind="stable"); I = I.reshape(-1, 3)[order]; mat = mat[order]
    ymin, ymax = P[:, 1].min(), P[:, 1].max(); k = H / (ymax - ymin)
    low = P[P[:, 1] < ymin + 0.06 * (ymax - ymin)]                       # pied du tronc = origine
    ox, oz = ((low[:, 0].min() + low[:, 0].max()) / 2, (low[:, 2].min() + low[:, 2].max()) / 2) if tree else ((P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 2].min() + P[:, 2].max()) / 2)
    Q = (P - [ox, ymin, oz]) * k
    # sommets uniques par face (index propre a chaque coin : UV par coin)
    pos = Q[I.reshape(-1)]; uv = U[I.reshape(-1)].copy(); uv[:, 1] = 1 - uv[:, 1]    # flipY du chargeur de textures du jeu
    n = len(I); ids = np.arange(n * 3, dtype=np.uint16)
    col = np.full((n, 3), 255, np.uint8)
    tx = [TXKEY.get(x) for x in m["mats"]]
    for f in range(n):
        if tx[mat[f]] is None: col[f] = (90, 61, 40)                      # tronc sans texture : brun
    groups = []; 
    for mi in sorted(set(mat.tolist())):
        idx = np.where(mat == mi)[0]; groups.append([int(mi), int(idx[0]), int(len(idx))])
    bmin, bmax = Q.min(0), Q.max(0); r = (0.1 * H if tree else 0)
    tr = float(np.clip(r, 0.3, 1.0))
    models[name] = {"uv": b64(np.round(uv * 2048).astype(np.int16)), "us": 2048, "g": groups, "tx": tx, "p": b64(np.round(pos * 100).astype(np.int16)), "i": b64(ids), "c": b64(col),
                    "n": n, "cc": [[0, 0, round(tr, 2)]] if tree else [], "b": [round(float(v), 2) for v in (bmin[0], bmin[1], bmin[2], bmax[0], bmax[1], bmax[2])],
                    "r": round(float(max(bmax[0], bmax[2], -bmin[0], -bmin[2])), 2), "t": tree, "ctr": [0, 0], "fp": [round(float(bmin[0]), 2), round(float(bmin[2]), 2), round(float(bmax[0]), 2), round(float(bmax[2]), 2)]}
    print(name, mesh, "faces", n, "H", H, "k", round(k, 4), "mats", tx)
js = "(function(){var S=window.SB=window.SB||{levels:{}};S.models=S.models||{};S.ptex=S.ptex||{};\nObject.assign(S.models,%s);\nObject.assign(S.ptex,%s);})();\n" % (json.dumps(models, separators=(",", ":")), json.dumps(PT))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "models", "trees2.js"), "w").write(js); print(len(js) // 1024, "Ko")
