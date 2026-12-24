#!/usr/bin/env python3
"""v156 : reconstruit les donnees tirees d'Object_Data.txt des niveaux vanilla (9 pistes Alpine/Village/Forest x Easy/Medium/Hard) a partir du jeu NON modifie
("LevelsUnmodded.zip") : les fichiers texte de la base utilisee jusque-la (Data_cleared) avaient ete retouches (cameras et clotures ajoutees, quelques objets
Light_Flare / Valo_Tolppa_Big / Slope_Arrow / Varoitus_Aita / Tree_Old, bannieres, temps IA, brouillard 333-666 au lieu de 700-1400).
Champs refaits : objects (les entrees d'origine sont reprises telles quelles quand elles existent, pour garder inclinaisons et quaternions), fences (invisibles puis visibles),
cams, lights, rivals/aiTimes si les trajectoires IA different. Terrain, cartes de sol, textures : binaires identiques dans les deux archives, donc inchanges.
Usage : python3 tools/rebuild_unmodded.py <racine Levels (dossier contenant Alpine/Forest/Village)> [--check]   (--check : n'ecrit rien, mesure l'ecart avec level.json)"""
import re, os, sys, json, math, struct, collections
SRCROOT = sys.argv[1]; CHECK = "--check" in sys.argv; sys.argv = sys.argv[:1]
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, "..", "web")
exec(open(os.path.join(HERE, "build_levels.py")).read().split("def build(")[0]); ROOT = SRCROOT
def find(base, rel):
    p = base
    for part in rel.split("/"):
        c = ci(p, part)
        if not c: return None
        p = c
    return p
vec = lambda s: [float(x) for x in s.split(",")]
def objs_from(f, XM):
    out = []
    for n, b in read_blocks(f):
        if n == "Fence": continue
        m = re.search(r"loc\t= \{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b)
        if not m or n in SKIP: continue
        x, y, z = map(float, m.groups()); sm = re.search(r"uniform_scale\t= ([-\d.e]+)", b); s = float(sm.group(1)) if sm else 1
        qm = re.search(r"quat\t= \{([-\d.e]+),\{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b); ry = 2*math.atan2(float(qm.group(3)), float(qm.group(1))) if qm else 0
        if n.startswith("Banner_"):
            ti = re.search(r"animated_mesh_texture_id\s*=\s*(\d+)", b); n = "%s#%d" % (n, int(ti.group(1)) if ti else 0)
        om = re.search(r"offset\t= \{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b); dy = -float(om.group(2)) if om else 0
        out.append([n, round(XM-x, 1), round(-y, 1), round(z, 1), round(s, 2), round(-ry, 2)] + ([round(dy, 2)] if abs(dy) > 0.01 else []))
    return out
def fences_from(f, XM):
    t = open(f, errors="ignore").read().replace("\r", ""); inv = []; vis = []
    for b in re.findall(r"^Fence \{(.*?)^\};", t, re.M | re.S):
        num = lambda k, dd=0.0: float(re.search(k + r"\t= ([-\d.e]+)", b).group(1)) if re.search(k + r"\t= ([-\d.e]+)", b) else dd
        pts = re.findall(r"\{([-\d.e]+),([-\d.e]+),([-\d.e]+)\}", b.split("control_points")[1])
        if int(num("safety_spline")) != 0:
            inv.append({"h": float(re.search(r"height\t= ([-\d.e]+)", b).group(1)), "safe": int(num("safety_spline")), "p": [[round(XM-round(float(x), 1), 1), round(float(z), 1)] for x, y, z in pts]})
        else:
            idx = [int(v) for v in re.search(r'trimesh_idx_list\t= "([^"]*)"', b).group(1).split(",") if v.strip()]
            vis.append({"h": num("height", 1), "w": num("width", 4), "d": num("depth", 1), "safe": 0, "i": idx, "p": [[round(XM-float(x), 2), round(float(z), 2)] for x, y, z in pts]})
    return inv + vis
def cams_from(f, XM):
    cams = []
    for b in re.findall(r"\nCamera\s*\{(.*?)\n\};", open(f, errors="ignore").read().replace("\r", ""), re.S):
        def V(k, d="0,0,0"):
            m = re.search(k + r"\s*=\s*\{([^}]*)\}", b); return vec(m.group(1)) if m else vec(d)
        mt = re.search(r"camera_type\s*=\s*(-?\d+)", b); t = int(mt.group(1)) if mt else 1; loc = V("loc"); off = V("offset"); tg = V("camera_target"); rl = V("view_roll")
        cams.append([t, round(XM-round(loc[0]+off[0], 2), 2), round(loc[1]+off[1], 2), round(loc[2]+off[2], 2), V("view_distance")[0], [(-tg[0] if tg[0] else 0.0), tg[1], tg[2]], [(-rl[0] if rl[0] else 0.0), rl[1], rl[2]]])
    return cams
LT = {"Light_Flare": 0, "Light_Stand": 1, "Lamp": 2, "Streetlight_3": 3, "Valo_Tolppa": 4, "Valo_Tolppa_Big": 5, "Tolppa": 6}
def lights_from(f, XM):
    out = []
    for m in re.finditer(r"^(\w+)\s*\n?\{(.*?)^\};", open(f, errors="latin1").read().replace("\r", ""), re.M | re.S):
        if m.group(1) not in LT: continue
        loc = re.search(r"loc\s*=\s*\{([^}]*)\}", m.group(2)); sc = re.search(r"uniform_scale\s*=\s*([-\d.e]+)", m.group(2)); x, y, z = [float(v) for v in loc.group(1).split(",")]
        out.append([LT[m.group(1)], round(XM-round(x, 1), 1), round(z, 1), round(float(sc.group(1)) if sc else 1, 2)])
    return out
def rivals_from(D, XM):
    adir = ci(D, "AI_Paths") or ci(D, "AI_PATHS"); summ = {}
    if not adir: return None
    if os.path.exists(os.path.join(adir, "Summary.lst")):
        for l in open(os.path.join(adir, "Summary.lst")).read().strip().splitlines():
            p = l.split()
            if len(p) >= 2: summ[int(p[0])] = float(p[1])
    paths = []
    for fn in sorted(os.listdir(adir)):
        mm = re.match(r"AI_Path_(\d+)\.dat$", fn, re.I)
        if not mm: continue
        i = int(mm.group(1)); dd = open(os.path.join(adir, fn), "rb").read()
        if len(dd) < 64: continue
        pts = [struct.unpack_from("<ifff", dd, o) for o in range(0, len(dd)-15, 16)]; paths.append((summ.get(i, 0.5*(len(pts)-1)), i, pts))
    paths.sort(); riv = []; seen = set()
    pick = [paths[round(k*(len(paths)-1)/7)] for k in range(min(8, len(paths)))] if len(paths) > 8 else paths
    for T, i, pts in pick:
        if i in seen: continue
        seen.add(i); riv.append({"t": round(T, 2), "p": [round(c, 1) for p in pts for c in (round(XM-p[1], 1), p[2])]})
    return riv, [round(p[0], 1) for p in paths], paths[0][1]
def same(a, b, tol=0.11):
    return a[0] == b[0] and abs(a[1]-b[1]) < tol and abs(a[3]-b[3]) < tol
tot = collections.Counter()
for lid, nm, d, hm, cell in LEVELS[:9]:
    fn = os.path.join(WEB, "levels", lid, "level.json"); J = json.load(open(fn)); XM = (J["meta"]["w"]-1)*cell
    D = find(ROOT, d); of = find(D, "Object_Data.txt")
    new = objs_from(of, XM); cur = J["objects"]; pool = collections.defaultdict(list)
    for t in cur: pool[t[0]].append(t)
    used = set(); res = []; added = 0
    for t in new:
        hit = None
        for c in pool[t[0]]:
            if id(c) not in used and same(c, t) and abs(c[4]-t[4]) < 0.011:
                hit = c; break
        if hit is None: res.append(t); added += 1
        else: used.add(id(hit)); res.append(hit)
    removed = len(cur)-len(used)
    if CHECK:
        for c in cur:
            if id(c) not in used: print("    - courant sans equivalent :", c)
        for t in res:
            if not any(t is c for c in cur): print("    + d'origine :", t)
    fences = fences_from(of, XM); cams = cams_from(of, XM); lights = lights_from(of, XM)
    dF = len(fences)-len(J["fences"]); dC = len(cams)-len(J["cams"]); dL = len(lights)-len(J.get("lights", []))
    rv = rivals_from(D, XM); rchg = rv is not None and (rv[0] != J["rivals"] or rv[1] != J["aiTimes"])
    print("%-14s objets +%d -%d | clotures %+d (%s) | cams %+d (%s) | lumieres %+d | rivaux %s" % (lid, added, removed, dF, "=" if fences == J["fences"] else "diff", dC, "=" if cams == J["cams"] else "diff", dL, "changes" if rchg else "="))
    tot.update(added=added, removed=removed)
    if not CHECK:
        J["objects"] = res; J["fences"] = fences; J["cams"] = cams; J["lights"] = lights
        if rchg: J["rivals"], J["aiTimes"] = rv[0], rv[1]
        json.dump(J, open(fn, "w"), separators=(",", ":"))
print(dict(tot))
