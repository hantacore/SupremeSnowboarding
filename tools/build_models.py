#!/usr/bin/env python3
"""Convertit les modeles .hx de Supreme Snowboarding en JS pour le proto web.

usage : python3 build_models.py <Data_cleared> <dossier_sortie>
Produit models/props.js (objets de decor) et models/chars.js (personnages + planches).
Format .hx : voir claude/analyse_hx.md (table de blobs (offset,taille) puis, pour chaque mesh :
indices int32 (3/face), sommets float32 xyz, matrice 4x4, 3 blobs int32/face (materiau, ?, ?), UV 2 float/coin, ...).
Les unites sont des cm, axe vertical = Z (3ds max). Sortie : metres, Y vertical (x, z, y), triangles retournes.
"""
import os, re, sys, json, struct, base64, math, random, glob, zlib
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from hxlib import blobs, meshes, load_skn   # noqa

ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/work/data/Data_cleared"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/home/claude/proto3/models"
os.makedirs(OUT, exist_ok=True)
TEXROOTS = sys.argv[3:]          # dossiers des zips de textures (Data_Textures/...), facultatif

def ci(path):
    """chemin insensible a la casse, relatif a ROOT"""
    cur = ROOT
    for part in path.replace("\\", "/").split("/"):
        if part in ("", "."): continue
        if part.lower() == "data" and cur == ROOT: continue
        try: ents = os.listdir(cur)
        except OSError: return None
        h = [e for e in ents if e.lower() == part.lower()]
        if not h: return None
        cur = os.path.join(cur, h[0])
    return cur

def b64(a): return base64.b64encode(a.tobytes()).decode()

# ---------------------------------------------------------------- textures des objets (Levels/<monde>/OBJECTS/<dir>/<res>/<fmt>/<fichier>)
from PIL import Image
import io
TEXIDX = {}
RANK = {("hires", "24bit"): 0, ("medres", "24bit"): 1, ("hires", "256"): 2, ("medres", "256"): 3}
for root in TEXROOTS:
    for dp, dn, fn in os.walk(root):
        parts = dp.replace("\\", "/").split("/")
        if parts[-1].lower() not in ("24bit", "256", "compressed") and "/objects/" in dp.lower().replace("\\", "/") + "/":   # dossier plat (Objects/<nom>/fichier)
            for f in fn:
                if f.lower().endswith((".tga", ".jpg", ".png")):
                    k = (parts[-1].lower(), os.path.splitext(f)[0].lower())
                    if k not in TEXIDX: TEXIDX[k] = (7, os.path.join(dp, f))
        if len(parts) < 3 or parts[-1].lower() not in ("24bit", "256") or parts[-2].lower() not in ("hires", "medres", "lores"): continue
        rk = RANK.get((parts[-2].lower(), parts[-1].lower()), 9); d = parts[-3].lower()
        for f in fn:
            if not f.lower().endswith((".tga", ".jpg", ".png")): continue
            k = (d, os.path.splitext(f)[0].lower())
            if k not in TEXIDX or rk < TEXIDX[k][0]: TEXIDX[k] = (rk, os.path.join(dp, f))
PTEX = {}
def tex_uri(path, key, size=256):
    if key in PTEX: return key
    im = Image.open(path)
    alpha = im.mode in ("RGBA", "LA") or "transparency" in im.info
    im = im.convert("RGBA" if alpha else "RGB")
    if alpha and (np.array(im)[..., 3] >= 250).all(): im = im.convert("RGB"); alpha = False
    if max(im.size) > size: im = im.resize((max(1, im.size[0] * size // max(im.size)), max(1, im.size[1] * size // max(im.size))), Image.LANCZOS)
    b = io.BytesIO()
    if alpha: im.save(b, "PNG", optimize=True); PTEX[key] = "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()
    else: im.save(b, "JPEG", quality=82); PTEX[key] = "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
    return key
def mat_textures(mtl):
    """liste (par ordre de materiau) du chemin de texture declare dans matlist.txt"""
    out = []
    for blk in re.findall(r"material\s*\{(.*?)\}", mtl, re.S | re.I):
        m = re.search(r'texture\s*=\s*"([^"]+)"', blk); out.append(m.group(1) if m else None)
    return out
def find_tex(tp):
    if not tp: return None
    p = tp.replace("\\", "/").split("/"); d, stem = p[-2].lower(), os.path.splitext(p[-1])[0].lower()
    return TEXIDX.get((d, stem), (0, None))[1]

# ---------------------------------------------------------------- couleurs
KEY = [("redwall", 0xa8402f), ("red", 0xa8402f), ("roofsnow", 0xe9eff3), ("roof", 0x6e3b2c), ("katto", 0x6e3b2c),
       ("snow", 0xe9eff3), ("lumi", 0xe9eff3), ("lightwindow", 0x6f93b5), ("window", 0x6f93b5), ("ikkuna", 0x6f93b5),
       ("glass", 0x6f93b5), ("light", 0xe6d8a0), ("fence", 0x8a6a45), ("aita", 0x8a6a45), ("wood", 0x7a5a3a),
       ("puu", 0x7a5a3a), ("lauta", 0x7a5a3a), ("plank", 0x7a5a3a), ("bark", 0x6b4a32), ("log", 0x7a5a3a),
       ("rock", 0x8b8884), ("stone", 0x8b8884), ("kivi", 0x8b8884), ("kallio", 0x8b8884), ("cliff", 0x8b8884),
       ("metal", 0x80868b), ("steel", 0x80868b), ("rauta", 0x80868b), ("iron", 0x80868b), ("tree", 0x2f5d3a),
       ("fir", 0x2f5d3a), ("pine", 0x2f5d3a), ("leaf", 0x2f5d3a), ("road", 0x444444), ("asphalt", 0x444444),
       ("concrete", 0xb7b2a8), ("betoni", 0xb7b2a8), ("wall", 0xb7b2a8), ("brick", 0xa05a45), ("ice", 0xbfe3f2)]
CLASS_COL = {"Landcruiser": 0x2f4f3a, "Truck": 0xd8d8d8, "Truck_2": 0xc04030, "Van": 0x3a6ea5, "Snowcat": 0xd23b2e,
             "Snowcat_2": 0xe0a020, "Kontti": 0x5f7f8f, "Excavator": 0xe0b020, "Airplane": 0xdddddd, "Zeppelin": 0xcfd6dc,
             "Train": 0x7a2e2a, "Train_Car": 0x6a5a3a, "Train_Car_Log": 0x6a5a3a, "Barrel_Metal": 0xb03a2e,
             "Barrel_Wooden": 0x7a5a3a, "Helicopter": 0xcc3a2a, "Ambulance": 0xf0f0f0, "Skyscraper": 0x9aa7b3,
             "Slab": 0xb0b0b0, "Slab_2": 0xa0a0a0, "Bench": 0x6a4a2a, "Barn": 0x8b4a3a, "Hotel": 0xc9b79a,
             "Hotel_2": 0xb9a78a, "House_1": 0xc79a6b, "Maja": 0x8a5a3a, "Workshop": 0xa89070, "Sawmill": 0x8a6a4a,
             "Research_Station": 0xd8d8d8, "Avalanche_Barrier": 0xe0c040, "Fountain": 0xb7b2a8}
CROWD = [0xd23b2e, 0x2a64d8, 0xe0a020, 0x2faa4a, 0x8e5ee6, 0xf0f0f0, 0x222222, 0xff6fb5]

def mcol(name, cls):
    n = (name or "").lower()
    for k, c in KEY:
        if k in n: return c
    return CLASS_COL.get(cls, 0xb4aea4)

def parse_matnames(path):
    if not path or not os.path.exists(path): return []
    t = open(path, encoding="latin1").read()
    return re.findall(r'material_name\s*=\s*"([^"]+)"', t)

def parse_blocks(path):
    t = open(path, encoding="latin1").read()
    return t

# ---------------------------------------------------------------- classes d'objets utilisees
classes = {}
t = open(ci("GENERAL/Object_Classes.txt"), encoding="latin1").read()
for m in re.finditer(r"^(\w+)_Class\s*\{(.*?)^\};", t, re.M | re.S):
    tm = re.search(r'trimesh_file\s*=\s*"([^"]+)"', m.group(2))
    mm = re.search(r'material_file\s*=\s*"([^"]+)"', m.group(2))
    if tm: classes[m.group(1)] = (tm.group(1), mm.group(1) if mm else None)
for m in re.finditer(r"^(\w+)_Mesh\s*\{(.*?)^\};", t, re.M | re.S):         # blocs <Classe>_Mesh (trimesh_file separe de la classe)
    tm = re.search(r'trimesh_file\s*=\s*"([^"]+)"', m.group(2)); mm = re.search(r'material_file\s*=\s*"([^"]+)"', m.group(2))
    if tm and m.group(1) not in classes: classes[m.group(1)] = (tm.group(1), mm.group(1) if mm else None)
ANIM = {}                                                                       # bannieres : <Classe>_Animated_Mesh -> morph.txt
for m in re.finditer(r"^(\w+)_Animated_Mesh\s*\{(.*?)^\};", t, re.M | re.S):
    mm = re.search(r'morph_data_file\s*=\s*"([^"]+)"', m.group(2))
    if mm: ANIM[m.group(1)] = mm.group(1)
ATEX = {}                                                                       # animated_mesh_texture_id -> fichier
for m in re.finditer(r"Animated_Mesh_Texture\s*\{(.*?)^\};", t, re.M | re.S):
    fn = re.search(r'filename\s*=\s*"([^"]+)"', m.group(1)); ix = re.search(r"idx\s*=\s*(\d+)", m.group(1))
    if fn and ix: ATEX[int(ix.group(1))] = fn.group(1)

# classes absentes d'Object_Classes.txt (definies dans la DLL) : retrouvees par nom de dossier Levels/*/OBJECTS/<classe>/ (+ alias)
ALIAS = {"Valo_Tolppa_Big": ("vtolppa_big", "tricnf.txt", "matlist.txt"), "Valo_Tolppa": ("vtolppa_big", "tricnf_2.txt", "matlist_2.txt")}
def by_name(cls):
    d, tf, mf = ALIAS.get(cls, (cls.lower(), "tricnf.txt", "matlist.txt"))
    for w in glob.glob(ROOT + "/Levels/*/OBJECTS"):
        for e in os.listdir(w):
            if e.lower() == d:
                tp = os.path.join(w, e, tf)
                if os.path.exists(tp): return ("data/" + os.path.relpath(tp, ROOT).replace(os.sep, "/"), "data/" + os.path.relpath(os.path.join(w, e, mf), ROOT).replace(os.sep, "/"))
    return None
used = set()
for f in glob.glob(ROOT + "/Levels/**/Object_Data.txt", recursive=True):
    for m in re.finditer(r"^(\w+)\s*\n?\{(.*?)^\};", open(f, encoding="latin1").read(), re.M | re.S):
        if m.group(1) in ANIM:
            ti = re.search(r"animated_mesh_texture_id\s*=\s*(\d+)", m.group(2)); used.add("%s#%d" % (m.group(1), int(ti.group(1)) if ti else 0))
        else: used.add(m.group(1))
SKIPC = {"Light_Flare", "Camera", "Player_Start_Location", "Fence", "Fixplane_Point", "Start_Point", "Finish_Point", "Point"}

def tr_mesh(m, scale):
    """sommets monde (cm) -> metres, Y vertical, + indices retournes"""
    V = np.array(m["vt"]).reshape(-1, 3); M = np.array(m["M"]).reshape(4, 4)
    W = (M[:3, :3] @ V.T).T + M[:3, 3]
    P = np.stack([W[:, 0], W[:, 2], W[:, 1]], 1) * scale          # (x, z, y) : reflexion, cf. monde du proto
    idx = np.array(m["idx"]).reshape(-1, 3)[:, [0, 2, 1]]
    return P, idx

def pick_lod(ms, names, budget=260):
    cand = []
    for n in names:
        for x in ms:
            if x["name"] and x["name"].lower() == n.lower(): cand.append(x)
    if not cand: cand = ms[:1]
    for x in cand:
        if x["F"] <= budget: return x
    return min(cand, key=lambda x: x["F"])

props = {}
MT = {}   # translation de la matrice de noeud (m, repere hx) par classe
fails = []
for cls in sorted(used - SKIPC):
    base = cls.split("#")[0]
    if base in ANIM:                       # banniere : maillage par defaut du morph + texture sponsor (animated_mesh_texture_id)
        mp_ = ci(ANIM[base])
        if not mp_: continue
        mt_ = open(mp_, encoding="latin1").read()
        hp = ci(re.search(r'hx_name\s*=\s*"([^"]+)"', mt_).group(1))
        if not hp: fails.append((cls, "hx absent")); continue
        names = [re.search(r'default_mesh_name\s*=\s*"([^"]+)"', mt_).group(1)]
        sc = re.search(r"scale\s*=\s*\{([^,}]+)", mt_); scale = float(sc.group(1)) if sc else 0.01
        tid = int(cls.split("#")[1]); tf = ATEX.get(tid, ATEX.get(0))
        mtl = 'material_list { material { texture = "%s"; }; };' % tf; matf = None; s = ""
    else:
        if base not in classes:
            bn = by_name(base)
            if not bn: continue
            classes[base] = bn
        tri, matf = classes[base]
        tp = ci(tri)
        if not tp: continue
        s = open(tp, encoding="latin1").read()
        hm = re.search(r'hx_file\s*=\s*"([^"]+)"', s)
        if not hm: continue
        hp = ci(hm.group(1))
        if not hp: fails.append((cls, "hx absent")); continue
        names = re.findall(r'hx_mesh_name_lod\d\s*=\s*"([^"]+)"', s)
        sc = re.search(r"scale\s*=\s*\{([^,}]+)", s); scale = float(sc.group(1)) if sc else 0.01
        mtl = open(ci(matf), encoding="latin1").read() if matf and ci(matf) else ""
    mt = None
    transp = bool(re.search(r'material_type\s*=\s*"(transparent|alpha[^"]*|additive)"', s + mtl, re.I)) or "alpha_test" in (s + mtl)
    ms = meshes(hp)
    if not ms: fails.append((cls, "mesh illisible")); continue
    m = pick_lod(ms, names)
    P, idx = tr_mesh(m, scale)
    MT[cls] = [round(float(v), 4) for v in np.array(m['M']).reshape(4, 4)[:3, 3] * scale]
    matnames = parse_matnames(ci(matf) if matf else None)
    fa = np.array(m["fa"])
    zmin, zmax = P[:, 1].min(), P[:, 1].max(); H = max(zmax - zmin, 1e-3)
    rnd = random.Random(zlib.crc32(cls.encode()))
    cols = np.zeros((len(idx), 3), np.uint8)
    single = len(set(fa.tolist())) <= 1
    for f in range(len(idx)):
        c = mcol(matnames[fa[f]] if fa[f] < len(matnames) else None, cls)
        cz = (P[idx[f], 1].mean() - zmin) / H
        if cls.startswith("Tree"):
            c = 0x6b4a32 if cz < 0.16 else (0x2f5d3a if rnd.random() < .6 else 0x3a6d45)
            if cz > .78 and cls.startswith("Tree_Fir"): c = 0x3a6d45
        elif cls.startswith(("Rock", "Boulder", "Arch_Rock")) :
            k = 0.88 + 0.2 * rnd.random(); c = (int(0x8b * k) << 16) | (int(0x88 * k) << 8) | int(0x84 * k)
        elif cls.startswith("Audience"):
            jc = CROWD[zlib.crc32(cls.encode()) % len(CROWD)]
            c = 0xd9a87e if cz > 0.80 else (0x2b2b33 if cz < 0.48 else jc)
        elif cls == "Arch_Snow": c = 0xe9eff3
        cols[f] = [(c >> 16) & 255, (c >> 8) & 255, c & 255]
    # emprise au sol (collision) : sommets du bas du modele (<= 35 % de la hauteur ou 2.5 m)
    low = P[P[:, 1] <= zmin + min(0.35 * H, 2.5)]
    if len(low) < 3: low = P
    ext = np.array([low[:, 0].min(), low[:, 2].min(), low[:, 0].max(), low[:, 2].max()])
    cx, cz2 = (ext[0] + ext[2]) / 2, (ext[1] + ext[3]) / 2
    r = float(np.sqrt(((low[:, [0, 2]] - [cx, cz2]) ** 2).sum(1)).mean())
    # collision : emprise du modele a hauteur de rider (0.4 m .. 2 m au-dessus de la base), en cercles de 1.5 m
    cc = []
    NOCOL = ("Ramp", "Slab", "Bridge", "Platform", "Silta", "Kivisilta", "Bench", "Zeppelin", "Airplane", "Helicopter",
             "Varoitus", "Cave", "Barrel_Wooden", "Railroad", "Banner", "Slope_", "Arch_")
    if H >= 1.2 and not cls.startswith(NOCOL) and not cls.startswith("Tree_Fir_Cross"):
        if cls.startswith(("Tree", "Barrel")) and H < 20:
            low = P[P[:, 1] <= zmin + 0.12 * H] if (P[:, 1] <= zmin + 0.12 * H).sum() >= 3 else P
            cc = [[round(float((low[:, 0].min() + low[:, 0].max()) / 2), 2), round(float((low[:, 2].min() + low[:, 2].max()) / 2), 2),
                   round(float(max(0.3, 0.5 * max(np.ptp(low[:, 0]), np.ptp(low[:, 2])))), 2)]]
        else:
            cells = {}
            for f in range(len(idx)):
                T = P[idx[f]]; ya, yb = T[:, 1].min(), T[:, 1].max()
                if yb < zmin + 0.4 or ya > zmin + 2.0: continue
                e = max(np.linalg.norm(T[1] - T[0]), np.linalg.norm(T[2] - T[1]), np.linalg.norm(T[0] - T[2]))
                n = max(1, int(math.ceil(e / 0.7)))
                for i in range(n + 1):
                    for j in range(n + 1 - i):
                        u, v = i / n, j / n; pt = T[0] * (1 - u - v) + T[1] * u + T[2] * v
                        k = (int(math.floor(pt[0] / 0.8)), int(math.floor(pt[2] / 0.8))); c0 = cells.setdefault(k, [0, 0, 0]); c0[0] += pt[0]; c0[1] += pt[2]; c0[2] += 1
            cc = [[round(c0[0] / c0[2], 2), round(c0[1] / c0[2], 2), 0.55] for c0 in cells.values()]
            if len(cc) > 160:                      # trop de cercles : pas regulier
                cc = cc[::int(math.ceil(len(cc) / 160))]
    extra = {}
    mtex = mat_textures(mtl)
    tx = [find_tex(t) for t in mtex]
    if any(tx) and m.get("uv") is not None and len(m["uv"]) >= len(idx) * 6:
        uvr = np.array(m["uv"], np.float64)[:len(idx) * 6].reshape(-1, 3, 2)[:, [0, 2, 1]]
        us = int(min(2048, 32000 // max(1.0, float(np.abs(uvr).max()) + 1e-6)))
        fam = np.minimum(fa, len(tx) - 1) if len(tx) else fa
        order = np.argsort(fam, kind="stable"); idx, cols, uvr, fam = idx[order], cols[order], uvr[order], fam[order]
        groups, st = [], 0
        for k in range(1, len(fam) + 1):
            if k == len(fam) or fam[k] != fam[st]: groups.append([int(fam[st]), st, k - st]); st = k
        keys = [tex_uri(p, os.path.basename(os.path.dirname(os.path.dirname(os.path.dirname(p)))).lower() + "/" + os.path.splitext(os.path.basename(p))[0].lower()) if p else None for p in tx]
        extra = dict(uv=b64(np.round(uvr * us).astype(np.int16).ravel()), us=us, g=groups, tx=keys)
    q = np.round(P * 100).astype(np.int16)
    assert np.abs(P * 100).max() < 32000, cls
    props[cls] = dict(**extra, p=b64(q.ravel()), i=b64(idx.astype(np.uint16).ravel()), c=b64(cols.ravel()), n=len(idx), cc=cc,
                      b=[round(float(v), 2) for v in (*P.min(0), *P.max(0))], r=round(r, 2),
                      t=1 if transp else 0, ctr=[round(cx, 2), round(cz2, 2)], fp=[round(float(v), 2) for v in ext])
print("props:", len(props), "faces total", sum(p["n"] for p in props.values()), "echecs", fails)
js = "(window.SB=window.SB||{levels:{}}).models=" + json.dumps(props, separators=(",", ":")) + ";"
open(os.path.join(OUT, "props.js"), "w").write(js); print("props.js", len(js) // 1024, "Ko")
import json as _j; open(os.path.join(OUT, "mt.json"), "w").write(_j.dumps(MT)); print("mt.json", len(MT))
tjs = "(window.SB=window.SB||{levels:{}}).ptex=" + json.dumps(PTEX, separators=(",", ":")) + ";"
open(os.path.join(OUT, "ptex.js"), "w").write(tjs); print("ptex.js", len(PTEX), "textures", len(tjs) // 1024, "Ko ; props texturees :", sum(1 for p in props.values() if "tx" in p))

# ---------------------------------------------------------------- planches
def board_color(name):
    h = zlib.crc32(name.encode()) % 360
    import colorsys
    r, g, b = colorsys.hls_to_rgb(h / 360, 0.5, 0.75); return (int(r * 255) << 16) | (int(g * 255) << 8) | int(b * 255)

boards = {}
for d in sorted(glob.glob(ROOT + "/Boards/*")):
    for hp in glob.glob(d + "/*.[hH][xX]"):
        if "menu" in hp.lower(): continue
        ms = meshes(hp)
        if not ms: continue
        m = ms[0]; P, idx = tr_mesh(m, 0.01)
        nm = os.path.basename(hp)[:-3]
        c = board_color(nm)
        boards[os.path.basename(d).lower()] = dict(name=nm, p=b64(np.round(P * 100).astype(np.int16).ravel()),
                                                  i=b64(idx.astype(np.uint16).ravel()), col=c,
                                                  b=[round(float(v), 3) for v in (*P.min(0), *P.max(0))])
        # texture de la planche (zip Data_Textures_Boards) + UV par coin de face
        try:
            mt = open(os.path.join(d, "board_mat.txt"), errors="ignore").read()
            tn = os.path.basename(re.search(r'texture\s*=\s*"([^"]+)"', mt).group(1)).lower()
            tf = None
            for tr in TEXROOTS:
                for dp, dn, fn in os.walk(tr):
                    if os.path.basename(os.path.dirname(dp)).lower() in ("boards",) or os.path.basename(dp).lower().startswith("board"):
                        if os.path.basename(dp).lower() != os.path.basename(d).lower(): continue
                    else: continue
                    for f in fn:
                        if f.lower() == tn and (tf is None): tf = os.path.join(dp, f)
            if tf is None:   # recherche large dans medres/hires
                for tr in TEXROOTS:
                    for dp, dn, fn in os.walk(tr):
                        if os.path.basename(d).lower() in dp.lower().replace("\\", "/").split("/"):
                            for f in fn:
                                if f.lower() == tn and tf is None: tf = os.path.join(dp, f)
            if tf and m.get("uv") is not None and len(m["uv"]) >= len(idx) * 6:
                uvr = np.array(m["uv"], np.float64)[:len(idx) * 6].reshape(-1, 3, 2)[:, [0, 2, 1]]
                us = int(min(2048, 32000 // max(1.0, float(np.abs(uvr).max()) + 1e-6)))
                k = tex_uri(tf, "board/" + os.path.basename(d).lower(), 512)
                boards[os.path.basename(d).lower()].update(uv=b64(np.round(uvr * us).astype(np.int16).ravel()), us=us, tex=PTEX.pop(k))
                print("  planche", d.split("/")[-1], "texture", os.path.basename(tf), "uv ok")
            else: print("  planche", d.split("/")[-1], "SANS texture", tn, tf)
        except Exception as e: print("  planche", d, "erreur texture", e)
print("boards:", len(boards))

# ---------------------------------------------------------------- personnages (peau reconstruite sur un rig simplifie)

def fit(A, B):
    """ajustement rigide B ~ s*R*A + t (Procrustes)"""
    ca, cb = A.mean(0), B.mean(0); H = (A - ca).T @ (B - cb); U, S, Vt = np.linalg.svd(H); Rm = Vt.T @ U.T
    if np.linalg.det(Rm) < 0: Vt[-1] *= -1; Rm = Vt.T @ U.T
    s = S.sum() / ((A - ca) ** 2).sum(); t = cb - s * Rm @ ca
    return Rm, s, t, float(np.sqrt((((s * (Rm @ A.T).T + t) - B) ** 2).sum(1).mean()))

RIG = ["Bip01 Spine1", "Bip01 Head", "Bip01 L UpperArm", "Bip01 L Forearm", "Bip01 R UpperArm", "Bip01 R Forearm",
       "Bip01 L Thigh", "Bip01 L Calf", "Bip01 L Foot", "Bip01 R Thigh", "Bip01 R Calf", "Bip01 R Foot"]

def remap(name, prev):
    if name in RIG: return name
    n = name
    side = "L" if " L " in n else ("R" if " R " in n else None)
    if "Neck" in n: return "Bip01 Head"
    if "Dummy" in n: return prev
    if "Toe" in n and side: return "Bip01 %s Foot" % side
    if ("Hand" in n or "Finger" in n) and side: return "Bip01 %s Forearm" % side
    return "Bip01 Spine1"

def try_char(hxp, sknp, mname):
    ms = meshes(hxp)
    if not ms: return None
    cand = [x for x in ms if x["name"] and x["name"].lower() == mname.lower()]
    if not cand: return None
    m = cand[0]
    names, meshname, inf = load_skn(sknp)
    if max(i[5] for i in inf) >= m["V"] or max(i[0] for i in inf) >= len(names): return None
    V = np.array(m["vt"]).reshape(-1, 3); M = np.array(m["M"]).reshape(4, 4); Vw = (M[:3, :3] @ V.T).T + M[:3, 3]
    by = {}
    for b, x, y, z, w, v in inf: by.setdefault(b, []).append((x, y, z, w, v))
    joints = {}; worst = 0
    for nm in RIG:
        if nm not in names: continue
        bi = names.index(nm); lst = by.get(bi, [])
        for thr, need in ((0.99, 6), (0.9, 8), (0.75, 10)):
            l = [e for e in lst if e[3] > thr]
            if len(l) >= need: break
        else: continue
        A = np.array([e[:3] for e in l]); B = np.array([Vw[e[4]] for e in l]); Rm, s_, tt, res = fit(A, B)
        if res > 0.6: continue
        joints[nm] = tt; worst = max(worst, res)
    return dict(m=m, names=names, inf=inf, Vw=Vw, joints=joints, worst=worst, src=(hxp, sknp, mname))

chars = {}
for cdir in ["Mike", "Akiko", "Karl", "Keith", "Ulrika", "Vincent"]:
    cfg = ci("Characters/%s/plrmshcnf.txt" % cdir)
    t = open(cfg, encoding="latin1").read()
    cands = []
    hxp = ci(re.search(r'mesh_file\s*=\s*"([^"]+)"', t).group(1)); sknp = ci(re.search(r'skin_file\s*=\s*"([^"]+)"', t).group(1))
    cands.append((hxp, sknp, re.search(r'skin_mesh_name_lod0\s*=\s*"([^"]+)"', t).group(1)))
    for sk in glob.glob(ci("Characters/" + cdir) + "/*.skn"):
        hx = sk[:-4] + ".hx"
        hx = hx if os.path.exists(hx) else (sk[:-4] + ".HX" if os.path.exists(sk[:-4] + ".HX") else None)
        if hx:
            sn = load_skn(sk)[1]; cands.append((hx, sk, sn))
    best = None
    for hxp, sknp, mn in cands:
        try: r = try_char(hxp, sknp, mn)
        except Exception as e: r = None
        if r and (best is None or len(r["joints"]) > len(best["joints"])): best = r
    if not best or len(best["joints"]) < 8: print("!! rig insuffisant", cdir, best and len(best["joints"])); continue
    m, names, inf, Vw, joints = best["m"], best["names"], best["inf"], best["Vw"], best["joints"]
    print(cdir, "source", os.path.basename(best["src"][0]), os.path.basename(best["src"][1]), "os", len(joints), "resid max %.3f" % best["worst"])
    prev = "Bip01 Spine1"; mp = {}
    for i, nm in enumerate(names):
        r = remap(nm, prev)
        # un os manquant est remplace par son parent le plus proche dans le rig
        fb = {"Bip01 L UpperArm": "Bip01 Spine1", "Bip01 R UpperArm": "Bip01 Spine1", "Bip01 L Forearm": "Bip01 L UpperArm",
              "Bip01 R Forearm": "Bip01 R UpperArm", "Bip01 L Calf": "Bip01 L Thigh", "Bip01 R Calf": "Bip01 R Thigh",
              "Bip01 L Foot": "Bip01 L Calf", "Bip01 R Foot": "Bip01 R Calf", "Bip01 Head": "Bip01 Spine1"}
        while r not in joints and r in fb: r = fb[r]
        mp[i] = r if r in joints else "Bip01 Spine1"; prev = mp[i]
    infl = {}
    for b, x, y, z, w, v in inf:
        infl.setdefault(v, {}); k = RIG.index(mp[b]); infl[v][k] = infl[v].get(k, 0) + w
    bi = np.zeros((m["V"], 3), np.uint8); bw = np.zeros((m["V"], 3), np.float32)
    for v in range(m["V"]):
        it = sorted(infl.get(v, {0: 1}).items(), key=lambda a: -a[1])[:3]; sw = sum(w for _, w in it) or 1
        for j, (k, w) in enumerate(it): bi[v, j] = k; bw[v, j] = w / sw
    P, idx = tr_mesh(m, 0.01)
    J = {nm: [round(float(joints[nm][0]) * .01, 4), round(float(joints[nm][2]) * .01, 4), round(float(joints[nm][1]) * .01, 4)] for nm in joints}
    uvr = np.array(m["uv"]).reshape(-1, 3, 2)[:, [0, 2, 1]]          # meme permutation que les indices (triangles retournes)
    uvq = np.clip(np.round(uvr * 4096), -32767, 32767).astype(np.int16)
    fa = np.array(m["fa"]); F = np.array(m["idx"]).reshape(-1, 3); stats = {}
    for k in sorted(set(fa.tolist())):
        Pk = Vw[F[fa == k]].reshape(-1, 3); stats[k] = (Pk[:, 2].mean(), np.abs(Pk[:, 0]).max(), int((fa == k).sum()))
    roles = {}; left = set(stats)
    head = max(left, key=lambda k: stats[k][0]); roles[head] = "peau"; left.discard(head)
    boots = min(left, key=lambda k: stats[k][0]); roles[boots] = "bottes"; left.discard(boots)
    hi = [k for k in left if stats[k][0] > 100]
    if hi: jac = max(hi, key=lambda k: stats[k][2]); roles[jac] = "veste"; left.discard(jac)
    if left: pan = max(left, key=lambda k: stats[k][2]); roles[pan] = "pantalon"; left.discard(pan)
    for k in left: roles[k] = "gants"
    chars[cdir.lower()] = dict(name=cdir, p=b64(np.round(P * 100).astype(np.int16).ravel()), i=b64(idx.astype(np.uint16).ravel()),
                               bi=b64(bi.ravel()), bw=b64((bw * 255).round().astype(np.uint8).ravel()),
                               fm=b64(fa.astype(np.uint8)), uv=b64(uvq.ravel()), roles={str(k): v for k, v in roles.items()}, joints=J, rig=RIG,
                               nv=int(m["V"]), nf=int(m["F"]))
    # skinning complet (squelette 3ds Max Biped) : jusqu'a 4 influences par sommet, offsets locaux a l'os (cm x64)
    byv = {}
    for b, x, y, z, w, v in inf: byv.setdefault(v, []).append((b, x, y, z, w))
    cnt = np.zeros(m["V"], np.uint8); fb_, fo_, fw_ = [], [], []
    for v in range(m["V"]):
        it = sorted(byv.get(v, []), key=lambda a: -a[4])[:4]; sw = sum(a[4] for a in it) or 1
        cnt[v] = len(it)
        for b, x, y, z, w in it:
            fb_.append(b); fo_ += [x, y, z]; fw_.append(w / sw)
    chars[cdir.lower()]["skin"] = dict(bn=[n.strip() for n in names], n=b64(cnt), b=b64(np.array(fb_, np.uint8)),
        o=b64(np.clip(np.round(np.array(fo_) * 64), -32767, 32767).astype(np.int16)), w=b64(np.round(np.array(fw_) * 255).astype(np.uint8)))
    print("   roles", roles)

js = "(window.SB=window.SB||{levels:{}}).chars=" + json.dumps(chars, separators=(",", ":")) + ";(window.SB.boards=" + json.dumps(boards, separators=(",", ":")) + ");"
open(os.path.join(OUT, "chars.js"), "w").write(js); print("chars.js", len(js) // 1024, "Ko")
