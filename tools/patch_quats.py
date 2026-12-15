#!/usr/bin/env python3
"""Ajoute a chaque objet des niveaux (levels/<id>.js) la rotation complete d'origine (quaternion Object_Data.txt) quand elle comporte une inclinaison :
objet = [nom,x,y,z,echelle,yaw, dy, [qx,qy,qz,qw]] ; le quaternion est exprime dans le repere du proto (reflexion de l'axe y du jeu : (-x, y, -z, w)).
usage : python3 patch_quats.py <Data_cleared/Levels>"""
import re, os, sys, json, math
ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/work/data/Data_cleared/Levels"
HERE = os.path.dirname(os.path.abspath(__file__))
LEV = {"alpine_easy": "Alpine/Tracks/Easy", "alpine_medium": "Alpine/Tracks/MEDIUM", "alpine_hard": "Alpine/Tracks/HARD", "village_easy": "Village/Tracks/Easy",
       "village_medium": "Village/Tracks/Medium", "village_hard": "Village/Tracks/Hard", "forest_easy": "Forest/TRACKS/Easy", "forest_medium": "Forest/TRACKS/Medium",
       "forest_hard": "Forest/TRACKS/Hard", "practice": "PRACTICE/Tracks/Easy"}
if os.environ.get("MORE"):   # pistes de Data_more_tracks.zip : python3 patch_quats.py <dossier Levels de Data_more_tracks>
    LEV = {"alpine_ramp": "Alpine/RAMP/Easy", "alpine_pipe": "Alpine/HALFPIPE/Easy", "village_ramp": "Village/RAMP/Easy", "village_pipe": "Village/HALFPIPE/Easy",
           "forest_ramp": "Forest/RAMP/Easy", "forest_pipe": "Forest/HALFPIPE/Easy", "special_easy": "SPECIAL/TRACKS/Easy"}
SKIP = {"Light_Flare","Camera","Player_Start_Location","Fence","Check_Point_1","Check_Point_2","Check_Point_3","Start_Point","Finish_Point","Fixplane_Point"}
for lid, d in LEV.items():
    p = os.path.join(HERE, "levels", lid + ".js"); s = open(p).read(); i = s.index("]=") + 2
    head = s[:i]; L = json.loads(s[i:s.rindex("}") + 1]); tail = s[s.rindex("}") + 1:]
    t = open(os.path.join(ROOT, d, "Object_Data.txt"), errors="ignore").read()
    ex = []
    for n, b in re.findall(r"^(\w+) \{(.*?)^\};", t, re.M | re.S):
        if n == "Fence": continue
        if not re.search(r"loc\t= \{", b) or n in SKIP: continue
        qm = re.search(r"quat\t= \{([-\d.e]+),\{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b)
        mm = re.search(r"melt_height\t= ([-\d.e]+)", b)
        ex.append((n, [float(v) for v in qm.groups()] if qm else None, float(mm.group(1)) if mm else 0))
    objs = L["objects"]; assert len(ex) == len(objs), (lid, len(ex), len(objs))
    k = 0
    for o, (n, q, mh) in zip(objs, ex):
        assert o[0].split("#")[0] == n, (lid, o[0], n)
        del o[7:]
        if q:
            w, x, y, z = q; nr = math.sqrt(w*w + x*x + y*y + z*z) or 1
            if math.hypot(x, z) / nr > 0.02:
                while len(o) < 7: o.append(0)
                o.append([round(-x/nr, 4), round(y/nr, 4), round(-z/nr, 4), round(w/nr, 4)]); k += 1
        if mh > 0.01:   # melt_height (experimental, ?melt=1) en 9e position
            while len(o) < 7: o.append(0)
            if len(o) < 8: o.append(0)
            o.append(round(mh, 2))
    open(p, "w").write(head + json.dumps(L, separators=(",", ":")) + tail)
    print(lid, len(objs), "objets,", k, "avec inclinaison")
