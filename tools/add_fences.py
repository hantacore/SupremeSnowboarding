#!/usr/bin/env python3
"""Reintegre les clotures VISIBLES (Fence, safety_spline = 0) des niveaux d'origine dans web/levels/<id>/level.json
(et dans les copies web/extras/levels_n/n_<id>/level.json). Les clotures invisibles (safety_spline = 1) deja presentes sont conservees.
Une cloture : {h: hauteur, w: largeur, d: profondeur, safe: 0, i: [indices de Fence_Mesh], p: [[x, z], ...]} ; x est retourne (XMAX - x) comme le reste du niveau.
usage : python3 tools/add_fences.py <Data_cleared/Levels> <web>"""
import re, os, sys, json, glob
ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/work/data/Data_cleared/Levels"
WEB = sys.argv[2] if len(sys.argv) > 2 else "web"
SRC = {"alpine_easy": "Alpine/Tracks/Easy", "alpine_medium": "Alpine/Tracks/MEDIUM", "alpine_hard": "Alpine/Tracks/HARD", "village_easy": "Village/Tracks/Easy",
       "village_medium": "Village/Tracks/Medium", "village_hard": "Village/Tracks/Hard", "forest_easy": "Forest/TRACKS/Easy", "forest_medium": "Forest/TRACKS/Medium",
       "forest_hard": "Forest/TRACKS/Hard", "practice": "PRACTICE/Tracks/Easy", "alpine_ramp": "Alpine/RAMP/Easy", "alpine_pipe": "Alpine/HALFPIPE/Easy",
       "village_ramp": "Village/RAMP/Easy", "village_pipe": "Village/HALFPIPE/Easy", "forest_ramp": "Forest/RAMP/Easy", "special_easy": "SPECIAL/TRACKS/Easy",
       "forest_pipe": "Forest/HALFPIPE/Easy"}
num = lambda b, k, d=0.0: float(re.search(k + r"\t= ([-\d.e]+)", b).group(1)) if re.search(k + r"\t= ([-\d.e]+)", b) else d
tot = 0
for lid, d in SRC.items():
    t = open(os.path.join(ROOT, d, "Object_Data.txt"), errors="ignore").read()
    vis = []
    for b in re.findall(r"^Fence \{(.*?)^\};", t, re.M | re.S):
        if num(b, "safety_spline") != 0: continue
        pts = re.findall(r"\{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b.split("control_points")[1])
        idx = [int(v) for v in re.search(r'trimesh_idx_list\t= "([^"]*)"', b).group(1).split(",") if v.strip()]
        vis.append({"h": num(b, "height", 1), "w": num(b, "width", 4), "d": num(b, "depth", 1), "safe": 0, "i": idx, "p": [[float(x), float(z)] for x, y, z in pts]})
    for base in (os.path.join(WEB, "levels", lid), os.path.join(WEB, "extras", "levels_n", "n_" + lid)):
        f = os.path.join(base, "level.json")
        if not os.path.exists(f): continue
        L = json.load(open(f)); m = L["meta"]; xmax = (m["w"] - 1) * m["cell"]
        out = [{"h": v["h"], "w": v["w"], "d": v["d"], "safe": 0, "i": v["i"], "p": [[round(xmax - x, 2), round(z, 2)] for x, z in v["p"]]} for v in vis]
        L["fences"] = [x for x in L["fences"] if x.get("safe")] + out
        json.dump(L, open(f, "w"), separators=(",", ":"), ensure_ascii=False)
        print(lid, os.path.basename(os.path.dirname(f)), len(out), "visibles +", sum(1 for x in L["fences"] if x.get("safe")), "invisibles"); tot += len(out)
print("total", tot)
