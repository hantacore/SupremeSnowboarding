#!/usr/bin/env python3
"""Integre l'oiseau en vol (glTF skinne, Sketchfab "Birds" de Zacxophone) : cuit l'animation de battement en N images de sommets -> models/birds.js
usage : python3 build_birds.py <dossier contenant scene.gltf/scene.bin> [images]"""
import json, sys, base64, os
import numpy as np
D = sys.argv[1]; NF = int(sys.argv[2]) if len(sys.argv) > 2 else 16
G = json.load(open(D + "/scene.gltf")); B = open(D + "/scene.bin", "rb").read()
def acc(i):
    a = G["accessors"][i]; bv = G["bufferViews"][a["bufferView"]]
    nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]; dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a["componentType"]]
    return np.frombuffer(B, dt, a["count"] * nc, bv.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, nc)
N = G["nodes"]; par = {}
for i, n in enumerate(N):
    for c in n.get("children", []): par[c] = i
def qmat(q):
    x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w), 0], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w), 0], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y), 0], [0, 0, 0, 1]])
def trs(t, q, s):
    M = qmat(q) if q is not None else np.eye(4)
    M[:3, :3] *= np.array(s if s is not None else [1, 1, 1])[None, :]
    if t is not None: M[:3, 3] = t
    return M
def slerp(a, b, t):
    a = np.array(a, float); b = np.array(b, float); d = a @ b
    if d < 0: b = -b; d = -d
    if d > 0.9995: r = a + t * (b - a); return r / np.linalg.norm(r)
    th = np.arccos(d); return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)
A = G["animations"][0]; chans = []
for c in A["channels"]:
    s = A["samplers"][c["sampler"]]; chans.append((c["target"]["node"], c["target"]["path"], acc(s["input"]).reshape(-1), acc(s["output"])))
T0, T1 = min(c[2][0] for c in chans), max(c[2][-1] for c in chans)
def sample(t):
    out = {}
    for node, path, ts, vs in chans:
        k = int(np.clip(np.searchsorted(ts, t) - 1, 0, len(ts) - 2)); u = float(np.clip((t - ts[k]) / (ts[k + 1] - ts[k]), 0, 1))
        out[(node, path)] = slerp(vs[k], vs[k + 1], u) if path == "rotation" else vs[k] * (1 - u) + vs[k + 1] * u
    return out
def glob(i, anim, cache):
    if i in cache: return cache[i]
    n = N[i]; t = anim.get((i, "translation"), n.get("translation")); q = anim.get((i, "rotation"), n.get("rotation")); s = anim.get((i, "scale"), n.get("scale"))
    M = trs(t, q, s); cache[i] = (glob(par[i], anim, cache) @ M) if i in par else M; return cache[i]
SK = G["skins"][0]; IBM = acc(SK["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)   # glTF colonne-major
parts = []   # (mesh, couleur)
for ni in (9, 10):
    m = G["meshes"][N[ni]["mesh"]]["primitives"][0]; mat = G["materials"][m["material"]]["pbrMetallicRoughness"]["baseColorFactor"]
    parts.append((acc(m["attributes"]["POSITION"]).astype(float), acc(m["attributes"]["JOINTS_0"]).astype(int), acc(m["attributes"]["WEIGHTS_0"]).astype(float), acc(m["indices"]).reshape(-1).astype(int), mat))
frames = []
for f in range(NF):
    anim = sample(T0 + (T1 - T0) * f / NF); cache = {}
    JM = [glob(j, anim, cache) @ IBM[k] for k, j in enumerate(SK["joints"])]
    allp = []
    for P, J, W, I, mat in parts:
        out = np.zeros((len(P), 3)); ph = np.c_[P, np.ones(len(P))]
        for k in range(4):
            mats = np.array([JM[j] for j in J[:, k]]); out += W[:, k:k+1] * np.einsum("nij,nj->ni", mats, ph)[:, :3]
        allp.append(out)
    frames.append(np.vstack(allp))
F = np.array(frames)            # (NF, nverts, 3) ; avant = -Z ? (verifie ensuite)
c = F.reshape(-1, 3); lo, hi = c.min(0), c.max(0); print("bbox brut", lo.round(2), hi.round(2))
# axes : on veut X = envergure, Y haut, Z = direction du vol (bec vers +Z)
beak0 = F[0][len(parts[0][0]):].mean(0); body0 = F[0][:len(parts[0][0])].mean(0); fwd = beak0 - body0; print("bec - corps", fwd.round(2))
span_axis = int(np.argmax(hi - lo)); print("axe envergure", span_axis)
ctr = (lo + hi) / 2; F = F - ctr; sc = 1.6 / (hi - lo).max()     # envergure max 1.6 m (echelle reglable dans le jeu)
F = F * sc; F[..., 0] *= -1; F[..., 2] *= -1   # bec vers +Z
print("echelle", sc)
idx = np.concatenate([parts[0][3], parts[1][3] + len(parts[0][0])]); col = np.concatenate([np.tile(np.array(parts[0][4][:3]) * 255, (len(parts[0][0]), 1)), np.tile(np.array(parts[1][4][:3]) * 255, (len(parts[1][0]), 1))]).astype(np.uint8)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
js = "(window.SB=window.SB||{levels:{}}).bird=%s;\n" % json.dumps({"nf": NF, "n": int(F.shape[1]), "q": 4000, "f": b64(np.round(F * 4000).astype(np.int16)), "i": b64(idx.astype(np.uint16)), "c": b64(col), "dur": float(T1 - T0), "bbox": [round(float(v), 3) for v in (F.reshape(-1, 3).min(0).tolist() + F.reshape(-1, 3).max(0).tolist())]}, separators=(",", ":"))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "models", "birds.js"), "w").write(js); print(len(js) // 1024, "Ko")
