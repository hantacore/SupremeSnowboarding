#!/usr/bin/env python3
"""Convertit les niveaux de Supreme Snowboarding (Data_cleared/Levels) en fichiers levels/<id>.js
chargeables par la page index.html (aucun serveur necessaire).
Usage : python3 build_levels.py <dossier Data_cleared/Levels> <dossier de sortie>"""
import re, struct, array, json, math, os, sys, base64, collections

ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/work/data/Data_cleared/Levels"
OUT  = sys.argv[2] if len(sys.argv) > 2 else "/home/claude/proto2/levels"
os.makedirs(OUT, exist_ok=True)

# id, nom, dossier du niveau, heightmap, taille du pixel (m)
LEVELS = [
 ("alpine_easy",   "Alpine - Facile",     "Alpine/Tracks/Easy",   "Alpine/Tracks/Easy/alpine_easy.bin", 4),
 ("alpine_medium", "Alpine - Moyen",      "Alpine/Tracks/MEDIUM", "Alpine/Tracks/Easy/alpine_easy.bin", 4),
 ("alpine_hard",   "Alpine - Difficile",  "Alpine/Tracks/HARD",   "Alpine/Tracks/Easy/alpine_easy.bin", 4),
 ("village_easy",  "Village - Facile",    "Village/Tracks/Easy",  "Village/Tracks/Easy/village_easy.bin", 4),
 ("village_medium","Village - Moyen",     "Village/Tracks/Medium","Village/Tracks/Medium/village_medium.bin", 4),
 ("village_hard",  "Village - Difficile", "Village/Tracks/Hard",  "Village/Tracks/Hard/village_hard.bin", 4),
 ("forest_easy",   "Forest - Facile",     "Forest/TRACKS/Easy",   "Forest/TRACKS/Easy/forest_easy.bin", 4),
 ("forest_medium", "Forest - Moyen",      "Forest/TRACKS/Medium", "Forest/TRACKS/Medium/forest_medium.bin", 4),
 ("forest_hard",   "Forest - Difficile",  "Forest/TRACKS/Hard",   "Forest/TRACKS/Hard/forest_hard.bin", 4),
 ("practice",      "Entrainement",        "PRACTICE/Tracks/Easy", "PRACTICE/Tracks/Easy/practice_easy.bin", 2),
]
# pistes de Data_more_tracks.zip (a lancer avec : MORE=1 python3 build_levels.py <dossier Levels de Data_more_tracks>)
MORE = [
 ("alpine_ramp",   "Alpine - Tremplin",   "Alpine/RAMP/Easy",     "Alpine/RAMP/alpine_kicker.bin", 2),
 ("alpine_pipe",   "Alpine - Half-pipe",  "Alpine/HALFPIPE/Easy", "Alpine/HALFPIPE/halfpipe.bin", 1),
 ("village_ramp",  "Village - Tremplin",  "Village/RAMP/Easy",    "Village/RAMP/profile.bin", 2),
 ("village_pipe",  "Village - Half-pipe", "Village/HALFPIPE/Easy","Village/HALFPIPE/halfpipe.bin", 0.5),
 ("forest_ramp",   "Forest - Tremplin",   "Forest/RAMP/Easy",     "Forest/RAMP/profile.bin", 2),
 ("special_easy", "Special - Descente",  "SPECIAL/TRACKS/Easy",  "SPECIAL/TRACKS/Easy/special_easy.bin", 4),
 ("forest_pipe",   "Forest - Half-pipe",  "Forest/HALFPIPE/Easy", "Forest/HALFPIPE/halfpipe.bin", 0.5),
]
SKIP = {"Light_Flare","Camera","Player_Start_Location","Fence","Check_Point_1","Check_Point_2","Check_Point_3","Start_Point","Finish_Point","Fixplane_Point"}

def ci(base, name):
    """chemin insensible a la casse"""
    if os.path.exists(os.path.join(base, name)): return os.path.join(base, name)
    if os.path.isdir(base):
        for f in os.listdir(base):
            if f.lower() == name.lower(): return os.path.join(base, f)
    return None

def read_blocks(path):
    t = open(path, errors="ignore").read()
    return re.findall(r"^(\w+) \{(.*?)^\};", t, re.M | re.S)

def build(lid, name, d, hm, cell):
    D = os.path.join(ROOT, d)
    raw = open(os.path.join(ROOT, hm), "rb").read()
    w, h = struct.unpack_from("<ii", raw, 0)
    assert 8 + 4*w*h == len(raw), "format heightmap inattendu"
    a = array.array("f"); a.frombytes(raw[8:8+4*w*h])
    up = [-v for v in a]                       # le haut du jeu est -y
    hmin, hmax = min(up), max(up)
    q = array.array("H", [int(round((v-hmin)/(hmax-hmin)*65535)) for v in up])
    terrain = base64.b64encode(q.tobytes()).decode()

    objs, fences, cps, starts = [], [], collections.defaultdict(list), []
    start = finishes = None; finishes = []
    for n, b in read_blocks(os.path.join(D, "Object_Data.txt")):
        if n == "Fence":
            pts = re.findall(r"\{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b.split("control_points")[1])
            fences.append({"h": float(re.search(r"height\t= ([-\d.e]+)", b).group(1)),
                           "safe": int(re.search(r"safety_spline\t= (\d)", b).group(1)),
                           "p": [[round(float(x),1), round(float(z),1)] for x,y,z in pts]})
            continue
        m = re.search(r"loc\t= \{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b)
        if not m: continue
        x, y, z = map(float, m.groups())
        if n == "Start_Point": start = [x, z]
        elif n == "Finish_Point": finishes.append([x, z])
        elif n.startswith("Check_Point"): cps[n].append([x, z])
        elif n == "Player_Start_Location": starts.append([x, z])
        if n in SKIP: continue
        sm = re.search(r"uniform_scale\t= ([-\d.e]+)", b); s = float(sm.group(1)) if sm else 1
        qm = re.search(r"quat\t= \{([-\d.e]+),\{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b)
        ry = 2*math.atan2(float(qm.group(3)), float(qm.group(1))) if qm else 0
        if n.startswith("Banner_"):
            ti = re.search(r"animated_mesh_texture_id\s*=\s*(\d+)", b); n = "%s#%d" % (n, int(ti.group(1)) if ti else 0)
        om = re.search(r"offset\t= \{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b)
        dy = -float(om.group(2)) if om else 0          # offset y du jeu (y vers le bas) -> metres vers le haut
        objs.append([n, round(x,1), round(-y,1), round(z,1), round(s,2), round(ry,2)] + ([round(dy,2)] if abs(dy) > 0.01 else []))

    # trajectoires IA (record = int flag, x, z, 0 ; echantillonne a ~2 Hz)
    rivals = []
    adir = ci(D, "AI_Paths") or ci(D, "AI_PATHS")
    summ = {}
    if adir and os.path.exists(os.path.join(adir, "Summary.lst")):
        for l in open(os.path.join(adir, "Summary.lst")).read().strip().splitlines():
            p = l.split()
            if len(p) >= 2: summ[int(p[0])] = float(p[1])
    paths = []
    if adir:
        for f in sorted(os.listdir(adir)):
            mm = re.match(r"AI_Path_(\d+)\.dat$", f)
            if not mm: continue
            i = int(mm.group(1)); dd = open(os.path.join(adir, f), "rb").read()
            if len(dd) < 64: continue
            pts = [struct.unpack_from("<ifff", dd, o) for o in range(0, len(dd) - 15, 16)]
            T = summ.get(i, 0.5*(len(pts)-1))
            paths.append((T, i, pts))
    paths.sort()
    # piste de reference = la plus rapide ; rivaux = jusqu'a 8 temps repartis
    if paths:
        ref = [[round(p[1],1), round(p[2],1)] for p in paths[0][2]]
        pick = [paths[round(k*(len(paths)-1)/7)] for k in range(min(8, len(paths)))] if len(paths) > 8 else paths
        seen = set()
        for T, i, pts in pick:
            if i in seen: continue
            seen.add(i)
            rivals.append({"t": round(T,2), "p": [round(c,1) for p in pts for c in (p[1], p[2])]})
        aitimes = [round(p[0],1) for p in paths]
    else:
        # pas de trajectoire : ligne droite depart -> arrivee
        ref = None; aitimes = []
    # point de depart / arrivee
    if start is None: start = starts[0] if starts else [w*cell/2, 100]
    sp = min(starts, key=lambda s:(s[0]-start[0])**2+(s[1]-start[1])**2) if starts else start
    if ref is None:
        fin = min(finishes, key=lambda f:(f[0]-start[0])**2+(f[1]-start[1])**2) if finishes else [start[0], start[1]+1000]
        fin = max(finishes, key=lambda f:(f[0]-start[0])**2+(f[1]-start[1])**2) if finishes else fin
        n = int(math.hypot(fin[0]-sp[0], fin[1]-sp[1])/12)
        ref = [[round(sp[0]+(fin[0]-sp[0])*k/n,1), round(sp[1]+(fin[1]-sp[1])*k/n,1)] for k in range(n+1)]
    checkpoints = [[round(sum(c[0] for c in v)/len(v),1), round(sum(c[1] for c in v)/len(v),1)] for k, v in sorted(cps.items())]

    # eclairages
    light = {}
    for mood, dn in [("day","day"),("sunset","sunset"),("night","night"),("cloudy","cloudy")]:
        p = ci(D, dn); p = ci(p, "Level_Data.txt") if p else None
        if not p: continue
        txt = open(p, errors="ignore").read()
        g = lambda k: [float(v) for v in re.search(k+r"\t= \{([^}]*)\}", txt).group(1).split(",")]
        dx, dy, dz = g("sun_direction")
        light[mood] = {"amb": g("ambient_color"), "ambI": float(re.search(r"ambient_intensity\t= ([\d.]+)", txt).group(1)),
                       "sun": g("sun_color"), "sunI": float(re.search(r"sun_intensity\t= ([\d.]+)", txt).group(1)),
                       "dir": [dx, -dy, dz]}
    L = {"id": lid, "name": name, "meta": {"w": w, "h": h, "cell": cell, "hmin": hmin, "hmax": hmax},
         "terrain": terrain, "objects": objs, "fences": fences, "checkpoints": checkpoints,
         "start": [round(sp[0],1), round(sp[1],1)], "path": ref, "rivals": rivals, "aiTimes": aitimes, "light": light}
    js = "(window.SB=window.SB||{levels:{}}).levels[%s]=%s;\n" % (json.dumps(lid), json.dumps(L, separators=(",",":")))
    open(os.path.join(OUT, lid + ".js"), "w").write(js)
    cnt = collections.Counter(o[0] for o in objs)
    print(f"{lid:15s} {w}x{h} cell={cell} objets={len(objs)} clotures={len(fences)} cps={len(checkpoints)} rivaux={len(rivals)} piste={len(ref)}pts moods={list(light)} {os.path.getsize(os.path.join(OUT,lid+'.js'))//1024} Ko")

for lv in (MORE if os.environ.get('MORE') else LEVELS): build(*lv)
