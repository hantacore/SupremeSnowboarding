#!/usr/bin/env python3
"""Ajoute a chaque levels/<id>.js le champ `lights` : sources de lumiere d'origine (Object_Data.txt), [type, x, z, echelle].
types : 0 Light_Flare (fusee), 1 Light_Stand, 2 Lamp, 3 Streetlight_3, 4 Valo_Tolppa, 5 Valo_Tolppa_Big, 6 Tolppa.
usage : python3 build_lights.py <Data_cleared/Levels> [dossier levels]"""
import re, sys, os, json, glob
ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/work/data/Data_cleared/Levels"
LV = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "levels")
TYPES = {"Light_Flare": 0, "Light_Stand": 1, "Lamp": 2, "Streetlight_3": 3, "Valo_Tolppa": 4, "Valo_Tolppa_Big": 5, "Tolppa": 6}
DIRS = {"alpine_easy": "Alpine/Tracks/Easy", "alpine_medium": "Alpine/Tracks/MEDIUM", "alpine_hard": "Alpine/Tracks/HARD", "village_easy": "Village/Tracks/Easy",
        "village_medium": "Village/Tracks/Medium", "village_hard": "Village/Tracks/Hard", "forest_easy": "Forest/TRACKS/Easy", "forest_medium": "Forest/TRACKS/Medium",
        "forest_hard": "Forest/TRACKS/Hard", "practice": "PRACTICE/Tracks/Easy", "alpine_ramp": "Alpine/RAMP/Easy", "alpine_pipe": "Alpine/HALFPIPE/Easy",
        "village_ramp": "Village/RAMP/Easy", "village_pipe": "Village/HALFPIPE/Easy", "forest_ramp": "Forest/RAMP/Easy", "forest_pipe": "Forest/HALFPIPE/Easy", "special_easy": "SPECIAL/TRACKS/Easy"}
for lid, d in DIRS.items():
    f = os.path.join(ROOT, d, "Object_Data.txt"); p = os.path.join(LV, lid + ".js")
    if not (os.path.exists(f) and os.path.exists(p)): print("absent", lid); continue
    t = open(f, errors="latin1").read(); out = []
    for m in re.finditer(r"^(\w+)\s*\n?\{(.*?)^\};", t, re.M | re.S):
        if m.group(1) not in TYPES: continue
        loc = re.search(r"loc\s*=\s*\{([^}]*)\}", m.group(2)); sc = re.search(r"uniform_scale\s*=\s*([-\d.e]+)", m.group(2))
        x, y, z = [float(v) for v in loc.group(1).split(",")]
        out.append([TYPES[m.group(1)], round(x, 1), round(z, 1), round(float(sc.group(1)) if sc else 1, 2)])
    s = open(p).read(); i = s.index("]=") + 2; head = s[:i]; L = json.loads(s[i:s.rindex("}") + 1]); tail = s[s.rindex("}") + 1:]
    L["lights"] = out
    open(p, "w").write(head + json.dumps(L, separators=(",", ":")) + tail); print(lid, len(out), "lumieres")
