#!/usr/bin/env python3
"""Cameras d'origine -> web/lib/cameras.js (cameras de suivi, ingamecamera*.txt) et web/levels/*/level.json (cameras de bord de piste, Object_Data.txt 'Camera').
Usage : python3 tools/build_cameras.py <Data_cleared> ; puis python3 tools/pack_levels_js.py web/levels"""
import re, sys, os, json, glob
D = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web")
def vec(s): return [float(x) for x in s.split(",")]
def parse_follow(path):
    out = []
    for b in re.findall(r"in_game_camera\s*\{(.*?)\n\s*\};", open(path, errors="ignore").read(), re.S):
        c = {}
        for k, v in re.findall(r"(\w+)\s*=\s*([^;]*);", b):
            v = v.strip()
            if v.startswith("{"): c[k] = vec(v.strip("{} "))
            elif v.startswith('"'): c[k] = v.strip('"')
            else: c[k] = float(v)
        out.append(c)
    return out
g = os.path.join(D, "GENERAL")
tr = parse_follow(os.path.join(g, "ingamecamera.txt"))
# ajouts du proto (pas dans le jeu d'origine) : memes filtres que "Behind 1" mais vue plus large, pour les petits ecrans
b1 = next(c for c in tr if c["name"] == "Behind 1")
for nm, off, fov in (("Behind 4", [0.0, -1.2, -4.5], 82), ("Behind 5", [0.0, -2.0, -7.0], 95)):
    tr.insert(next(i for i, c in enumerate(tr) if c["name"] == "Behind 3") + 1 + (nm == "Behind 5"), dict(b1, name=nm, offset=off, fov=fov, camera_default=0))
pi = parse_follow(os.path.join(g, "ingamecamera_halfpipe.txt"))
p1 = next(c for c in pi if c["name"] == "Behind 1")
for nm, off, fov in (("Behind 4", [0.0, -1.0, -5.5], 82), ("Behind 5", [0.0, -1.6, -8.0], 95)):
    pi.insert(next(i for i, c in enumerate(pi) if c["name"] == "Behind 3") + 1 + (nm == "Behind 5"), dict(p1, name=nm, offset=off, fov=fov, camera_default=0))
open(os.path.join(ROOT, "lib", "cameras.js"), "w").write("/* cameras de suivi d'origine (GENERAL/ingamecamera*.txt) + observer_config */\n(window.SB=window.SB||{levels:{}}).CAMS=" + json.dumps({"track": tr, "pipe": pi, "observer": {"velocity_filter": 0.1, "camera_fade_time": 0.3}}, separators=(",", ":")) + ";\n")
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "build_levels.py")).read()
tab = re.findall(r'\(\s*"(\w+)",\s*"[^"]*",\s*"([^"]+)"', src)
n = 0
for lid, rel in tab:
    f = os.path.join(D, "Levels", rel, "Object_Data.txt"); jp = os.path.join(ROOT, "levels", lid, "level.json")
    if not (os.path.exists(f) and os.path.exists(jp)): continue
    cams = []
    for b in re.findall(r"\nCamera\s*\{(.*?)\n\};", open(f, errors="ignore").read(), re.S):
        def V(k, d="0,0,0"):
            m = re.search(k + r"\s*=\s*\{([^}]*)\}", b); return vec(m.group(1)) if m else vec(d)
        mt = re.search(r"camera_type\s*=\s*(-?\d+)", b); t = int(mt.group(1)) if mt else 1; loc = V("loc"); off = V("offset")
        cams.append([t, round(loc[0] + off[0], 2), round(loc[1] + off[1], 2), round(loc[2] + off[2], 2), V("view_distance")[0], V("camera_target"), V("view_roll")])
    L = json.load(open(jp)); L["cams"] = cams; json.dump(L, open(jp, "w"), separators=(",", ":")); n += 1; print(lid, len(cams))
print(n, "niveaux")
