#!/usr/bin/env python3
"""Telesiege : convertit les 3 modeles glTF (gare "Ski Lift" grimren13, poteau "ski lift pole", siege extrait de "Chair lift") -> models/lift.js + textures_lift/*.png
licences Sketchfab CC-BY-NC-4.0 (credit : grimren13 et auteurs des modeles) - usage non commercial.
usage : python3 build_lift.py <dossier avec a/ (gare), b/ (poteau), c/ (chair lift)>"""
import sys, os, json, io, base64
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gl import load, worlds, mesh_prims
D = sys.argv[1]
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
OUT = {}; PT = {}; META = {}
os.makedirs("textures_lift", exist_ok=True)
def tex(key, path, size):
    im = Image.open(path).convert("RGB")
    if im.width > size: im = im.resize((size, size), Image.LANCZOS)
    fn = "textures_lift/" + key.replace("/", "__") + ".png"; im.save(fn)
    buf = io.BytesIO(); im.save(buf, "PNG"); PT[key] = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
def pack(name, parts, cc, cls_extra=None):
    """parts : liste de (P (m), U, I, cle_texture) deja dans le repere final (Y haut, metres)"""
    pos = []; uv = []; g = []; tx = []; n0 = 0
    for P, U, I, key in parts:
        pos.append(P[I]); u = U[I].copy(); u[:, 1] = 1 - u[:, 1]; uv.append(u); tx.append(key); g.append([len(tx) - 1, n0 // 3, len(I) // 3]); n0 += len(I)
    pos = np.vstack(pos); uv = np.vstack(uv); n = len(pos) // 3
    us = int(32000 / max(1.0, np.abs(uv).max()))
    bmin, bmax = pos.min(0), pos.max(0)
    OUT[name] = {"uv": b64(np.round(uv * us).astype(np.int16)), "us": us, "g": g, "tx": tx, "p": b64(np.round(pos * 100).astype(np.int16)), "i": b64(np.arange(n * 3, dtype=np.uint16)), "c": b64(np.full((n * 3, 3), 255, np.uint8)),
        "n": n, "cc": cc, "b": [round(float(v), 2) for v in (bmin[0], bmin[1], bmin[2], bmax[0], bmax[1], bmax[2])], "r": round(float(max(abs(bmin[0]), abs(bmax[0]), abs(bmin[2]), abs(bmax[2]))), 2), "t": 1, "ctr": [0, 0],
        "fp": [round(float(bmin[0]), 2), round(float(bmin[2]), 2), round(float(bmax[0]), 2), round(float(bmax[2]), 2)]}
    print(name, "faces", n, "bbox", OUT[name]["b"])
    return OUT[name]
# ---------- gare : on retire le cable (brins fins qui sortent de la gare et brins qui la traversent) ----------
G, B = load(D + "/a"); W = worlds(G)
P, U, I, _ = mesh_prims(G, B, 4, W)[0]; T = I.reshape(-1, 3); V = P[T]; cen = V.mean(1)
cab = (V[:, :, 2].max(1) > 1430) | (cen[:, 1] > 1800) | (((abs(cen[:, 0] + 190) < 45) | (abs(cen[:, 0] - 565) < 45)) & (cen[:, 1] > 380) & (cen[:, 1] < 560))
cy = cen[cab & (cen[:, 1] < 560) & (abs(cen[:, 2]) < 1400)][:, 1]; CABY = float(np.median(cy)) / 100; print("hauteur du cable dans la gare", CABY, "m")
cx = np.median(cen[cab & (abs(cen[:, 0] + 190) < 45) & (cen[:, 1] < 560) & (cen[:, 1] > 380)][:, 0]), np.median(cen[cab & (abs(cen[:, 0] - 565) < 45) & (cen[:, 1] < 560) & (cen[:, 1] > 380)][:, 0])
XC = float(cx[0] + cx[1]) / 200; GAP = float(cx[1] - cx[0]) / 200; print("axe lateral", XC, "demi-ecart", GAP)
T = T[~cab]; used = np.unique(T); remap = -np.ones(len(P), int); remap[used] = np.arange(len(used))
Ps = P[used] / 100.0; Ps[:, 0] -= XC; Us = U[used]; Is = remap[T].reshape(-1)
tex("lift/station", D + "/a/textures/initialShadingGroup2_baseColor.png", 1024)
pack("Lift_Station", [(Ps, Us, Is, "lift/station")], [[-6, -13, 2.2], [6, -13, 2.2], [-6, 0, 2.2], [6, 0, 2.2], [-6, 13, 2.2], [6, 13, 2.2]])
META["station"] = {"cableY": round(CABY, 3), "half": round(GAP, 3), "zExit": round(float(Ps[:, 2].max()), 2), "zBack": round(float(Ps[:, 2].min()), 2)}
# ---------- poteau ----------
G, B = load(D + "/b"); W = worlds(G)
P, U, I, _ = mesh_prims(G, B, 4, W)[0]; P = P / 100.0
wl = P[(P[:, 1] > 22.5) & (P[:, 1] < 24) & (P[:, 0] < -3.1)]; wr = P[(P[:, 1] > 22.5) & (P[:, 1] < 24) & (P[:, 0] > 2.0)]
x0 = (wl[:, 0].mean() + wr[:, 0].mean()) / 2; hw = (wr[:, 0].mean() - wl[:, 0].mean()) / 2
wz = (np.r_[wl[:, 2], wr[:, 2]].min() + np.r_[wl[:, 2], wr[:, 2]].max()) / 2; CY = float(np.r_[wl[:, 1], wr[:, 1]].max())
print("poteau : centre x", x0, "demi-ecart roues", hw, "z", wz, "haut des roues", CY)
Q = P.copy(); Q[:, 0] -= x0; Q[:, 2] -= wz
tex("lift/pole", D + "/b/textures/initialShadingGroup4_baseColor.png", 512)
pack("Lift_Pole", [(Q, U, I, "lift/pole")], [[0, 0, 0.5]])
META["pole"] = {"cableY": round(CY, 3), "half": round(float(hw), 3), "top": round(float(Q[:, 1].max()), 2)}
# ---------- siege (siege 01 + attache D01) ----------
G, B = load(D + "/c"); W = worlds(G)
ps = mesh_prims(G, B, 37, W)[0]; ph = mesh_prims(G, B, 103, W)[0]
allp = np.vstack([ps[0], ph[0]]); lo, hi = allp.min(0), allp.max(0); k = 2.8 / (hi[0] - lo[0])
def tr(P):
    Q = (P - [(lo[0] + hi[0]) / 2, hi[1], (lo[2] + hi[2]) / 2]) * k; return Q
# attache : le haut de l'attache (pince) est a l'origine -> l'origine = point d'accroche au cable
tex("lift/chair", D + "/c/textures/sige_baseColor.png", 512); tex("lift/hanger", D + "/c/textures/Attache_Sige_baseColor.png", 512)
pack("Lift_Chair", [(tr(ps[0]), ps[1], ps[2], "lift/chair"), (tr(ph[0]), ph[1], ph[2], "lift/hanger")], [])
META["chair"] = {"width": 2.8, "drop": round(float((hi[1] - lo[1]) * k), 2)}
js = "(function(){var S=window.SB=window.SB||{levels:{}};S.models=S.models||{};S.ptex=S.ptex||{};S.lift=%s;\nObject.assign(S.models,%s);\nObject.assign(S.ptex,%s);})();\n" % (json.dumps(META), json.dumps(OUT, separators=(",", ":")), json.dumps(PT, separators=(",", ":")))
open("models/lift.js", "w").write(js); print(len(js) // 1024, "Ko", META)
