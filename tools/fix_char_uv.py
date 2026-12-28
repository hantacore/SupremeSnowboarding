#!/usr/bin/env python3
"""Corrige le mapping des textures de Mike, Keith et Vincent (v205).
Probleme : leur geometrie/rig vient du maillage complet (mike.hx...) dont les UV visent des textures d'une ancienne version (m_bind, m_gloves...),
alors que le jeu utilise le maillage <perso>_lod.hx dont les UV/materiaux visent m_jacket1 (qui contient aussi les bottes) + ka_body (gants et bottes de Karl).
=> sur Mike, un bras portait la texture de bottes.
Methode : on garde la geometrie et le skinning de chars.js, et on reprend UV + identifiant de materiau du maillage lod0 du jeu
(plrmshcnf.txt -> mesh_file) en projetant chaque coin de face sur la face la plus proche. Roles de texture d'apres la table mtl du .hx :
face -> peau, jacket -> veste, pants -> pantalon, body/gloves -> bottes (atlas "corps" : gants + bottes). Le role "gants" disparait.
usage : python3 tools/fix_char_uv.py <Data_cleared> <Data_Textures/Characters>   (puis python3 tools/build_bump.py)"""
import sys, os, re, json, base64, struct, io, hashlib
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import hxlib
from _sknblocks import blocks as skn_blocks
ROOT, TEXR = sys.argv[1], sys.argv[2]
W = os.path.join(HERE, "..", "web")
def tr_mesh(m, scale):
    V = np.array(m["vt"]).reshape(-1, 3); M = np.array(m["M"]).reshape(4, 4)
    Wd = (M[:3, :3] @ V.T).T + M[:3, 3]
    return np.stack([Wd[:, 0], Wd[:, 2], Wd[:, 1]], 1) * scale, np.array(m["idx"]).reshape(-1, 3)[:, [0, 2, 1]]
def dec(b, dt): return np.frombuffer(base64.b64decode(b), dt)
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def ci(base, *parts):
    cur = base
    for p in parts:
        h = [e for e in os.listdir(cur) if e.lower() == p.lower()]
        if not h: return None
        cur = os.path.join(cur, h[0])
    return cur
def mtls(path):
    d = open(path, "rb").read(); t, b = hxlib.blobs(d); out = {}
    for k, (o, l) in enumerate(b):
        if d[o:o + l].rstrip(b"\0") == b"mtl":
            nm = d[b[k + 1][0]:b[k + 1][0] + b[k + 1][1]].rstrip(b"\0").decode("latin1")
            blk = d[b[k + 2][0]:b[k + 2][0] + b[k + 2][1]]; tx = d[b[k + 5][0]:b[k + 5][0] + b[k + 5][1]].rstrip(b"\0").decode("latin1")
            out[struct.unpack("<i", blk[:4])[0]] = (nm, tx)
    return out
def role_of(name, tex):
    s = (name + " " + tex).lower()
    if "face" in s: return "peau"
    if "jacket" in s or "bfgj" in s: return "veste"
    if "pants" in s or "bfgp" in s: return "pantalon"
    return "bottes"
def closest(p, a, b, c):
    ab, ac, ap = b - a, c - a, p - a
    n = np.cross(ab, ac); nn = n @ n
    if nn < 1e-14: return a, np.array([1, 0, 0.])
    # coordonnees barycentriques du projete, puis ramenees dans le triangle
    u = (np.cross(b - p, c - p) @ n) / nn; v = (np.cross(c - p, a - p) @ n) / nn; w = 1 - u - v
    L = np.array([u, v, w])
    if (L >= 0).all(): return u * a + v * b + w * c, L
    best = None
    for (x, y, ia, ib) in ((a, b, 0, 1), (b, c, 1, 2), (c, a, 2, 0)):
        t = np.clip(((p - x) @ (y - x)) / max((y - x) @ (y - x), 1e-14), 0, 1); q = x + t * (y - x); d = ((p - q) ** 2).sum()
        if best is None or d < best[0]:
            l = np.zeros(3); l[ia] = 1 - t; l[ib] = t; best = (d, q, l)
    return best[1], best[2]

def dom_inf(names, inf):
    best = {}
    for b, x, y, z, w, v in inf:
        if v not in best or w > best[v][2]: best[v] = (names[b], np.array([x, y, z]), w)
    return best
def kabsch(A, B):
    ca, cb = A.mean(0), B.mean(0); H = (A - ca).T @ (B - cb); U, S, Vt = np.linalg.svd(H)
    d = np.sign(np.linalg.det(Vt.T @ U.T)); D = np.diag([1, 1, d]); R = Vt.T @ D @ U.T; return R, cb - R @ ca
def warp_lod(PG, dG, dA, PA):
    """amene les sommets du maillage lod (autre pose) dans la pose du maillage complet : appariement par (os dominant, decalage local a l'os), puis transformation rigide par os"""
    pairs = {}
    for v, (bn, o, w) in dA.items():
        c = [u for u, (b2, o2, w2) in dG.items() if b2 == bn]
        if not c: continue
        d = [np.linalg.norm(dG[u][1] - o) for u in c]; k = int(np.argmin(d))
        if d[k] < 0.1: pairs.setdefault(bn, []).append((c[k], v))
    out = PG.copy(); nb = 0
    for bn, pr in pairs.items():
        if len(pr) < 3: continue
        R, t = kabsch(PG[[a for a, b in pr]], PA[[b for a, b in pr]]); nb += 1
        for u, (b2, o2, w2) in dG.items():
            if b2 == bn: out[u] = R @ PG[u] + t
    return out, nb
s = open(os.path.join(W, "models", "chars.js")).read()
i0 = s.index(".chars=") + 7; i1 = s.index(";(window.SB.boards"); C = json.loads(s[i0:i1])
tx = open(os.path.join(W, "models", "textures.js")).read(); tj = tx.index(".tex=") + 5; TEX, _e = json.JSONDecoder().raw_decode(tx[tj:]); TP = tx[:tj]; TAIL = tx[tj + _e:]   # TAIL : ";" + affectations SB.tex.xxx= ajoutees ensuite (non touchees)
man = json.load(open(os.path.join(W, "textures", "manifest.json")))
def jpg(path):
    im = Image.open(path).convert("RGB")
    if max(im.size) > 256: im = im.resize((256, 256), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=86); return b.getvalue()
for ch in ["mike", "vincent"]:   # Keith : UV du lod trop differentes de son maillage complet (transfert mauvais) -> inchange, ses textures ke_bind/ke_gloves restent coherentes avec son maillage
    cd = ci(ROOT, "Characters", ch.capitalize()); cfg = open(os.path.join(cd, "plrmshcnf.txt"), encoding="latin1").read()
    hxp = ci(ROOT, "Characters", ch.capitalize(), os.path.basename(re.search(r'mesh_file\s*=\s*"([^"]+)"', cfg).group(1)))
    nm = re.search(r'skin_mesh_name_lod0\s*=\s*"([^"]+)"', cfg).group(1)
    G = [m for m in hxlib.meshes(hxp) if m["name"] == nm][0]
    PG, IG = tr_mesh(G, 0.01)
    FULL = {"keith": ("keith.hx", "keith.skn", "keith_lod0"), "mike": ("mike.hx", "mike.skn", "mike_lod0"), "keith": ("keith.hx", "keith.skn", "keith_lod0"), "vincent": ("vincent.hx", "vincent.skn", "vincent")}[ch]
    fh = ci(ROOT, "Characters", ch.capitalize(), FULL[0]); A = [m for m in hxlib.meshes(fh) if m["name"] == FULL[2]][0]; PA, _ = tr_mesh(A, 0.01)
    nA, bA = skn_blocks(ci(ROOT, "Characters", ch.capitalize(), FULL[1])); nG, bG = skn_blocks(ci(ROOT, "Characters", ch.capitalize(), os.path.basename(re.search(r'skin_file\s*=\s*"([^"]+)"', cfg).group(1))))
    PG, nbw = warp_lod(PG, dom_inf(nG, bG[nm]), dom_inf(nA, bA[FULL[2]]), PA); print(ch, "os recales :", nbw);
    uvG = np.array(G["uv"]).reshape(-1, 3, 2)[:, [0, 2, 1]]; fbG = np.array(G["fb"])
    MT = mtls(hxp); roleid = {k: role_of(*v) for k, v in MT.items()}
    c = C[ch]; P = dec(c["p"], np.int16).reshape(-1, 3) / 100.0; I = dec(c["i"], np.uint16).reshape(-1, 3)
    TG = PG[IG]; NG = np.cross(TG[:, 1] - TG[:, 0], TG[:, 2] - TG[:, 0]); NG /= np.maximum(np.linalg.norm(NG, axis=1, keepdims=True), 1e-12)
    CG = TG.mean(1); newuv = np.zeros((len(I), 3, 2)); newfm = np.zeros(len(I), np.uint8); err = []
    for f in range(len(I)):
        T = P[I[f]]; cen = T.mean(0); n = np.cross(T[1] - T[0], T[2] - T[0]); n /= max(np.linalg.norm(n), 1e-12)
        cand = np.argsort(((CG - cen) ** 2).sum(1))[:12]; best = None
        for g in cand:
            if NG[g] @ n < 0.2: continue
            tot = 0; res = []
            for k in range(3):
                q, L = closest(T[k], *TG[g]); tot += ((q - T[k]) ** 2).sum(); res.append(L)
            if best is None or tot < best[0]: best = (tot, g, res)
        if best is None:   # aucune face de meme orientation : on prend la plus proche sans critere de normale
            for g in cand:
                res = [closest(T[k], *TG[g]) for k in range(3)]; tot = sum(((q - T[k]) ** 2).sum() for k, (q, L) in enumerate(res))
                if best is None or tot < best[0]: best = (tot, g, [L for q, L in res])
        err.append(best[0]); g = best[1]
        for k in range(3): newuv[f, k] = best[2][k] @ uvG[g]
        newfm[f] = fbG[g]
    print(ch, hxp and os.path.basename(hxp), nm, "faces", len(I), "erreur max %.4f moy %.5f" % (max(err), np.mean(err)), "mtl", MT, "groupes", {int(k): int((newfm == k).sum()) for k in set(newfm.tolist())})
    used = sorted(set(newfm.tolist())); c["fm"] = b64(newfm.astype(np.uint8)); c["uv"] = b64(np.clip(np.round(newuv * 4096), -32767, 32767).astype(np.int16).ravel())
    c["roles"] = {str(k): roleid[k] for k in used}
    # textures d'apres plrmshcnf : un fichier par role (face, jacket, pants, body)
    names = re.findall(r'texture\s*=\s*"([^"]+)"', cfg)
    for role in set(c["roles"].values()):
        kw = {"peau": ["face"], "veste": ["jacket", "bfgj"], "pantalon": ["pants", "bfgp"], "bottes": ["body"]}[role]
        hit = [n for n in names if any(k in os.path.basename(n).lower() for k in kw)][0]
        src = ci(TEXR, os.path.basename(os.path.dirname(hit)).capitalize(), "hires", "24bit", os.path.basename(hit))
        data = jpg(src); key = ch + "_" + role
        TEX[key] = "data:image/jpeg;base64," + base64.b64encode(data).decode()
        open(os.path.join(W, "textures", "chars", key + ".jpg"), "wb").write(data)
        man["tex"][key] = {"f": "chars/%s.jpg" % key, "sha1": hashlib.sha1(data).hexdigest()}
        print("  ", key, "<-", os.path.relpath(src, TEXR))
    # le role "gants" n'existe plus
    if ch + "_gants" in TEX:
        del TEX[ch + "_gants"]; man["tex"].pop(ch + "_gants", None)
        for p in (os.path.join(W, "textures", "chars", ch + "_gants.jpg"), os.path.join(W, "textures", "bump", ch + "_gants.jpg")):
            if os.path.exists(p): os.remove(p)
open(os.path.join(W, "models", "chars.js"), "w").write(s[:i0] + json.dumps(C, separators=(",", ":")) + s[i1:])
open(os.path.join(W, "models", "textures.js"), "w").write(TP + json.dumps(TEX, separators=(",", ":")) + TAIL)
json.dump(man, open(os.path.join(W, "textures", "manifest.json"), "w"), separators=(",", ":"))
