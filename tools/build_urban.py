#!/usr/bin/env python3
"""Ajoute a un niveau (web/levels/<id>/) la carte 'sol_urbain.png' : poids d'asphalte (R), beton 00 (G), beton 01 (B), lus dans
Material_Map.bin d'origine (memes regles que build_ground.py : indices de Land_Materials.txt, melange 2 materiaux par pixel).
usage : python3 tools/build_urban.py <id_niveau> <dossier_niveau_original> ; ex : village_easy .../Levels/Village/Tracks/Easy
(outil de conversion uniquement : le jeu n'a besoin de rien d'autre que du PNG genere)"""
import sys, os, re, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "proto3"))
from matmap import load
lid, src = sys.argv[1], sys.argv[2]
LV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web", "levels", lid)
m = load(os.path.join(src, "Material_Map.bin"))
A, B, W = m["A"], m["B"], m["W"].astype(np.float32) / 255
NM = [x.lower() for x in re.findall(r"(\w+)_Material\.txt", open(os.path.join(src, "Land_Materials.txt"), errors="ignore").read())]
print("materiaux", NM)
ch = np.zeros(A.shape + (3,), np.float32)
for c, pref in enumerate(("asphalt", "concrete00", "concrete01")):
    for i, n in enumerate(NM):
        if n.startswith(pref): ch[..., c] += (A == i) * W + (B == i) * (1 - W)
valid = np.kron(m["K"] > 0, np.ones((16, 16), bool)); ch[~valid] = 0
h2, w2 = ch.shape[0] // 2, ch.shape[1] // 2
ch = ch.reshape(h2, 2, w2, 2, 3).mean((1, 3))
out = (np.clip(ch, 0, 1) * 255).round().astype(np.uint8)
print("couverture asphalte/beton00/beton01 :", [round(float((out[..., k] > 8).mean()) * 100, 1) for k in range(3)], "%", out.shape)
if out.max() == 0: raise SystemExit("aucun pixel urbain")
Image.fromarray(out, "RGB").save(os.path.join(LV, "sol_urbain.png"), optimize=False)
J = json.load(open(os.path.join(LV, "level.json")))
J["ground"]["files"]["urban"] = "sol_urbain.png"
json.dump(J, open(os.path.join(LV, "level.json"), "w"), separators=(",", ":"), ensure_ascii=False)
print("ok", lid)
