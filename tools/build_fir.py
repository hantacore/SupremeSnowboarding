#!/usr/bin/env python3
"""Ajoute le modele Fir_Tree (glTF) au jeu : models/trees3.js + textures/objects/fir_tree__basecolor.png
usage : python3 build_fir.py <dossier contenant FirTree.gltf/.bin/texture> [hauteur_m]"""
import json, sys, io, base64, os, struct
import numpy as np
from PIL import Image
D = sys.argv[1]; H = float(sys.argv[2]) if len(sys.argv) > 2 else 15.5
G = json.load(open(D + "/FirTree.gltf")); B = open(D + "/FirTree.bin", "rb").read()
def acc(i):
    a = G["accessors"][i]; bv = G["bufferViews"][a["bufferView"]]
    nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]; dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a["componentType"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    return np.frombuffer(B, dt, a["count"] * nc, off).reshape(-1, nc)
pr = G["meshes"][0]["primitives"][0]; P = acc(pr["attributes"]["POSITION"]).astype(np.float64); U = acc(pr["attributes"]["TEXCOORD_0"]).astype(np.float64); I = acc(pr["indices"]).reshape(-1).astype(np.int64)
ymin, ymax = P[:, 1].min(), P[:, 1].max(); k = H / (ymax - ymin)
low = P[P[:, 1] < ymin + 0.06 * (ymax - ymin)]; ox, oz = (low[:, 0].min() + low[:, 0].max()) / 2, (low[:, 2].min() + low[:, 2].max()) / 2
Q = (P - [ox, ymin, oz]) * k
pos = Q[I]; uv = U[I].copy()   # uv glTF : origine en haut -> deja au format flipY=false ; le chargeur du jeu inverse (flipY) donc on garde 1-v comme build_trees
uv[:, 1] = 1 - uv[:, 1]
n = len(I) // 3; ids = np.arange(n * 3, dtype=np.uint16); col = np.full((n * 3, 3), 255, np.uint8)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
bmin, bmax = Q.min(0), Q.max(0)
im = Image.open(D + "/unnamed.png").convert("RGBA")
if im.width > 1024: im = im.resize((1024, 1024), Image.LANCZOS)
os.makedirs("textures_fir", exist_ok=True); im.save("textures_fir/fir_tree__basecolor.png")
buf = io.BytesIO(); im.save(buf, "PNG", optimize=True); uri = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
m = {"Tree_Fir_New": {"uv": b64(np.round(uv * 2048).astype(np.int16)), "us": 2048, "g": [[0, 0, n]], "tx": ["fir_tree/basecolor"], "p": b64(np.round(pos * 100).astype(np.int16)), "i": b64(ids), "c": b64(col),
     "n": n, "cc": [[0, 0, 0.6]], "b": [round(float(v), 2) for v in (bmin[0], bmin[1], bmin[2], bmax[0], bmax[1], bmax[2])], "r": round(float(max(bmax[0], bmax[2], -bmin[0], -bmin[2])), 2), "t": 1, "ctr": [0, 0],
     "fp": [round(float(bmin[0]), 2), round(float(bmin[2]), 2), round(float(bmax[0]), 2), round(float(bmax[2]), 2)]}}
js = "(function(){var S=window.SB=window.SB||{levels:{}};S.models=S.models||{};S.ptex=S.ptex||{};\nObject.assign(S.models,%s);\nObject.assign(S.ptex,%s);})();\n" % (json.dumps(m, separators=(",", ":")), json.dumps({"fir_tree/basecolor": uri}))
open("models/trees3.js", "w").write(js); print("Tree_Fir_New faces", n, "H", H, "bbox", m["Tree_Fir_New"]["b"], len(js) // 1024, "Ko")
