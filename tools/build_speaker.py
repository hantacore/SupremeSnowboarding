#!/usr/bin/env python3
"""Importe le haut-parleur (medium-and-high-frequency-speaker.zip : source/bocina medios.glb + textures/medios copy_0.jpeg) comme objet de decor
instanciable (v207) -> web/extras/models/speaker.js, classe Speaker_Mid (pivot au centre du pied, metres, Y vertical).
Dans le jeu, les objets de cette classe sont les sources 3D du commentateur (extras/lib/sbsnd.js).
usage : python3 tools/build_speaker.py <dossier dezippe du zip>      (outil de generation seulement)"""
import sys, os, json, struct, base64, io
import numpy as np
from PIL import Image
D = sys.argv[1]; R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = open(os.path.join(D, "source", "bocina medios.glb"), "rb").read()
jl = struct.unpack_from("<I", d, 12)[0]; J = json.loads(d[20:20 + jl]); bo = 20 + jl + 8
def acc(i):
    a = J["accessors"][i]; bv = J["bufferViews"][a["bufferView"]]; o = bo + bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a["componentType"]]; nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    return np.frombuffer(d, dt, a["count"] * nc, o).reshape(-1, nc)
pr = J["meshes"][0]["primitives"][0]; P = acc(pr["attributes"]["POSITION"]).astype(np.float64); UV = acc(pr["attributes"]["TEXCOORD_0"]).astype(np.float64); I = acc(pr["indices"]).ravel().astype(int)
nd = J["nodes"][0]; S = nd.get("scale", [1, 1, 1])[0]; P = P * S                       # pouces -> metres (0,0254)
lo, hi = P.min(0), P.max(0); piv = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]); P = P - piv
UV = UV * [1, -1] + [0, 1] if False else UV                                          # glTF : v vers le bas, comme l'image ; la texture du jeu est chargee avec flipY -> on inverse v
UVg = np.stack([UV[:, 0], 1 - UV[:, 1]], 1)
tris = I.reshape(-1, 3)                                                              # v228 : bobinage d'origine conserve (le retournement systematique montrait les faces de l'interieur : textures du mauvais cote)
P = P * [-1, 1, -1]; lo, hi = P.min(0), P.max(0); piv = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]); P = P - piv   # rotation de 180 deg autour de Y : la face avant (haut-parleurs) reste du cote +x comme dans le jeu                                                # meme convention de bobinage que les autres decors (triangles retournes)
US = 2048
key = {}; verts = []; idx = []; uvs = []
for t in tris:
    for k in t:
        q = tuple(int(round(v * 100)) for v in P[k])
        # un sommet par (position, uv) : les UV sont par coin
        kk = (q, int(round(UVg[k, 0] * US)), int(round(UVg[k, 1] * US)))
        if kk not in key: key[kk] = len(verts); verts.append(q); uvs.append([kk[1], kk[2]])
        idx.append(key[kk])
# format des decors : p/i par sommet, uv par COIN de triangle (cf. rider.propGeo) -> on emet l'UV par coin
uvc = []
for t in tris:
    for k in t: uvc += [int(round(UVg[k, 0] * US)), int(round(UVg[k, 1] * US))]
pos = {}; vv = []; ii = []
for t in tris:
    for k in t:
        q = tuple(int(round(v * 100)) for v in P[k])
        if q not in pos: pos[q] = len(vv); vv.append(q)
        ii.append(pos[q])
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
lo, hi = P.min(0), P.max(0); n = len(tris)
m = dict(p=b64(np.array(vv, np.int16).ravel()), i=b64(np.array(ii, np.uint16)), c=b64(np.full(n * 9 if False else n * 3, 255, np.uint8)), n=n, cc=[[0, 0, round(float(max(hi[0] - lo[0], hi[2] - lo[2]) / 2 + 0.05), 2)]],
         b=[round(float(v), 2) for v in (*lo, *hi)], r=round(float(np.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 4), 2), t=0, ctr=[0, 0], fp=[round(float(lo[0]), 2), round(float(lo[2]), 2), round(float(hi[0]), 2), round(float(hi[2]), 2)],
         mirrored=0, uv=b64(np.array(uvc, np.int16)), us=US, g=[[0, 0, n]], tx=["speaker_mid/tex"])
im = Image.open(os.path.join(D, "textures", "medios copy_0.jpeg")).convert("RGB"); im = im.resize((512, 512), Image.LANCZOS); bb = io.BytesIO(); im.save(bb, "JPEG", quality=84)
js = "/* GENERE par tools/build_speaker.py (modele : bocina medios, haut-parleur) */\n(window.SB=window.SB||{levels:{}});SB.models=SB.models||{};SB.ptex=SB.ptex||{};\nSB.ptex[\"speaker_mid/tex\"]=\"data:image/jpeg;base64," + base64.b64encode(bb.getvalue()).decode() + "\";\nSB.models.Speaker_Mid=" + json.dumps(m, separators=(",", ":")) + ";\n"
open(os.path.join(R, "web", "extras", "models", "speaker.js"), "w").write(js)
print("Speaker_Mid", n, "tri", "bbox", lo.round(2), hi.round(2), len(js) // 1024, "Ko")
