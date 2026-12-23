#!/usr/bin/env python3
"""v144 : recale depart, trace et arrivees des niveaux vanilla depuis les fichiers d'origine (Object_Data.txt).
- start  = premiere Player_Start_Location du fichier (emplacement du joueur) ;
- path   = trace IA la plus rapide, prolongee : depart du joueur en tete, point d'arrivee (Finish_Point le plus proche de la fin) en queue ;
- finish = tous les Finish_Point (ligne d'arrivee : le chrono s'arrete quand on franchit le plan de la ligne, comme la banniere).
Les niveaux sont deja retournes en x (x' = XMAX - x). Idempotent : repart du champ 'path0' memorise dans meta si present.
Usage : python3 tools/fix_start_finish.py [dossier Levels d'origine]"""
import re, json, struct, sys, os, math
ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/work/data/Data_cleared/Levels"
sys.argv = sys.argv[:1]
src = open(os.path.join(os.path.dirname(__file__), "build_levels.py")).read()
exec(src.split("def build(")[0])
LV = LEVELS
for lid, nm, d, hm, cell in LV:
    fn = f"web/levels/{lid}/level.json"
    if not os.path.exists(fn): continue
    D = os.path.join(ROOT, d); raw = open(os.path.join(ROOT, hm), "rb").read(); w, h = struct.unpack_from("<ii", raw, 0); XM = (w-1)*cell
    P = []; F = []
    for n, b in read_blocks(os.path.join(D, "Object_Data.txt")):
        m = re.search(r"loc\t= \{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b)
        if not m: continue
        x, y, z = map(float, m.groups()); x = XM - x
        if n == "Player_Start_Location": P.append([round(x,1), round(z,1)])
        elif n == "Finish_Point": F.append([round(x,1), round(z,1)])
    J = json.load(open(fn)); meta = J.setdefault("meta", {})
    if "path0" in meta: J["path"] = meta["path0"]
    else: meta["path0"] = [p[:] for p in J["path"]]
    path = [p[:] for p in J["path"]]
    if P:
        st = P[0]; J["start"] = st
        if math.hypot(path[0][0]-st[0], path[0][1]-st[1]) > 0.5: path.insert(0, st[:])
    if F:
        e = path[-1]; f = min(F, key=lambda q: (q[0]-e[0])**2 + (q[1]-e[1])**2)
        if math.hypot(f[0]-e[0], f[1]-e[1]) > 0.5: path.append(f[:])
        J["finish"] = F
    J["path"] = path
    json.dump(J, open(fn, "w"), separators=(",", ":"))
    print(lid, "start", J["start"], "path", len(path), "finish", F)
